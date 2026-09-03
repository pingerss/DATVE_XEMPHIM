/**
 * Middleware kiểm tra và validate request body / query parameters
 */

// Validate email format
const isValidEmail = (email) => {
  if (!email || typeof email !== 'string') return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

// Validate phone number format (VN standard)
const isValidPhone = (phone) => {
  if (!phone || typeof phone !== 'string') return false;
  return /(84|0[3|5|7|8|9])+([0-9]{8})\b/.test(phone.trim());
};

// Validate Register Request
const validateRegister = (req, res, next) => {
  const { email, phone, full_name, password } = req.body;
  if (!full_name || full_name.trim().length < 2) {
    return res.status(400).json({ success: false, message: 'Họ tên phải có ít nhất 2 ký tự' });
  }
  if (!email && !phone) {
    return res.status(400).json({ success: false, message: 'Phải cung cấp ít nhất email hoặc số điện thoại' });
  }
  if (email && !isValidEmail(email)) {
    return res.status(400).json({ success: false, message: 'Email không hợp lệ' });
  }
  if (phone && !isValidPhone(phone)) {
    return res.status(400).json({ success: false, message: 'Số điện thoại không hợp lệ' });
  }
  if (!password || password.length < 6) {
    return res.status(400).json({ success: false, message: 'Mật khẩu phải có ít nhất 6 ký tự' });
  }
  next();
};

// Validate Booking Request
const validateCreateBooking = (req, res, next) => {
  const { screening_id, seat_ids } = req.body;
  if (!screening_id || isNaN(parseInt(screening_id))) {
    return res.status(400).json({ success: false, message: 'Suất chiếu (screening_id) không hợp lệ' });
  }
  if (!Array.isArray(seat_ids) || seat_ids.length === 0) {
    return res.status(400).json({ success: false, message: 'Danh sách ghế (seat_ids) không được để trống' });
  }
  if (seat_ids.length > 8) {
    return res.status(400).json({ success: false, message: 'Tối đa 8 ghế cho mỗi lần đặt' });
  }
  next();
};

module.exports = {
  isValidEmail,
  isValidPhone,
  validateRegister,
  validateCreateBooking,
};
