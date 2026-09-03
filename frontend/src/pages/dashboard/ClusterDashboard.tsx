import { useState, useEffect } from 'react';
import { Building2, Film, CalendarDays, Send, BarChart3 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

export default function ClusterDashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // Load cluster-specific stats
    Promise.all([
      api.get('/cluster/dashboard').catch(() => ({ data: { data: {} } })),
    ])
      .then(([statsRes]) => {
        setData(statsRes.data.data);
      })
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

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Quản lý Cụm Rạp{data?.cluster ? ` - ${data.cluster.name}` : ''}</h1>
          <p>Tổng quan hoạt động cụm rạp của bạn</p>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'var(--accent-warm-light)' }}>
            <Building2 style={{ color: 'var(--accent-warm)' }} />
          </div>
          <div className="stat-card-content">
            <div className="stat-card-label">Rạp Trong Cụm</div>
            <div className="stat-card-value">{data?.total_cinemas || 0}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'var(--accent-light)' }}>
            <Film style={{ color: 'var(--accent)' }} />
          </div>
          <div className="stat-card-content">
            <div className="stat-card-label">Phim đang chiếu</div>
            <div className="stat-card-value">{data?.total_movies || 0}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'var(--success-light)' }}>
            <CalendarDays style={{ color: 'var(--success)' }} />
          </div>
          <div className="stat-card-content">
            <div className="stat-card-label">Bookings Hôm Nay</div>
            <div className="stat-card-value">{data?.today_bookings || 0}</div>
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-4)' }}>
        <ActionCard
          icon={Send}
          title="Phân phối Phim"
          desc="Phân phối phim mới cho cụm, quản lý số suất chiếu"
          onClick={() => navigate('/dashboard/distribution')}
        />
        {/* <ActionCard
          icon={CalendarDays}
          title="Quản lý Suất chiếu"
          desc="Tạo và quản lý lịch chiếu phim cho các rạp"
          onClick={() => navigate('/dashboard/screenings')}
        /> */}
        <ActionCard
          icon={BarChart3}
          title="Xem Doanh thu"
          desc="Báo cáo doanh thu chi tiết của cụm rạp"
          onClick={() => navigate('/dashboard/cluster-revenue')}
        />
      </div>
    </div>
  );
}

function ActionCard({ icon: Icon, title, desc, onClick }: {
  icon: any; title: string; desc: string; onClick: () => void;
}) {
  return (
    <div
      className="card"
      style={{ cursor: 'pointer', transition: 'border-color var(--transition-fast)' }}
      onClick={onClick}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--border-light)')}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
    >
      <div className="card-body" style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-4)' }}>
        <div style={{
          width: 44, height: 44, borderRadius: 'var(--radius-md)',
          background: 'var(--bg-tertiary)', display: 'flex',
          alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <Icon size={20} style={{ color: 'var(--text-secondary)' }} />
        </div>
        <div>
          <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>{title}</div>
          <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)', lineHeight: 1.5 }}>{desc}</div>
        </div>
      </div>
    </div>
  );
}
