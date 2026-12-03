import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import sendResponse from "../utils/sendResponse";

// validates req.body against a zod schema; responds 400 on failure
// on success req.body is replaced with the parsed data (unknown keys such as organizer_id are stripped)
const validateRequest = (schema: ZodType) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const result = schema.safeParse(req.body);

        if (!result.success) {
            return sendResponse(res, {
                statusCode: 400,
                success: false,
                message: "Validation failed",
                error: result.error.issues.map((issue) => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            });
        }

        req.body = result.data;
        next();
    };
};

export default validateRequest;
