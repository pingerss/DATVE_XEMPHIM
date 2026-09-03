const cron = require('node-cron');
const { Op } = require('sequelize');
const db = require('../../models');

const updateMovieStatuses = async () => {
  try {
    const today = new Date();
    // Use current time or set to start of day? If we just use current time, Op.lte today works fine for release_date
    // Since release_date is usually DATE (which means 00:00:00 in UTC), new Date() will be greater than or equal to release_date if the day has arrived.
    
    // Update coming_soon -> now_showing
    const [updatedNowShowing] = await db.Movie.update(
      { status: 'now_showing' },
      {
        where: {
          status: 'coming_soon',
          release_date: { [Op.lte]: today }
        }
      }
    );

    // Update now_showing -> ended
    const [updatedEnded] = await db.Movie.update(
      { status: 'ended' },
      {
        where: {
          status: 'now_showing',
          end_date: { [Op.lt]: today } // If end_date is in the past
        }
      }
    );

    if (updatedNowShowing > 0 || updatedEnded > 0) {
      console.log(`[Job] Cập nhật ${updatedNowShowing} phim thành 'Đang chiếu', ${updatedEnded} phim thành 'Đã kết thúc'.`);
    }
  } catch (err) {
    console.error('[Job] Lỗi cập nhật trạng thái phim:', err.message);
  }
};

// Chạy 1 lần khi khởi động server
updateMovieStatuses();

// Chạy định kỳ mỗi 1 tiếng (0 phút mỗi giờ)
cron.schedule('0 * * * *', updateMovieStatuses);
