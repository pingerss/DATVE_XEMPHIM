const cloudinary = require('../config/cloudinary');

// ─── Upload 1 anh (dung chung) ─────────────────────────
const uploadSingle = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Vui long chon file anh' });
    }

    res.json({
      success: true,
      message: 'Upload anh thanh cong',
      data: {
        url: req.file.path,            // URL day du tren Cloudinary
        public_id: req.file.filename,  // ID de xoa anh sau nay
        original_name: req.file.originalname,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Upload nhieu anh 1 lan (toi da 10) ────────────────
const uploadMultiple = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'Vui long chon it nhat 1 file anh' });
    }

    const uploadedFiles = req.files.map(file => ({
      url: file.path,
      public_id: file.filename,
      original_name: file.originalname,
    }));

    res.json({
      success: true,
      message: `Upload ${uploadedFiles.length} anh thanh cong`,
      data: { files: uploadedFiles },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Xoa anh tren Cloudinary ────────────────────────────
const deleteImage = async (req, res, next) => {
  try {
    const { public_id } = req.body;

    if (!public_id) {
      return res.status(400).json({ success: false, message: 'Thieu public_id' });
    }

    const result = await cloudinary.uploader.destroy(public_id);

    if (result.result === 'ok') {
      res.json({ success: true, message: 'Xoa anh thanh cong' });
    } else {
      res.status(400).json({ success: false, message: 'Khong tim thay anh hoac da bi xoa' });
    }
  } catch (error) {
    next(error);
  }
};

module.exports = { uploadSingle, uploadMultiple, deleteImage };