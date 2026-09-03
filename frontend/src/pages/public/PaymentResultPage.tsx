import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, XCircle, Ticket, Calendar, MapPin, UserPlus } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../stores/authStore';

export default function PaymentResultPage() {
  const [searchParams] = useSearchParams();
  const status = searchParams.get('status');
  const bookingId = searchParams.get('bookingId');
  const code = searchParams.get('code');
  const { user } = useAuthStore();

  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!bookingId) {
      setLoading(false);
      return;
    }
    const url = `/bookings/${bookingId}${code ? `?code=${encodeURIComponent(code)}` : ''}`;
    api.get(url)
      .then((res: any) => {
        setBooking(res.data.data);
      })
      .catch((err: any) => {
        console.error('Error fetching booking detail:', err);
        toast.error(err.response?.data?.message || 'Không thể tải thông tin đặt vé');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [bookingId, code]);

  if (loading) {
    return (
      <div className="loading-spinner" style={{ minHeight: '60vh' }}>
        <span className="spinner" /> Đang tải kết quả thanh toán...
      </div>
    );
  }

  const isSuccess = status === 'success';

  return (
    <div style={{ maxWidth: 600, margin: 'var(--space-10) auto', padding: '0 var(--space-4)' }}>
      <div className="card" style={{ overflow: 'hidden' }}>
        <div style={{
          padding: 'var(--space-8) var(--space-6)',
          textAlign: 'center',
          background: isSuccess ? 'rgba(76, 175, 80, 0.1)' : 'rgba(244, 67, 54, 0.1)',
          borderBottom: '1px solid var(--border)',
        }}>
          {isSuccess ? (
            <>
              <CheckCircle2 size={56} color="var(--success)" style={{ margin: '0 auto var(--space-4)' }} />
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--success)' }}>
                Thanh toán thành công!
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', marginTop: 8 }}>
                Vé của bạn đã được xác nhận. Vui lòng lưu lại mã QR dưới đây để check-in tại quầy.
              </p>
            </>
          ) : (
            <>
              <XCircle size={56} color="var(--danger)" style={{ margin: '0 auto var(--space-4)' }} />
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--danger)' }}>
                Thanh toán thất bại!
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', marginTop: 8 }}>
                Giao dịch không thành công hoặc đã bị hủy. Vui lòng kiểm tra lại phương thức thanh toán.
              </p>
            </>
          )}
        </div>

        {booking && (
          <div className="card-body" style={{ padding: 'var(--space-6)' }}>
            {/* Movie Info */}
            <div style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
              <img
                src={booking.screening?.movie?.poster_url}
                alt=""
                style={{ width: 80, height: 120, objectFit: 'cover', borderRadius: 'var(--radius-sm)', background: 'var(--bg-tertiary)' }}
              />
              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: 'var(--text-md)', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
                  {booking.screening?.movie?.title}
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Calendar size={12} /> {new Date(booking.screening?.start_time).toLocaleString('vi-VN')}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <MapPin size={12} /> {booking.screening?.room?.cinema?.name ? `${booking.screening.room.cinema.name} — ` : ''}{booking.screening?.room?.name}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Ticket size={12} /> Ghế: {booking.tickets?.map((t: any) => t.seat_label || `${t.seat?.row_label}${t.seat?.col_number}`).join(', ')}
                  </span>
                  {booking.guest_name && (
                    <span style={{ color: 'var(--text-muted)' }}>
                      Khách hàng: <strong>{booking.guest_name}</strong> {booking.guest_email ? `(${booking.guest_email})` : ''}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* QR checkin code or Checked-in status */}
            {isSuccess && (
              booking.tickets?.length > 0 && booking.tickets.every((t: any) => t.status === 'used') ? (
                <div style={{
                  textAlign: 'center',
                  padding: 'var(--space-6) var(--space-4)',
                  background: 'rgba(76, 175, 80, 0.08)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--success)',
                  marginBottom: 'var(--space-6)'
                }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 48, height: 48, borderRadius: '50%', background: 'rgba(76, 175, 80, 0.15)', marginBottom: 12 }}>
                    <CheckCircle2 size={28} color="var(--success)" />
                  </div>
                  <div style={{ fontWeight: 700, color: 'var(--success)', fontSize: 'var(--text-lg)' }}>Bạn đã check-in tại rạp!</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', marginTop: 6 }}>
                    Vé này đã được nhân viên kiểm thử và quét check-in thành công. Chúc bạn xem phim vui vẻ!
                  </div>
                </div>
              ) : (
                <div style={{
                  textAlign: 'center',
                  padding: 'var(--space-6) 0',
                  background: 'var(--bg-secondary)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px dashed var(--border)',
                  marginBottom: 'var(--space-6)'
                }}>
                  <div style={{ display: 'inline-block', padding: 8, background: '#fff', borderRadius: 'var(--radius-sm)', marginBottom: 8 }}>
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${booking.booking_code}`}
                      alt="Check-in QR"
                      style={{ display: 'block', width: 160, height: 160 }}
                    />
                  </div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Mã đặt vé (Booking Code)</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: 2 }}>
                    {booking.booking_code}
                  </div>
                </div>
              )
            )}

            {/* Guest notice */}
            {!user && isSuccess && (
              <div style={{
                padding: 'var(--space-3) var(--space-4)',
                background: 'rgba(59, 130, 246, 0.08)',
                border: '1px solid rgba(59, 130, 246, 0.3)',
                borderRadius: 'var(--radius-md)',
                marginBottom: 'var(--space-6)',
                fontSize: 'var(--text-xs)',
                color: 'var(--text-secondary)',
                lineHeight: 1.5,
              }}>
                📸 <strong>Lưu ý cho khách vãng lai:</strong> Quý khách vui lòng <strong>chụp ảnh màn hình</strong> hoặc lưu lại <strong>Mã vé</strong> để quét check-in khi đến rạp xem phim.
              </div>
            )}

            {/* Price Detail */}
            <div style={{ background: 'var(--bg-tertiary)', padding: 'var(--space-4)', borderRadius: 'var(--radius-sm)', marginBottom: 'var(--space-6)', fontSize: 'var(--text-sm)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, color: 'var(--text-secondary)' }}>
                <span>Giá vé ghế ({booking.seats_count || booking.tickets?.length || 0} ghế)</span>
                <span>{Number(booking.tickets_amount).toLocaleString()}đ</span>
              </div>
              {Number(booking.fnb_amount) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, color: 'var(--text-secondary)' }}>
                  <span>Bắp nước (F&B)</span>
                  <span>{Number(booking.fnb_amount).toLocaleString()}đ</span>
                </div>
              )}
              {Number(booking.discount_amount) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, color: 'var(--success)' }}>
                  <span>Giảm giá / Khuyến mãi</span>
                  <span>-{Number(booking.discount_amount).toLocaleString()}đ</span>
                </div>
              )}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 8, display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 'var(--text-md)' }}>
                <span>Tổng tiền thanh toán</span>
                <span style={{ color: 'var(--accent-warm)' }}>{Number(booking.final_amount).toLocaleString()}đ</span>
              </div>
            </div>
          </div>
        )}

        <div className="card-footer" style={{ padding: 'var(--space-4) var(--space-6)', background: 'var(--bg-tertiary)', display: 'flex', gap: 'var(--space-3)', justifyContent: 'center', flexWrap: 'wrap' }}>
          {booking?.booking_channel === 'counter' ? (
            <Link to={`/dashboard/walk-in?vnpay_success=${bookingId}`} className="btn btn-primary btn-sm">
              Quay lại màn hình Quầy bán vé (POS) & In vé
            </Link>
          ) : isSuccess ? (
            <>
              {user ? (
                <Link to="/lich-su-dat-ve" className="btn btn-secondary btn-sm">
                  Xem lịch sử vé
                </Link>
              ) : (
                <Link to="/dang-ky" className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <UserPlus size={14} /> Đăng ký thành viên để tích điểm
                </Link>
              )}
              <Link to="/" className="btn btn-primary btn-sm">Quay lại Trang chủ</Link>
            </>
          ) : (
            <>
              <Link to={bookingId ? `/dat-ve/${booking?.screening_id}` : '/'} className="btn btn-primary btn-sm">
                Thử thanh toán lại
              </Link>
              <Link to="/" className="btn btn-ghost btn-sm">Quay lại Trang chủ</Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
