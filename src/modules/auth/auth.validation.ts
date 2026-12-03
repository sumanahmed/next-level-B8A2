import { z } from "zod";

export const signUpSchema = z.object({
    name: z.string({ error: "Name is required" }).trim().min(1, "Name is required").max(255),
    email: z.email("Invalid email address").max(255).transform((v) => v.toLowerCase()),
    password: z.string({ error: "Password is required" }).min(6, "Password must be at least 6 characters").max(72, "Password must be at most 72 characters"),
    role: z.enum(["attendee", "organizer"], { error: "Role must be attendee or organizer" }).default("attendee")
});

export const loginSchema = z.object({
    email: z.email("Invalid email address").transform((v) => v.toLowerCase()),
    password: z.string({ error: "Password is required" }).min(1, "Password is required")
});
