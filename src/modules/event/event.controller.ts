import { type Request, type Response } from "express";
import { eventService } from "./event.service";
import sendResponse from "../../utils/sendResponse";

const getAllEvents = async(req: Request, res: Response) => {
    try {
        const search = typeof req.query.search === "string" ? req.query.search : undefined;
        const result = await eventService.getAllEventsFromDb(search);
        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Events fetched successfully",
            data: result
        })

    } catch(error:any) {
        sendResponse(res, {
            statusCode: 500,
            success: false,
            message: error?.message,
            error: error
        })
    }
}

const createEvent = async(req: Request, res: Response) => {
    try {
        const result = await eventService.createEventInDb(req.body, req.user!.id);
        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "Event created successfully",
            data: result
        })

    } catch(error:any) {
        sendResponse(res, {
            statusCode: 500,
            success: false,
            message: error?.message,
            error: error
        })
    }
}

const getEventById = async(req: Request, res: Response) => {
    try {
        const { id } = req.params;
        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return sendResponse(res, {
                statusCode: 400,
                success: false,
                message: "Validation failed",
                error: [{ field: "id", message: "Event id must be a positive integer" }]
            });
        }
        const result = await eventService.getEventByIdFromDb(id as string);
        if(result.rowCount === 0) {
            return sendResponse(res, {
                statusCode: 404,
                success: false,
                message: "Event not found!",
            });
        }
            
        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event fetched successfully",
            data: {...result.rows[0], organizer: result.organizer.rows[0]}
        })

    } catch(error:any) {
        sendResponse(res, {
            statusCode: 500,
            success: false,
            message: error?.message,
            error: error
        })
    }
}

const updateEvent = async(req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return sendResponse(res, {
                statusCode: 400,
                success: false,
                message: "Validation failed",
                error: [{ field: "id", message: "Event id must be a positive integer" }]
            });
        }

        const result = await eventService.updateEventInDb(id, req.user!.id, req.body);
        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event updated successfully",
            data: result
        })

    } catch(error:any) {
        sendResponse(res, {
            statusCode: error?.statusCode ?? 500,
            success: false,
            message: error?.message,
            error: error
        })
    }
}

export const eventController = {
    getAllEvents,
    createEvent,
    getEventById,
    updateEvent
}