import { useState, useEffect } from 'react';
import { Ticket, Clock, MapPin, XCircle, Wallet } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../stores/authStore';

export default function BookingHistoryPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, fetchMe } = useAuthStore();

  useEffect(() => {
    fetchMe(); // Lấy data user mới nhất để update điểm
    api.get('/bookings/history')
      .then((res: any) => setBookings(res.data.data || []))
      .catch(() => toast.error('Không thể tải lịch sử'))
      .finally(() => setLoading(false));
  }, []);

  const handleCancel = async (bookingId: number, isRefund: boolean) => {
    const msg = isRefund
      ? 'Bạn chắc chắn muốn hủy vé và nhận hoàn tiền? Số tiền sẽ được hoàn trả lại tài khoản của bạn.'
      : 'Bạn chắc chắn muốn hủy đặt vé này?';
    if (!confirm(msg)) return;
    
    let reason = '';
    if (isRefund) {
      reason = prompt('Vui lòng nhập lý do hủy vé (tùy chọn):') || 'Khách hàng yêu cầu hủy vé';
    }

    try {
      await api.delete(`/bookings/${bookingId}/cancel`, { data: { reason } });
      toast.success(isRefund ? 'Đã hủy vé và thực hiện hoàn tiền thành công' : 'Đã hủy đặt vé');
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: isRefund ? 'refunded' : 'cancelled' } : b));
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Hủy thất bại');
    }
  };



  if (loading) {
    return <div className="loading-spinner" style={{ minHeight: '60vh' }}><span className="spinner" /> Đang tải...</div>;
  }

  return (
    <div style={{ maxWidth: 'var(--max-content)', margin: '0 auto', padding: 'var(--space-8)' }}>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Lịch sử đặt vé</h1>
          <p>Danh sách tất cả vé đã đặt</p>
        </div>
        
        {user?.member && (
          <div style={{ 
            display: 'flex', alignItems: 'center', gap: 'var(--space-2)', 
            background: 'var(--bg-secondary)', padding: 'var(--space-3) var(--space-4)', 
            borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' 
          }}>
            <Wallet size={20} color="var(--accent-warm)" />
            <div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>Số dư ví (Điểm)</div>
              <div style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--text-primary)' }}>
                {Number(user.member.points || 0).toLocaleString()}đ
              </div>
            </div>
          </div>
        )}
      </div>

      {bookings.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {bookings.map((b: any) => {
            // Định nghĩa trạng thái động dựa trên thời gian chiếu và vé sử dụng
            const getStatusBadge = (booking: any) => {
              const isPast = booking.screening?.start_time
                ? new Date(booking.screening.start_time.replace(' ', 'T')) < new Date()
                : false;

              if (booking.status === 'confirmed') {
                const tickets = booking.tickets || [];
                const usedCount = tickets.filter((t: any) => t.status === 'used').length;
                
                if (usedCount > 0) {
                  const clusterName = booking.screening?.room?.cluster?.name || 'Rạp';
                  return {
                    label: `Bạn đã check-in tại ${clusterName}`,
                    cls: 'badge-info',
                    checkedIn: true,
                    expired: false
                  };
                }

                if (isPast) {
                  return {
                    label: 'Vé hết hạn (Không check-in)',
                    cls: 'badge-default',
                    checkedIn: false,
                    expired: true
                  };
                }

                return {
                  label: 'Đã xác nhận (Chưa check-in)',
                  cls: 'badge-success',
                  checkedIn: false,
                  expired: false
                };
              }

              const statusMap: Record<string, { label: string; cls: string }> = {
                pending: { label: 'Chờ thanh toán', cls: 'badge-warning' },
                cancelled: { label: 'Đã hủy', cls: 'badge-danger' },
                refunded: { label: 'Đã hoàn tiền', cls: 'badge-danger' },
                completed: { label: 'Hoàn tất', cls: 'badge-info' },
              };

              const found = statusMap[booking.status];
              return found
                ? { ...found, checkedIn: false, expired: false }
                : { label: booking.status, cls: 'badge-default', checkedIn: false, expired: false };
            };

            const st = getStatusBadge(b);

            return (
              <div className="card" key={b.id}>
                <div className="card-body" style={{
                  display: 'flex', justifyContent: 'space-between',
                  alignItems: 'flex-start', gap: 'var(--space-5)', flexWrap: 'wrap',
                }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
                      <span style={{
                        fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)',
                        fontWeight: 700, color: 'var(--accent-warm)', letterSpacing: '1px',
                      }}>{b.booking_code}</span>
                      <span className={`badge ${st.cls}`}>{st.label}</span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 'var(--text-md)', marginBottom: 'var(--space-2)' }}>
                      {b.screening?.movie?.title || '—'}
                    </div>
                    <div style={{ display: 'flex', gap: 'var(--space-4)', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                      {b.screening?.start_time && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={12} />
                          {new Date(b.screening.start_time.replace(' ', 'T')).toLocaleString('vi-VN', {
                            day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
                          })}
                        </span>
                      )}
                      {b.screening?.room?.name && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <MapPin size={12} /> {b.screening.room.name} ({b.screening.room.cluster?.name || ''})
                        </span>
                      )}
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Ticket size={12} /> {b.seats_count || 0} ghế
                      </span>
                    </div>
                    {b.status === 'confirmed' && !st.expired && (
                      <div style={{ marginTop: 'var(--space-3)', display: 'flex', alignItems: 'center', gap: 'var(--space-3)', background: 'var(--bg-secondary)', padding: 'var(--space-2)', borderRadius: 'var(--radius-sm)', border: '1px dashed var(--border)', maxWidth: 300 }}>
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=60x60&data=${b.booking_code}`}
                          alt=""
                          style={{ width: 60, height: 60, background: '#fff', padding: 2, borderRadius: 2 }}
                        />
                        <div style={{ textAlign: 'left' }}>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Mã check-in</div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-md)', fontWeight: 700 }}>{b.booking_code}</div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                    <div style={{
                      fontSize: 'var(--text-lg)', fontWeight: 700,
                      color: 'var(--accent-warm)',
                    }}>
                      {Number(b.final_amount || 0).toLocaleString()}đ
                    </div>
                    {b.status === 'pending' && (
                      <button className="btn btn-danger btn-sm" onClick={() => handleCancel(b.id, false)}>
                        <XCircle size={14} /> Hủy đặt vé
                      </button>
                    )}
                    {b.status === 'confirmed' && b.screening?.start_time && (
                      (() => {
                        const startTime = new Date(b.screening.start_time.replace(' ', 'T'));
                        const now = new Date();
                        const diffHours = (startTime.getTime() - now.getTime()) / (1000 * 60 * 60);
                        return diffHours >= 2 ? (
                          <button className="btn btn-danger btn-sm" onClick={() => handleCancel(b.id, true)}>
                            <XCircle size={14} /> Hủy vé & Hoàn tiền
                          </button>
                        ) : null;
                      })()
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <Ticket size={48} style={{ opacity: 0.3 }} />
              <p>Bạn chưa đặt vé nào</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
