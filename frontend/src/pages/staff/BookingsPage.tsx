import { useState, useEffect } from 'react';
import { ClipboardList, SlidersHorizontal, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface Booking {
  id: number;
  booking_code: string;
  booked_at: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  seats_count: number;
  tickets_amount: number;
  fnb_amount: number;
  final_amount: number;
  customer_name?: string;
  customer_phone?: string;
  user?: {
    full_name: string;
    phone: string;
    email: string;
  };
  screening?: {
    start_time: string;
    movie?: { title: string };
    room?: { name: string; type: string };
  };
}

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [totalRevenue, setTotalRevenue] = useState(0);

  const fetchBookings = () => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (statusFilter) params.status = statusFilter;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    params.limit = '1000'; // Get all in range for accurate total calculation on backend

    api.get('/staff/bookings/cluster', { params })
      .then((res: any) => {
        setBookings(res.data.data || []);
        setTotalRevenue(res.data.total_revenue || 0);
      })
      .catch(() => {
        setBookings([]);
        setTotalRevenue(0);
        toast.error('Không thể tải lịch sử booking');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBookings();
  }, [statusFilter, startDate, endDate]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <span className="badge badge-success">Đã thanh toán</span>;
      case 'pending':
        return <span className="badge badge-warning">Chờ thanh toán</span>;
      case 'cancelled':
        return <span className="badge badge-danger">Đã hủy</span>;
      default:
        return <span className="badge badge-default">{status}</span>;
    }
  };

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
        <div>
          <h1>Lịch sử Booking</h1>
          <p>Tra cứu danh sách các giao dịch đặt vé của khách hàng trực tuyến và tại quầy của cụm rạp</p>
        </div>
        <button className="btn btn-secondary" onClick={fetchBookings} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <RefreshCw size={16} /> Làm mới
        </button>
      </div>

      {/* Filters bar */}
      <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
        <div className="card-body" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', fontWeight: 600 }}>
            <SlidersHorizontal size={16} />
            Bộ lọc:
          </div>

          <div className="form-group" style={{ marginBottom: 0, minWidth: 160 }}>
            <select
              className="form-input"
              style={{ padding: '6px 12px', fontSize: 'var(--text-sm)' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="confirmed">Đã thanh toán (Thành công)</option>
              <option value="pending">Chờ thanh toán</option>
              <option value="cancelled">Đã hủy</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0, minWidth: 160, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>Từ:</span>
            <input
              type="date"
              className="form-input"
              style={{ padding: '6px 12px', fontSize: 'var(--text-sm)' }}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0, minWidth: 160, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>Đến:</span>
            <input
              type="date"
              className="form-input"
              style={{ padding: '6px 12px', fontSize: 'var(--text-sm)' }}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          {(statusFilter || startDate || endDate) && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setStatusFilter('');
                setStartDate('');
                setEndDate('');
              }}
              style={{ color: 'var(--text-muted)' }}
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="card" style={{ padding: 'var(--space-8)', textAlign: 'center' }}>
          <div className="loading-spinner"><span className="spinner" /> Đang tải lịch sử đặt vé...</div>
        </div>
      ) : bookings.length > 0 ? (
        <div className="card">
          <div className="card-body" style={{ padding: 0 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Mã đặt vé</th>
                  <th>Thời gian đặt</th>
                  <th>Khách hàng</th>
                  <th>Phim</th>
                  <th>Suất chiếu / Phòng</th>
                  <th>Số ghế</th>
                  <th>Tổng tiền</th>
                  <th style={{ textAlign: 'right' }}>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => {
                  const custName = b.customer_name || b.user?.full_name || 'Khách vãng lai';
                  const custPhone = b.customer_phone || b.user?.phone || '—';
                  const movieTitle = b.screening?.movie?.title || '—';
                  const roomName = b.screening?.room ? `${b.screening.room.name} (${b.screening.room.type})` : '—';
                  const showTime = b.screening?.start_time ? new Date(b.screening.start_time).toLocaleString('vi-VN', {
                    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
                  }) : '—';

                  return (
                    <tr key={b.id}>
                      <td>
                        <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-warm)', fontSize: 'var(--text-sm)', letterSpacing: '0.5px' }}>
                          {b.booking_code}
                        </strong>
                      </td>
                      <td style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {new Date(b.booked_at || Date.now()).toLocaleString('vi-VN')}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{custName}</div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>SĐT: {custPhone}</div>
                      </td>
                      <td style={{ maxWidth: 200, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {movieTitle}
                      </td>
                      <td style={{ fontSize: 'var(--text-sm)' }}>
                        <div>{showTime}</div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{roomName}</div>
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 600 }}>
                        {b.seats_count}
                      </td>
                      <td>
                        <strong style={{ color: 'var(--text-primary)' }}>{Number(b.final_amount).toLocaleString()}đ</strong>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {getStatusBadge(b.status)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            
            {/* Total Revenue Summary */}
            <div style={{ 
              padding: 'var(--space-4)', 
              borderTop: '1px solid var(--border)',
              display: 'flex',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: 'var(--space-4)',
              background: 'var(--bg-muted)'
            }}>
              <span style={{ fontSize: 'var(--text-md)', fontWeight: 500, color: 'var(--text-secondary)' }}>
                Tổng doanh thu (Đã thanh toán):
              </span>
              <span style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--accent-primary)' }}>
                {totalRevenue.toLocaleString()}đ
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: 'var(--space-8)', textAlign: 'center' }}>
          <ClipboardList size={48} style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-4)' }} />
          <h3>Không tìm thấy lịch sử đặt vé nào</h3>
          <p style={{ color: 'var(--text-muted)' }}>Thử thay đổi bộ lọc ngày hoặc trạng thái để tìm kiếm.</p>
        </div>
      )}
    </div>
  );
}
