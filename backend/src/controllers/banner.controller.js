const { Banner } = require('../../models');
const { Op } = require('sequelize');
const cloudinary = require('../config/cloudinary');

// ─── Helper: Xóa ảnh cũ trên Cloudinary ─────────────────────
const deleteCloudinaryImage = async (url) => {
  if (!url || !url.includes('cloudinary')) return;
  try {
    const parts = url.split('/');
    const uploadIndex = parts.indexOf('upload');
    if (uploadIndex === -1) return;
    const publicIdWithExt = parts.slice(uploadIndex + 2).join('/');
    const public_id = publicIdWithExt.replace(/\.[^/.]+$/, '');
    await cloudinary.uploader.destroy(public_id);
  } catch (e) {
    console.warn('[Cloudinary] Lỗi xóa ảnh banner:', e.message);
  }
};

// GET /api/banners — Public: Danh sách banner đang active
const getBanners = async (req, res, next) => {
  try {
    const now = new Date();

    const banners = await Banner.findAll({
      where: {
        is_active: true,
        [Op.and]: [
          {
            [Op.or]: [
              { start_at: null },
              { start_at: { [Op.lte]: now } },
            ],
          },
          {
            [Op.or]: [
              { end_at: null },
              { end_at: { [Op.gte]: now } },
            ],
          },
        ],
      },
      order: [['position', 'ASC']],
    });

    res.json({ success: true, data: { banners } });
  } catch (error) {
    next(error);
  }
};

// POST /api/admin/banners — [Admin]
// Nhận ảnh desktop (bắt buộc) + ảnh mobile (tùy chọn) qua multipart/form-data
const createBanner = async (req, res, next) => {
  try {
    const { title, link_url, link_target, link_ref_id, position, start_at, end_at } = req.body;

    // Ảnh desktop bắt buộc
    if (!req.files?.image?.[0]) {
      return res.status(400).json({ success: false, message: 'Vui lòng upload ảnh banner desktop' });
    }

    const image_url        = req.files.image[0].path;
    const mobile_image_url = req.files.mobile_image?.[0]?.path || null;

    const banner = await Banner.create({
      title,
      image_url,
      mobile_image_url,
      link_url,
      link_target: link_target || 'none',
      link_ref_id: link_ref_id || null,
      position: parseInt(position) || 1,
      start_at: start_at || null,
      end_at: end_at || null,
    });

    res.status(201).json({ success: true, message: 'Tạo banner thành công', data: { banner } });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/banners/:id — [Admin]
// Nếu gửi file mới → xóa ảnh cũ trên Cloudinary, lưu ảnh mới
const updateBanner = async (req, res, next) => {
  try {
    const banner = await Banner.findByPk(req.params.id);
    if (!banner) return res.status(404).json({ success: false, message: 'Không tìm thấy banner' });

    const updateData = {};
    ['title', 'link_url', 'link_target', 'link_ref_id', 'position', 'start_at', 'end_at', 'is_active']
      .forEach((f) => { if (req.body[f] !== undefined) updateData[f] = req.body[f]; });

    // Thay ảnh desktop
    if (req.files?.image?.[0]) {
      await deleteCloudinaryImage(banner.image_url);
      updateData.image_url = req.files.image[0].path;
    }

    // Thay ảnh mobile
    if (req.files?.mobile_image?.[0]) {
      await deleteCloudinaryImage(banner.mobile_image_url);
      updateData.mobile_image_url = req.files.mobile_image[0].path;
    }

    await banner.update(updateData);
    res.json({ success: true, message: 'Cập nhật banner thành công', data: { banner } });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/admin/banners/:id — [Admin]
// Xóa record + xóa ảnh trên Cloudinary
const deleteBanner = async (req, res, next) => {
  try {
    const banner = await Banner.findByPk(req.params.id);
    if (!banner) return res.status(404).json({ success: false, message: 'Không tìm thấy banner' });

    // Xóa ảnh trên Cloudinary trước
    await deleteCloudinaryImage(banner.image_url);
    await deleteCloudinaryImage(banner.mobile_image_url);

    await banner.destroy();
    res.json({ success: true, message: 'Xóa banner thành công' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getBanners, createBanner, updateBanner, deleteBanner };