'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('members', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        unique: true,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
      },
      points: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        comment: '1 điểm = 1.000 VNĐ chi tiêu',
      },
      tier: {
        type: Sequelize.ENUM('silver', 'gold', 'platinum'),
        defaultValue: 'silver',
        comment: 'Silver: <5tr | Gold: 5-15tr | Platinum: >15tr/năm',
      },
      total_spent: {
        type: Sequelize.DECIMAL(15, 0),
        defaultValue: 0,
        comment: 'Tổng chi tiêu từ trước đến nay (VNĐ)',
      },
      current_year_spent: {
        type: Sequelize.DECIMAL(15, 0),
        defaultValue: 0,
        comment: 'Chi tiêu trong năm hiện tại để tính tier',
      },
      tier_updated_at: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      tier_expires_at: {
        type: Sequelize.DATEONLY,
        allowNull: true,
        comment: 'Tier hết hạn cuối năm, sau đó reset nếu không đủ chi tiêu',
      },
    });

    await queryInterface.addIndex('members', ['user_id']);
    await queryInterface.addIndex('members', ['tier']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('members');
  }
};