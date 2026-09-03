import { useState, useEffect } from 'react';
import { Users, Building2, Film, Ticket, DollarSign } from 'lucide-react';
import api from '../../services/api';

interface Stats {
  total_users: number;
  total_clusters: number;
  total_movies: number;
  total_bookings: number;
  total_revenue: number;
}

interface StatCardItem {
  key: keyof Stats;
  label: string;
  icon: any;
  color: string;
  isCurrency?: boolean;
}

const STAT_CARDS: StatCardItem[] = [
  { key: 'total_users', label: 'Tổng Users', icon: Users, color: 'var(--info)' },
  { key: 'total_clusters', label: 'Cụm Rạp', icon: Building2, color: 'var(--accent-warm)' },
  { key: 'total_movies', label: 'Phim', icon: Film, color: 'var(--accent)' },
  { key: 'total_bookings', label: 'Bookings', icon: Ticket, color: 'var(--success)' },
  { key: 'total_revenue', label: 'Doanh thu', icon: DollarSign, color: 'var(--warning)', isCurrency: true },
];

export default function DevDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/stats')
      .then((res: any) => setStats(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="loading-spinner">
        <span className="spinner" />
        Đang tải dữ liệu...
      </div>
    );
  }

  const formatValue = (value: number | undefined, isCurrency?: boolean) => {
    if (!value) return '0';
    if (isCurrency) return value.toLocaleString('vi-VN') + 'đ';
    return value.toLocaleString('vi-VN');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>Tổng quan toàn bộ hệ thống</p>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        {STAT_CARDS.map(({ key, label, icon: Icon, color, isCurrency }) => (
          <div className="stat-card" key={key}>
            <div className="stat-card-icon" style={{ background: `${color}18` }}>
              <Icon style={{ color }} />
            </div>
            <div className="stat-card-content">
              <div className="stat-card-label">{label}</div>
              <div className="stat-card-value">
                {formatValue(stats?.[key as keyof Stats] as number, isCurrency)}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick links */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--space-4)' }}>
        <div className="card">
          <div className="card-header">
            <h3>Quản lý nhanh</h3>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            <QuickLink icon={Users} label="Quản lý Users" desc="Tạo, sửa, phân quyền tài khoản" href="/dashboard/users" />
            <QuickLink icon={Film} label="Quản lý Phim" desc="Thêm phim mới, cập nhật trạng thái" href="/dashboard/movies" />
            <QuickLink icon={Building2} label="Quản lý Cụm Rạp" desc="Tạo cụm rạp, phòng chiếu, ghế" href="/dashboard/clusters" />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Hoạt động gần đây</h3>
          </div>
          <div className="card-body">
            <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
              <p style={{ color: 'var(--text-muted)' }}>Chưa có dữ liệu hoạt động</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function QuickLink({ icon: Icon, label, desc, href }: { icon: any; label: string; desc: string; href: string }) {
  return (
    <a
      href={href}
      style={{
        display: 'flex', alignItems: 'center', gap: 'var(--space-3)',
        padding: 'var(--space-3)', borderRadius: 'var(--radius)',
        transition: 'background var(--transition-fast)', textDecoration: 'none',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-tertiary)')}
      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
    >
      <div style={{
        width: 36, height: 36, borderRadius: 'var(--radius)',
        background: 'var(--bg-tertiary)', display: 'flex',
        alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        <Icon size={18} style={{ color: 'var(--text-secondary)' }} />
      </div>
      <div>
        <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-primary)' }}>{label}</div>
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{desc}</div>
      </div>
    </a>
  );
}
