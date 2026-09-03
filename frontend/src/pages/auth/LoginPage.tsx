import { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { Mail, Lock, Eye, EyeOff, Film, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { login, getDashboardPath } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
      toast.success('Đăng nhập thành công!');
      navigate(redirect || getDashboardPath());
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || 'Đăng nhập thất bại';
      setError(errorMsg);
      toast.error(errorMsg, { duration: 2000 });
      setTimeout(() => {
        setError(null);
      }, 2000);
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
          <h2>VieCinema</h2>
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
          <div className="auth-form-header" style={{ marginBottom: error ? 'var(--space-3)' : 'var(--space-6)' }}>
            <h1>Đăng nhập</h1>
            <p>Nhập thông tin tài khoản để truy cập hệ thống</p>
          </div>

          {error && (
            <div className="alert alert-danger" style={{
              marginBottom: 'var(--space-5)',
              padding: '12px var(--space-4)',
              background: 'var(--danger-light)',
              color: 'var(--danger)',
              border: '1px solid var(--danger)',
              borderRadius: 'var(--radius)',
              fontSize: 'var(--text-sm)',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              animation: 'fadeIn var(--transition-fast)',
            }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email</label>
              <div className="input-wrapper">
                <span className="input-icon"><Mail /></span>
                <input
                  id="login-email"
                  type="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@example.com"
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Mật khẩu</span>
                <Link to="/forgot-password" style={{ color: 'var(--accent)', fontSize: 'var(--text-xs)', fontWeight: 600 }}>
                  Quên mật khẩu?
                </Link>
              </label>
              <div className="input-wrapper" style={{ position: 'relative' }}>
                <span className="input-icon"><Lock /></span>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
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

            <button
              id="login-submit"
              type="submit"
              className="btn btn-primary btn-block btn-lg"
              disabled={loading}
              style={{ marginTop: 8 }}
            >
              {loading && <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />}
              {loading ? 'Đang xử lý...' : 'Đăng nhập'}
            </button>
          </form>

          <div className="auth-footer-text">
            Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
          </div>

          {/* Demo accounts — chỉ hiện trong development */}
          {/* <div style={{
            marginTop: 32, padding: '14px 16px',
            background: 'var(--bg-tertiary)',
            borderRadius: 'var(--radius)',
            border: '1px solid var(--border)',
          }}>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600 }}>
              Tài khoản demo
            </div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.8 }}>
              <div><span style={{ color: 'var(--role-dev)', fontWeight: 600 }}>Dev:</span> dev@cinema.vn</div>
              <div><span style={{ color: 'var(--role-investor)', fontWeight: 600 }}>Investor:</span> investor@cinema.vn</div>
              <div><span style={{ color: 'var(--role-cluster)', fontWeight: 600 }}>Manager:</span> manager1@cinema.vn</div>
              <div style={{ color: 'var(--text-muted)', marginTop: 4 }}>Mật khẩu: Dev@123456</div>
            </div>
          </div> */}
        </div>
      </div>
    </div>
  );
}
