import { useState, useRef, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore, ROLE_LABELS } from '../stores/authStore';
import {
  LayoutDashboard, Users, Film, Building2, Image,
  TrendingUp, BarChart3, CalendarDays, TicketCheck,
  Receipt, PanelLeftClose, PanelLeft,
  LogOut, ChevronDown, Clapperboard, Send,
  ClipboardList, UserCog, Store,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  roles: string[];
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Tổng quan',
    items: [
      { label: 'Dashboard', path: '/dashboard/dev', icon: LayoutDashboard, roles: ['dev'] },
      { label: 'Dashboard', path: '/dashboard/investor', icon: BarChart3, roles: ['investor'] },
      { label: 'Dashboard', path: '/dashboard/cluster', icon: Building2, roles: ['cluster_manager'] },
      { label: 'Dashboard', path: '/dashboard/cinema-manager', icon: Store, roles: ['cinema_manager'] },
      { label: 'Dashboard', path: '/dashboard/staff', icon: LayoutDashboard, roles: ['cinema_staff'] },
    ],
  },
  {
    title: 'Quản lý',
    items: [
      { label: 'Quản lý Users', path: '/dashboard/users', icon: Users, roles: ['dev'] },
      { label: 'Quản lý Phim', path: '/dashboard/movies', icon: Film, roles: ['dev'] },
      { label: 'Quản lý Cụm Rạp', path: '/dashboard/clusters', icon: Building2, roles: ['dev'] },
      { label: 'Quản lý Banner', path: '/dashboard/banners', icon: Image, roles: ['dev'] },
      { label: 'Quản lý Rạp', path: '/dashboard/cinemas-mgmt', icon: Building2, roles: ['cluster_manager', 'cinema_manager'] },
      { label: 'Nhân viên Rạp', path: '/dashboard/my-staff', icon: UserCog, roles: ['cinema_manager'] },
    ],
  },
  {
    title: 'Doanh thu',
    items: [
      { label: 'Báo cáo Doanh thu', path: '/dashboard/revenue', icon: TrendingUp, roles: ['dev', 'investor'] },
      { label: 'Doanh thu Cụm', path: '/dashboard/cluster-revenue', icon: BarChart3, roles: ['cluster_manager', 'cinema_manager'] },
    ],
  },
  {
    title: 'Vận hành',
    items: [
      { label: 'Phân phối Phim', path: '/dashboard/distribution', icon: Send, roles: ['cluster_manager'] },
      { label: 'Combo & Bắp Nước', path: '/dashboard/fnb-mgmt', icon: Store, roles: ['cluster_manager'] },
      { label: 'Mã Giảm Giá', path: '/dashboard/promotions', icon: TicketCheck, roles: ['cluster_manager'] },
      { label: 'Suất chiếu', path: '/dashboard/screenings', icon: CalendarDays, roles: ['cinema_manager'] },
      { label: 'Check-in Vé', path: '/dashboard/checkin', icon: TicketCheck, roles: ['cinema_staff'] },
      { label: 'Đặt vé tại quầy', path: '/dashboard/walk-in', icon: Receipt, roles: ['cinema_staff'] },
      { label: 'Lịch sử Booking', path: '/dashboard/bookings', icon: ClipboardList, roles: ['cinema_staff', 'cluster_manager', 'cinema_manager'] },
      { label: 'Kho Bắp Nước', path: '/dashboard/fnb-stock', icon: Store, roles: ['cinema_manager'] },
    ],
  },
];


const ROLE_BADGE_CLASS: Record<string, string> = {
  dev: 'badge-dev',
  investor: 'badge-investor',
  cluster_manager: 'badge-cluster',
  cinema_manager: 'badge-info',
  cinema_staff: 'badge-staff',
  customer: 'badge-customer',
};

export default function DashboardLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!user) return null;

  const filteredSections = NAV_SECTIONS.map(section => ({
    ...section,
    items: section.items.filter(item =>
      user.role === 'dev' ? item.roles.includes('dev') : item.roles.includes(user.role)
    ).map(item => {
      if (item.path === '/dashboard/cluster-revenue' && user.role === 'cinema_manager') {
        return { ...item, label: 'Doanh thu Rạp' };
      }
      if (item.path === '/dashboard/cinemas-mgmt' && user.role === 'cinema_manager') {
        return { ...item, label: 'Phòng chiếu' };
      }
      return item;
    }),
  })).filter(section => section.items.length > 0);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
  };

  return (
    <div className="dashboard">
      {/* Sidebar */}
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand-logo">
            <Clapperboard size={16} />
          </div>
          <span className="sidebar-brand-name">VieCinema</span>
        </div>

        <nav className="sidebar-nav">
          {filteredSections.map((section) => (
            <div className="nav-section" key={section.title}>
              <div className="nav-section-title">{section.title}</div>
              {section.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  title={collapsed ? item.label : undefined}
                >
                  <item.icon size={18} />
                  <span className="nav-link-text">{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            className="nav-link"
            onClick={handleLogout}
            style={{ width: '100%', border: 'none', cursor: 'pointer', background: 'none', fontFamily: 'var(--font-body)' }}
          >
            <LogOut size={18} />
            <span className="nav-link-text">Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="dashboard-main">
        {/* Header */}
        <header className="dashboard-header">
          <div className="dashboard-header-left">
            <button
              className="toggle-sidebar-btn"
              onClick={() => setCollapsed(!collapsed)}
              title={collapsed ? 'Mở rộng' : 'Thu gọn'}
            >
              {collapsed ? <PanelLeft /> : <PanelLeftClose />}
            </button>
          </div>

          <div className="dashboard-header-right">
            <span className={`badge ${ROLE_BADGE_CLASS[user.role] || 'badge-default'}`}>
              {ROLE_LABELS[user.role]}
            </span>

            {user.role === 'cluster_manager' && user.clusterAssignments?.[0]?.cluster && (
              <span className="badge badge-accent">
                {user.clusterAssignments[0].cluster.name}
              </span>
            )}

            {user.role === 'cinema_manager' && user.cinemaManagerAssignments?.[0]?.cinema && (
              <span className="badge badge-accent">
                {user.cinemaManagerAssignments[0].cinema.name}
              </span>
            )}

            {user.role === 'cinema_staff' && user.staffAssignments?.[0]?.cinema && (
              <span className="badge badge-accent">
                {user.staffAssignments[0].cinema.name}
              </span>
            )}

            <div className="dropdown" ref={menuRef}>
              <div className="user-menu" onClick={() => setUserMenuOpen(!userMenuOpen)}>
                <div className="user-menu-info">
                  <div className="user-menu-name">{user.full_name}</div>
                </div>
                <div className="avatar">
                  {user.avatar_url
                    ? <img src={user.avatar_url} alt={user.full_name} />
                    : getInitials(user.full_name)
                  }
                </div>
                <ChevronDown size={14} style={{ color: 'var(--text-muted)' }} />
              </div>

              {userMenuOpen && (
                <div className="dropdown-menu">
                  <button className="dropdown-item" onClick={() => { navigate('/tai-khoan'); setUserMenuOpen(false); }}>
                    Thông tin cá nhân
                  </button>
                  <div className="dropdown-divider" />
                  <button className="dropdown-item danger" onClick={handleLogout}>
                    <LogOut size={16} />
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
