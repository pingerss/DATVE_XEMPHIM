import { useState, useEffect, useCallback, useMemo } from 'react';
import { TrendingUp, DollarSign, Film, Ticket, Calendar, BarChart3, FileText, Eye, X, Printer, Filter, RotateCcw, Sparkles } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

type Period = 'today' | 'week' | 'month' | 'quarter' | 'year' | 'all' | 'custom';

const PERIOD_LABELS: Record<string, string> = {
  today: 'Hôm nay',
  week: 'Tuần này',
  month: 'Tháng này',
  quarter: 'Quý này',
  year: 'Năm nay',
  all: 'Tất cả',
};

export default function InvestorDashboard() {
  const [period, setPeriod] = useState<Period>('month');
  const [tab, setTab] = useState<'cluster' | 'movie' | 'reports'>('cluster');
  
  // Custom Date Range State
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [appliedCustomDate, setAppliedCustomDate] = useState<{ from: string; to: string } | null>(null);

  const [data, setData] = useState<any>(null);
  const [movieData, setMovieData] = useState<any>(null);
  const [reports, setReports] = useState<any[]>([]);
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMovies, setLoadingMovies] = useState(false);
  const [loadingReports, setLoadingReports] = useState(false);

  const buildQuery = useCallback(() => {
    if (appliedCustomDate?.from || appliedCustomDate?.to) {
      const params = new URLSearchParams();
      if (appliedCustomDate.from) params.append('from', appliedCustomDate.from);
      if (appliedCustomDate.to) params.append('to', appliedCustomDate.to);
      return params.toString();
    }
    return `period=${period === 'custom' ? 'all' : period}`;
  }, [period, appliedCustomDate]);

  const fetchReports = useCallback(() => {
    const query = buildQuery();
    setLoadingReports(true);
    api.get(`/admin/revenue/reports?${query}`)
      .then((res: any) => setReports(res.data.data || []))
      .catch(console.error)
      .finally(() => setLoadingReports(false));
  }, [buildQuery]);

  useEffect(() => {
    setLoading(true);
    const query = buildQuery();
    api.get(`/admin/revenue/system?${query}`)
      .then((res: any) => setData(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));

    fetchReports();
  }, [buildQuery, fetchReports]);

  useEffect(() => {
    const query = buildQuery();
    if (tab === 'movie') {
      setLoadingMovies(true);
      api.get(`/admin/revenue/movies?${query}`)
        .then((res: any) => setMovieData(res.data.data))
        .catch(console.error)
        .finally(() => setLoadingMovies(false));
    }
    if (tab === 'reports') {
      fetchReports();
    }
  }, [tab, buildQuery, fetchReports]);

  const handleSelectPreset = (p: Period) => {
    setPeriod(p);
    setAppliedCustomDate(null);
    setFromDate('');
    setToDate('');
  };

  const handleApplyDateRange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromDate && !toDate) {
      toast.error('Vui lòng chọn từ ngày hoặc đến ngày');
      return;
    }
    if (fromDate && toDate && new Date(toDate) < new Date(fromDate)) {
      toast.error('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu');
      return;
    }
    setPeriod('custom');
    setAppliedCustomDate({ from: fromDate, to: toDate });
    toast.success('Đã áp dụng bộ lọc ngày');
  };

  const handleResetFilter = () => {
    setFromDate('');
    setToDate('');
    setAppliedCustomDate(null);
    setPeriod('month');
  };

  const handleOpenReport = async (report: any) => {
    setSelectedReport(report);
    if (!report.is_read) {
      try {
        await api.patch(`/admin/revenue/reports/${report.id}/read`);
        setReports(prev => prev.map(r => r.id === report.id ? { ...r, is_read: true, read_at: new Date().toISOString() } : r));
      } catch (err) {
        console.error('Error marking report as read:', err);
      }
    }
  };

  const fmt = (val: number) => val ? Number(val).toLocaleString('vi-VN') + 'đ' : '0đ';

  const summary = data?.summary || {};
  const totalRevenue = Number(summary.net_revenue) || 0;
  const totalTickets = Number(summary.total_tickets) || 0;
  const totalBookings = Number(summary.total_bookings) || 0;

  const unreadReportsCount = useMemo(() => {
    return reports.filter((r: any) => !r.is_read).length;
  }, [reports]);

  // Simple bar chart using inline styles
  const clusterData = data?.by_cluster || [];
  const maxRevenue = Math.max(...clusterData.map((c: any) => Number(c.revenue) || 0), 1);

  const movieList = (tab === 'movie' ? movieData?.by_movie : data?.top_movies) || [];
  const maxMovieRevenue = Math.max(...movieList.map((m: any) => Number(m.revenue) || 0), 1);

  const currentPeriodLabel = appliedCustomDate
    ? `Tùy chỉnh: ${appliedCustomDate.from ? new Date(appliedCustomDate.from).toLocaleDateString('vi-VN') : 'Bắt đầu'} - ${appliedCustomDate.to ? new Date(appliedCustomDate.to).toLocaleDateString('vi-VN') : 'Hiện tại'}`
    : PERIOD_LABELS[period] || 'Tháng này';

  return (
    <div>
      {/* Header + Period Selector */}
      <div className="page-header" style={{ marginBottom: 'var(--space-4)' }}>
        <div>
          <h1>Báo cáo Doanh thu</h1>
          <p>Tổng hợp doanh thu toàn hệ thống dành cho Nhà đầu tư</p>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
          {Object.keys(PERIOD_LABELS).map(p => (
            <button
              key={p}
              className={`btn btn-sm ${period === p && !appliedCustomDate ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => handleSelectPreset(p as Period)}
            >
              <Calendar size={14} />
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>
      </div>

      {/* Date Range Filter Bar */}
      <div className="card" style={{ padding: 'var(--space-3) var(--space-4)', marginBottom: 'var(--space-5)', background: 'var(--bg-secondary)' }}>
        <form onSubmit={handleApplyDateRange} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', fontWeight: 600 }}>
              <Calendar size={16} style={{ color: 'var(--accent)' }} />
              <span>Khoảng thời gian:</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Từ:</span>
              <input
                type="date"
                className="form-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                style={{ padding: '4px 8px', fontSize: 'var(--text-sm)', width: 'auto' }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Đến:</span>
              <input
                type="date"
                className="form-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                style={{ padding: '4px 8px', fontSize: 'var(--text-sm)', width: 'auto' }}
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '5px 12px' }}
            >
              <Filter size={14} /> Lọc
            </button>
            {(appliedCustomDate || fromDate || toDate) && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleResetFilter}
                style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '5px 10px' }}
              >
                <RotateCcw size={14} /> Đặt lại
              </button>
            )}
          </div>

          {appliedCustomDate && (
            <div className="badge badge-info" style={{ fontSize: '11px', padding: '4px 8px', display: 'flex', alignItems: 'center', gap: 4 }}>
              <span>🗓️ Đang lọc:</span>
              <strong>
                {appliedCustomDate.from ? new Date(appliedCustomDate.from).toLocaleDateString('vi-VN') : 'Bắt đầu'}
                {' → '}
                {appliedCustomDate.to ? new Date(appliedCustomDate.to).toLocaleDateString('vi-VN') : 'Hiện tại'}
              </strong>
            </div>
          )}
        </form>
      </div>

      {loading ? (
        <div className="loading-spinner"><span className="spinner" /> Đang tải dữ liệu...</div>
      ) : (
        <>
          {/* Summary Stats */}
          <div className="stats-grid" style={{ marginBottom: 'var(--space-6)' }}>
            <div className="stat-card" style={{ borderLeft: '3px solid var(--accent-warm)' }}>
              <div className="stat-card-icon" style={{ background: 'var(--accent-warm-light)' }}>
                <DollarSign style={{ color: 'var(--accent-warm)' }} />
              </div>
              <div className="stat-card-content">
                <div className="stat-card-label">Tổng Doanh thu ({appliedCustomDate ? 'Tùy chỉnh' : PERIOD_LABELS[period] || 'Tháng này'})</div>
                <div className="stat-card-value">{fmt(totalRevenue)}</div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-icon" style={{ background: 'var(--info-light)' }}>
                <Ticket style={{ color: 'var(--info)' }} />
              </div>
              <div className="stat-card-content">
                <div className="stat-card-label">Tổng Bookings</div>
                <div className="stat-card-value">{totalBookings.toLocaleString()}</div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-icon" style={{ background: 'var(--success-light)' }}>
                <TrendingUp style={{ color: 'var(--success)' }} />
              </div>
              <div className="stat-card-content">
                <div className="stat-card-label">Tổng Vé bán</div>
                <div className="stat-card-value">{totalTickets.toLocaleString()}</div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-4)', flexWrap: 'wrap' }}>
            <button className={`btn btn-sm ${tab === 'cluster' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('cluster')}>
              <BarChart3 size={14} /> Theo Cụm Rạp
            </button>
            <button className={`btn btn-sm ${tab === 'movie' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('movie')}>
              <Film size={14} /> Theo Phim
            </button>
            <button 
              className={`btn btn-sm ${tab === 'reports' ? 'btn-primary' : 'btn-ghost'}`} 
              onClick={() => setTab('reports')}
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <FileText size={14} /> Báo Cáo từ Cụm Rạp
              {unreadReportsCount > 0 && (
                <span className="badge badge-danger" style={{ fontSize: '10px', padding: '1px 6px', fontWeight: 700 }}>
                  {unreadReportsCount} Mới
                </span>
              )}
            </button>
          </div>

          {/* By Cluster */}
          {tab === 'cluster' && (
            <div className="card">
              <div className="card-header">
                <h3>Doanh thu theo Cụm Rạp — {currentPeriodLabel}</h3>
              </div>
              {clusterData.length > 0 ? (
                <>
                  {/* Visual bar chart */}
                  <div className="card-body" style={{ paddingBottom: 'var(--space-2)' }}>
                    {clusterData.map((c: any, i: number) => {
                      const pct = Math.round((Number(c.revenue) / maxRevenue) * 100);
                      const colors = ['var(--accent-warm)', 'var(--accent)', 'var(--success)', 'var(--info)'];
                      const color = colors[i % colors.length];
                      return (
                        <div key={c.cluster_id} style={{ marginBottom: 'var(--space-4)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 'var(--text-sm)' }}>
                            <span style={{ fontWeight: 600 }}>{c.cluster?.name || `Cụm #${c.cluster_id}`}</span>
                            <span style={{ color: 'var(--accent-warm)', fontWeight: 700 }}>{fmt(Number(c.revenue))}</span>
                          </div>
                          <div style={{ height: 8, background: 'var(--bg-tertiary)', borderRadius: 4, overflow: 'hidden' }}>
                            <div style={{
                              height: '100%', width: `${pct}%`, background: color,
                              borderRadius: 4, transition: 'width 0.8s ease',
                            }} />
                          </div>
                          <div style={{ display: 'flex', gap: 'var(--space-4)', marginTop: 4, fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                            <span>{Number(c.bookings || 0).toLocaleString()} bookings</span>
                            <span>{Number(c.tickets || 0).toLocaleString()} vé</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Table */}
                  <div className="table-wrapper" style={{ border: 'none', borderRadius: 0, borderTop: '1px solid var(--border)' }}>
                    <table className="table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Cụm Rạp</th>
                          <th style={{ textAlign: 'right' }}>Bookings</th>
                          <th style={{ textAlign: 'right' }}>Vé bán</th>
                          <th style={{ textAlign: 'right' }}>Doanh thu</th>
                        </tr>
                      </thead>
                      <tbody>
                        {clusterData.map((c: any, i: number) => (
                          <tr key={c.cluster_id}>
                            <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                            <td><div style={{ fontWeight: 600 }}>{c.cluster?.name || `Cụm #${c.cluster_id}`}</div></td>
                            <td style={{ textAlign: 'right' }}>{Number(c.bookings || 0).toLocaleString()}</td>
                            <td style={{ textAlign: 'right' }}>{Number(c.tickets || 0).toLocaleString()}</td>
                            <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--accent-warm)' }}>{fmt(Number(c.revenue))}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <div className="card-body">
                  <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
                    <BarChart3 size={48} style={{ opacity: 0.3, marginBottom: 'var(--space-4)' }} />
                    <p>Chưa có dữ liệu doanh thu cho {currentPeriodLabel.toLowerCase()}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* By Movie */}
          {tab === 'movie' && (
            <div className="card">
              <div className="card-header">
                <h3>Doanh thu theo Phim — {currentPeriodLabel}</h3>
              </div>
              {loadingMovies ? (
                <div className="card-body"><div className="loading-spinner"><span className="spinner" /> Đang tải dữ liệu phim...</div></div>
              ) : movieList.length > 0 ? (
                <>
                  {/* Visual bars */}
                  <div className="card-body" style={{ paddingBottom: 'var(--space-2)' }}>
                    {movieList.slice(0, 5).map((m: any, i: number) => {
                      const pct = Math.round((Number(m.revenue) / maxMovieRevenue) * 100);
                      return (
                        <div key={m.movie_id} style={{ display: 'flex', gap: 'var(--space-3)', marginBottom: 'var(--space-4)', alignItems: 'center' }}>
                          <div style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--text-muted)', width: 24, textAlign: 'center' }}>
                            {i + 1}
                          </div>
                          {m.movie?.poster_url && (
                            <img src={m.movie.poster_url} alt="" style={{ width: 36, height: 54, objectFit: 'cover', borderRadius: 4, flexShrink: 0 }} />
                          )}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {m.movie?.title || `Phim #${m.movie_id}`}
                            </div>
                            <div style={{ height: 6, background: 'var(--bg-tertiary)', borderRadius: 3, overflow: 'hidden', marginBottom: 4 }}>
                              <div style={{ height: '100%', width: `${pct}%`, background: 'var(--accent-warm)', borderRadius: 3, transition: 'width 0.8s ease' }} />
                            </div>
                            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                              {Number(m.tickets || 0).toLocaleString()} vé
                            </div>
                          </div>
                          <div style={{ fontWeight: 700, color: 'var(--accent-warm)', fontSize: 'var(--text-sm)', textAlign: 'right', flexShrink: 0 }}>
                            {fmt(Number(m.revenue))}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="table-wrapper" style={{ border: 'none', borderRadius: 0, borderTop: '1px solid var(--border)' }}>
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
                          <tr key={m.movie_id}>
                            <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                {m.movie?.poster_url && (
                                  <img src={m.movie.poster_url} alt="" style={{ width: 28, height: 40, objectFit: 'cover', borderRadius: 2 }} />
                                )}
                                <span style={{ fontWeight: 600 }}>{m.movie?.title || `Phim #${m.movie_id}`}</span>
                              </div>
                            </td>
                            <td style={{ textAlign: 'right' }}>{Number(m.tickets || 0).toLocaleString()}</td>
                            <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--accent-warm)' }}>{fmt(Number(m.revenue))}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <div className="card-body">
                  <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
                    <Film size={48} style={{ opacity: 0.3, marginBottom: 'var(--space-4)' }} />
                    <p>Chưa có dữ liệu doanh thu phim cho {currentPeriodLabel.toLowerCase()}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* By Reports */}
          {tab === 'reports' && (
            <div className="card">
              <div className="card-header">
                <h3>Báo Cáo từ Cụm Rạp — {currentPeriodLabel}</h3>
              </div>
              {loadingReports ? (
                <div className="card-body"><div className="loading-spinner"><span className="spinner" /> Đang tải danh sách báo cáo...</div></div>
              ) : reports.length > 0 ? (
                <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Tiêu đề Báo cáo</th>
                        <th>Cụm Rạp</th>
                        <th>Người Gửi</th>
                        <th>Ngày Gửi</th>
                        <th style={{ textAlign: 'right' }}>Tổng Doanh Thu</th>
                        <th style={{ textAlign: 'right' }}>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reports.map((r: any) => (
                        <tr 
                          key={r.id}
                          style={{
                            background: !r.is_read ? 'rgba(233, 69, 96, 0.04)' : 'transparent',
                            transition: 'background var(--transition-fast)'
                          }}
                        >
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span style={{ fontWeight: !r.is_read ? 700 : 500, color: !r.is_read ? 'var(--text-primary)' : 'inherit' }}>
                                {r.title || 'Báo cáo doanh thu'}
                              </span>
                              {!r.is_read && (
                                <span className="badge badge-danger" style={{ fontSize: '10px', padding: '2px 6px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                  <Sparkles size={10} /> Mới
                                </span>
                              )}
                            </div>
                          </td>
                          <td><div>{r.cluster?.name || `Cụm #${r.cluster_id}`}</div></td>
                          <td>
                            <div style={{ fontWeight: 500 }}>{r.reporter?.full_name}</div>
                            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{r.reporter?.email}</div>
                          </td>
                          <td>{new Date(r.created_at).toLocaleString('vi-VN')}</td>
                          <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--accent-warm)' }}>{fmt(Number(r.total_revenue))}</td>
                          <td style={{ textAlign: 'right' }}>
                            <button className="btn btn-sm btn-ghost" onClick={() => handleOpenReport(r)}>
                              <Eye size={16} /> Xem Chi Tiết
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="card-body">
                  <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
                    <FileText size={48} style={{ opacity: 0.3, marginBottom: 'var(--space-4)' }} />
                    <p>Chưa có báo cáo nào cho {currentPeriodLabel.toLowerCase()}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Report Modal */}
      {selectedReport && (
        <div className="modal-overlay report-modal">
          <div className="modal-content report-print-area" style={{ maxWidth: 800 }}>
            <div className="modal-header hide-on-print">
              <h2>Chi tiết báo cáo</h2>
              <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                <button className="btn btn-sm btn-secondary" onClick={() => window.print()}>
                  <Printer size={16} /> Xuất PDF
                </button>
                <button className="btn-close" onClick={() => setSelectedReport(null)}><X size={20} /></button>
              </div>
            </div>
            <div className="modal-body">
              <div className="print-header" style={{ marginBottom: 'var(--space-6)', textAlign: 'center' }}>
                <h1 style={{ fontSize: 'var(--text-2xl)', marginBottom: 'var(--space-2)' }}>{selectedReport.title || 'Báo cáo doanh thu'}</h1>
                <p style={{ color: 'var(--text-muted)' }}>Cụm rạp: <strong>{selectedReport.cluster?.name}</strong></p>
              </div>

              {selectedReport.content && (
                <div className="card" style={{ marginBottom: 'var(--space-6)', background: 'var(--bg-tertiary)' }}>
                  <div className="card-body">
                    <h3 style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)', marginBottom: 'var(--space-2)', textTransform: 'uppercase' }}>Nội dung / Nhận xét từ Quản lý</h3>
                    <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{selectedReport.content}</div>
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
                <div className="stat-card" style={{ padding: 'var(--space-4)', margin: 0 }}>
                  <div className="stat-card-label">Tổng Doanh Thu</div>
                  <div className="stat-card-value" style={{ color: 'var(--accent-warm)', fontSize: 'var(--text-xl)' }}>{fmt(Number(selectedReport.total_revenue))}</div>
                </div>
                <div className="stat-card" style={{ padding: 'var(--space-4)', margin: 0 }}>
                  <div className="stat-card-label">Người gửi báo cáo</div>
                  <div className="stat-card-value" style={{ fontSize: 'var(--text-lg)' }}>{selectedReport.reporter?.full_name}</div>
                  <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>{new Date(selectedReport.created_at).toLocaleString('vi-VN')}</div>
                </div>
              </div>

              <h3>Chi tiết Doanh thu theo Rạp</h3>
              {selectedReport.report_data?.by_cinema?.map((cinema: any, idx: number) => (
                <div key={idx} className="card" style={{ marginBottom: 'var(--space-4)', border: '1px solid var(--border)', breakInside: 'avoid' }}>
                  <div className="card-header" style={{ padding: 'var(--space-3) var(--space-4)', background: 'var(--bg-tertiary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 'var(--text-md)' }}>{cinema.cinemaName}</strong>
                    <span style={{ fontWeight: 700, color: 'var(--accent-warm)' }}>{fmt(Number(cinema.summary?.net_revenue || cinema.summary?.dataValues?.net_revenue || 0))}</span>
                  </div>
                  <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Phim</th>
                          <th style={{ textAlign: 'right' }}>Vé bán</th>
                          <th style={{ textAlign: 'right' }}>Doanh thu</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cinema.by_movie?.map((m: any, midx: number) => (
                          <tr key={midx}>
                            <td>{m.movie?.title || `Phim #${m.movie_id}`}</td>
                            <td style={{ textAlign: 'right' }}>{Number(m.tickets || m.dataValues?.tickets || 0).toLocaleString()}</td>
                            <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(Number(m.revenue || m.dataValues?.revenue || 0))}</td>
                          </tr>
                        ))}
                        {(!cinema.by_movie || cinema.by_movie.length === 0) && (
                          <tr><td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Không có doanh thu phim</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
            <div className="modal-footer hide-on-print">
              <button className="btn btn-primary" onClick={() => setSelectedReport(null)}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
