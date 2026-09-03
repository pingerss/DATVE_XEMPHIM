import { useState, useEffect } from 'react';
import { CalendarDays, Users, Film, Plus, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

export default function CinemaManagerDashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/cinema-manager/dashboard')
      .then((res: any) => setData(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="loading-spinner"><span className="spinner" /> Đang tải dữ liệu...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Quản lý Rạp</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            {data?.cinema ? data.cinema.name : 'Tổng quan hoạt động rạp của bạn'}
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="stat-card" style={{ borderLeft: '3px solid var(--accent-warm)' }}>
          <div className="stat-card-icon" style={{ background: 'var(--accent-warm-light)' }}>
            <CalendarDays style={{ color: 'var(--accent-warm)' }} />
          </div>
          <div className="stat-card-content">
            <div className="stat-card-label">Suất chiếu hôm nay</div>
            <div className="stat-card-value">{data?.screenings_today ?? 0}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'var(--success-light)' }}>
            <Users style={{ color: 'var(--success)' }} />
          </div>
          <div className="stat-card-content">
            <div className="stat-card-label">Nhân viên</div>
            <div className="stat-card-value">{data?.total_staff ?? 0}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'var(--accent-light)' }}>
            <Film style={{ color: 'var(--accent)' }} />
          </div>
          <div className="stat-card-content">
            <div className="stat-card-label">Phim đang chiếu</div>
            <div className="stat-card-value">{data?.distributed_movies ?? 0}</div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 'var(--space-4)' }}>
        <ActionCard
          icon={Plus}
          title="Tạo Suất Chiếu"
          desc="Lên lịch chiếu mới cho các phim đã được phân phối đến rạp"
          color="var(--accent-warm)"
          onClick={() => navigate('/dashboard/screenings')}
        />
        <ActionCard
          icon={Users}
          title="Quản lý Nhân viên"
          desc="Thêm, đình chỉ hoặc xóa tài khoản nhân viên rạp"
          color="var(--success)"
          onClick={() => navigate('/dashboard/my-staff')}
        />
        <ActionCard
          icon={CalendarDays}
          title="Lịch Chiếu Hôm Nay"
          desc="Xem danh sách tất cả suất chiếu ngày hôm nay"
          color="var(--accent)"
          onClick={() => navigate('/dashboard/screenings')}
        />
        <ActionCard
          icon={TrendingUp}
          title="Doanh Thu Rạp"
          desc="Xem báo cáo doanh thu của rạp theo tuần, tháng"
          color="var(--info)"
          onClick={() => navigate('/dashboard/cluster-revenue')}
        />
      </div>
    </div>
  );
}

function ActionCard({ icon: Icon, title, desc, color, onClick }: {
  icon: any; title: string; desc: string; color: string; onClick: () => void;
}) {
  return (
    <div
      className="card"
      style={{ cursor: 'pointer', transition: 'all var(--transition-fast)' }}
      onClick={onClick}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = color; e.currentTarget.style.transform = 'translateY(-2px)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'none'; }}
    >
      <div className="card-body" style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-4)' }}>
        <div style={{
          width: 44, height: 44, borderRadius: 'var(--radius-md)',
          background: `${color}20`, display: 'flex',
          alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <Icon size={20} style={{ color }} />
        </div>
        <div>
          <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>{title}</div>
          <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)', lineHeight: 1.5 }}>{desc}</div>
        </div>
      </div>
    </div>
  );
}
