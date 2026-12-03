export type TUser = {
    id?: number;
    name: string;
    email: string;
    password: string;
    role: Role;
}

export type TEvent = {
    id?: number;
    title: string;
    description: string;
    category: string;
    date: string;
    location: string;
    total_seats: number;
    available_seats?: number;
    price: number;
    organizer_id?: number;
}


export type TSendResponse<T> = {
    statusCode: number;
    success: boolean;
    message: string;
    data?: T;
    error?: T;
}

export type Role = "attendee" | "organizer";

export const USER_ROLE = {
    attendee: "attendee",
    organizer: "organizer"
} as const