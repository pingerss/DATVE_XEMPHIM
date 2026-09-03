import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, User, Phone, Film, Key, ArrowLeft } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  // OTP Verification flows
  const [isRegistered, setIsRegistered] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [verifying, setVerifying] = useState(false);

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    password_confirm: '',
  });

  const handleChange = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.password_confirm) {
      toast.error('Mật khẩu xác nhận không khớp');
      return;
    }
    setLoading(true);
    try {
      await api.post('/auth/register', {
        full_name: form.full_name,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });
      toast.success('Đăng ký thành công! Mã xác thực đã được gửi về email thật của bạn.');
      setIsRegistered(true);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Đăng ký thất bại');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim() || otpCode.length !== 6) {
      toast.error('Vui lòng nhập đúng mã OTP gồm 6 chữ số');
      return;
    }
    setVerifying(true);
    try {
      await api.post('/auth/otp/verify', {
        identifier: form.email,
        token: otpCode.trim(),
        purpose: 'register',
      });
      toast.success('Xác thực tài khoản thành công! Vui lòng đăng nhập.');
      navigate('/dang-nhap');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Mã xác thực không đúng hoặc đã hết hạn');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="auth-layout" style={{ position: 'relative' }}>
      <Link to="/" style={{
        position: 'absolute', top: 32, left: 32,
        display: 'flex', alignItems: 'center', gap: 8,
        color: 'rgba(255,255,255,0.7)', textDecoration: 'none',
        fontSize: 'var(--text-sm)', fontWeight: 500,
        transition: 'color 0.2s',
        zIndex: 10
      }}
      onMouseEnter={e => e.currentTarget.style.color = '#fff'}
      onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.7)'}
      >
        <ArrowLeft size={16} />
        Trang chủ
      </Link>
      {/* Left — Visual */}
      <div className="auth-visual">
        <div className="auth-visual-content">
          <Film size={56} color="var(--accent)" style={{ marginBottom: 24 }} />
          <h2>Chào mừng đến VieCinema</h2>
          <p>
            Đăng ký tài khoản để đặt vé nhanh chóng,<br />
            tích điểm thành viên và nhận ưu đãi đặc biệt
          </p>
        </div>
      </div>

      {/* Right — Form */}
      <div className="auth-form-side">
        <div className="auth-form-container">
          {!isRegistered ? (
            <>
              <div className="auth-form-header">
                <h1>Đăng ký tài khoản</h1>
                <p>Điền thông tin bên dưới để tạo tài khoản mới</p>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Họ và tên</label>
                  <div className="input-wrapper">
                    <span className="input-icon"><User /></span>
                    <input
                      type="text"
                      className="form-input"
                      value={form.full_name}
                      onChange={(e) => handleChange('full_name', e.target.value)}
                      placeholder="Nguyễn Văn A"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Email (Nhập email thật để nhận OTP)</label>
                  <div className="input-wrapper">
                    <span className="input-icon"><Mail /></span>
                    <input
                      type="email"
                      className="form-input"
                      value={form.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      placeholder="email@example.com"
                      required
                      autoComplete="email"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Số điện thoại</label>
                  <div className="input-wrapper">
                    <span className="input-icon"><Phone /></span>
                    <input
                      type="tel"
                      className="form-input"
                      value={form.phone}
                      onChange={(e) => handleChange('phone', e.target.value)}
                      placeholder="0901234567"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Mật khẩu</label>
                  <div className="input-wrapper" style={{ position: 'relative' }}>
                    <span className="input-icon"><Lock /></span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="form-input"
                      value={form.password}
                      onChange={(e) => handleChange('password', e.target.value)}
                      placeholder="Tối thiểu 8 ký tự"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      style={{ paddingRight: 44 }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                        background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer',
                        padding: 4, display: 'flex',
                      }}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Xác nhận mật khẩu</label>
                  <div className="input-wrapper">
                    <span className="input-icon"><Lock /></span>
                    <input
                      type="password"
                      className="form-input"
                      value={form.password_confirm}
                      onChange={(e) => handleChange('password_confirm', e.target.value)}
                      placeholder="Nhập lại mật khẩu"
                      required
                      autoComplete="new-password"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-block btn-lg"
                  disabled={loading}
                  style={{ marginTop: 8 }}
                >
                  {loading && <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />}
                  {loading ? 'Đang xử lý...' : 'Tạo tài khoản'}
                </button>
              </form>

              <div className="auth-footer-text">
                Đã có tài khoản? <Link to="/dang-nhap">Đăng nhập</Link>
              </div>
            </>
          ) : (
            <>
              <div className="auth-form-header">
                <h1>Xác thực Email</h1>
                <p>Mã OTP đã được gửi về địa chỉ: <strong>{form.email}</strong>. Vui lòng nhập mã để kích hoạt tài khoản.</p>
              </div>

              <form onSubmit={handleVerifyOtp}>
                <div className="form-group">
                  <label className="form-label">Nhập mã OTP (6 chữ số)</label>
                  <div className="input-wrapper">
                    <span className="input-icon"><Key /></span>
                    <input
                      type="text"
                      className="form-input"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="VD: 123456"
                      required
                      maxLength={6}
                      pattern="\d{6}"
                      style={{
                        textAlign: 'center',
                        fontSize: 'var(--text-xl)',
                        letterSpacing: '8px',
                        fontWeight: 700
                      }}
                      autoFocus
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-block btn-lg"
                  disabled={verifying}
                  style={{ marginTop: 8 }}
                >
                  {verifying && <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />}
                  {verifying ? 'Đang xác thực...' : 'Xác nhận kích hoạt'}
                </button>
              </form>

              <div className="auth-footer-text" style={{ marginTop: 'var(--space-4)' }}>
                Nhầm email? <button className="btn btn-link" style={{ padding: 0, fontSize: 'inherit' }} onClick={() => setIsRegistered(false)}>Đăng ký lại</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
