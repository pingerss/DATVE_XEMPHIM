const { verifyAccessToken } = require('../services/jwt.service');
const { User } = require('../../models');

/**
 * Middleware xác thực JWT
 * Gắn req.user nếu token hợp lệ
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Không tìm thấy token xác thực',
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: 'Token không hợp lệ hoặc đã hết hạn',
      });
    }

    // Kiểm tra user còn active không
    const user = await User.findOne({
      where: { id: decoded.id, is_active: true },
      attributes: ['id', 'email', 'phone', 'full_name', 'role', 'is_active', 'is_verified'],
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Tài khoản không tồn tại hoặc đã bị vô hiệu hóa',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware xác thực tùy chọn (không lỗi nếu không có token)
 * Dùng cho các route public nhưng cần biết user là ai
 */
const authenticateOptional = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      req.user = null;
      return next();
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    if (!decoded) {
      req.user = null;
      return next();
    }

    const user = await User.findOne({
      where: { id: decoded.id, is_active: true },
      attributes: ['id', 'email', 'role'],
    });

    req.user = user || null;
    next();
  } catch {
    req.user = null;
    next();
  }
};

module.exports = { authenticate, authenticateOptional };