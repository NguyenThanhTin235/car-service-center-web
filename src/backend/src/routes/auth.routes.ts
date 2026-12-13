import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth.middleware';
import {
  authLoginRateLimiter,
  authOtpSendRateLimiter,
  authOtpVerifyRateLimiter,
} from '../middlewares/auth-rate-limit.middleware';

const router = Router();

// UC-03: Login & Refresh
router.post('/login', authLoginRateLimiter, authController.login.bind(authController));
router.post('/refresh', authLoginRateLimiter, authController.refresh.bind(authController));

// UC-04: Logout (luôn dọn cookie + thu hồi phiên kể cả khi access token vừa hết hạn)
router.post('/logout', authController.logout.bind(authController));

// UC-02: Register (2-step: gửi OTP → verify OTP → tạo account)
router.post('/send-otp-register', authOtpSendRateLimiter, authController.sendOtpRegister.bind(authController));
router.post('/verify-otp-register', authOtpVerifyRateLimiter, authController.verifyOtpRegister.bind(authController));
router.post('/resend-otp-register', authOtpSendRateLimiter, authController.resendOtpRegister.bind(authController));

// UC-05: Reset Password (2-step: gửi OTP → đổi mật khẩu)
router.post('/forgot-password', authOtpSendRateLimiter, authController.forgotPassword.bind(authController));
router.post('/verify-otp-reset', authOtpVerifyRateLimiter, authController.verifyOtpReset.bind(authController));
router.post('/reset-password', authOtpVerifyRateLimiter, authController.resetPassword.bind(authController));
router.post('/resend-otp-reset', authOtpSendRateLimiter, authController.resendOtpReset.bind(authController));

// UC-06: Get & Update own profile (customer & internal self-service)
router.get('/me', authenticate, authController.getMe.bind(authController));
router.get('/me/permissions', authenticate, authController.getMyPermissions.bind(authController));
router.put('/me', authenticate, authController.updateMe.bind(authController));
router.put('/change-password', authenticate, authController.changePassword.bind(authController));

export default router;
