import { pool } from "../../config/db";
import type { TEvent } from "../../types";
import { AppError } from "../../utils/AppError";

const getAllEventsFromDb = async (search?: string): Promise<TEvent[]> => {
    const term = search?.trim();

    if (!term) {
        const result = await pool.query(`SELECT * FROM events ORDER BY date ASC`);
        return result.rows;
    }

    const pattern = `%${term.replace(/[\\%_]/g, "\\$&")}%`;
    const result = await pool.query(`
        SELECT * FROM events
        WHERE title ILIKE $1 OR description ILIKE $1 OR location ILIKE $1
    `, [pattern]);
    return result.rows;
}

const createEventInDb = async (event: TEvent, organizerId: number): Promise<TEvent> => {
    const { title, description, category, date, location, total_seats, price } = event;

    // organizer_id comes from the verified jwt (req.user.id), never from the request body
    // available_seats starts equal to total_seats ($6 is used for both)
    const result = await pool.query(`
        INSERT INTO events
            (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
        VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
        RETURNING *
    `, [title, description, category, date, location, total_seats, price, organizerId]);

    return result.rows[0];
}

const getEventByIdFromDb = async (eventId: string) => {
    const result = await pool.query(`SELECT * FROM events WHERE id=$1`, [eventId]);
    // unknown event: nothing to look up (the controller answers 404)
    const organizer = result.rows[0]
        ? await pool.query(`SELECT id,name,email FROM users WHERE id=$1`, [result.rows[0].organizer_id])
        : result;
    return { ...result, organizer };
}

const UPDATABLE_FIELDS = ["title", "description", "category", "date", "location", "total_seats", "price"] as const;

const updateEventInDb = async (id: number, organizerId: number, payload: Partial<TEvent>): Promise<TEvent> => {
    const found = await pool.query(`SELECT organizer_id FROM events WHERE id=$1`, [id]);
    const event = found.rows[0];
    if (!event) {
        throw new AppError(404, "Event not found!");
    }
    if (event.organizer_id !== organizerId) {
        throw new AppError(403, "You can only update your own events!");
    }

    // build SET dynamically: column names come from the fixed whitelist above, values are parameterized
    const setClauses: string[] = [];
    const values: unknown[] = [];
    for (const field of UPDATABLE_FIELDS) {
        if (payload[field] !== undefined) {
            values.push(payload[field]);
            setClauses.push(`${field} = $${values.length}`);
        }
    }

    // seat adjustment: available_seats = new total - confirmed tickets sold
    if (payload.total_seats !== undefined) {
        const soldResult = await pool.query(`
            SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
            FROM bookings WHERE event_id=$1 AND status='confirmed'
        `, [id]);
        const sold: number = soldResult.rows[0].sold;
        const available = payload.total_seats - sold;
        if (available < 0) {
            throw new AppError(400, `total_seats cannot be less than tickets already sold (${sold})`);
        }
        values.push(available);
        setClauses.push(`available_seats = $${values.length}`);
    }

    setClauses.push(`updated_at = NOW()`);
    values.push(id);
    const result = await pool.query(
        `UPDATE events SET ${setClauses.join(", ")} WHERE id = $${values.length} RETURNING *`,
        values
    );

    return result.rows[0];
}

export const eventService = {
    getAllEventsFromDb,
    createEventInDb,
    getEventByIdFromDb,
    updateEventInDb
}

