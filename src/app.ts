import express, {
    type Application,
    type Request,
    type Response
} from "express";
import { authRoute } from "./modules/auth/auth.route";
import { eventRoute } from "./modules/event/event.route";
import { bookingRoute } from "./modules/booking/booking.route";

const app : Application = express();

//middleware
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));

//mentioned route
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);

app.get("/", (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: "This is root route",
    })
})

export default app;