const { User, RefreshToken, Member, ClusterManagerAssignment, CinemaCluster, CinemaManagerAssignment, Cinema, StaffAssignment } = require('../../models');
const jwtService = require('../services/jwt.service');
const otpService = require('../services/otp.service');
const mailerService = require('../services/mailer.service');
const { Op } = require('sequelize');

// ─────────────────────────────────────────────────────────
// Helper: Tạo cặp access + refresh token và lưu vào DB
// ─────────────────────────────────────────────────────────
const issueTokenPair = async (user, req) => {
    const accessToken = jwtService.generateAccessToken({
        id: user.id,
        email: user.email,
        role: user.role,
    });

    const { token: refreshToken, tokenHash } = jwtService.generateRefreshToken();

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    await RefreshToken.create({
        user_id: user.id,
        token_hash: tokenHash,
        device_info: req.headers['user-agent'] || null,
        ip_address: req.ip || null, 
        expires_at: expiresAt,
    });

    return { accessToken, refreshToken };
};

// ─────────────────────────────────────────────────────────
// POST /api/auth/register
// ─────────────────────────────────────────────────────────
const register = async (req, res, next) => {
    try {
        const { email, phone, full_name, password } = req.body;

        // Kiểm tra email/phone đã tồn tại chưa
        const existingUser = await User.findOne({
            where: {
                [Op.or]: [
                    ...(email ? [{ email }] : []),
                    ...(phone ? [{ phone }] : []),
                ],
            },
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: existingUser.email === email
                    ? 'Email này đã được sử dụng'
                    : 'Số điện thoại này đã được sử dụng',
            });
        }

        // Tạo user mới (password sẽ được hash bởi hook trong model)
        const user = await User.create({
            email,
            phone,
            full_name,
            password_hash: password,
            role: 'customer',
            is_verified: false,
        });

        // Gửi OTP xác thực email
        if (email) {
            const otp = await otpService.createOtp({
                identifier: email,
                purpose: 'register',
                channel: 'email',
            });

            console.log(`\n==================================================`);
            console.log(`[OTP DEBUG] Đăng ký tài khoản cho: ${email}`);
            console.log(`[OTP DEBUG] MÃ OTP CỦA BẠN LÀ: ${otp.token}`);
            console.log(`==================================================\n`);

            try {
                await mailerService.sendOtpEmail({
                    to: email,
                    otp: otp.token,
                    purpose: 'register',
                });
            } catch (mailError) {
                console.warn('[Mailer Error] Không thể gửi email thực tế:', mailError.message);
                console.warn('[Mailer Warning] Vui lòng sử dụng mã OTP trên console này để test.');
            }
        }

        res.status(201).json({
            success: true,
            message: 'Đăng ký thành công! Vui lòng kiểm tra email để xác thực tài khoản.',
            data: {
                user_id: user.id,
                email: user.email,
                requires_otp: !!email,
            },
        });
    } catch (error) {
        next(error);
    }
};

// ─────────────────────────────────────────────────────────
// POST /api/auth/login
// ─────────────────────────────────────────────────────────
const login = async (req, res, next) => {
    try {
        const { email, phone, password } = req.body;

        // Tìm user bằng email hoặc phone
        const user = await User.findOne({
            where: email ? { email } : { phone },
            include: [
                { model: Member, as: 'member' },
                {
                    model: ClusterManagerAssignment,
                    as: 'clusterAssignments',
                    include: [{ model: CinemaCluster, as: 'cluster' }]
                },
                {
                    model: CinemaManagerAssignment,
                    as: 'cinemaManagerAssignments',
                    include: [{ model: Cinema, as: 'cinema' }]
                },
                {
                    model: StaffAssignment,
                    as: 'staffAssignments',
                    include: [{ model: Cinema, as: 'cinema' }]
                }
            ]
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Email/số điện thoại hoặc mật khẩu không đúng',
            });
        }

        if (!user.is_active) {
            return res.status(401).json({
                success: false,
                message: 'Tài khoản đã bị vô hiệu hóa. Vui lòng liên hệ hỗ trợ.',
            });
        }

        if (user.oauth_provider !== 'local') {
            return res.status(401).json({
                success: false,
                message: `Tài khoản này đăng nhập bằng ${user.oauth_provider}. Vui lòng dùng phương thức đó.`,
            });
        }

        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Email/số điện thoại hoặc mật khẩu không đúng',
            });
        }

        if (!user.is_verified) {
            return res.status(400).json({
                success: false,
                message: 'Tài khoản chưa được xác thực. Vui lòng xác thực email để kích hoạt tài khoản.',
                requires_verification: true,
                email: user.email
            });
        }

        const { accessToken, refreshToken } = await issueTokenPair(user, req);

        res.json({
            success: true,
            message: 'Đăng nhập thành công',
            data: {
                user: user.toPublicJSON(),
                access_token: accessToken,
                refresh_token: refreshToken,
                token_type: 'Bearer',
            },
        });
    } catch (error) {
        next(error);
    }
};

