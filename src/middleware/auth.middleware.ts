import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../config/env";
import sendResponse from "../utils/sendResponse";
import type { Role } from "../types";

export type TAuthUser = {
    id: number;
    name: string;
    email: string;
    role: Role;
};

declare global {
    namespace Express {
        interface Request {
            user?: TAuthUser;
        }
    }
}

// verifies the Bearer token and attaches the decoded user to req.user
// pass roles to restrict the route, e.g. auth("organizer")
const auth = (...roles: Role[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        // accepts "Authorization: Bearer <token>" or "Authorization: <token>"
        const header = req.headers.authorization?.trim();
        const token = header?.startsWith("Bearer ") ? header.slice(7).trim() : header;
        if (!token) {
            return sendResponse(res, {
                statusCode: 401,
                success: false,
                message: "You are not authorized!"
            });
        }

        let decoded: TAuthUser;
        try {
            decoded = jwt.verify(token, config.jwt_secret) as unknown as TAuthUser;
        } catch {
            return sendResponse(res, {
                statusCode: 401,
                success: false,
                message: "Invalid or expired token!"
            });
        }

        if (roles.length && !roles.includes(decoded.role)) {
            return sendResponse(res, {
                statusCode: 403,
                success: false,
                message: "Forbidden!"
            });
        }

        req.user = decoded;
        next();
    };
};

export default auth;
