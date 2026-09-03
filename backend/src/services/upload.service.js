const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');

// ─── Tao storage cho tung loai anh ─────────────────────

// Storage cho poster phim (anh doc, ty le 2:3)
const posterStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'cinema/posters',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [
      { width: 400, height: 600, crop: 'fill', gravity: 'center', quality: 'auto' }
    ],
  },
});

// Storage cho banner phim (anh ngang, ty le 16:9)
const bannerStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'cinema/banners',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [
      { width: 1920, height: 1080, crop: 'fill', gravity: 'center', quality: 'auto' }
    ],
  },
});

// Storage cho anh cum rap
const cinemaStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'cinema/cinemas',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [
      { width: 800, quality: 'auto' }
    ],
  },
});

// Storage cho avatar user
const avatarStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'cinema/avatars',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [
      { width: 200, height: 200, crop: 'fill', gravity: 'face', quality: 'auto' }
    ],
  },
});

// Storage cho F&B
const fnbStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'cinema/fnb',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [
      { width: 400, height: 400, crop: 'fill', quality: 'auto' }
    ],
  },
});

// Storage cho media phim (anh thu vien)
const mediaStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'cinema/media',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [
      { width: 1280, quality: 'auto' }
    ],
  },
});

// ─── Gioi han kich thuoc file: 5MB ─────────────────────
const limits = { fileSize: 5 * 1024 * 1024 };

// ─── Filter chi nhan anh ─────────────────────────────────
const imageFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Chi chap nhan file anh (jpg, png, webp)'), false);
  }
};

// ─── Export middleware ─────────────────────────────────
const upload = {
  poster:  multer({ storage: posterStorage,  limits, fileFilter: imageFilter }),
  banner:  multer({ storage: bannerStorage,  limits, fileFilter: imageFilter }),
  cinema:  multer({ storage: cinemaStorage,  limits, fileFilter: imageFilter }),
  avatar:  multer({ storage: avatarStorage,  limits, fileFilter: imageFilter }),
  fnb:     multer({ storage: fnbStorage,     limits, fileFilter: imageFilter }),
  media:   multer({ storage: mediaStorage,   limits, fileFilter: imageFilter }),
};

module.exports = upload;