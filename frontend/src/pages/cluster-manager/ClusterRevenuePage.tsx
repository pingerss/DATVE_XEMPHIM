import { useState, useEffect } from 'react';
import { TrendingUp, DollarSign, Ticket, Film, Building2, Calendar, BarChart3, X } from 'lucide-react';
import api from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import toast from 'react-hot-toast';

type Period = 'today' | 'week' | 'month' | 'quarter' | 'year' | 'all';
type Tab = 'overview' | 'cinemas' | 'movies';

const PERIOD_LABELS: Record<Period, string> = {
  today: 'Hôm nay',
  week: 'Tuần này',
  month: 'Tháng này',
  quarter: 'Quý này',
  year: 'Năm nay',
  all: 'Tất cả',
};

export default function ClusterRevenuePage() {
  const { user } = useAuthStore();
  const [period, setPeriod] = useState<Period>('month');
  const [tab, setTab] = useState<Tab>('overview');
  const [data, setData] = useState<any>(null);
  const [cinemaData, setCinemaData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [clusterId, setClusterId] = useState<number | null>(null);
  const [cinemaId, setCinemaId] = useState<number | null>(null);
  const [cinemaName, setCinemaName] = useState<string>('');
  const [cinemas, setCinemas] = useState<any[]>([]);

  const isCinemaManager = user?.role === 'cinema_manager';

  useEffect(() => {
    if (user?.role === 'cinema_manager') {
      const cId = user.cinemaManagerAssignments?.[0]?.cinema?.id || null;
      const cName = user.cinemaManagerAssignments?.[0]?.cinema?.name || '';
      setCinemaId(cId);
      setCinemaName(cName);
    } else {
      api.get('/cluster/dashboard').then((res: any) => {
        setClusterId(res.data.data?.cluster?.id || null);
      }).catch(() => {});
      api.get('/cluster/cinemas').then((res: any) => setCinemas(res.data.data || [])).catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    if (user?.role === 'cinema_manager') {
      if (!cinemaId) return;
      setLoading(true);
      api.get(`/admin/revenue/cinemas/${cinemaId}?period=${period}`)
        .then((res: any) => setData(res.data.data))
        .catch(console.error)
        .finally(() => setLoading(false));
    } else {
      if (!clusterId) return;
      setLoading(true);
      api.get(`/admin/revenue/clusters/${clusterId}?period=${period}`)
        .then((res: any) => setData(res.data.data))
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [clusterId, cinemaId, period, user]);

  useEffect(() => {
    if (tab === 'cinemas' && cinemas.length > 0 && !isCinemaManager) {
      // Fetch revenue for each cinema
      Promise.all(
        cinemas.map(c =>
          api.get(`/admin/revenue/cinemas/${c.id}?period=${period}`)
            .then((res: any) => ({ ...res.data.data, cinemaName: c.name }))
            .catch(() => ({ cinemaName: c.name, summary: {} }))
        )
      ).then(results => setCinemaData(results));
    }
  }, [tab, cinemas, period, isCinemaManager]);

  const fmt = (val: number) => val ? Number(val).toLocaleString('vi-VN') + 'đ' : '0đ';

  const summary = data?.summary?.dataValues || data?.summary || {};
  const totalRevenue = Number(summary.net_revenue) || 0;
  const totalTickets = Number(summary.total_tickets) || 0;
  const totalBookings = Number(summary.total_bookings) || 0;

  const movieList = data?.by_movie || [];
  const maxMovieRevenue = Math.max(...movieList.map((m: any) => Number(m.dataValues?.revenue || m.revenue) || 0), 1);

  const maxCinemaRevenue = Math.max(...cinemaData.map(c => Number(c.summary?.net_revenue || c.summary?.dataValues?.net_revenue || 0)), 1);

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportForm, setReportForm] = useState({ title: '', content: '' });

  const submitReport = async () => {
    if (!data) return;
    try {
      const payload = {
        period,
        title: reportForm.title,
        content: reportForm.content,
        total_revenue: totalRevenue,
        report_data: {
          summary: data.summary,
          by_movie: data.by_movie,
          by_cinema: cinemaData.map(c => ({
            cinemaName: c.cinemaName,
            summary: c.summary,
            by_movie: c.by_movie
          }))
        }
      };
      await api.post('/cluster/revenue/report', payload);
      toast.success('Gửi báo cáo cho Nhà đầu tư thành công');
      setShowReportModal(false);
      setReportForm({ title: '', content: '' });
    } catch (err: any) {
      toast.error('Lỗi khi gửi báo cáo: ' + (err.response?.data?.message || err.message));
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>{isCinemaManager ? `Doanh thu Rạp${cinemaName ? ` - ${cinemaName}` : ''}` : 'Doanh thu Cụm Rạp'}</h1>
          <p>{isCinemaManager ? 'Báo cáo doanh thu chi tiết theo phim và thời gian của rạp' : 'Báo cáo doanh thu chi tiết theo rạp, phim và thời gian'}</p>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', alignItems: 'center' }}>
          {(Object.keys(PERIOD_LABELS) as Period[]).map(p => (
            <button key={p} className={`btn btn-sm ${period === p ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setPeriod(p)}>
              <Calendar size={14} /> {PERIOD_LABELS[p]}
            </button>
          ))}
          {!isCinemaManager && (
            <button className="btn btn-sm btn-secondary" onClick={() => setShowReportModal(true)} style={{ marginLeft: 'var(--space-2)' }}>
              Gửi báo cáo
            </button>
          )}
        </div>
      </div>


      {loading ? (
        <div className="loading-spinner"><span className="spinner" /> Đang tải...</div>
      ) : (
        <>
          {/* Summary Stats */}
          <div className="stats-grid" style={{ marginBottom: 'var(--space-6)' }}>
            <div className="stat-card" style={{ borderLeft: '3px solid var(--accent-warm)' }}>
              <div className="stat-card-icon" style={{ background: 'var(--accent-warm-light)' }}>
                <DollarSign style={{ color: 'var(--accent-warm)' }} />
              </div>
              <div className="stat-card-content">
                <div className="stat-card-label">Tổng Doanh thu ({PERIOD_LABELS[period]})</div>
                <div className="stat-card-value">{fmt(totalRevenue)}</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-card-icon" style={{ background: 'var(--info-light)' }}>
                <Ticket style={{ color: 'var(--info)' }} />
              </div>
              <div className="stat-card-content">
                <div className="stat-card-label">Bookings</div>
                <div className="stat-card-value">{totalBookings.toLocaleString()}</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-card-icon" style={{ background: 'var(--success-light)' }}>
                <TrendingUp style={{ color: 'var(--success)' }} />
              </div>
              <div className="stat-card-content">
                <div className="stat-card-label">Vé bán</div>
                <div className="stat-card-value">{totalTickets.toLocaleString()}</div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
            {[
              { key: 'overview', label: 'Tổng quan', icon: BarChart3 },
              ...(!isCinemaManager ? [{ key: 'cinemas', label: 'Theo Rạp', icon: Building2 }] : []),
              { key: 'movies', label: 'Theo Phim', icon: Film },
            ].map(({ key, label, icon: Icon }) => (
              <button key={key} className={`btn btn-sm ${tab === key ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab(key as Tab)}>
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>

          {/* ── Tab: Tổng quan ───────────────────────────── */}
          {tab === 'overview' && (
            <div className="card">
              <div className="card-header"><h3>Top phim — {PERIOD_LABELS[period]}</h3></div>
              {movieList.length === 0 ? (
                <div className="card-body">
                  <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
                    <Film size={48} style={{ opacity: 0.3 }} />
                    <p>Chưa có dữ liệu doanh thu</p>
                  </div>
                </div>
              ) : (
                <div className="card-body">
                  {movieList.slice(0, 8).map((m: any, i: number) => {
                    const rev = Number(m.dataValues?.revenue || m.revenue) || 0;
                    const tickets = Number(m.dataValues?.tickets || m.tickets) || 0;
                    const pct = Math.round((rev / maxMovieRevenue) * 100);
                    return (
                      <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 'var(--space-4)' }}>
                        <div style={{ width: 24, textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>{i + 1}</div>
                        {m.movie?.poster_url && (
                          <img src={m.movie.poster_url} alt="" style={{ width: 32, height: 48, objectFit: 'cover', borderRadius: 3, flexShrink: 0 }} />
                        )}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {m.movie?.title || `Phim #${m.movie_id}`}
                          </div>
                          <div style={{ height: 6, background: 'var(--bg-tertiary)', borderRadius: 3, overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${pct}%`, background: 'var(--accent-warm)', borderRadius: 3 }} />
                          </div>
                          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 2 }}>{tickets.toLocaleString()} vé</div>
                        </div>
                        <div style={{ fontWeight: 700, color: 'var(--accent-warm)', fontSize: 'var(--text-sm)', flexShrink: 0 }}>{fmt(rev)}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── Tab: Theo Rạp ─────────────────────────────── */}
          {tab === 'cinemas' && (
            <div className="card">
              <div className="card-header"><h3>Doanh thu theo Rạp — {PERIOD_LABELS[period]}</h3></div>
              {cinemaData.length === 0 ? (
                <div className="card-body">
                  <div className="loading-spinner"><span className="spinner" /></div>
                </div>
              ) : (
                <>
                  <div className="card-body" style={{ paddingBottom: 0 }}>
                    {cinemaData.map((c, i) => {
                      const rev = Number(c.summary?.net_revenue || c.summary?.dataValues?.net_revenue || 0);
                      const tickets = Number(c.summary?.total_tickets || c.summary?.dataValues?.total_tickets || 0);
                      const pct = maxCinemaRevenue > 0 ? Math.round((rev / maxCinemaRevenue) * 100) : 0;
                      const colors = ['var(--accent-warm)', 'var(--accent)', 'var(--success)', 'var(--info)'];
                      const color = colors[i % colors.length];
                      return (
                        <div key={i} style={{ marginBottom: 'var(--space-4)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 'var(--text-sm)' }}>
                            <span style={{ fontWeight: 600 }}><Building2 size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />{c.cinemaName}</span>
                            <span style={{ color: 'var(--accent-warm)', fontWeight: 700 }}>{fmt(rev)}</span>
                          </div>
                          <div style={{ height: 8, background: 'var(--bg-tertiary)', borderRadius: 4, overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 4, transition: 'width 0.8s ease' }} />
                          </div>
                          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 4 }}>{tickets.toLocaleString()} vé bán</div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="table-wrapper" style={{ border: 'none', borderTop: '1px solid var(--border)', borderRadius: 0 }}>
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Rạp</th>
                          <th style={{ textAlign: 'right' }}>Vé bán</th>
                          <th style={{ textAlign: 'right' }}>Doanh thu</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cinemaData.map((c, i) => (
                          <tr key={i}>
                            <td><div style={{ fontWeight: 600 }}>{c.cinemaName}</div></td>
                            <td style={{ textAlign: 'right' }}>{Number(c.summary?.total_tickets || c.summary?.dataValues?.total_tickets || 0).toLocaleString()}</td>
                            <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--accent-warm)' }}>{fmt(Number(c.summary?.net_revenue || c.summary?.dataValues?.net_revenue || 0))}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ── Tab: Theo Phim ─────────────────────────────── */}
          {tab === 'movies' && (
            <div className="card">
              <div className="card-header"><h3>Doanh thu theo Phim — {PERIOD_LABELS[period]}</h3></div>
              {movieList.length === 0 ? (
                <div className="card-body"><div className="empty-state" style={{ padding: 'var(--space-8)' }}>
                  <Film size={48} style={{ opacity: 0.3 }} />
                  <p>Chưa có dữ liệu</p>
                </div></div>
              ) : (
                <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Phim</th>
                        <th style={{ textAlign: 'right' }}>Vé bán</th>
                        <th style={{ textAlign: 'right' }}>Doanh thu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {movieList.map((m: any, i: number) => (
                        <tr key={i}>
                          <td style={{ color: 'var(--text-muted)', fontWeight: 700 }}>{i + 1}</td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              {m.movie?.poster_url && <img src={m.movie.poster_url} alt="" style={{ width: 28, height: 40, objectFit: 'cover', borderRadius: 2 }} />}
                              <span style={{ fontWeight: 600 }}>{m.movie?.title || `Phim #${m.movie_id}`}</span>
                            </div>
                          </td>
                          <td style={{ textAlign: 'right' }}>{Number(m.dataValues?.tickets || m.tickets || 0).toLocaleString()}</td>
                          <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--accent-warm)' }}>{fmt(Number(m.dataValues?.revenue || m.revenue || 0))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 600 }}>
            <div className="modal-header">
              <h2>Tạo Báo Cáo Doanh Thu</h2>
              <button className="btn-close" onClick={() => setShowReportModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Tiêu đề báo cáo <span style={{ color: 'var(--error)' }}>*</span></label>
                <input
                  type="text"
                  className="form-input"
                  placeholder={`Ví dụ: Báo cáo doanh thu ${PERIOD_LABELS[period]} - Cụm ${data?.cluster?.name || 'Rạp'}`}
                  value={reportForm.title}
                  onChange={e => setReportForm({ ...reportForm, title: e.target.value })}
                />
              </div>
              <div className="form-group" style={{ marginTop: 'var(--space-4)' }}>
                <label className="form-label">Nội dung / Đánh giá tình hình kinh doanh</label>
                <textarea
                  className="form-input"
                  rows={6}
                  style={{ resize: 'vertical' }}
                  placeholder="Nhập nhận xét, đánh giá của bạn về tình hình doanh thu kỳ này..."
                  value={reportForm.content}
                  onChange={e => setReportForm({ ...reportForm, content: e.target.value })}
                />
              </div>
              <div className="info-box" style={{ marginTop: 'var(--space-4)', background: 'var(--bg-tertiary)', padding: 'var(--space-3)', borderRadius: 4, fontSize: 'var(--text-sm)' }}>
                <strong>Lưu ý:</strong> Dữ liệu doanh thu hiện tại ({fmt(totalRevenue)}) và các chỉ số chi tiết sẽ được tự động đính kèm vào báo cáo này khi gửi.
              </div>
            </div>
            <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
              <button className="btn btn-ghost" onClick={() => setShowReportModal(false)}>Hủy</button>
              <button 
                className="btn btn-primary" 
                onClick={submitReport} 
                disabled={!reportForm.title.trim()}
              >
                Gửi Báo Cáo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
