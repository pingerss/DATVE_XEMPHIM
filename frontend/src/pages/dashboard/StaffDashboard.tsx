import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, TicketCheck, Receipt, Clock } from 'lucide-react';
import api from '../../services/api';

export default function StaffDashboard() {
  const [screenings, setScreenings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/staff/checkin/screenings/today')
      .then((res: any) => {
        const list = res.data.data?.screenings || (Array.isArray(res.data.data) ? res.data.data : []);
        setScreenings(list);
      })
      .catch(() => setScreenings([]))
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

  const now = new Date();
  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Tổng quan Rạp</h1>
          <p>Ngày {now.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
      </div>

      {/* Quick actions */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <ActionButton
          icon={TicketCheck}
          label="Check-in Vé"
          color="var(--success)"
          onClick={() => navigate('/dashboard/checkin')}
        />
        <ActionButton
          icon={Receipt}
          label="Đặt vé tại Quầy"
          color="var(--info)"
          onClick={() => navigate('/dashboard/walk-in')}
        />
        <ActionButton
          icon={CalendarDays}
          label="Quản lý Suất chiếu"
          color="var(--accent-warm)"
          onClick={() => navigate('/dashboard/screenings')}
        />
      </div>

      {/* Today screenings */}
      <div className="card" style={{ marginTop: 'var(--space-4)' }}>
        <div className="card-header">
          <h3>Suất chiếu hôm nay</h3>
          <span className="badge badge-info">{screenings.length} suất</span>
        </div>
        {screenings.length > 0 ? (
          <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Giờ chiếu</th>
                  <th>Phim</th>
                  <th>Phòng</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {screenings.map((s: any) => {
                  const startTime = new Date(s.start_time);
                  const isPast = startTime < now;
                  return (
                    <tr key={s.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                          <Clock size={14} style={{ color: isPast ? 'var(--text-muted)' : 'var(--accent-warm)' }} />
                          <span style={{ fontWeight: 600, fontFamily: 'var(--font-mono)', color: isPast ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                            {formatTime(s.start_time)}
                          </span>
                        </div>
                      </td>
                      <td>{s.movie?.title || s.movie_title || '—'}</td>
                      <td>{s.room?.name || s.room_name || '—'}</td>
                      <td>
                        <span className={`badge ${isPast ? 'badge-default' : 'badge-success'}`}>
                          {isPast ? 'Đã chiếu' : 'Sắp chiếu'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="card-body">
            <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
              <CalendarDays size={48} style={{ opacity: 0.3, marginBottom: 'var(--space-4)' }} />
              <p>Không có suất chiếu nào hôm nay</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ActionButton({ icon: Icon, label, color, onClick }: {
  icon: any; label: string; color: string; onClick: () => void;
}) {
  return (
    <button
      className="stat-card"
      onClick={onClick}
      style={{
        cursor: 'pointer', border: '1px solid var(--border)',
        transition: 'border-color var(--transition-fast)', width: '100%',
        background: 'var(--bg-secondary)', fontFamily: 'var(--font-body)',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = color)}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
    >
      <div className="stat-card-icon" style={{ background: `${color}18` }}>
        <Icon style={{ color }} />
      </div>
      <div className="stat-card-content">
        <div className="stat-card-value" style={{ fontSize: 'var(--text-md)' }}>{label}</div>
      </div>
    </button>
  );
}
