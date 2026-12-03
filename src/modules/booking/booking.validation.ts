import { z } from "zod";

export const createBookingSchema = z.object({
    event_id: z.number({ error: "event_id must be a number" }).int("event_id must be an integer").positive("event_id must be greater than 0"),
    tickets_booked: z.number({ error: "tickets_booked must be a number" }).int("tickets_booked must be an integer").positive("tickets_booked must be greater than 0")
});