// ─────────────────────────────────────────────────────────
// POST /api/auth/logout
// ─────────────────────────────────────────────────────────
const logout = async (req, res, next) => {
    try {
        const { refresh_token } = req.body;

        if (refresh_token) {
            const tokenHash = jwtService.hashToken(refresh_token);
            await RefreshToken.update(
                { revoked_at: new Date() },
                { where: { token_hash: tokenHash, user_id: req.user.id } }
            );
        }

        res.json({ success: true, message: 'Đăng xuất thành công' });
    } catch (error) {
        next(error);
    }
};

// ─────────────────────────────────────────────────────────
// POST /api/auth/refresh
// ─────────────────────────────────────────────────────────
const refreshToken = async (req, res, next) => {
    try {
        const { refresh_token } = req.body;

        if (!refresh_token) {
            return res.status(401).json({
                success: false,
                message: 'Thiếu refresh token',
            });
        }

        const tokenHash = jwtService.hashToken(refresh_token);
        const storedToken = await RefreshToken.findOne({
            where: { token_hash: tokenHash },
            include: [{ model: User, as: 'user' }],
        });

        if (!storedToken || !storedToken.isValid()) {
            return res.status(401).json({
                success: false,
                message: 'Refresh token không hợp lệ hoặc đã hết hạn',
            });
        }

        if (!storedToken.user.is_active) {
            return res.status(401).json({
                success: false,
                message: 'Tài khoản đã bị vô hiệu hóa',
            });
        }

        // Revoke token cũ (Token Rotation)
        await storedToken.update({ revoked_at: new Date() });

        // Tạo cặp token mới
        const { accessToken, refreshToken: newRefreshToken } = await issueTokenPair(
            storedToken.user,
            req
        );

        res.json({
            success: true,
            data: {
                access_token: accessToken,
                refresh_token: newRefreshToken,
                token_type: 'Bearer',
            },
        });
    } catch (error) {
        next(error);
    }
};

// ─────────────────────────────────────────────────────────
// POST /api/auth/otp/send
// ─────────────────────────────────────────────────────────
const sendOtp = async (req, res, next) => {
    try {
        const { identifier, purpose, channel = 'email' } = req.body;

        // Kiểm tra email tồn tại nếu purpose = forgot_password
        if (purpose === 'forgot_password') {
            const user = await User.findOne({
                where: channel === 'email' ? { email: identifier } : { phone: identifier },
            });
            if (!user) {
                // Không tiết lộ email có tồn tại hay không (bảo mật)
                return res.json({
                    success: true,
                    message: 'Nếu email/số điện thoại tồn tại, bạn sẽ nhận được mã OTP.',
                });
            }
        }

        const otp = await otpService.createOtp({ identifier, purpose, channel });

        if (channel === 'email') {
            await mailerService.sendOtpEmail({ to: identifier, otp: otp.token, purpose });
        }
        // Nếu channel === 'sms': gọi SMS API (tích hợp sau)

        res.json({
            success: true,
            message: `Mã OTP đã được gửi đến ${channel === 'email' ? 'email' : 'số điện thoại'} của bạn`,
            // Chỉ trả về OTP trong dev mode
            ...(process.env.NODE_ENV === 'development' && { debug_otp: otp.token }),
        });
    } catch (error) {
        next(error);
    }
};

// ─────────────────────────────────────────────────────────
// POST /api/auth/otp/verify
// ─────────────────────────────────────────────────────────
const verifyOtp = async (req, res, next) => {
    try {
        const { identifier, token, purpose } = req.body;

        const result = await otpService.verifyOtp({ identifier, token, purpose });

        if (!result.success) {
            return res.status(400).json({ success: false, message: result.message });
        }

        // Nếu xác thực đăng ký → đánh dấu user đã verify
        if (purpose === 'register' || purpose === 'verify_email') {
            await User.update(
                { is_verified: true },
                { where: { email: identifier } }
            );
        }

        res.json({
            success: true,
            message: 'Xác thực OTP thành công',
        });
    } catch (error) {
        next(error);
    }
};

