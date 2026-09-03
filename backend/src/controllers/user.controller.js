const { User, Member, RefreshToken } = require('../../models');
const cloudinary = require('../config/cloudinary');

// ─── Helper: Xóa ảnh cũ trên Cloudinary ─────────────────────
const deleteCloudinaryImage = async (url) => {
  if (!url || !url.includes('cloudinary')) return;
  try {
    const parts = url.split('/');
    const uploadIndex = parts.indexOf('upload');
    if (uploadIndex === -1) return;
    const publicIdWithExt = parts.slice(uploadIndex + 2).join('/');
    const public_id = publicIdWithExt.replace(/\.[^/.]+$/, '');
    await cloudinary.uploader.destroy(public_id);
  } catch (e) {
    console.warn('[Cloudinary] Lỗi xóa avatar:', e.message);
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/user/profile — Lấy thông tin cá nhân
// ─────────────────────────────────────────────────────────
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password_hash'] },
      include: [{ model: Member, as: 'member' }],
    });

    res.json({ success: true, data: { user } });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// PUT /api/user/profile — Cập nhật thông tin + avatar
// Nhận avatar qua multipart/form-data (field name: "avatar")
// ─────────────────────────────────────────────────────────
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'Không tìm thấy user' });

    const updateData = {};
    ['full_name', 'date_of_birth', 'gender', 'phone'].forEach((f) => {
      if (req.body[f] !== undefined) updateData[f] = req.body[f];
    });

    // Thay avatar mới
    if (req.file) {
      await deleteCloudinaryImage(user.avatar_url); // Xóa avatar cũ
      updateData.avatar_url = req.file.path;        // URL Cloudinary mới
    }

    await user.update(updateData);

    // Trả về user không kèm password
    const updatedUser = await User.findByPk(user.id, {
      attributes: { exclude: ['password_hash'] },
      include: [{ model: Member, as: 'member' }],
    });

    res.json({ success: true, message: 'Cập nhật thông tin thành công', data: { user: updatedUser } });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// PUT /api/user/change-password
// ─────────────────────────────────────────────────────────
const changePassword = async (req, res, next) => {
  try {
    const { current_password, new_password } = req.body;

    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'Không tìm thấy user' });

    if (user.oauth_provider !== 'local') {
      return res.status(400).json({
        success: false,
        message: `Tài khoản đăng nhập bằng ${user.oauth_provider}, không thể đổi mật khẩu`,
      });
    }

    const isValid = await user.comparePassword(current_password);
    if (!isValid) {
      return res.status(400).json({ success: false, message: 'Mật khẩu hiện tại không đúng' });
    }

    // Hook model sẽ tự hash password mới
    await user.update({ password_hash: new_password }, { individualHooks: true });

    // [Fix 2] Thu hồi tất cả refresh tokens để hủy các phiên đăng nhập cũ
    if (RefreshToken) {
      await RefreshToken.update(
        { revoked_at: new Date() },
        { where: { user_id: user.id, revoked_at: null } }
      );
    }

    res.json({ success: true, message: 'Đổi mật khẩu thành công' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getProfile, updateProfile, changePassword };
