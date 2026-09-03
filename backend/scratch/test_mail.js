const nodemailer = require('nodemailer');
require('dotenv').config();

console.log('--- MAIL TEST CONFIG ---');
console.log('MAIL_SERVICE:', process.env.MAIL_SERVICE);
console.log('MAIL_USER:', process.env.MAIL_USER);
console.log('MAIL_PASS:', process.env.MAIL_PASS ? '******' : '(empty)');
console.log('MAIL_FROM:', process.env.MAIL_FROM);

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

async function run() {
  try {
    console.log('\nSending test email...');
    const info = await transporter.sendMail({
      from: `"CinemaApp Test" <${process.env.MAIL_FROM}>`,
      to: process.env.MAIL_USER, // gửi cho chính mình
      subject: 'Thử nghiệm gửi mail thật CinemaApp',
      text: 'Mã xác thực thử nghiệm của bạn là: 123456',
    });
    console.log('Gửi thành công! Message ID:', info.messageId);
    process.exit(0);
  } catch (err) {
    console.error('Lỗi khi gửi email:', err);
    process.exit(1);
  }
}

run();
