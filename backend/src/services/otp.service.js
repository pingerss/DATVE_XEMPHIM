const { OtpToken } = require('../../models');
const { Op } = require('sequelize');

const OTP_EXPIRES_MINUTES = 10;

/**
 * Tạo OTP mới cho một identifier (email/phone)
 * Tự động vô hiệu hóa OTP cũ chưa dùng cùng mục đích
 */
const createOtp = async ({ identifier, purpose, channel }) => {
  // Vô hiệu hóa tất cả OTP cũ chưa dùng của identifier này
  await OtpToken.update(
    { is_used: true },
    {
      where: {
        identifier,
        purpose,
        is_used: false,
        expires_at: { [Op.gt]: new Date() },
      },
    }
  );

  // Tạo OTP 6 chữ số ngẫu nhiên
  const token = Math.floor(100000 + Math.random() * 900000).toString();

  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + OTP_EXPIRES_MINUTES);

  const otp = await OtpToken.create({
    identifier,
    token,
    purpose,
    channel,
    expires_at: expiresAt,
  });

  return otp;
};

/**
 * Xác thực OTP do người dùng nhập
 */
const verifyOtp = async ({ identifier, token, purpose }) => {
  const otp = await OtpToken.findOne({
    where: {
      identifier,
      purpose,
      is_used: false,
      expires_at: { [Op.gt]: new Date() },
    },
    order: [['created_at', 'DESC']],
  });

  if (!otp) {
    return { success: false, message: 'Mã OTP không tồn tại hoặc đã hết hạn' };
  }

  if (otp.isMaxAttempts()) {
    return { success: false, message: 'OTP đã bị khóa do nhập sai quá 5 lần' };
  }

  if (otp.token !== token) {
    // Tăng số lần nhập sai
    await otp.increment('attempts');
    const remaining = 5 - otp.attempts - 1;
    return {
      success: false,
      message: `Mã OTP không đúng. Còn ${remaining} lần thử`,
    };
  }

  // OTP đúng → đánh dấu đã dùng
  await otp.update({ is_used: true });
  return { success: true };
};

module.exports = { createOtp, verifyOtp };