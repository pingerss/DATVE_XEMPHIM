const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middlewares/authenticate');
const { loginLimiter, otpLimiter } = require('../middlewares/rateLimiter');

const { validateRegister } = require('../middlewares/validate');

// ─── Public routes ───────────────────────────────────────
// Đăng ký
router.post('/register', validateRegister, authController.register);

// Đăng nhập (có rate limit chống brute force)
router.post('/login', loginLimiter, authController.login);

// Google OAuth
router.get('/google', authController.googleLogin);
router.get('/google/callback', authController.googleCallback);

// Refresh token
router.post('/refresh', authController.refreshToken);

// OTP (có rate limit chống spam)
router.post('/otp/send', otpLimiter, authController.sendOtp);
router.post('/otp/verify', authController.verifyOtp);

// Quên mật khẩu
router.post('/forgot-password', otpLimiter, authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);

// ─── Protected routes (cần đăng nhập) ───────────────────
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.getMe);

module.exports = router;