'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // ─── 1. Tạo bảng cinemas ────────────────────────────────────────────
    await queryInterface.createTable('cinemas', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
      cluster_id: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: false,
        references: { model: 'cinema_clusters', key: 'id' },
        onDelete: 'CASCADE',
      },
      name: { type: Sequelize.STRING(150), allowNull: false },
      slug: { type: Sequelize.STRING(200), unique: true, allowNull: false },
      address: { type: Sequelize.TEXT, allowNull: false },
      district: { type: Sequelize.STRING(100), allowNull: false },
      city: { type: Sequelize.STRING(100), allowNull: false },
      hotline: { type: Sequelize.STRING(20), allowNull: true },
      image_url: { type: Sequelize.STRING(500), allowNull: true },
      total_screens: { type: Sequelize.INTEGER, defaultValue: 0 },
      is_active: { type: Sequelize.BOOLEAN, defaultValue: true },
      created_at: {
        type: Sequelize.DATE, allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE, allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('cinemas', ['cluster_id']);
    await queryInterface.addIndex('cinemas', ['slug'], { unique: true });

    // ─── 2. Tạo cinema mặc định cho mỗi cluster hiện có ─────────────────
    const clusters = await queryInterface.sequelize.query(
      'SELECT id, name, slug, address, district, city, hotline FROM cinema_clusters WHERE is_active = 1',
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );

    const clusterToCinema = {};
    for (const cluster of clusters) {
      const cinemaSlug = `${cluster.slug}-main`;
      await queryInterface.sequelize.query(
        `INSERT INTO cinemas (cluster_id, name, slug, address, district, city, hotline, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, NOW(), NOW())`,
        { replacements: [cluster.id, cluster.name, cinemaSlug, cluster.address || '', cluster.district || '', cluster.city || '', cluster.hotline || null] }
      );
      const [rows] = await queryInterface.sequelize.query(
        'SELECT id FROM cinemas WHERE cluster_id = ? ORDER BY id DESC LIMIT 1',
        { replacements: [cluster.id], type: queryInterface.sequelize.QueryTypes.SELECT }
      );
      clusterToCinema[cluster.id] = rows.id;
    }

    // ─── 3. Thêm cinema_id vào rooms (nullable trước) ───────────────────
    await queryInterface.addColumn('rooms', 'cinema_id', {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: true,
      after: 'id',
      references: { model: 'cinemas', key: 'id' },
    });

    // ─── 4. Migrate rooms: gán cinema_id dựa theo cluster_id ─────────────
    for (const [clusterId, cinemaId] of Object.entries(clusterToCinema)) {
      await queryInterface.sequelize.query(
        'UPDATE rooms SET cinema_id = ? WHERE cluster_id = ?',
        { replacements: [cinemaId, parseInt(clusterId)] }
      );
    }

    // ─── 5. Make cinema_id NOT NULL trên rooms ───────────────────────────
    await queryInterface.changeColumn('rooms', 'cinema_id', {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: false,
      references: { model: 'cinemas', key: 'id' },
    });

    // ─── 6. Xóa cluster_id khỏi rooms ───────────────────────────────────
    await queryInterface.removeColumn('rooms', 'cluster_id');

    // ─── 7. Cập nhật staff_assignments: cluster_id → cinema_id ──────────
    await queryInterface.addColumn('staff_assignments', 'cinema_id', {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: true,
      after: 'user_id',
    });

    // Migrate staff_assignments: cluster_id → cinema_id qua bảng cinemas
    for (const [clusterId, cinemaId] of Object.entries(clusterToCinema)) {
      await queryInterface.sequelize.query(
        'UPDATE staff_assignments SET cinema_id = ? WHERE cluster_id = ?',
        { replacements: [cinemaId, parseInt(clusterId)] }
      );
    }

    // Xóa cluster_id khỏi staff_assignments
    await queryInterface.removeColumn('staff_assignments', 'cluster_id');

    // ─── 8. Cập nhật cinema_manager_assignments: cluster_id → cinema_id ──
    await queryInterface.addColumn('cinema_manager_assignments', 'cinema_id', {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: true,
      after: 'user_id',
    });

    for (const [clusterId, cinemaId] of Object.entries(clusterToCinema)) {
      await queryInterface.sequelize.query(
        'UPDATE cinema_manager_assignments SET cinema_id = ? WHERE cluster_id = ?',
        { replacements: [cinemaId, parseInt(clusterId)] }
      );
    }

    await queryInterface.removeColumn('cinema_manager_assignments', 'cluster_id');

    // ─── 9. Thêm cinema_id vào revenue_daily_snapshots ──────────────────
    await queryInterface.addColumn('revenue_daily_snapshots', 'cinema_id', {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: true,
      after: 'cluster_id',
    });
  },

  async down(queryInterface, Sequelize) {
    // Revert revenue_daily_snapshots
    await queryInterface.removeColumn('revenue_daily_snapshots', 'cinema_id');

    // Revert cinema_manager_assignments
    await queryInterface.addColumn('cinema_manager_assignments', 'cluster_id', {
      type: Sequelize.INTEGER.UNSIGNED, allowNull: true,
    });
    await queryInterface.removeColumn('cinema_manager_assignments', 'cinema_id');

    // Revert staff_assignments
    await queryInterface.addColumn('staff_assignments', 'cluster_id', {
      type: Sequelize.INTEGER.UNSIGNED, allowNull: true,
    });
    await queryInterface.removeColumn('staff_assignments', 'cinema_id');

    // Revert rooms
    await queryInterface.addColumn('rooms', 'cluster_id', {
      type: Sequelize.INTEGER.UNSIGNED, allowNull: true,
    });
    await queryInterface.removeColumn('rooms', 'cinema_id');

    // Drop cinemas
    await queryInterface.dropTable('cinemas');
  },
};
