const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');

// ─── Helper tạo Cloudinary storage ────────────────────────
const makeStorage = (folder, transformation = []) =>
  new CloudinaryStorage({
    cloudinary,
    params: {
      folder: `cinema/${folder}`,
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
      transformation,
    },
  });

// ─── Giới hạn file: 5MB ────────────────────────────────────
const limits = { fileSize: 5 * 1024 * 1024 };

// ─── Chỉ chấp nhận file ảnh ────────────────────────────────
const imageFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Chỉ chấp nhận file ảnh (jpg, png, webp)'), false);
  }
};

// ─── Upload middlewares theo từng loại ────────────────────
const upload = {
  // Poster phim: 400x600, tỉ lệ 2:3
  poster: multer({
    storage: makeStorage('posters', [
      { width: 400, height: 600, crop: 'fill', gravity: 'center', quality: 'auto' },
    ]),
    limits,
    fileFilter: imageFilter,
  }),

  // Banner trang chủ: 1920x1080, tỉ lệ 16:9
  banner: multer({
    storage: makeStorage('banners', [
      { width: 1920, height: 1080, crop: 'fill', gravity: 'center', quality: 'auto' },
    ]),
    limits,
    fileFilter: imageFilter,
  }),

  // Banner phim (hero image): rộng hơn, không giới hạn chiều cao
  movieBanner: multer({
    storage: makeStorage('movie-banners', [
      { width: 1280, quality: 'auto' },
    ]),
    limits,
    fileFilter: imageFilter,
  }),

  // Ảnh cụm rạp
  cinema: multer({
    storage: makeStorage('cinemas', [
      { width: 800, quality: 'auto' },
    ]),
    limits,
    fileFilter: imageFilter,
  }),

  // Avatar user: 200x200 vuông, ưu tiên mặt
  avatar: multer({
    storage: makeStorage('avatars', [
      { width: 200, height: 200, crop: 'fill', gravity: 'face', quality: 'auto' },
    ]),
    limits,
    fileFilter: imageFilter,
  }),

  // Ảnh món F&B: 400x400 vuông
  fnb: multer({
    storage: makeStorage('fnb', [
      { width: 400, height: 400, crop: 'fill', quality: 'auto' },
    ]),
    limits,
    fileFilter: imageFilter,
  }),

  // Ảnh thư viện phim (nhiều ảnh): giữ tỉ lệ gốc
  media: multer({
    storage: makeStorage('media', [
      { width: 1280, quality: 'auto' },
    ]),
    limits,
    fileFilter: imageFilter,
  }),
};

module.exports = upload;
