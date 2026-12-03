# EventHive – Event Booking API

A REST API for creating events and booking tickets. Organizers publish and manage events; any signed-in user can book tickets for events they don't own, view their bookings and cancel them. Seat counts are kept consistent automatically.

- **Live URL:** `<add deployed base URL here>` (API base path: `/api/v1`)
- **Interview video:** `<add video link here>`

## Tech stack

Node.js · Express 5 · TypeScript (run with `tsx`) · PostgreSQL (`pg`) · JWT (`jsonwebtoken`) · `bcrypt` · Zod

## Features

- Sign up / log in with hashed passwords and JWT access + refresh tokens
- Role-based access: `attendee` and `organizer`
- Event CRUD-style endpoints with search (`?search=`)
- Ticket booking with seat accounting (no overselling under concurrent requests)
- Booking history and cancellation (seats are returned)
- Request validation with Zod (`400` with per-field errors)

## Setup

### Prerequisites

- Node.js 20+
- A PostgreSQL database (e.g. a free [Neon](https://neon.tech) project)

### Install and run

```bash
git clone <repo-url>
cd assignment-2
npm install
cp .env.example .env     # then fill in the values
npm run dev              # starts on http://localhost:<PORT>
```

The `users`, `events` and `bookings` tables are created automatically on startup. Look for `Database connected!!` in the console.

### Environment variables

See [`.env.example`](.env.example).

| Variable | Description |
|---|---|
| `PORT` | Port the server listens on |
| `DATABASE_URL` | PostgreSQL connection string. The tables are created in the database named in this URL |
| `JWT_SECRET` | Secret used to sign access tokens (10h expiry) |
| `JWT_REFRESH_SECRET` | Secret used to sign refresh tokens (7d expiry) |
| `JWT_EXPIRES_IN` | Reserved for token lifetime settings |

## Data model

| Table | Columns |
|---|---|
| `users` | `id`, `name`, `email` (unique), `password` (hashed), `role` (`attendee` \| `organizer`), `created_at`, `updated_at` |
| `events` | `id`, `title`, `description`, `category`, `date`, `location`, `total_seats`, `available_seats`, `price`, `organizer_id` → users, `created_at`, `updated_at` |
| `bookings` | `id`, `event_id` → events, `attendee_id` → users, `tickets_booked`, `total_price`, `status` (`confirmed` \| `cancelled`), `created_at`, `updated_at` |

## API documentation

Base URL: `/api/v1`. All bodies are JSON (`Content-Type: application/json`).

### Authentication

Protected endpoints need a JWT from the login response, sent in either form:

```
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

### Response format

```json
{ "success": true, "message": "…", "data": { } }
```

Errors:

```json
{ "success": false, "message": "…", "error": { } }
```

Validation failures (`400`) list each problem:

```json
{
  "success": false,
  "message": "Validation failed",
  "error": [{ "field": "email", "message": "Invalid email address" }]
}
```

### Endpoint summary

| # | Method | Endpoint | Access |
|---|---|---|---|
| 1 | POST | `/auth/signup` | Public |
| 2 | POST | `/auth/login` | Public |
| 3 | GET | `/events` | Public |
| 4 | GET | `/events/:id` | Public |
| 5 | POST | `/events` | Organizer |
| 6 | PATCH | `/events/:id` | Organizer who owns the event |
| 7 | POST | `/bookings` | Any authenticated user |
| 8 | GET | `/bookings` | Any authenticated user |
| 9 | PATCH | `/bookings/:id/cancel` | Owner of the booking |

---

### 1. Sign up

`POST /auth/signup` – Public

| Field | Rules |
|---|---|
| `name` | required |
| `email` | valid email, stored lowercase |
| `password` | 6–72 characters |
| `role` | `attendee` or `organizer` (default `attendee`) |

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**201 Created**

```json
{
  "success": true,
  "message": "User signed up successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` validation failure.

### 2. Log in

`POST /auth/login` – Public

```json
{ "email": "sarah@eventhive.com", "password": "securePassword123" }
```

**200 OK**

```json
{
  "success": true,
  "message": "User logged in successfully",
  "data": {
    "accessToken": "<jwt>",
    "refreshToken": "<jwt>",
    "user": { "id": 1, "name": "Sarah Connor", "email": "sarah@eventhive.com", "role": "organizer" }
  }
}
```

Errors: `400` validation failure · `401` invalid credentials.

### 3. List events

`GET /events` – Public

Optional query: `search` – case-insensitive partial match on title, description or location. Results are ordered by event date (soonest first).

```
GET /api/v1/events?search=TypeScript
```

**200 OK** – `message: "Events fetched successfully"`, `data` is an array of events (empty array if none match).

### 4. Get event

`GET /events/:id` – Public

**200 OK** – `message: "Event fetched successfully"`; `data` is the event plus an `organizer` object (`id`, `name`, `email`).

Errors: `400` invalid id · `404` event not found.

### 5. Create event

`POST /events` – Organizer

| Field | Rules |
|---|---|
| `title`, `description`, `location` | required |
| `category` | required, max 20 characters |
| `date` | ISO date-time, e.g. `2026-12-10T10:00:00.000Z` |
| `total_seats` | positive integer |
| `price` | number ≥ 0 |

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

`organizer_id` is taken from the JWT, never from the body. `available_seats` starts equal to `total_seats`.

**201 Created** – `message: "Event created successfully"`, `data` is the created event.

Errors: `400` validation failure · `401` · `403` not an organizer.

### 6. Update event

`PATCH /events/:id` – Organizer who created the event

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (same rules as create; **at least one required**). Only the fields sent are changed.

```json
{ "title": "TypeScript Masterclass", "total_seats": 60 }
```

Seat rule: when `total_seats` changes, `available_seats = new_total_seats − confirmed tickets sold`. If that would be negative the request is rejected. Without `total_seats`, `available_seats` is unchanged. Price changes only affect future bookings.

**200 OK** – `message: "Event updated successfully"`, `data` is the updated event.

Errors: `400` validation failure / empty body / `total_seats` below tickets sold / invalid id · `401` · `403` not the owner (or not an organizer) · `404` event not found.

### 7. Book tickets

`POST /bookings` – Any authenticated user

```json
{ "event_id": 1, "tickets_booked": 2 }
```

Rules (checked in order): event must exist (`404`) → organizers can't book their own event (`403`) → event date must be in the future (`400`) → enough seats must remain (`400`). `total_price = price × tickets_booked`; the seats are decremented atomically and the booking is saved as `confirmed`.

**201 Created**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

Errors: `400` validation failure / insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found.

### 8. My bookings

`GET /bookings` – Any authenticated user

Returns only the caller's bookings, newest first. An empty list returns `200` with `"data": []`.

**200 OK**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

Errors: `401` missing/invalid token.

### 9. Cancel booking

`PATCH /bookings/:id/cancel` – Owner of the booking

Sets the booking to `cancelled` and adds `tickets_booked` back to the event's `available_seats`. A booking can't be cancelled after the event has started.

**200 OK** – `message: "Booking cancelled successfully"`, `data` is the booking with `"status": "cancelled"`.

Errors: `400` invalid id / event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled.

## Status codes

| Code | Meaning |
|---|---|
| 200 / 201 | Success / created |
| 400 | Validation failure or a business rule was violated |
| 401 | Missing or invalid token |
| 403 | Authenticated but not allowed |
| 404 | Resource not found |
| 409 | Conflict (booking already cancelled) |
| 500 | Unexpected server error |

## Project structure

```
src/
├── app.ts                  # Express app and route mounting
├── server.ts               # Entry point
├── config/                 # env + database setup (tables created on start)
├── middleware/             # auth (JWT + roles), request validation
├── modules/
│   ├── auth/               # signup, login
│   ├── event/              # list, get, create, update
│   └── booking/            # book, list, cancel
├── types/
└── utils/                  # sendResponse, AppError
```
