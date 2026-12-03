import { z } from "zod";

export const createEventSchema = z.object({
    title: z.string({ error: "Title is required" }).trim().min(1, "Title is required").max(255),
    description: z.string({ error: "Description is required" }).trim().min(1, "Description is required"),
    category: z.string({ error: "Category is required" }).trim().min(1, "Category is required").max(20, "Category must be at most 20 characters"),
    date: z.iso.datetime({ error: "Date must be a valid ISO date-time" }),
    location: z.string({ error: "Location is required" }).trim().min(1, "Location is required"),
    total_seats: z.number({ error: "total_seats must be a number" }).int("total_seats must be an integer").positive("total_seats must be greater than 0"),
    price: z.number({ error: "price must be a number" }).min(0, "price cannot be negative")
});

export const updateEventSchema = createEventSchema
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field is required"
    });
