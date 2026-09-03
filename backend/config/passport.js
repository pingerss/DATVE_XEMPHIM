const passport = require('passport');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const { User, Member } = require('../models');
const { sequelize } = require('../models');

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: `${process.env.SERVER_URL || 'http://localhost:5000'}/api/auth/google/callback`,
    },
    async (accessToken, refreshToken, profile, done) => {
      const t = await sequelize.transaction();
      try {
        const email = profile.emails?.[0]?.value;
        const avatar = profile.photos?.[0]?.value;

        // Tìm user đã tồn tại
        let user = await User.findOne({
          where: { oauth_provider: 'google', oauth_id: profile.id },
          transaction: t,
        });

        if (!user && email) {
          // Kiểm tra email đã đăng ký local chưa
          user = await User.findOne({ where: { email }, transaction: t });

          if (user) {
            // Liên kết Google OAuth vào account local
            await user.update(
              { oauth_provider: 'google', oauth_id: profile.id, is_verified: true, avatar_url: avatar },
              { transaction: t }
            );
          }
        }

        if (!user) {
          // Tạo user mới từ Google
          user = await User.create(
            {
              email,
              full_name: profile.displayName,
              avatar_url: avatar,
              oauth_provider: 'google',
              oauth_id: profile.id,
              role: 'customer',
              is_active: true,
              is_verified: true,
            },
            { transaction: t }
          );
        }

        await t.commit();
        return done(null, user);
      } catch (error) {
        await t.rollback();
        return done(error, null);
      }
    }
  )
);

module.exports = passport;