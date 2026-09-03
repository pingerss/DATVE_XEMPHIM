const express = require('express');
const router = express.Router();
const fnbController = require('../controllers/fnb.controller');
const { authenticate } = require('../middlewares/authenticate');
const { authorize } = require('../middlewares/authorize');
const upload = require('../middlewares/upload');

// ─── Public ───────────────────────────────────────────────
router.get('/fnb', fnbController.getFnbItems);

// ─── Admin/Manager ────────────────────────────────────────
// Tạo món F&B + upload ảnh (field name: "image")
router.post(
  '/admin/fnb',
  authenticate, authorize('dev', 'cluster_manager'),
  upload.fnb.single('image'),
  fnbController.createFnbItem
);

// Sửa món F&B + (tùy chọn) thay ảnh
router.put(
  '/admin/fnb/:id',
  authenticate, authorize('dev', 'cluster_manager'),
  upload.fnb.single('image'),
  fnbController.updateFnbItem
);

// Cập nhật trạng thái món F&B
router.patch(
  '/admin/fnb/:id/availability',
  authenticate, authorize('dev', 'cluster_manager'),
  fnbController.toggleFnbAvailability
);

// Xóa món F&B + xóa ảnh Cloudinary
router.delete(
  '/admin/fnb/:id',
  authenticate, authorize('dev', 'cluster_manager'),
  fnbController.deleteFnbItem
);

module.exports = router;
