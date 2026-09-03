const db = require('../models');
const { Op, fn, col, literal } = require('sequelize');

function buildDateFilter(period) {
  const now = new Date();
  let startDate;

  switch (period) {
    case 'week': {
      const day = now.getDay() || 7;
      startDate = new Date(now);
      startDate.setDate(now.getDate() - day + 1);
      startDate.setHours(0, 0, 0, 0);
      break;
    }
    case 'month':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    default: {
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
    }
  }
  return { [Op.gte]: startDate.toISOString().split('T')[0] };
}

async function test() {
  try {
    console.log('Testing DB connection...');
    await db.sequelize.authenticate();
    console.log('DB connection success.');

    const where = { snapshot_date: buildDateFilter('all') };
    console.log('Running totalRevenue query...');
    const totalRevenue = await db.RevenueDailySnapshot.findAll({
      where,
      attributes: [
        [fn('SUM', col('total_bookings')), 'total_bookings'],
        [fn('SUM', col('total_tickets')), 'total_tickets'],
        [fn('SUM', col('ticket_revenue')), 'ticket_revenue'],
        [fn('SUM', col('fnb_revenue')), 'fnb_revenue'],
        [fn('SUM', col('discount_total')), 'discount_total'],
        [fn('SUM', col('net_revenue')), 'net_revenue'],
      ],
    });
    console.log('totalRevenue success:', JSON.stringify(totalRevenue));

    console.log('Running dailyRevenue query...');
    const dailyRevenue = await db.RevenueDailySnapshot.findAll({
      where,
      attributes: [
        'snapshot_date',
        [fn('SUM', col('net_revenue')), 'revenue'],
        [fn('SUM', col('total_tickets')), 'tickets'],
        [fn('SUM', col('total_bookings')), 'bookings'],
      ],
      group: ['snapshot_date'],
      order: [['snapshot_date', 'ASC']],
    });
    console.log('dailyRevenue success:', dailyRevenue.length);

    console.log('Running revenueByCluster query...');
    const revenueByCluster = await db.RevenueDailySnapshot.findAll({
      where,
      attributes: [
        'cluster_id',
        [fn('SUM', col('net_revenue')), 'revenue'],
        [fn('SUM', col('total_tickets')), 'tickets'],
        [fn('SUM', col('total_bookings')), 'bookings'],
      ],
      include: [{ model: db.CinemaCluster, as: 'cluster', attributes: ['name'] }],
      group: ['cluster_id'],
      order: [[literal('revenue'), 'DESC']],
    });
    console.log('revenueByCluster success:', revenueByCluster.length);

    console.log('Running topMovies query...');
    const topMovies = await db.RevenueDailySnapshot.findAll({
      where,
      attributes: [
        'movie_id',
        [fn('SUM', col('net_revenue')), 'revenue'],
        [fn('SUM', col('total_tickets')), 'tickets'],
      ],
      include: [{ model: db.Movie, as: 'movie', attributes: ['title', 'poster_url'] }],
      group: ['movie_id'],
      order: [[literal('revenue'), 'DESC']],
      limit: 10,
    });
    console.log('topMovies success:', topMovies.length);

  } catch (err) {
    console.error('QUERY FAILED:', err);
  } finally {
    process.exit();
  }
}

test();
