// src/config/cloudinary.js
// Re-export cloudinary từ config gốc để các module trong src/ dùng được
const cloudinary = require('../../config/cloudinary');

module.exports = cloudinary;