// ─────────────────────────────────────────────────────────
// POST /api/auth/forgot-password
// ─────────────────────────────────────────────────────────
const forgotPassword = async (req, res, next) => {
    try {
        const { email } = req.body;

        const user = await User.findOne({ where: { email } });

        if (user && user.oauth_provider === 'local') {
            const otp = await otpService.createOtp({
                identifier: email,
                purpose: 'forgot_password',
                channel: 'email',
            });

            console.log(`\n==================================================`);
            console.log(`[OTP DEBUG] Yêu cầu đặt lại mật khẩu cho: ${email}`);
            console.log(`[OTP DEBUG] MÃ OTP CỦA BẠN LÀ: ${otp.token}`);
            console.log(`==================================================\n`);

            try {
                await mailerService.sendOtpEmail({
                    to: email,
                    otp: otp.token,
                    purpose: 'forgot_password',
                });
            } catch (mailError) {
                console.warn('[Mailer Error] Không thể gửi email thực tế:', mailError.message);
                console.warn('[Mailer Warning] Vui lòng sử dụng mã OTP trên console này để test.');
            }
        }

        // Luôn trả về thành công để không tiết lộ email tồn tại hay không
        res.json({
            success: true,
            message: 'Nếu email tồn tại trong hệ thống, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu.',
        });
    } catch (error) {
        next(error);
    }
};

// ─────────────────────────────────────────────────────────
// POST /api/auth/reset-password
// ─────────────────────────────────────────────────────────
const resetPassword = async (req, res, next) => {
    try {
        const { email, otp_token, new_password } = req.body;

        // Xác thực OTP
        const result = await otpService.verifyOtp({
            identifier: email,
            token: otp_token,
            purpose: 'forgot_password',
        });

        if (!result.success) {
            return res.status(400).json({ success: false, message: result.message });
        }

        // Cập nhật mật khẩu mới (hook model sẽ tự hash)
        await User.update(
            { password_hash: new_password },
            { where: { email }, individualHooks: true }
        );

        // Thu hồi tất cả refresh tokens để buộc đăng nhập lại
        await RefreshToken.update(
            { revoked_at: new Date() },
            {
                where: {
                    user_id: (await User.findOne({ where: { email } })).id,
                    revoked_at: null,
                },
            }
        );

        res.json({
            success: true,
            message: 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.',
        });
    } catch (error) {
        next(error);
    }
};

// ─────────────────────────────────────────────────────────
// GET /api/auth/me
// ─────────────────────────────────────────────────────────
const getMe = async (req, res) => {
    const user = await User.findByPk(req.user.id, {
        attributes: { exclude: ['password_hash'] },
        include: [
            { model: Member, as: 'member' },
            {
                model: ClusterManagerAssignment,
                as: 'clusterAssignments',
                include: [{ model: CinemaCluster, as: 'cluster' }]
            },
            {
                model: CinemaManagerAssignment,
                as: 'cinemaManagerAssignments',
                include: [{ model: Cinema, as: 'cinema' }]
            },
            {
                model: StaffAssignment,
                as: 'staffAssignments',
                include: [{ model: Cinema, as: 'cinema' }]
            }
        ],
    });

    res.json({
        success: true,
        data: { user },
    });
};


// Thêm vào auth.controller.js

const passport = require('../../config/passport');

// GET /api/auth/google → Redirect đến trang đăng nhập Google
const googleLogin = passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: false,
});

// GET /api/auth/google/callback → Nhận thông tin từ Google
const googleCallback = async (req, res, next) => {
    passport.authenticate('google', { session: false }, async (err, user) => {
        if (err || !user) {
            return res.redirect(
                `${process.env.CLIENT_URL}/login?error=google_auth_failed`
            );
        }

        try {
            const { accessToken, refreshToken } = await issueTokenPair(user, req);

            // Redirect về FE kèm token trong URL (FE sẽ lưu vào localStorage)
            res.redirect(
                `${process.env.CLIENT_URL}/auth/callback?` +
                `access_token=${accessToken}&refresh_token=${refreshToken}`
            );
        } catch (error) {
            next(error);
        }
    })(req, res, next);
};

// Nhớ export thêm: googleLogin, googleCallback

module.exports = {
    register,
    login,
    logout,
    refreshToken,
    sendOtp,
    verifyOtp,
    forgotPassword,
    resetPassword,
    getMe,
    googleLogin, googleCallback,
};


