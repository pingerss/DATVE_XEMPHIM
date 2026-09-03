'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('promotion_cinemas', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true
      },
      promotion_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: {
          model: 'promotions',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      cinema_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: {
          model: 'cinemas',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW
      }
    });
    
    // Add unique constraint to prevent duplicate links
    await queryInterface.addConstraint('promotion_cinemas', {
      fields: ['promotion_id', 'cinema_id'],
      type: 'unique',
      name: 'unique_promotion_cinema'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('promotion_cinemas');
  }
};
