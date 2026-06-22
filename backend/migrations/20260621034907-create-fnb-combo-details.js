'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('fnb_combo_details', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      combo_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'fnb_items', key: 'id' },
        onDelete: 'CASCADE',
        comment: 'ID của item cha có is_combo = true',
      },
      item_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'fnb_items', key: 'id' },
        comment: 'ID của món đơn trong combo',
      },
      quantity: {
        type: Sequelize.INTEGER,
        defaultValue: 1,
        comment: 'Số lượng của món này trong combo',
      },
    });

    await queryInterface.addIndex('fnb_combo_details', ['combo_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('fnb_combo_details');
  }
};