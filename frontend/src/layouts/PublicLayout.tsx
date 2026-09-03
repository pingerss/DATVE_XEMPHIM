import { Outlet, NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { Clapperboard, LogOut, User, History, ChevronDown, MapPin } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import api from '../services/api';

export default function PublicLayout() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [city, setCity] = useState(() => localStorage.getItem('selectedCity') || 'TP. Hồ Chí Minh');
  const [availableCities, setAvailableCities] = useState<string[]>([]);

  useEffect(() => {
    api.get('/cinemas')
      .then((res: any) => {
        const clusterList = res.data.data?.clusters || [];
        const cityList = Array.from(
          new Set(clusterList.map((c: any) => (c.city || '').trim()).filter(Boolean))
        ) as string[];

        if (cityList.length > 0) {
          setAvailableCities(cityList);
          const saved = localStorage.getItem('selectedCity');
          if (!saved || !cityList.includes(saved)) {
            const defaultCity = cityList.includes('TP. Hồ Chí Minh')
              ? 'TP. Hồ Chí Minh'
              : (cityList.includes('Hà Nội') ? 'Hà Nội' : cityList[0]);
            setCity(defaultCity);
            localStorage.setItem('selectedCity', defaultCity);
            window.dispatchEvent(new Event('locationChanged'));
          }
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/dang-nhap');
    setMenuOpen(false);
  };

  const handleCityChange = (newCity: string) => {
    localStorage.setItem('selectedCity', newCity);
    setCity(newCity);
    window.dispatchEvent(new Event('locationChanged'));
  };

  return (
    <div className="public-layout">
      {/* Header */}
      <header className="public-header">
        <Link to="/" className="public-header-logo">
          <div className="public-header-logo-icon">
            <Clapperboard size={18} />
          </div>
          <span className="public-header-logo-text">VieCinema</span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-6)' }}>
          <nav className="public-nav">
            <NavLink to="/" end className={({ isActive }) => isActive ? 'active' : ''}>
              Trang chủ
            </NavLink>
            <NavLink to="/phim" className={({ isActive }) => isActive ? 'active' : ''}>
              Phim
            </NavLink>
            <NavLink to="/rap" className={({ isActive }) => isActive ? 'active' : ''}>
              Rạp
            </NavLink>
            <NavLink to="/khuyen-mai" className={({ isActive }) => isActive ? 'active' : ''}>
              Khuyến mãi
            </NavLink>
          </nav>

          {/* Location Selector */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <MapPin size={14} style={{ position: 'absolute', left: 8, color: 'var(--accent)', pointerEvents: 'none' }} />
            <select
              value={city}
              onChange={(e) => handleCityChange(e.target.value)}
              style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--text-primary)',
                padding: '6px 28px 6px 28px',
                fontSize: 'var(--text-sm)',
                fontWeight: 600,
                cursor: 'pointer',
                appearance: 'none',
                WebkitAppearance: 'none',
                outline: 'none',
              }}
            >
              {availableCities.length === 0 ? (
                <option value={city}>{city}</option>
              ) : (
                availableCities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))
              )}
            </select>
            <ChevronDown
              size={12}
              style={{
                position: 'absolute',
                right: 8,
                color: 'var(--text-muted)',
                pointerEvents: 'none',
              }}
            />
          </div>
        </div>

        <div className="public-header-actions">
          {isAuthenticated && user ? (
            <div className="dropdown" ref={menuRef}>
              <div className="user-menu" onClick={() => setMenuOpen(!menuOpen)}>
                <div className="avatar avatar-sm">
                  {user.avatar_url
                    ? <img src={user.avatar_url} alt="" />
                    : (user.full_name || '?').charAt(0).toUpperCase()
                  }
                </div>
                <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {user.full_name}
                </span>
                <ChevronDown size={14} style={{ color: 'var(--text-muted)' }} />
              </div>
              {menuOpen && (
                <div className="dropdown-menu">
                  {user.role !== 'customer' && (
                    <button className="dropdown-item" onClick={() => { navigate('/dashboard/dev'); setMenuOpen(false); }}>
                      Dashboard
                    </button>
                  )}
                  <button className="dropdown-item" onClick={() => { navigate('/tai-khoan'); setMenuOpen(false); }}>
                    <User size={16} /> Tài khoản
                  </button>
                  <button className="dropdown-item" onClick={() => { navigate('/lich-su-dat-ve'); setMenuOpen(false); }}>
                    <History size={16} /> Lịch sử đặt vé
                  </button>
                  <div className="dropdown-divider" />
                  <button className="dropdown-item danger" onClick={handleLogout}>
                    <LogOut size={16} /> Đăng xuất
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/dang-nhap" className="btn btn-ghost btn-sm">Đăng nhập</Link>
              <Link to="/dang-ky" className="btn btn-primary btn-sm">Đăng ký</Link>
            </>
          )}
        </div>
      </header>

      {/* Content */}
      <main className="public-content">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="public-footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
              <div className="public-header-logo-icon" style={{ width: 28, height: 28 }}>
                <Clapperboard size={14} />
              </div>
              <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 'var(--text-lg)', color: 'var(--text-primary)' }}>
                VieCinema
              </span>
            </div>
            <p>Hệ thống rạp chiếu phim hiện đại hàng đầu Việt Nam. Đặt vé nhanh chóng, trải nghiệm điện ảnh đỉnh cao.</p>
          </div>
          <div className="footer-column">
            <h4>Phim</h4>
            <Link to="/phim?status=now_showing">Đang chiếu</Link>
            <Link to="/phim?status=coming_soon">Sắp chiếu</Link>
          </div>
          <div className="footer-column">
            <h4>Hỗ trợ</h4>
            <a href="#">Liên hệ</a>
            <a href="#">Câu hỏi thường gặp</a>
            <a href="#">Điều khoản sử dụng</a>
          </div>
          <div className="footer-column">
            <h4>Kết nối</h4>
            <a href="#">Facebook</a>
            <a href="#">Instagram</a>
            <a href="#">YouTube</a>
          </div>
        </div>
        <div className="footer-bottom">
          &copy; {new Date().getFullYear()} VieCinema. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
