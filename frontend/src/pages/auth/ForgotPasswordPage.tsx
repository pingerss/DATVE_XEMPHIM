import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, Film, KeyRound, ArrowLeft, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

type Step = 'request' | 'reset' | 'success';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>('request');
  const [email, setEmail] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.post('/auth/forgot-password', { email });
      toast.success('Mã xác thực đã được gửi đến email của bạn!');
      setStep('reset');
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại';
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('Mật khẩu xác nhận không trùng khớp!');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Mật khẩu mới phải có ít nhất 6 ký tự!');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await api.post('/auth/reset-password', {
        email,
        otp_token: otpToken.trim(),
        new_password: newPassword,
      });
      toast.success('Đặt lại mật khẩu thành công!');
      setStep('success');
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'Đặt lại mật khẩu thất bại';
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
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
          <h2>CineMax</h2>
          <p>Hệ thống quản lý rạp chiếu phim<br />hiện đại & chuyên nghiệp</p>
          <div style={{
            display: 'flex', gap: 24, justifyContent: 'center',
            marginTop: 48, color: 'var(--text-muted)', fontSize: 'var(--text-sm)',
          }}>
            <div>
              <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--text-primary)' }}>50+</div>
              <div>Cụm rạp</div>
            </div>
            <div>
              <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--text-primary)' }}>200+</div>
              <div>Phim</div>
            </div>
            <div>
              <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--text-primary)' }}>10K+</div>
              <div>Vé/ngày</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right — Form */}
      <div className="auth-form-side">
        <div className="auth-form-container">
          
          {step === 'request' && (
            <>
              <div className="auth-form-header" style={{ marginBottom: 'var(--space-6)' }}>
                <h1>Quên mật khẩu?</h1>
                <p>Nhập email tài khoản của bạn để nhận mã xác thực OTP đặt lại mật khẩu</p>
              </div>

              {error && (
                <div className="alert alert-danger" style={{ marginBottom: 'var(--space-5)', padding: '12px var(--space-4)', background: 'var(--danger-light)', color: 'var(--danger)', border: '1px solid var(--danger)', borderRadius: 'var(--radius)', fontSize: 'var(--text-sm)' }}>
                  {error}
                </div>
              )}

              <form onSubmit={handleRequestOtp}>
                <div className="form-group">
                  <label className="form-label">Email tài khoản</label>
                  <div className="input-wrapper">
                    <span className="input-icon"><Mail /></span>
                    <input
                      type="email"
                      className="form-input"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="email@example.com"
                      required
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading} style={{ marginTop: 8 }}>
                  {loading && <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />}
                  {loading ? 'Đang gửi...' : 'Gửi mã xác thực OTP'}
                </button>
              </form>

              <div className="auth-footer-text" style={{ marginTop: 24 }}>
                <Link to="/dang-nhap" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--text-muted)' }}>
                  <ArrowLeft size={16} /> Quay lại Đăng nhập
                </Link>
              </div>
            </>
          )}

          {step === 'reset' && (
            <>
              <div className="auth-form-header" style={{ marginBottom: 'var(--space-6)' }}>
                <h1>Đặt lại mật khẩu</h1>
                <p>Mã OTP đã được gửi đến <strong>{email}</strong>. Nhập mã OTP và mật khẩu mới bên dưới.</p>
              </div>

              {error && (
                <div className="alert alert-danger" style={{ marginBottom: 'var(--space-5)', padding: '12px var(--space-4)', background: 'var(--danger-light)', color: 'var(--danger)', border: '1px solid var(--danger)', borderRadius: 'var(--radius)', fontSize: 'var(--text-sm)' }}>
                  {error}
                </div>
              )}

              <form onSubmit={handleResetPassword}>
                <div className="form-group">
                  <label className="form-label">Mã xác thực OTP</label>
                  <div className="input-wrapper">
                    <span className="input-icon"><KeyRound /></span>
                    <input
                      type="text"
                      className="form-input"
                      value={otpToken}
                      onChange={(e) => setOtpToken(e.target.value)}
                      placeholder="Nhập 6 ký tự số OTP"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Mật khẩu mới</label>
                  <div className="input-wrapper" style={{ position: 'relative' }}>
                    <span className="input-icon"><Lock /></span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="form-input"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Mật khẩu tối thiểu 6 ký tự"
                      required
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
                  <label className="form-label">Xác nhận mật khẩu mới</label>
                  <div className="input-wrapper">
                    <span className="input-icon"><Lock /></span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="form-input"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Nhập lại mật khẩu mới"
                      required
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading} style={{ marginTop: 8 }}>
                  {loading && <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />}
                  {loading ? 'Đang đặt lại...' : 'Xác nhận thay đổi'}
                </button>
              </form>

              <button
                type="button"
                className="btn btn-ghost btn-block"
                style={{ marginTop: 12, color: 'var(--text-muted)' }}
                onClick={() => setStep('request')}
              >
                Gửi lại mã OTP
              </button>
            </>
          )}

          {step === 'success' && (
            <div style={{ textAlign: 'center', padding: 'var(--space-6) 0' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 64, height: 64, borderRadius: '50%', background: 'var(--success-light)', color: 'var(--success)', marginBottom: 24 }}>
                <CheckCircle2 size={36} />
              </div>
              <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 'var(--text-2xl)', fontWeight: 800, marginBottom: 12 }}>Đặt lại thành công!</h1>
              <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>Mật khẩu của bạn đã được thay đổi. Bạn có thể sử dụng mật khẩu mới để đăng nhập ngay bây giờ.</p>
              
              <Link to="/dang-nhap" className="btn btn-primary btn-block btn-lg">
                Đăng nhập ngay
              </Link>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
