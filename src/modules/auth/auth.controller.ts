import { type Request, type Response } from "express";
import { authService } from "./auth.service";
import sendResponse from "../../utils/sendResponse";

const signUpUser = async(req: Request, res: Response) => {
    try {

        const result = await authService.signUpUserIntoDb(req.body);
        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "User signed up successfully",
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

const loginUser = async(req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        const result = await authService.loginUserFromDb(email, password);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "User logged in successfully",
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

export const authController = {
    signUpUser,
    loginUser
}