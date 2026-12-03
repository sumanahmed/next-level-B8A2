import { Router } from 'express';
import { eventController } from './event.controller';
import auth from '../../middleware/auth.middleware';
import validateRequest from '../../middleware/validateRequest';
import { createEventSchema, updateEventSchema } from './event.validation';


const router = Router();

router.get("/", eventController.getAllEvents);
router.post("/", auth("organizer"), validateRequest(createEventSchema), eventController.createEvent);
router.get("/:id", eventController.getEventById);
router.patch("/:id", auth("organizer"), validateRequest(updateEventSchema), eventController.updateEvent);

export const eventRoute = router;