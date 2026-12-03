import { pool } from "../../config/db";
import bcrypt from "bcrypt";
import type { TUser } from "../../types";
import config from "../../config/env";
import jwt from "jsonwebtoken";
import { AppError } from "../../utils/AppError";

const signUpUserIntoDb = async (user: TUser): Promise<TUser> => {
    const { name, email, password, role } = user;

    const existingUser = await pool.query(`SELECT * FROM users WHERE email=$1`, [email]);
    if (existingUser.rows.length > 0) {
        throw new Error("User already exists!!");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(`
        INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)
        RETURNING *
    `, [name, email, hashedPassword, role]);

    const newUser = result.rows[0];
    delete newUser.password; // Remove password from the returned user object

    return newUser;
}

const loginUserFromDb = async (email: string, password: string) => {
    //check if the user exists
    //check the password match
    // if pass all then generate jwt token

    const user = await pool.query(`
        SELECT * FROM users WHERE email=$1
    `, [email]);
    
    if(user.rowCount === 0) {
        throw new AppError(401, "Invalid credentials!");
    }

    const matchPassword = await bcrypt.compare(password, user.rows[0].password);
    if(!matchPassword) {
        throw new AppError(401, "Invalid credentials");
    }

    const jwtPayload = {
        id: user.rows[0].id,
        name: user.rows[0].name,
        email: user.rows[0].email,
        role: user.rows[0].role
    }
    const accessToken = jwt.sign(jwtPayload, config.jwt_secret, {
        expiresIn: "10h"
    })
    const refreshToken = jwt.sign(jwtPayload, config.refresh_secret, {
        expiresIn: "7d"
    })

    delete user.rows[0].password;
    delete user.rows[0].created_at;
    delete user.rows[0].updated_at;

    return { accessToken, refreshToken, "user": user.rows[0] };
}

export const authService = {
    signUpUserIntoDb,
    loginUserFromDb
}
