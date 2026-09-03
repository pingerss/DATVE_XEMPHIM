const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { authenticate } = require('../middlewares/authenticate');
const upload = require('../middlewares/upload');

// ─── Tất cả routes cần đăng nhập ────────────────────────
// Lấy thông tin cá nhân
router.get('/user/profile', authenticate, userController.getProfile);

// Cập nhật thông tin + avatar (field name: "avatar")
router.put(
  '/user/profile',
  authenticate,
  upload.avatar.single('avatar'),
  userController.updateProfile
);

// Đổi mật khẩu
router.put('/user/change-password', authenticate, userController.changePassword);

module.exports = router;
