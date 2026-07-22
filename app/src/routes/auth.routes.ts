import { Router } from 'express';
import { authController } from '../controllers/auth.controller.ts';

const router = Router();

router.post('/login', authController.login);
router.post('/admin-login', authController.adminLogin);
router.post('/logout', authController.logout);
router.post('/admin-reset-password', authController.adminResetPassword);

export default router;
export { router as authRouter };
