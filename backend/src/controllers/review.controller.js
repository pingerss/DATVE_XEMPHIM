const db = require('../../models');

// POST /api/movies/:id/reviews
exports.createReview = async (req, res) => {
  try {
    const movieId = req.params.id;
    const userId = req.user.id;
    const { rating, comment, booking_id, is_spoiler = false } = req.body;

    const ratingVal = parseInt(rating);
    if (isNaN(ratingVal) || ratingVal < 1 || ratingVal > 5) {
      return res.status(400).json({ success: false, message: 'Đánh giá phải từ 1 đến 5 sao' });
    }

    // Kiểm tra phim tồn tại
    const movie = await db.Movie.findByPk(movieId);
    if (!movie) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phim' });
    }

    // Kiểm tra xem đã đánh giá chưa
    const existingReview = await db.Review.findOne({
      where: { user_id: userId, movie_id: movieId },
    });
    if (existingReview) {
      return res.status(400).json({ success: false, message: 'Bạn đã đánh giá bộ phim này rồi' });
    }

    const t = await db.sequelize.transaction();
    let newReview;
    try {
      // Tạo review
      newReview = await db.Review.create({
        user_id: userId,
        movie_id: movieId,
        booking_id: booking_id || null,
        rating: ratingVal,
        comment: comment || '',
        is_spoiler: !!is_spoiler,
        is_approved: true, // Auto-approve để kiểm thử dễ dàng hơn ở DEV
        helpful_count: 0,
      }, { transaction: t });

      // Lấy toàn bộ review đã được duyệt để tính toán lại điểm số
      const reviews = await db.Review.findAll({
        where: { movie_id: movieId, is_approved: true },
        transaction: t,
      });

      // Thêm review mới vào danh sách tính toán (do transaction chưa commit)
      const allReviews = [...reviews, newReview];
      const reviewCount = allReviews.length;
      const sumRating = allReviews.reduce((sum, r) => sum + r.rating, 0);
      const avgRating = (sumRating / reviewCount).toFixed(2);

      // Cập nhật thông tin phim
      await db.Movie.update({
        avg_rating: avgRating,
        review_count: reviewCount,
      }, {
        where: { id: movieId },
        transaction: t,
      });

      await t.commit();
    } catch (err) {
      await t.rollback();
      throw err;
    }

    // Lấy thông tin user để trả về kèm review
    const reviewWithUser = await db.Review.findByPk(newReview.id, {
      include: [{
        model: db.User,
        as: 'user',
        attributes: ['id', 'full_name', 'avatar_url'],
      }],
    });

    return res.status(201).json({
      success: true,
      message: 'Gửi đánh giá thành công',
      data: reviewWithUser,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
