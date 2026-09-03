const rateLimit = require('express-rate-limit');

// Giới hạn cho API đăng nhập: 5 lần/15 phút
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: 'Quá nhiều lần đăng nhập thất bại. Vui lòng thử lại sau 15 phút.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Giới hạn cho API gửi OTP: 3 lần/10 phút
const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 3,
  message: {
    success: false,
    message: 'Bạn đã gửi OTP quá nhiều lần. Vui lòng thử lại sau 10 phút.',
  },
});

// Giới hạn chung cho toàn API
const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: {
    success: false,
    message: 'Quá nhiều request. Vui lòng thử lại sau.',
  },
});

module.exports = { loginLimiter, otpLimiter, generalLimiter };