/**
 * Tạo options phân trang cho Sequelize
 * @param {object} query - req.query
 * @returns {{ limit, offset, page }}
 */
const getPagination = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit) || 12));
  const offset = (page - 1) * limit;
  return { limit, offset, page };
};

/**
 * Format kết quả phân trang trả về client
 */
const getPaginatedResponse = (data, count, { page, limit }) => {
  const totalPages = Math.ceil(count / limit);
  return {
    items: data,
    pagination: {
      total: count,
      page,
      limit,
      total_pages: totalPages,
      has_next: page < totalPages,
      has_prev: page > 1,
    },
  };
};

module.exports = { getPagination, getPaginatedResponse };