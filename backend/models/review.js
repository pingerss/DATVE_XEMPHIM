'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class Review extends Model {
        static associate(models) {
            Review.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
            Review.belongsTo(models.Movie, { foreignKey: 'movie_id', as: 'movie' });
        }
    }

    Review.init({
        id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
        user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
        movie_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
        booking_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
        rating: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false },
        comment: { type: DataTypes.TEXT, allowNull: true },
        is_spoiler: { type: DataTypes.BOOLEAN, defaultValue: false },
        is_approved: { type: DataTypes.BOOLEAN, defaultValue: false },
        helpful_count: { type: DataTypes.INTEGER, defaultValue: 0 },
    }, {
        sequelize,
        modelName: 'Review',
        tableName: 'reviews',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false,
    });

    return Review;
};