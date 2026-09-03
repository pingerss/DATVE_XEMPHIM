const { FnbItem, FnbCategory } = require('../../models');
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
    console.warn('[Cloudinary] Lỗi xóa ảnh FnB:', e.message);
  }
};

// Helper: Lấy hoặc tạo Category ID từ tên category
const resolveCategoryId = async (categoryName) => {
  if (!categoryName) return null;
  let category = await FnbCategory.findOne({ where: { name: categoryName } });
  if (!category) {
    category = await FnbCategory.create({ name: categoryName });
  }
  return category.id;
};

// ─────────────────────────────────────────────────────────
// GET /api/fnb — Public: Danh sách món F&B
// ─────────────────────────────────────────────────────────
const getFnbItems = async (req, res, next) => {
  try {
    const { category, all } = req.query;
    const where = {};

    if (all !== 'true') {
      where.is_active = true;
    }

    if (category) {
      const categoryId = await resolveCategoryId(category);
      if (categoryId) {
        where.category_id = categoryId;
      }
    }

    const items = await FnbItem.findAll({
      where,
      include: [{ model: FnbCategory, as: 'category', attributes: ['id', 'name'] }],
      order: [['name', 'ASC']],
    });

    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/admin/fnb — [Admin/Manager]
// Nhận ảnh qua multipart/form-data
// ─────────────────────────────────────────────────────────
const createFnbItem = async (req, res, next) => {
  try {
    const { name, description, category, price } = req.body;

    const image_url = req.file?.path || null; // URL Cloudinary
    const category_id = await resolveCategoryId(category);

    const item = await FnbItem.create({
      name,
      description,
      category_id,
      price: parseFloat(price),
      image_url,
    });

    res.status(201).json({ success: true, message: 'Tạo món F&B thành công', data: { item } });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// PUT /api/admin/fnb/:id — [Admin/Manager]
// ─────────────────────────────────────────────────────────
const updateFnbItem = async (req, res, next) => {
  try {
    const item = await FnbItem.findByPk(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Không tìm thấy món' });

    const updateData = {};
    ['name', 'description', 'price'].forEach((f) => {
      if (req.body[f] !== undefined) updateData[f] = req.body[f];
    });

    if (req.body.category !== undefined) {
      updateData.category_id = await resolveCategoryId(req.body.category);
    }

    if (req.body.is_available !== undefined) {
      updateData.is_active = req.body.is_available === 'true' || req.body.is_available === true;
    }

    // Thay ảnh mới
    if (req.file) {
      await deleteCloudinaryImage(item.image_url);
      updateData.image_url = req.file.path;
    }

    await item.update(updateData);
    res.json({ success: true, message: 'Cập nhật món F&B thành công', data: { item } });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// PATCH /api/admin/fnb/:id/availability — [Admin/Manager]
// ─────────────────────────────────────────────────────────
const toggleFnbAvailability = async (req, res, next) => {
  try {
    const { is_available } = req.body;
    const item = await FnbItem.findByPk(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Không tìm thấy món F&B' });

    item.is_active = is_available === 'true' || is_available === true;
    await item.save();

    res.json({
      success: true,
      message: `Trạng thái món F&B đã được cập nhật thành ${item.is_active ? 'hoạt động' : 'ngừng hoạt động'}`,
      data: { item },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// DELETE /api/admin/fnb/:id — [Admin/Manager]
// ─────────────────────────────────────────────────────────
const deleteFnbItem = async (req, res, next) => {
  try {
    const item = await FnbItem.findByPk(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Không tìm thấy món' });

    await deleteCloudinaryImage(item.image_url);
    await item.destroy();

    res.json({ success: true, message: 'Xóa món F&B thành công' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getFnbItems, createFnbItem, updateFnbItem, toggleFnbAvailability, deleteFnbItem };
