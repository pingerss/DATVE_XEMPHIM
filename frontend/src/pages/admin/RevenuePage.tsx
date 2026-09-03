import { useState, useEffect, useCallback } from 'react';
import { TrendingUp, DollarSign, Ticket, Calendar, Filter, RotateCcw } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function RevenuePage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'quarter' | 'year' | 'all' | 'custom'>('all');
  
  // Custom Date Range State
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [appliedCustomDate, setAppliedCustomDate] = useState<{ from: string; to: string } | null>(null);

  const [selectedCluster, setSelectedCluster] = useState<any>(null);
  const [clusterData, setClusterData] = useState<any>(null);
  const [loadingCluster, setLoadingCluster] = useState(false);

  const PERIOD_OPTIONS: { key: 'today' | 'week' | 'month' | 'quarter' | 'year' | 'all'; label: string }[] = [
    { key: 'today', label: 'Hôm nay' },
    { key: 'week', label: 'Tuần này' },
    { key: 'month', label: 'Tháng này' },
    { key: 'quarter', label: 'Quý này' },
    { key: 'year', label: 'Năm nay' },
    { key: 'all', label: 'Tất cả' },
  ];

  const buildQuery = useCallback(() => {
    if (appliedCustomDate?.from || appliedCustomDate?.to) {
      const params = new URLSearchParams();
      if (appliedCustomDate.from) params.append('from', appliedCustomDate.from);
      if (appliedCustomDate.to) params.append('to', appliedCustomDate.to);
      return params.toString();
    }
    return `period=${period === 'custom' ? 'all' : period}`;
  }, [period, appliedCustomDate]);

  const fetchData = useCallback(() => {
    setLoading(true);
    const query = buildQuery();
    api.get(`/admin/revenue/system?${query}`)
      .then((res: any) => setData(res.data.data))
      .catch(() => toast.error('Không thể tải dữ liệu doanh thu'))
      .finally(() => setLoading(false));
  }, [buildQuery]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!selectedCluster) {
      setClusterData(null);
      return;
    }
    setLoadingCluster(true);
    const query = buildQuery();
    api.get(`/admin/revenue/clusters/${selectedCluster.cluster_id}?${query}`)
      .then((res: any) => setClusterData(res.data.data))
      .catch(() => toast.error('Lỗi khi tải chi tiết cụm rạp'))
      .finally(() => setLoadingCluster(false));
  }, [selectedCluster, buildQuery]);

  const handleSelectPreset = (p: 'today' | 'week' | 'month' | 'quarter' | 'year' | 'all') => {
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
    setPeriod('all');
  };

  const formatCurrency = (val: number) =>
    val ? Number(val).toLocaleString('vi-VN') + 'đ' : '0đ';

  const totalRevenue = Number(data?.summary?.net_revenue || data?.summary?.dataValues?.net_revenue || 0);
  const totalBookings = Number(data?.summary?.total_bookings || data?.summary?.dataValues?.total_bookings || 0);
  const totalTickets = Number(data?.summary?.total_tickets || data?.summary?.dataValues?.total_tickets || 0);

  return (
    <div>
      <div className="page-header" style={{ marginBottom: 'var(--space-4)' }}>
        <div>
          <h1>Báo cáo Doanh thu</h1>
          <p>Thống kê doanh thu toàn hệ thống</p>
        </div>
        <div className="page-header-actions">
          <div className="tabs" style={{ borderBottom: 'none', marginBottom: 0 }}>
            {PERIOD_OPTIONS.map(p => (
              <button
                key={p.key}
                className={`tab ${period === p.key && !appliedCustomDate ? 'active' : ''}`}
                onClick={() => handleSelectPreset(p.key)}
              >
                {p.label}
              </button>
            ))}
          </div>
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
          {/* Stats */}
          <div className="stats-grid">
            <div className="stat-card" style={{ borderLeft: '3px solid var(--accent-warm)' }}>
              <div className="stat-card-icon" style={{ background: 'var(--accent-warm-light)' }}>
                <DollarSign style={{ color: 'var(--accent-warm)' }} />
              </div>
              <div className="stat-card-content">
                <div className="stat-card-label">Tổng Doanh thu</div>
                <div className="stat-card-value">{formatCurrency(totalRevenue)}</div>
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
                <div className="stat-card-label">Tổng Vé</div>
                <div className="stat-card-value">{totalTickets.toLocaleString()}</div>
              </div>
            </div>
          </div>

          {/* Cluster revenue breakdown */}
          <div className="card">
            <div className="card-header">
              <h3>Chi tiết theo Cụm Rạp</h3>
            </div>
            {data?.by_cluster?.length ? (
              <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Cụm Rạp</th>
                      <th style={{ textAlign: 'right' }}>Bookings</th>
                      <th style={{ textAlign: 'right' }}>Doanh thu</th>
                      <th style={{ textAlign: 'right' }}>Tỷ trọng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.by_cluster.map((c: any, i: number) => {
                      const rev = Number(c.revenue || c.dataValues?.revenue || 0);
                      const pct = totalRevenue > 0
                        ? ((rev / totalRevenue) * 100).toFixed(1)
                        : '0';
                      return (
                        <tr 
                          key={c.cluster_id} 
                          onClick={() => setSelectedCluster(c)}
                          style={{ cursor: 'pointer', transition: 'background var(--transition-fast)' }}
                          onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-tertiary)'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                          <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                          <td style={{ fontWeight: 600 }}>{c.cluster?.name || 'Cụm rạp'}</td>
                          <td style={{ textAlign: 'right' }}>{Number(c.bookings || c.dataValues?.bookings || 0).toLocaleString()}</td>
                          <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--accent-warm)' }}>
                            {formatCurrency(rev)}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
                              <div style={{
                                width: 60, height: 4, background: 'var(--bg-tertiary)',
                                borderRadius: 2, overflow: 'hidden',
                              }}>
                                <div style={{
                                  width: `${pct}%`, height: '100%',
                                  background: 'var(--accent-warm)', borderRadius: 2,
                                }} />
                              </div>
                              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', minWidth: 40, textAlign: 'right' }}>
                                {pct}%
                              </span>
                            </div>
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
                  <p>Chưa có dữ liệu doanh thu trong khoảng thời gian đã chọn</p>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Cluster Details Modal */}
      {selectedCluster && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 700 }}>
            <div className="modal-header">
              <h2>Doanh thu phim: {selectedCluster.cluster?.name || 'Cụm rạp'}</h2>
              <button className="btn-close" onClick={() => setSelectedCluster(null)}>
                <span style={{ fontSize: '20px' }}>&times;</span>
              </button>
            </div>
            <div className="modal-body">
              {loadingCluster ? (
                <div className="loading-spinner"><span className="spinner" /> Đang tải...</div>
              ) : clusterData?.by_movie?.length ? (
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
                      {clusterData.by_movie.map((m: any, i: number) => (
                        <tr key={i}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              {m.movie?.poster_url && <img src={m.movie.poster_url} alt="" style={{ width: 28, height: 40, objectFit: 'cover', borderRadius: 2 }} />}
                              <span style={{ fontWeight: 600 }}>{m.movie?.title || `Phim #${m.movie_id}`}</span>
                            </div>
                          </td>
                          <td style={{ textAlign: 'right' }}>{Number(m.tickets || m.dataValues?.tickets || 0).toLocaleString()}</td>
                          <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--accent-warm)' }}>
                            {formatCurrency(Number(m.revenue || m.dataValues?.revenue || 0))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
                  <p>Không có dữ liệu phim cho cụm rạp này trong thời gian đã chọn</p>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" onClick={() => setSelectedCluster(null)}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
