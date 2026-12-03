import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";

// event.date is stored as a UTC wall-clock TIMESTAMP, so compare it against NOW() in UTC
const HAS_PASSED_SQL = `(date <= (NOW() AT TIME ZONE 'UTC'))`;

const createBookingInDb = async (attendeeId: number, eventId: number, ticketsBooked: number) => {
    const found = await pool.query(`
        SELECT id, organizer_id, available_seats, ${HAS_PASSED_SQL} AS has_passed
        FROM events WHERE id=$1
    `, [eventId]);
    const event = found.rows[0];

    if (!event) {
        throw new AppError(404, "Event not found!");
    }
    if (event.organizer_id === attendeeId) {
        throw new AppError(403, "Organizers cannot book their own events!");
    }
    if (event.has_passed) {
        throw new AppError(400, "This event has already passed!");
    }
    if (event.available_seats < ticketsBooked) {
        throw new AppError(400, "Sold out or insufficient seats available!");
    }

    // atomic decrement: only succeeds while enough seats remain, so concurrent bookings can't oversell
    const seatUpdate = await pool.query(`
        UPDATE events SET available_seats = available_seats - $1, updated_at = NOW()
        WHERE id=$2 AND available_seats >= $1
        RETURNING price
    `, [ticketsBooked, eventId]);
    if (seatUpdate.rows.length === 0) {
        throw new AppError(400, "Sold out or insufficient seats available!");
    }

    try {
        // total_price = event.price * tickets_booked
        const result = await pool.query(`
            INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
            VALUES ($1, $2, $3::int, $4::numeric * $3::int, 'confirmed')
            RETURNING *
        `, [eventId, attendeeId, ticketsBooked, seatUpdate.rows[0].price]);
        return result.rows[0];
    } catch (error) {
        // give the seats back if the booking row could not be saved
        await pool.query(`UPDATE events SET available_seats = available_seats + $1 WHERE id=$2`, [ticketsBooked, eventId]);
        throw error;
    }
}

const getUserBookingsFromDb = async (userId: number) => {
    const result = await pool.query(`
        SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
               e.id AS event_id, e.title, e.date, e.location
        FROM bookings b
        JOIN events e ON e.id = b.event_id
        WHERE b.attendee_id = $1
        ORDER BY b.created_at DESC, b.id DESC
    `, [userId]);

    return result.rows.map((row) => ({
        id: row.id,
        event: {
            id: row.event_id,
            title: row.title,
            date: row.date,
            location: row.location
        },
        tickets_booked: row.tickets_booked,
        total_price: row.total_price,
        status: row.status,
        created_at: row.created_at
    }));
}

const cancelBookingInDb = async (userId: number, bookingId: number) => {
    const found = await pool.query(`
        SELECT b.id, b.attendee_id, b.status, b.event_id, b.tickets_booked,
               (e.date <= (NOW() AT TIME ZONE 'UTC')) AS has_passed
        FROM bookings b
        JOIN events e ON e.id = b.event_id
        WHERE b.id=$1
    `, [bookingId]);
    const booking = found.rows[0];

    if (!booking) {
        throw new AppError(404, "Booking not found!");
    }
    if (booking.attendee_id !== userId) {
        throw new AppError(403, "You can only cancel your own bookings!");
    }
    if (booking.status === "cancelled") {
        throw new AppError(409, "Booking is already cancelled!");
    }
    if (booking.has_passed) {
        throw new AppError(400, "Booking cannot be cancelled after the event has started!");
    }

    // only one request can flip confirmed -> cancelled, so seats are never restored twice
    const result = await pool.query(`
        UPDATE bookings SET status = 'cancelled', updated_at = NOW()
        WHERE id=$1 AND status = 'confirmed'
        RETURNING *
    `, [bookingId]);
    if (result.rows.length === 0) {
        throw new AppError(409, "Booking is already cancelled!");
    }

    await pool.query(`
        UPDATE events SET available_seats = available_seats + $1, updated_at = NOW() WHERE id=$2
    `, [booking.tickets_booked, booking.event_id]);

    return result.rows[0];
}

export const bookingService = {
    createBookingInDb,
    getUserBookingsFromDb,
    cancelBookingInDb
}
