const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const multer = require('multer');
const passport = require('./config/passport');
require('dotenv').config();

const app = express();

// Middlewares
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(passport.initialize());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const { generalLimiter } = require('./src/middlewares/rateLimiter');

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Rate limiting for API
app.use('/api', generalLimiter);

// ─── Routes ─────────────────────────────────────────────
app.use('/api/auth', require('./src/routes/auth.routes'));
app.use('/api', require('./src/routes/movie.routes'));   // /api/movies/*, /api/admin/movies/*, /api/banners/*
app.use('/api', require('./src/routes/cinema.routes')); // /api/cinemas/*, /api/admin/cinemas/*
app.use('/api', require('./src/routes/fnb.routes'));     // /api/fnb/*, /api/admin/fnb/*
app.use('/api', require('./src/routes/user.routes'));    // /api/user/profile, /api/user/change-password

// Screening — Public + Admin
const screeningRoutes = require('./src/routes/screening.routes');
app.use('/api/screenings', screeningRoutes);       // GET /api/screenings/:id, GET /api/screenings/:id/seats
app.use('/api/admin/screenings', screeningRoutes); // POST/PUT/DELETE /api/admin/screenings

// Booking — Customer
const bookingRoutes = require('./src/routes/booking.routes');
app.use('/api/bookings', bookingRoutes);
app.use('/api/promotions', require('./src/routes/promotion.routes'));

// Payment
const paymentRoutes = require('./src/routes/payment.routes');
app.use('/api/payments', paymentRoutes);

// ─── NEW: Phân quyền 5 roles ────────────────────────────
// Admin — Dev quản lý users, stats
app.use('/api/admin', require('./src/routes/admin.routes'));

// Revenue — Dev + Investor xem doanh thu
app.use('/api/admin/revenue', require('./src/routes/revenue.routes'));

// Distribution — Cluster Manager phân phối phim
app.use('/api/cluster/:clusterId/distributions', require('./src/routes/distribution.routes'));

// Staff — Cinema Staff check-in, quản lý tại rạp
app.use('/api/staff/checkin', require('./src/routes/checkin.routes'));

// Staff Booking — Đặt vé tại quầy (walk-in)
app.use('/api/staff/bookings', require('./src/routes/booking-staff.routes'));

// Cinema Manager — Quản lý Rạp (tạo suất chiếu, quản lý nhân viên)
app.use('/api/cinema-manager', require('./src/routes/cinema-manager.routes'));

// Cluster Manager — Quản lý Rạp con + Phòng chiếu
app.use('/api/cluster', require('./src/routes/cluster.routes'));


// Cron jobs
require('./src/jobs/expireBookings.job');
require('./src/jobs/updateMovieStatus.job');

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.url} not found` });
});

// ─── Error Handler ───────────────────────────────────────
// Xử lý lỗi Multer trước (file quá lớn, sai định dạng)
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File quá lớn, tối đa 5MB mỗi ảnh',
      });
    }
    return res.status(400).json({
      success: false,
      message: `Lỗi upload file: ${err.message}`,
    });
  }

  // Lỗi custom từ imageFilter (sai định dạng file)
  if (err.message?.includes('Chỉ chấp nhận file ảnh')) {
    return res.status(400).json({ success: false, message: err.message });
  }

  // Lỗi Sequelize validation
  if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
    return res.status(400).json({
      success: false,
      message: err.errors?.map((e) => e.message).join(', ') || err.message,
    });
  }

  // Lỗi chung
  console.error('[Error]', err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Lỗi server nội bộ',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

module.exports = app;