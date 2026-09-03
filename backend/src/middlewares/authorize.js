const { ClusterManagerAssignment, StaffAssignment } = require('../../models');

/**
 * Middleware phân quyền theo role
 * Dùng: authorize('dev') hoặc authorize('dev', 'cluster_manager')
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Bạn chưa đăng nhập',
      });
    }

    // Dev luôn có full quyền
    if (req.user.role === 'dev') {
      return next();
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền thực hiện hành động này',
        required_roles: allowedRoles,
        your_role: req.user.role,
      });
    }

    next();
  };
};

/**
 * Middleware kiểm tra user có quyền quản lý cluster cụ thể không
 * Dùng cho cluster_manager và cinema_staff
 * Tự lấy clusterId từ req.params.clusterId hoặc req.body.cluster_id
 */
const authorizeCluster = (paramName = 'clusterId') => {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Bạn chưa đăng nhập' });
    }

    // Dev luôn có full quyền
    if (req.user.role === 'dev') {
      return next();
    }

    const clusterId = req.params[paramName] || req.body.cluster_id;
    if (!clusterId) {
      return res.status(400).json({ success: false, message: 'Thiếu cluster_id' });
    }

    try {
      if (req.user.role === 'cluster_manager') {
        const assignment = await ClusterManagerAssignment.findOne({
          where: { user_id: req.user.id, cluster_id: clusterId },
        });
        if (!assignment) {
          return res.status(403).json({
            success: false,
            message: 'Bạn không quản lý cụm rạp này',
          });
        }
        req.clusterAssignment = assignment;
        return next();
      }

      if (req.user.role === 'cinema_staff') {
        const assignment = await StaffAssignment.findOne({
          where: { user_id: req.user.id, cluster_id: clusterId, is_active: true },
        });
        if (!assignment) {
          return res.status(403).json({
            success: false,
            message: 'Bạn không thuộc rạp này',
          });
        }
        req.staffAssignment = assignment;
        return next();
      }

      // Investor chỉ xem, không sửa
      if (req.user.role === 'investor') {
        return res.status(403).json({
          success: false,
          message: 'Nhà đầu tư chỉ có quyền xem báo cáo',
        });
      }

      return res.status(403).json({ success: false, message: 'Không có quyền' });
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Middleware tự động tìm clusterId từ room_id
 * Dùng khi tạo screening (chỉ có room_id, cần tra ngược ra cluster_id)
 */
const resolveClusterFromRoom = async (req, res, next) => {
  try {
    const { Room } = require('../../models');
    const roomId = req.body.room_id || req.params.roomId;
    if (!roomId) return next();

    const room = await Room.findByPk(roomId, { attributes: ['cluster_id'] });
    if (!room) {
      return res.status(404).json({ success: false, message: 'Phòng chiếu không tồn tại' });
    }

    req.resolvedClusterId = room.cluster_id;
    // Gán vào params để authorizeCluster sử dụng
    if (!req.params.clusterId) {
      req.params.clusterId = room.cluster_id.toString();
    }
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware kiểm tra email đã xác thực chưa
 */
const requireVerified = (req, res, next) => {
  if (!req.user.is_verified) {
    return res.status(403).json({
      success: false,
      message: 'Vui lòng xác thực email trước khi thực hiện hành động này',
      code: 'EMAIL_NOT_VERIFIED',
    });
  }
  next();
};

module.exports = { authorize, authorizeCluster, resolveClusterFromRoom, requireVerified };