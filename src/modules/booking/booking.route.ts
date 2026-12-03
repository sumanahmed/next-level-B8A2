import { Router } from 'express';
import { bookingController } from './booking.controller';
import auth from '../../middleware/auth.middleware';
import validateRequest from '../../middleware/validateRequest';
import { createBookingSchema } from './booking.validation';

const router = Router();

// any authenticated user (attendee or organizer)
router.post("/", auth(), validateRequest(createBookingSchema), bookingController.createBooking);
router.get("/", auth(), bookingController.getUserBookings);
router.patch("/:id/cancel", auth(), bookingController.cancelBooking);

export const bookingRoute = router;
