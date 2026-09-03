import { useState } from 'react';
import { Search, TicketCheck, CheckCircle, XCircle, Scan } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function CheckInPage() {
  const [bookingCode, setBookingCode] = useState('');
  const [booking, setBooking] = useState<any>(null);
  const [searching, setSearching] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingCode.trim()) return;
    setSearching(true);
    setBooking(null);
    try {
      const res = await api.get(`/staff/checkin/bookings/lookup?code=${bookingCode.trim()}`);
      setBooking(res.data.data);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không tìm thấy booking');
    } finally {
      setSearching(false);
    }
  };

  const handleCheckIn = async (ticketId: number) => {
    if (!booking) return;
    setCheckingIn(true);
    try {
      await api.post('/staff/checkin/check-in', {
        ticket_id: ticketId,
        booking_code: booking.booking_code,
      });
      toast.success('Check-in thành công!');
      // Refresh booking data
      if (bookingCode) {
        const res = await api.get(`/staff/checkin/bookings/lookup?code=${bookingCode.trim()}`);
        setBooking(res.data.data);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Check-in thất bại');
    } finally {
      setCheckingIn(false);
    }
  };

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('vi-VN', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Check-in Vé</h1>
          <p>Tra cứu và check-in vé cho khách hàng</p>
        </div>
      </div>

      {/* Search */}
      <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card-body">
          <form onSubmit={handleSearch}>
            <label className="form-label">Nhập mã booking</label>
            <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
              <div className="input-wrapper" style={{ flex: 1 }}>
                <span className="input-icon"><Scan /></span>
                <input
                  className="form-input"
                  value={bookingCode}
                  onChange={(e) => setBookingCode(e.target.value.toUpperCase())}
                  placeholder="VD: BK2A1B3C"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 'var(--text-lg)',
                    letterSpacing: '2px',
                  }}
                  autoFocus
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={searching} style={{ minWidth: 120 }}>
                {searching ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : <Search size={18} />}
                Tra cứu
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Result */}
      {booking && (
        <div className="card">
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
              <TicketCheck size={20} style={{ color: 'var(--accent-warm)' }} />
              <h3>Thông tin Booking</h3>
            </div>
            <span className={`badge ${
              booking.status === 'confirmed' ? 'badge-success'
              : booking.status === 'pending' ? 'badge-warning'
              : booking.status === 'cancelled' ? 'badge-danger'
              : 'badge-default'
            }`}>
              {booking.status === 'confirmed' ? 'Đã xác nhận'
              : booking.status === 'pending' ? 'Chờ thanh toán'
              : booking.status === 'cancelled' ? 'Đã hủy'
              : booking.status}
            </span>
          </div>
          <div className="card-body">
            {/* Booking info grid */}
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 'var(--space-5)', marginBottom: 'var(--space-6)',
            }}>
              <InfoItem label="Mã booking" value={booking.booking_code} mono />
              <InfoItem label="Khách hàng" value={booking.user?.full_name || booking.customer_name || '—'} />
              <InfoItem label="Phim" value={booking.screening?.movie?.title || '—'} />
              <InfoItem label="Giờ chiếu" value={booking.screening?.start_time ? formatTime(booking.screening.start_time) : '—'} />
              <InfoItem label="Phòng" value={booking.screening?.room?.name || '—'} />
              <InfoItem label="Tổng tiền" value={`${Number(booking.final_amount || 0).toLocaleString()}đ`} highlight />
            </div>

            {/* Tickets */}
            {booking.tickets?.length > 0 && (
              <>
                <h4 style={{
                  fontSize: 'var(--text-sm)', fontWeight: 600,
                  color: 'var(--text-secondary)', marginBottom: 'var(--space-3)',
                  textTransform: 'uppercase', letterSpacing: '0.5px',
                }}>
                  Vé ({booking.tickets.length})
                </h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
                  {booking.tickets.map((t: any) => (
                    <div
                      key={t.id}
                      style={{
                        padding: 'var(--space-3) var(--space-4)',
                        background: t.status === 'used' ? 'var(--success-light)' : 'var(--bg-tertiary)',
                        border: `1px solid ${t.status === 'used' ? 'var(--success)' : 'var(--border)'}`,
                        borderRadius: 'var(--radius-md)',
                        display: 'flex', alignItems: 'center', gap: 'var(--space-3)',
                        minWidth: 180,
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>
                          Ghế {t.seat?.row_label || ''}{t.seat?.seat_number || t.seat_id}
                        </div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                          {t.status === 'used' ? 'Đã check-in' : t.status === 'active' ? 'Chưa check-in' : t.status}
                        </div>
                      </div>
                      {t.status === 'active' ? (
                        <button
                          className="btn btn-success btn-sm"
                          onClick={() => handleCheckIn(t.id)}
                          disabled={checkingIn}
                        >
                          <CheckCircle size={14} />
                          Check-in
                        </button>
                      ) : t.status === 'used' ? (
                        <CheckCircle size={18} style={{ color: 'var(--success)' }} />
                      ) : (
                        <XCircle size={18} style={{ color: 'var(--text-muted)' }} />
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Empty state when no search */}
      {!booking && !searching && (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <Scan size={48} style={{ opacity: 0.3 }} />
              <p>Nhập mã booking để tra cứu thông tin vé</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoItem({ label, value, mono, highlight }: {
  label: string; value: string; mono?: boolean; highlight?: boolean;
}) {
  return (
    <div>
      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
      <div style={{
        fontSize: 'var(--text-md)', fontWeight: 600,
        color: highlight ? 'var(--accent-warm)' : 'var(--text-primary)',
        fontFamily: mono ? 'var(--font-mono)' : undefined,
        letterSpacing: mono ? '1px' : undefined,
      }}>
        {value}
      </div>
    </div>
  );
}
