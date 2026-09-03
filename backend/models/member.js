'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Member extends Model {
    // Tính toán tier dựa vào chi tiêu trong năm
    calculateTier() {
      const spent = parseFloat(this.current_year_spent);
      if (spent >= 15_000_000) return 'platinum';
      if (spent >= 5_000_000) return 'gold';
      return 'silver';
    }

    static associate(models) {
      Member.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
    }
  }

  Member.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
    points: { type: DataTypes.INTEGER, defaultValue: 0 },
    tier: {
      type: DataTypes.ENUM('silver', 'gold', 'platinum'),
      defaultValue: 'silver',
    },
    total_spent: { type: DataTypes.DECIMAL(15, 0), defaultValue: 0 },
    current_year_spent: { type: DataTypes.DECIMAL(15, 0), defaultValue: 0 },
    tier_updated_at: { type: DataTypes.DATEONLY, allowNull: true },
    tier_expires_at: { type: DataTypes.DATEONLY, allowNull: true },
  }, {
    sequelize,
    modelName: 'Member',
    tableName: 'members',
    timestamps: false,
  });

  return Member;
};