import { type Request, type Response } from "express";
import { bookingService } from "./booking.service";
import sendResponse from "../../utils/sendResponse";

const createBooking = async (req: Request, res: Response) => {
    try {
        const { event_id, tickets_booked } = req.body;
        const result = await bookingService.createBookingInDb(req.user!.id, event_id, tickets_booked);
        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "Tickets booked successfully",
            data: result
        })
    } catch (error: any) {
        sendResponse(res, {
            statusCode: error?.statusCode ?? 500,
            success: false,
            message: error?.message,
            error: error
        })
    }
}

const getUserBookings = async (req: Request, res: Response) => {
    try {
        const result = await bookingService.getUserBookingsFromDb(req.user!.id);
        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Bookings retrieved successfully",
            data: result
        })
    } catch (error: any) {
        sendResponse(res, {
            statusCode: error?.statusCode ?? 500,
            success: false,
            message: error?.message,
            error: error
        })
    }
}

const cancelBooking = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return sendResponse(res, {
                statusCode: 400,
                success: false,
                message: "Validation failed",
                error: [{ field: "id", message: "Booking id must be a positive integer" }]
            });
        }

        const result = await bookingService.cancelBookingInDb(req.user!.id, id);
        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Booking cancelled successfully",
            data: result
        })
    } catch (error: any) {
        sendResponse(res, {
            statusCode: error?.statusCode ?? 500,
            success: false,
            message: error?.message,
            error: error
        })
    }
}

export const bookingController = {
    createBooking,
    getUserBookings,
    cancelBooking
}
