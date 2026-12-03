import { Router } from 'express';
import { authController } from './auth.controller';
import validateRequest from '../../middleware/validateRequest';
import { loginSchema, signUpSchema } from './auth.validation';


const router = Router();

router.post("/signup", validateRequest(signUpSchema), authController.signUpUser);
router.post("/login", validateRequest(loginSchema), authController.loginUser);

export const authRoute = router;