const nodemailer = require('nodemailer');

// Tạo transporter (dùng Mailtrap để test, Gmail cho production)
const createTransporter = () => {
  // Nếu dùng Gmail làm service gửi tin
  if (process.env.MAIL_SERVICE === 'gmail' || process.env.MAIL_USER?.endsWith('@gmail.com')) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS, // App Password (Mật khẩu ứng dụng) của Gmail
      },
    });
  }

  // Nếu có SMTP host thật khác
  if (process.env.MAIL_HOST && process.env.MAIL_HOST !== 'sandbox.smtp.mailtrap.io') {
    return nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port: Number(process.env.MAIL_PORT || 587),
      secure: process.env.MAIL_SECURE === 'true',
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS,
      },
    });
  }

  // Mailtrap mặc định cho phát triển cục bộ nếu không điền SMTP thật
  return nodemailer.createTransport({
    host: 'sandbox.smtp.mailtrap.io',
    port: 2525,
    auth: {
      user: '4d44c15d28b4e0',
      pass: '76396a946604e9',
    },
  });
};

const transporter = createTransporter();

/**
 * Gửi OTP xác thực email
 */
const sendOtpEmail = async ({ to, otp, purpose }) => {
  const subjects = {
    register: ' Xác thực đăng ký tài khoản CinemaApp',
    forgot_password: ' Đặt lại mật khẩu CinemaApp',
    verify_email: ' Xác thực email CinemaApp',
    login: ' Mã đăng nhập CinemaApp',
  };

  const purposeText = {
    register: 'hoàn tất đăng ký',
    forgot_password: 'đặt lại mật khẩu',
    verify_email: 'xác thực email',
    login: 'đăng nhập',
  };

  await transporter.sendMail({
    from: `"CinemaApp" <${process.env.MAIL_FROM}>`,
    to,
    subject: subjects[purpose] || ' Mã OTP CinemaApp',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #1a1a2e; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="color: #e94560; margin: 0;"> CinemaApp</h1>
        </div>
        <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
          <p style="color: #333; font-size: 16px;">Mã OTP của bạn để <strong>${purposeText[purpose] || 'xác thực'}</strong>:</p>
          <div style="background: #1a1a2e; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0;">
            <span style="color: #e94560; font-size: 36px; font-weight: bold; letter-spacing: 8px;">${otp}</span>
          </div>
          <p style="color: #666; font-size: 14px;"> Mã có hiệu lực trong <strong>10 phút</strong>.</p>
          <p style="color: #666; font-size: 14px;"> Không chia sẻ mã này với bất kỳ ai.</p>
          <hr style="border: 1px solid #eee; margin: 20px 0;">
          <p style="color: #999; font-size: 12px; text-align: center;">
            Nếu bạn không yêu cầu mã này, hãy bỏ qua email này.
          </p>
        </div>
      </div>
    `,
  });
};

/**
 * Gửi email xác nhận đặt vé thành công
 */
const sendBookingConfirmEmail = async ({ to, bookingCode, movieTitle, screeningTime, cinemaName, roomName, seats, amount, posterUrl }) => {
  await transporter.sendMail({
    from: `"CinemaApp" <${process.env.MAIL_FROM}>`,
    to,
    subject: ` Đặt vé thành công - Mã: ${bookingCode}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #1a1a2e; color: #fff; border-radius: 12px; overflow: hidden; border: 1px solid #333;">
        <div style="background: #e94560; padding: 20px; text-align: center;">
          <h1 style="margin: 0; color: #fff; font-size: 24px;"> Thanh toán thành công!</h1>
        </div>
        
        <div style="padding: 24px;">
          <p style="color: #ccc; font-size: 15px;">Chào bạn,</p>
          <p style="color: #ccc; font-size: 15px; line-height: 1.5;">Vé của bạn đã được xác nhận thành công. Dưới đây là thông tin chi tiết suất chiếu:</p>
          
          <div style="background: #16213e; border-radius: 8px; padding: 16px; margin: 24px 0; display: flex; gap: 16px;">
            ${posterUrl ? `<img src="${posterUrl}" style="width: 100px; height: 150px; object-fit: cover; border-radius: 6px; flex-shrink: 0;" />` : ''}
            <div>
              <h2 style="margin: 0 0 10px 0; color: #fff; font-size: 20px;">${movieTitle}</h2>
              <p style="margin: 4px 0; color: #ccc;"><strong>Thời gian:</strong> ${screeningTime}</p>
              <p style="margin: 4px 0; color: #ccc;"><strong>Rạp:</strong> ${cinemaName}</p>
              <p style="margin: 4px 0; color: #ccc;"><strong>Phòng chiếu:</strong> ${roomName}</p>
              <p style="margin: 4px 0; color: #ccc;"><strong>Ghế:</strong> <span style="color: #e94560; font-weight: bold;">${seats}</span></p>
            </div>
          </div>

          <div style="background: #fff; border-radius: 8px; padding: 20px; text-align: center; color: #000; margin: 24px 0;">
            <p style="margin: 0; font-size: 14px; color: #666; text-transform: uppercase;">Mã đặt vé (Booking Code)</p>
            <h1 style="margin: 10px 0 0 0; font-size: 32px; letter-spacing: 4px;">${bookingCode}</h1>
          </div>

          <p style="color: #aaa; font-size: 13px; text-align: center; margin-bottom: 0;">
            Vui lòng đưa Mã đặt vé này cho nhân viên tại quầy để in vé .
          </p>
        </div>
        
        <div style="background: #0f3460; padding: 16px; text-align: center;">
          <p style="margin: 0; font-size: 12px; color: #ccc;">Cảm ơn bạn đã lựa chọn CinemaApp. Chúc bạn xem phim vui vẻ!</p>
        </div>
      </div>
    `,
  });
};

module.exports = { sendOtpEmail, sendBookingConfirmEmail };