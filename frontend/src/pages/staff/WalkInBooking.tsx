import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Film, Clock, Users, ShoppingCart, CreditCard, Search, Printer, CheckCircle2, Plus, X } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';

interface Screening {
  id: number;
  start_time: string;
  price: number;
  base_price?: number;
  movie?: { title: string; duration_min: number; poster_url?: string; age_limit?: string };
  room?: { name: string };
}

interface Seat {
  id: number;
  row_label: string;
  col_number: number;
  seat_type: string;
  status?: string;
  seat_number?: number;
  price?: number;
}

export default function WalkInBooking() {
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState(1);
  const [screenings, setScreenings] = useState<Screening[]>([]);
  const [selectedScreening, setSelectedScreening] = useState<Screening | null>(null);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [selectedSeats, setSelectedSeats] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [fnbItems, setFnbItems] = useState<any[]>([]);
  const [selectedFnb, setSelectedFnb] = useState<Record<number, number>>({});
  const [customerName, setCustomerName] = useState('Khách vãng lai');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerUserId, setCustomerUserId] = useState<number | string>('');
  const [isMember, setIsMember] = useState(false);

  // Member search lookup states
  const [searchQuery, setSearchQuery] = useState('');
  const [searchingUser, setSearchingUser] = useState(false);
  const [foundUser, setFoundUser] = useState<any>(null);
  const [usePoints, setUsePoints] = useState(false);
  
  const [paymentMethod, setPaymentMethod] = useState<'cash'|'vnpay'>('cash');
  const [vnpayUrl, setVnpayUrl] = useState('');
  const [pendingBookingId, setPendingBookingId] = useState<number | null>(null);
  const [completedBooking, setCompletedBooking] = useState<any | null>(null);

  // Xử lý khi thanh toán VNPay tại quầy hoàn tất và redirect về lại dashboard
  const vnpaySuccessId = searchParams.get('vnpay_success');
  const vnpayFailedId = searchParams.get('vnpay_failed');

  useEffect(() => {
    if (vnpaySuccessId) {
      api.get(`/staff/bookings/${vnpaySuccessId}/status`)
        .then((res) => {
          if (res.data.data?.booking) {
            setCompletedBooking(res.data.data.booking);
            toast.success('Thanh toán VNPay tại quầy thành công!');
          }
        })
        .catch((err) => {
          console.error(err);
          toast.error('Không thể tải thông tin vé');
        });
      window.history.replaceState({}, document.title, '/dashboard/walk-in');
    } else if (vnpayFailedId) {
      toast.error('Giao dịch VNPay bị hủy hoặc thất bại');
      window.history.replaceState({}, document.title, '/dashboard/walk-in');
    }
  }, [vnpaySuccessId, vnpayFailedId]);

  // Client session for holding seats
  const [clientSessionId] = useState(() => Math.random().toString(36).substring(2, 15));

  // Socket.io for Real-time
  useEffect(() => {
    if (!selectedScreening) return;

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const socketUrl = apiUrl.replace('/api', '');
    const socket = io(socketUrl, { withCredentials: true });
    
    socket.emit('join_screening', selectedScreening.id);
    
    socket.on('seat_status_changed', () => {
      api.get(`/screenings/${selectedScreening.id}/seats`).then(res => setSeats(res.data.data || []));
    });

    return () => {
      socket.disconnect();
    };
  }, [selectedScreening]);

  useEffect(() => {
    api.get('/staff/checkin/screenings/today')
      .then((res: any) => {
        const list = res.data.data?.screenings || (Array.isArray(res.data.data) ? res.data.data : []);
        const now = new Date().getTime();
        const upcomingList = list.filter((s: Screening) => new Date(s.start_time).getTime() + 900000 > now);
        setScreenings(upcomingList);
      })
      .catch(() => setScreenings([]))
      .finally(() => setLoading(false));
  }, []);

  const handleSelectScreening = async (s: Screening) => {
    setSelectedScreening(s);
    setSelectedSeats([]);
    try {
      const res = await api.get(`/screenings/${s.id}/seats`);
      setSeats(res.data.data || []);
      setStep(2);
    } catch {
      toast.error('Không thể tải sơ đồ ghế');
    }
  };

  const toggleSeat = async (seatId: number) => {
    const isCurrentlySelected = selectedSeats.includes(seatId);
    if (isCurrentlySelected) {
      setSelectedSeats(prev => prev.filter(id => id !== seatId));
      try {
        await api.post('/bookings/release', {
          screening_id: selectedScreening?.id,
          seat_ids: [seatId],
          client_session_id: clientSessionId
        });
      } catch (err) {
        console.error("Lỗi giải phóng ghế:", err);
      }
    } else {
      setSelectedSeats(prev => prev.length >= 8 ? (toast.error('Tối đa 8 ghế'), prev) : [...prev, seatId]);
    }
  };

  const goToFnb = async () => {
    if (selectedSeats.length === 0) return toast.error('Chọn ít nhất 1 ghế');
    
    try {
      await api.post('/bookings/hold', {
        screening_id: selectedScreening?.id,
        seat_ids: selectedSeats,
        client_session_id: clientSessionId
      });

      const res = await api.get('/fnb');
      setFnbItems(Array.isArray(res.data.data) ? res.data.data : res.data.data?.items || []);
      setStep(3);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể giữ ghế, ghế có thể đã bị người khác chọn');
      api.get(`/screenings/${selectedScreening?.id}/seats`).then(res => setSeats(res.data.data || []));
    }
  };

  const handleLookupUser = async () => {
    if (!searchQuery.trim()) return;
    setSearchingUser(true);
    setFoundUser(null);
    setCustomerUserId('');
    try {
      const res = await api.get(`/staff/bookings/users/lookup?search=${searchQuery.trim()}`);
      const userData = res.data.data;
      setFoundUser(userData);
      setCustomerUserId(userData.id.toString());
      toast.success(`Tìm thấy thành viên: ${userData.full_name}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không tìm thấy khách hàng thành viên');
    } finally {
      setSearchingUser(false);
    }
  };

  const handleSubmitBooking = async () => {
    if (!selectedScreening) return;
    if (isMember && !customerUserId) return toast.error('Vui lòng tìm và chọn tài khoản khách hàng thành viên');
    if (!isMember && !customerName.trim()) return toast.error('Vui lòng nhập tên khách hàng');

    setSubmitting(true);
    try {
      const fnb = Object.entries(selectedFnb)
        .filter(([, qty]) => qty > 0)
        .map(([id, quantity]) => ({ fnb_item_id: Number(id), quantity }));

      const res = await api.post('/staff/bookings/walk-in', {
        screening_id: selectedScreening.id,
        seat_ids: selectedSeats,
        fnb_items: fnb,
        customer_name: isMember ? undefined : customerName.trim(),
        customer_phone: isMember ? undefined : customerPhone.trim(),
        customer_user_id: isMember ? Number(customerUserId) : undefined,
        use_points: isMember ? usePoints : false,
        payment_method: paymentMethod
      });
      
      const bookingId = res.data.data?.booking_id || res.data.data?.id;
      if (!bookingId) {
        throw new Error('Không nhận được mã đơn hàng từ hệ thống');
      }

      if (paymentMethod === 'vnpay') {
        setPendingBookingId(bookingId);
        const vnpayRes = await api.post('/payments/vnpay', {
          booking_id: bookingId,
          bankCode: 'NCB'
        });
        const payUrl = vnpayRes.data.data?.payUrl || (typeof vnpayRes.data.data === 'string' ? vnpayRes.data.data : '');
        setVnpayUrl(payUrl);
        startPolling(bookingId);
      } else {
        toast.success('Đặt vé tại quầy thành công!');
        setCompletedBooking(res.data.data);
        setSubmitting(false);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Đặt vé thất bại');
      setSubmitting(false);
    } 
  };

  const handlePrintReceipt = () => {
    const receiptEl = document.getElementById('pos-ticket-receipt-area');
    if (!receiptEl) return;

    let printIframe = document.getElementById('print-receipt-iframe') as HTMLIFrameElement;
    if (!printIframe) {
      printIframe = document.createElement('iframe');
      printIframe.id = 'print-receipt-iframe';
      printIframe.style.position = 'fixed';
      printIframe.style.right = '0';
      printIframe.style.bottom = '0';
      printIframe.style.width = '0';
      printIframe.style.height = '0';
      printIframe.style.border = 'none';
      document.body.appendChild(printIframe);
    }

    const doc = printIframe.contentWindow?.document;
    if (!doc) return;

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Vé Xem Phim - ${completedBooking?.booking_code || 'Receipt'}</title>
          <style>
            @page {
              size: 80mm auto;
              margin: 0;
            }
            body {
              margin: 0;
              padding: 12px 14px;
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Courier New', monospace, sans-serif;
              font-size: 12px;
              line-height: 1.4;
              color: #000000 !important;
              background: #ffffff !important;
              width: 76mm;
              box-sizing: border-box;
            }
            * {
              box-sizing: border-box;
              color: #000000 !important;
            }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .bold { font-weight: bold; }
          </style>
        </head>
        <body>
          ${receiptEl.innerHTML}
        </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      printIframe.contentWindow?.focus();
      printIframe.contentWindow?.print();
    }, 250);
  };

  const handleCancelVnpay = async () => {
    if (pendingBookingId) {
      try {
        await api.delete(`/bookings/${pendingBookingId}/cancel`);
      } catch (e) {
        console.error('Cancel booking error', e);
      }
    }
    setVnpayUrl('');
    setPendingBookingId(null);
    setSubmitting(false);
    toast('Đã hủy giao dịch VNPay. Bạn có thể chọn Tiền mặt để thanh toán.');
  };

  const startPolling = (bookingId: number) => {
    let attempts = 0;
    const interval = setInterval(async () => {
      attempts++;
      if (attempts > 60) {
        clearInterval(interval);
        toast.error('Giao dịch hết hạn');
        setSubmitting(false);
        setVnpayUrl('');
        setPendingBookingId(null);
        return;
      }
      try {
        const res = await api.get(`/staff/bookings/${bookingId}/status`);
        if (res.data.data.status === 'confirmed') {
          clearInterval(interval);
          toast.success('Thanh toán VNPay thành công!');
          setSubmitting(false);
          setVnpayUrl('');
          setPendingBookingId(null);
          setCompletedBooking(res.data.data.booking || res.data.data);
        } else if (res.data.data.status === 'cancelled' || res.data.data.status === 'expired') {
          clearInterval(interval);
          toast.error('Giao dịch bị hủy hoặc hết hạn');
          setSubmitting(false);
          setVnpayUrl('');
          setPendingBookingId(null);
        }
      } catch (err) {
        console.error('Polling error', err);
      }
    }, 3000);
  };

  const resetForm = () => {
    setStep(1);
    setSelectedScreening(null);
    setSelectedSeats([]);
    setSelectedFnb({});
    setCustomerName('Khách vãng lai');
    setCustomerPhone('');
    setCustomerUserId('');
    setSearchQuery('');
    setFoundUser(null);
    setUsePoints(false);
    setIsMember(false);
    setPaymentMethod('cash');
    setSubmitting(false);
    setVnpayUrl('');
    setPendingBookingId(null);
    setCompletedBooking(null);
  };

  const formatTime = (dateStr: string) =>
    new Date(dateStr).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

  const groupedSeats: Record<string, Seat[]> = {};
  seats.forEach(s => {
    const row = s.row_label || 'X';
    if (!groupedSeats[row]) groupedSeats[row] = [];
    groupedSeats[row].push(s);
  });

  const totalSeatPrice = selectedSeats.reduce((sum, id) => {
    const seat = seats.find(s => s.id === id);
    const basePrice = Number(selectedScreening?.base_price || selectedScreening?.price || 50000);
    let fallbackModifier = 1.0;
    if (seat?.seat_type === 'vip') fallbackModifier = 1.5;
    else if (seat?.seat_type === 'couple') fallbackModifier = 2.5;
    const defaultPrice = Math.round(basePrice * fallbackModifier);
    return sum + (seat?.price ?? defaultPrice);
  }, 0);

  const totalFnbPrice = Object.entries(selectedFnb).reduce((sum, [id, qty]) => {
    const item = fnbItems.find((f: any) => f.id === Number(id));
    return sum + (item?.price || 0) * qty;
  }, 0);

  const memberTier = foundUser?.member?.tier || 'silver';
  let fnbDiscount = 0;
  if (isMember) {
    if (memberTier === 'gold') fnbDiscount = Math.round(totalFnbPrice * 0.1);
    else if (memberTier === 'platinum') fnbDiscount = Math.round(totalFnbPrice * 0.2);
  }
  const availablePoints = foundUser?.member?.points || 0;
  const pointsDiscount = (isMember && usePoints) ? Math.min(availablePoints, totalSeatPrice + totalFnbPrice - fnbDiscount) : 0;
  const grandTotal = totalSeatPrice + totalFnbPrice - fnbDiscount - pointsDiscount;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Đặt vé tại Quầy</h1>
          <p>Đặt vé trực tiếp cho khách hàng tại rạp</p>
        </div>
      </div>

      <div style={{
        display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-6)',
        alignItems: 'center',
      }}>
        {[
          { num: 1, label: 'Chọn suất', icon: Film },
          { num: 2, label: 'Chọn ghế', icon: Users },
          { num: 3, label: 'Bắp nước', icon: ShoppingCart },
          { num: 4, label: 'Xác nhận', icon: CreditCard },
        ].map(({ num, label, icon: Icon }, i) => (
          <div key={num} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            {i > 0 && <div style={{ width: 32, height: 1, background: step >= num ? 'var(--accent)' : 'var(--border)' }} />}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 'var(--space-2)',
              padding: '6px 12px', borderRadius: 'var(--radius)',
              background: step === num ? 'var(--accent-light)' : step > num ? 'var(--success-light)' : 'var(--bg-tertiary)',
              color: step === num ? 'var(--accent)' : step > num ? 'var(--success)' : 'var(--text-muted)',
              fontSize: 'var(--text-sm)', fontWeight: 600,
            }}>
              <Icon size={14} />
              {label}
            </div>
          </div>
        ))}
      </div>

      {step === 1 && (
        <div className="card">
          <div className="card-header">
            <h3>Chọn suất chiếu</h3>
            <span className="badge badge-info">{screenings.length} suất hôm nay</span>
          </div>
          {loading ? (
            <div className="card-body">
              <div className="loading-spinner"><span className="spinner" /> Đang tải...</div>
            </div>
          ) : screenings.length > 0 ? (
            <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--space-3)' }}>
              {screenings.map(s => (
                <button
                  key={s.id}
                  onClick={() => handleSelectScreening(s)}
                  style={{
                    padding: 'var(--space-4)',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'border-color var(--transition-fast)',
                    fontFamily: 'var(--font-body)',
                    color: 'var(--text-primary)',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--accent)')}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
                >
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>{s.movie?.title || '—'}</div>
                  <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', display: 'flex', gap: 'var(--space-3)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={12} /> {formatTime(s.start_time)}
                    </span>
                    <span>{s.room?.name || '—'}</span>
                  </div>
                  <div style={{ fontSize: 'var(--text-sm)', color: 'var(--accent-warm)', fontWeight: 600, marginTop: 4 }}>
                    {Number(s.base_price || s.price || 0).toLocaleString()}đ
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="card-body">
              <div className="empty-state"><p>Không có suất chiếu nào hôm nay</p></div>
            </div>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="card">
          <div className="card-header">
            <h3>Chọn ghế — {selectedScreening?.movie?.title}</h3>
            <span className="badge badge-accent">{selectedSeats.length} ghế đã chọn</span>
          </div>
          <div className="card-body">
            <div style={{
              textAlign: 'center', marginBottom: 'var(--space-6)',
              padding: '6px 0', background: 'var(--bg-tertiary)',
              borderRadius: 'var(--radius-sm)', fontSize: 'var(--text-xs)',
              color: 'var(--text-muted)', letterSpacing: '4px',
            }}>
              MÀN HÌNH
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center', marginBottom: 'var(--space-6)' }}>
              {Object.entries(groupedSeats).sort().map(([row, rowSeats]) => (
                <div key={row} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{
                    width: 24, textAlign: 'center', fontSize: 'var(--text-xs)',
                    color: 'var(--text-muted)', fontWeight: 600,
                  }}>{row}</span>
                  {rowSeats.sort((a, b) => (a.col_number || a.seat_number!) - (b.col_number || b.seat_number!)).map(seat => {
                    const isBooked = seat.status === 'booked';
                    const isHeld = seat.status === 'held';
                    const isSelected = selectedSeats.includes(seat.id);
                    const isLocked = isBooked || (isHeld && !isSelected);
                    
                    let borderCol = 'var(--border)';
                    let bgCol = 'var(--bg-tertiary)';
                    let textCol = 'var(--text-secondary)';
                    let widthVal = 32;
                    let label = `${seat.col_number || seat.seat_number}`;

                    if (seat.seat_type === 'vip') {
                      borderCol = '#E6A23C';
                      bgCol = 'rgba(230, 162, 60, 0.1)';
                      textCol = '#E6A23C';
                    } else if (seat.seat_type === 'couple') {
                      borderCol = '#F56C6C';
                      bgCol = 'rgba(245, 108, 108, 0.1)';
                      textCol = '#F56C6C';
                      widthVal = 68;
                      label = `${seat.row_label}${seat.col_number || seat.seat_number}`;
                    } else if (seat.seat_type === 'disabled') {
                      borderCol = '#409EFF';
                      bgCol = 'rgba(64, 158, 255, 0.1)';
                      textCol = '#409EFF';
                    }

                    if (isSelected) {
                      bgCol = seat.seat_type === 'vip' ? '#E6A23C' : seat.seat_type === 'couple' ? '#F56C6C' : seat.seat_type === 'disabled' ? '#409EFF' : 'var(--accent)';
                      textCol = '#fff';
                      borderCol = bgCol;
                    } else if (isLocked) {
                      bgCol = 'var(--bg-hover)';
                      textCol = 'var(--text-muted)';
                      borderCol = 'transparent';
                    }

                    return (
                      <button
                        key={seat.id}
                        onClick={() => !isLocked && toggleSeat(seat.id)}
                        disabled={isLocked}
                        title={`${seat.seat_type.toUpperCase()} - ${seat.row_label}${seat.col_number || seat.seat_number} (${Number(seat.price).toLocaleString()}đ)`}
                        style={{
                          width: widthVal, height: 30, borderRadius: 'var(--radius-sm)',
                          border: `1px solid ${borderCol}`,
                          background: bgCol,
                          color: textCol,
                          cursor: isLocked ? 'not-allowed' : 'pointer', fontSize: '11px',
                          fontWeight: 600,
                          fontFamily: 'var(--font-mono)', transition: 'all var(--transition-fast)',
                          opacity: isLocked ? 0.35 : 1,
                          position: 'relative',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {isLocked ? 'X' : label}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            {(() => {
              const basePrice = Number(selectedScreening?.base_price || selectedScreening?.price || 50000);
              const vipPrice = Math.round(basePrice * 1.5);
              const couplePrice = Math.round(basePrice * 2.5);
              return (
                <div style={{ display: 'flex', gap: 'var(--space-4)', justifyContent: 'center', flexWrap: 'wrap', marginBottom: 'var(--space-6)' }}>
                  {[
                    { bg: 'var(--bg-tertiary)', bd: 'var(--border)', label: `Thường (${basePrice.toLocaleString()}đ)` },
                    { bg: 'rgba(230, 162, 60, 0.1)', bd: '#E6A23C', label: `VIP (${vipPrice.toLocaleString()}đ)` },
                    { bg: 'rgba(245, 108, 108, 0.1)', bd: '#F56C6C', label: `Couple Đôi (${couplePrice.toLocaleString()}đ)` },
                    { bg: 'rgba(64, 158, 255, 0.1)', bd: '#409EFF', label: `Ưu tiên (${basePrice.toLocaleString()}đ)` },
                    { bg: 'var(--accent)', bd: 'var(--accent)', label: 'Đang chọn' },
                    { bg: 'var(--bg-hover)', bd: 'transparent', label: 'Đã đặt', opacity: 0.35 },
                  ].map(l => (
                    <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                      <div style={{ width: 16, height: 16, borderRadius: 3, background: l.bg, border: `1px solid ${l.bd}`, opacity: l.opacity || 1 }} />
                      {l.label}
                    </div>
                  ))}
                </div>
              );
            })()}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button className="btn btn-secondary" onClick={() => setStep(1)}>Quay lại</button>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  Đã chọn: <strong style={{ color: 'var(--text-primary)' }}>{selectedSeats.length} ghế</strong>
                  {selectedSeats.length > 0 && (
                    <span style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)', marginLeft: 6 }}>
                      ({selectedSeats.map(id => {
                        const s = seats.find(seat => seat.id === id);
                        return `${s?.row_label}${s?.col_number || s?.seat_number}`;
                      }).join(', ')})
                    </span>
                  )} = {' '}
                  <strong style={{ color: 'var(--accent-warm)', fontSize: 'var(--text-md)' }}>{totalSeatPrice.toLocaleString()}đ</strong>
                </span>
                <button className="btn btn-primary" onClick={goToFnb} disabled={selectedSeats.length === 0}>
                  Tiếp tục
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="card">
          <div className="card-header">
            <h3>Bắp nước (tùy chọn)</h3>
          </div>
          <div className="card-body">
            {fnbItems.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 'var(--space-3)', marginBottom: 'var(--space-6)' }}>
                {fnbItems.map((item: any) => {
                  const qty = selectedFnb[item.id] || 0;
                  return (
                    <div key={item.id} style={{
                      padding: 'var(--space-4)', background: 'var(--bg-tertiary)',
                      border: `1px solid ${qty > 0 ? 'var(--accent-warm)' : 'var(--border)'}`,
                      borderRadius: 'var(--radius-md)',
                    }}>
                      <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', marginBottom: 2 }}>{item.name}</div>
                      <div style={{ fontSize: 'var(--text-sm)', color: 'var(--accent-warm)', fontWeight: 600, marginBottom: 'var(--space-2)' }}>
                        {Number(item.price).toLocaleString()}đ
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => setSelectedFnb(p => ({ ...p, [item.id]: Math.max(0, (p[item.id] || 0) - 1) }))}
                          disabled={qty === 0}
                        >−</button>
                        <span style={{ minWidth: 24, textAlign: 'center', fontWeight: 600 }}>{qty}</span>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => setSelectedFnb(p => ({ ...p, [item.id]: (p[item.id] || 0) + 1 }))}
                        >+</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: 'var(--space-6)' }}>
                <p>Không có mặt hàng F&B nào</p>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button className="btn btn-secondary" onClick={() => setStep(2)}>Quay lại</button>
              <button className="btn btn-primary" onClick={() => setStep(4)}>
                Tiếp tục xác nhận
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="card">
          <div className="card-header">
            <h3>Xác nhận đặt vé</h3>
          </div>
          <div className="card-body">
            <div style={{
              display: 'grid', gridTemplateColumns: '1fr 1fr',
              gap: 'var(--space-4)', marginBottom: 'var(--space-6)',
            }}>
              <div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 4 }}>Phim</div>
                <div style={{ fontWeight: 600 }}>{selectedScreening?.movie?.title}</div>
              </div>
              <div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 4 }}>Giờ chiếu</div>
                <div style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{formatTime(selectedScreening?.start_time || '')}</div>
              </div>
              <div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 4 }}>Phòng</div>
                <div style={{ fontWeight: 600 }}>{selectedScreening?.room?.name}</div>
              </div>
              <div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 4 }}>Ghế</div>
                <div style={{ fontWeight: 600 }}>
                  {selectedSeats.map(id => {
                    const seat = seats.find(s => s.id === id);
                    return seat ? `${seat.row_label}${seat.col_number}` : id;
                  }).join(', ')}
                </div>
              </div>
            </div>

            <div style={{ marginBottom: 'var(--space-5)', borderTop: '1px solid var(--border)', paddingTop: 'var(--space-4)' }}>
              <h4 style={{ marginBottom: 'var(--space-3)' }}>Thông tin người mua</h4>
              <div style={{ display: 'flex', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${!isMember ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => {
                    setIsMember(false);
                    setFoundUser(null);
                    setCustomerUserId('');
                    setUsePoints(false);
                  }}
                  style={{ flex: 1, padding: '8px' }}
                >
                  Khách vãng lai
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${isMember ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setIsMember(true)}
                  style={{ flex: 1, padding: '8px' }}
                >
                  Khách thành viên
                </button>
              </div>

              {!isMember ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: 'var(--text-xs)', marginBottom: 4 }}>Tên khách hàng *</label>
                    <input
                      type="text"
                      className="form-input"
                      style={{ padding: '6px 12px', fontSize: 'var(--text-sm)' }}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Nhập tên khách"
                      required
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: 'var(--text-xs)', marginBottom: 4 }}>Số điện thoại</label>
                    <input
                      type="text"
                      className="form-input"
                      style={{ padding: '6px 12px', fontSize: 'var(--text-sm)' }}
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Nhập SĐT khách"
                    />
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                  <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
                    <div style={{ flex: 1 }}>
                      <input
                        type="text"
                        className="form-input"
                        style={{ padding: '8px 12px', fontSize: 'var(--text-sm)' }}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Tìm theo Số điện thoại hoặc Email khách"
                        onKeyDown={(e) => e.key === 'Enter' && handleLookupUser()}
                      />
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleLookupUser}
                      disabled={searchingUser || !searchQuery.trim()}
                      style={{ minWidth: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                    >
                      {searchingUser ? <span className="spinner" style={{ width: 14, height: 14 }} /> : <Search size={14} />}
                      Tìm kiếm
                    </button>
                  </div>

                  {foundUser && (
                    <div style={{
                      padding: 'var(--space-4)',
                      background: 'var(--bg-tertiary)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-md)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <div>Họ tên: <strong>{foundUser.full_name}</strong></div>
                        <span className="badge badge-warning" style={{ fontSize: '10px' }}>Hạng: {foundUser.member?.tier?.toUpperCase()}</span>
                      </div>
                      <div>SĐT: <span>{foundUser.phone || '—'}</span> | Email: <span>{foundUser.email || '—'}</span></div>
                      
                      {foundUser.member && foundUser.member.points > 0 ? (
                        <div style={{
                          marginTop: 6,
                          paddingTop: 8,
                          borderTop: '1px solid var(--border)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between'
                        }}>
                          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                            Điểm tích lũy khả dụng: <strong>{foundUser.member.points.toLocaleString()}</strong> điểm
                          </div>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 'var(--text-xs)' }}>
                            <input
                              type="checkbox"
                              checked={usePoints}
                              onChange={(e) => setUsePoints(e.target.checked)}
                              style={{ width: 16, height: 16 }}
                            />
                            Dùng điểm trừ tiền
                          </label>
                        </div>
                      ) : (
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 4 }}>
                          Điểm tích lũy: 0 điểm
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div style={{
              padding: 'var(--space-4)', background: 'var(--bg-tertiary)',
              borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-6)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-2)', fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-primary)' }}>
                <span>Tiền vé ({selectedSeats.length} ghế)</span>
                <span style={{ color: 'var(--accent-warm)' }}>{totalSeatPrice.toLocaleString()}đ</span>
              </div>
              {/* Detailed seat item lines */}
              <div style={{ paddingLeft: 'var(--space-2)', marginBottom: 'var(--space-3)', borderLeft: '2px solid var(--border)' }}>
                {selectedSeats.map(id => {
                  const s = seats.find(seat => seat.id === id);
                  const basePrice = Number(selectedScreening?.base_price || selectedScreening?.price || 50000);
                  let fallbackModifier = 1.0;
                  if (s?.seat_type === 'vip') fallbackModifier = 1.5;
                  else if (s?.seat_type === 'couple') fallbackModifier = 2.5;
                  const seatPrice = s?.price ?? Math.round(basePrice * fallbackModifier);
                  const typeLabel = s?.seat_type === 'vip' ? 'VIP' : s?.seat_type === 'couple' ? 'Couple Đôi' : s?.seat_type === 'disabled' ? 'Ưu tiên' : 'Thường';
                  return (
                    <div key={id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', marginBottom: 2 }}>
                      <span>• Ghế {s ? `${s.row_label}${s.col_number || s.seat_number}` : id} ({typeLabel})</span>
                      <span>{seatPrice.toLocaleString()}đ</span>
                    </div>
                  );
                })}
              </div>
              {totalFnbPrice > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-2)', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  <span>Bắp nước</span>
                  <span>{totalFnbPrice.toLocaleString()}đ</span>
                </div>
              )}
              {fnbDiscount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-2)', fontSize: 'var(--text-sm)', color: 'var(--success)' }}>
                  <span>Chiết khấu hạng ({memberTier.toUpperCase()} -10/20% F&B)</span>
                  <span>-{fnbDiscount.toLocaleString()}đ</span>
                </div>
              )}
              {pointsDiscount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-2)', fontSize: 'var(--text-sm)', color: 'var(--success)' }}>
                  <span>Tiêu điểm tích lũy</span>
                  <span>-{pointsDiscount.toLocaleString()}đ</span>
                </div>
              )}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 'var(--space-2)', display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 'var(--text-lg)' }}>
                <span>Tổng cộng</span>
                <span style={{ color: 'var(--accent-warm)' }}>{grandTotal.toLocaleString()}đ</span>
              </div>
            </div>

            {/* Payment Methods */}
            <div style={{ marginBottom: 'var(--space-6)' }}>
              <h4 style={{ marginBottom: 'var(--space-3)' }}>Phương thức thanh toán</h4>
              <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                <button 
                  className={`btn ${paymentMethod === 'cash' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setPaymentMethod('cash')}
                  style={{ flex: 1 }}
                >
                  Tiền mặt
                </button>
                <button 
                  className={`btn ${paymentMethod === 'vnpay' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setPaymentMethod('vnpay')}
                  style={{ flex: 1 }}
                >
                  Chuyển khoản (VNPay)
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {vnpayUrl ? (
                <div style={{ padding: 'var(--space-4)', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                  <div style={{ display: 'inline-block', padding: '10px', background: '#ffffff', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-3)', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(vnpayUrl)}`}
                      alt="VNPay QR"
                      style={{ display: 'block', width: 180, height: 180 }}
                    />
                  </div>
                  <div className="spinner" style={{ width: 20, height: 20, margin: '0 auto var(--space-2)', borderWidth: 2 }} />
                  <p style={{ fontWeight: 600, color: 'var(--accent-warm)', marginBottom: 'var(--space-1)', fontSize: 'var(--text-sm)' }}>
                    Đang chờ khách quét mã thanh toán qua Mobile Banking / VNPay...
                  </p>
                  <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-3)' }}>
                    Số tiền cần thanh toán: <strong style={{ color: 'var(--accent-warm)' }}>{grandTotal.toLocaleString()}đ</strong>
                  </p>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', justifyContent: 'center', flexWrap: 'wrap' }}>
                    <a href={vnpayUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                      Mở tab VNPay Sandbox thử nghiệm
                    </a>
                    <button type="button" className="btn btn-outline btn-sm" onClick={handleCancelVnpay} style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}>
                      Hủy chờ VNPay / Đổi sang Tiền mặt
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                  <button className="btn btn-secondary" onClick={() => setStep(3)}>Quay lại</button>
                  <button className="btn btn-primary btn-lg" onClick={handleSubmitBooking} disabled={submitting}>
                    {submitting && <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />}
                    {paymentMethod === 'vnpay' ? 'Tạo mã thanh toán' : 'Xác nhận đặt vé'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL HÓA ĐƠN & IN VÉ TẠI QUẦY (POS RECEIPT MODAL) ─── */}
      {completedBooking && (
        <div className="modal-overlay" style={{ zIndex: 9999, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(6px)' }}>
          <div className="modal" style={{ maxWidth: 520, width: '100%', maxHeight: '92vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
            
            {/* Modal Header */}
            <div className="modal-header no-print" style={{ borderBottom: '1px solid var(--border)', padding: 'var(--space-3) var(--space-4)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <CheckCircle2 size={22} style={{ color: 'var(--success)' }} />
                <h3 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>Đặt vé thành công!</h3>
              </div>
              <button className="btn btn-ghost btn-icon" onClick={resetForm} title="Đóng & Đặt vé mới">
                <X size={18} />
              </button>
            </div>

            {/* Modal Body: Ticket Receipt Area */}
            <div className="modal-body" style={{ overflowY: 'auto', padding: 'var(--space-4)' }}>
              <div
                id="pos-ticket-receipt-area"
                style={{
                  background: '#ffffff',
                  color: '#111827',
                  padding: '24px 20px',
                  borderRadius: 'var(--radius-md)',
                  fontFamily: 'var(--font-mono, monospace), sans-serif',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.25)',
                  fontSize: '13px',
                  lineHeight: 1.5,
                }}
              >
                {/* Cinema Brand Header */}
                <div style={{ textAlign: 'center', marginBottom: 16 }}>
                  <div style={{ fontSize: '18px', fontWeight: 800, letterSpacing: '1px', textTransform: 'uppercase', color: '#E50914' }}>
                    VIECINEMA
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: 600, color: '#374151', marginTop: 2 }}>
                    {completedBooking.screening?.room?.cinema?.name || 'Rạp CGV Vincom'}
                  </div>
                  <div style={{ fontSize: '11px', color: '#6B7280', marginTop: 2 }}>
                    {completedBooking.screening?.room?.cinema?.address || completedBooking.screening?.room?.cinema?.cluster?.name || 'Hà Nội'}
                  </div>
                  <div style={{ display: 'inline-block', margin: '8px auto 0', padding: '2px 8px', background: '#F3F4F6', borderRadius: 4, fontSize: '11px', fontWeight: 700, letterSpacing: '0.5px' }}>
                    VÉ XEM PHIM & HÓA ĐƠN
                  </div>
                </div>

                <div style={{ borderTop: '1px dashed #9CA3AF', margin: '12px 0' }} />

                {/* Movie & Showtime Info */}
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: '15px', fontWeight: 800, color: '#111827', textTransform: 'uppercase' }}>
                    {completedBooking.screening?.movie?.title || 'Phim'}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#4B5563', marginTop: 4 }}>
                    <span>Phòng: <strong>{completedBooking.screening?.room?.name || 'Phòng 1'}</strong></span>
                    <span>Thời lượng: {completedBooking.screening?.movie?.duration_min || 120}p</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#4B5563', marginTop: 2 }}>
                    <span>Ngày: <strong>{completedBooking.screening?.start_time ? new Date(completedBooking.screening.start_time).toLocaleDateString('vi-VN') : 'Hôm nay'}</strong></span>
                    <span>Giờ chiếu: <strong style={{ fontSize: '13px', color: '#DC2626' }}>{completedBooking.screening?.start_time ? formatTime(completedBooking.screening.start_time) : '--:--'}</strong></span>
                  </div>
                </div>

                <div style={{ borderTop: '1px dashed #9CA3AF', margin: '12px 0' }} />

                {/* Seats List */}
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontWeight: 700, fontSize: '12px', color: '#374151', marginBottom: 6, textTransform: 'uppercase' }}>
                    Danh sách ghế ({completedBooking.tickets?.length || completedBooking.seats?.length || 0} vé):
                  </div>
                  {completedBooking.tickets && completedBooking.tickets.length > 0 ? (
                    completedBooking.tickets.map((t: any) => (
                      <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: 3 }}>
                        <span>Ghế: <strong>{t.seat_label}</strong> ({t.seat_type?.toUpperCase() || 'STANDARD'})</span>
                        <span>{Number(t.price).toLocaleString()}đ</span>
                      </div>
                    ))
                  ) : (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                      <span>Ghế: <strong>{completedBooking.seats?.join(', ')}</strong></span>
                      <span>{Number(completedBooking.tickets_amount || totalSeatPrice).toLocaleString()}đ</span>
                    </div>
                  )}
                </div>

                {/* F&B List */}
                {completedBooking.fnb_details && completedBooking.fnb_details.length > 0 && (
                  <>
                    <div style={{ borderTop: '1px dashed #9CA3AF', margin: '12px 0' }} />
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontWeight: 700, fontSize: '12px', color: '#374151', marginBottom: 6, textTransform: 'uppercase' }}>
                        Bắp nước & Combo:
                      </div>
                      {completedBooking.fnb_details.map((f: any) => (
                        <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: 3 }}>
                          <span>{f.name} x {f.quantity}</span>
                          <span>{Number(f.total || f.price * f.quantity).toLocaleString()}đ</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                <div style={{ borderTop: '1px dashed #9CA3AF', margin: '12px 0' }} />

                {/* Financial Summary */}
                <div style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#4B5563', marginBottom: 3 }}>
                    <span>Tiền vé:</span>
                    <span>{Number(completedBooking.tickets_amount || totalSeatPrice).toLocaleString()}đ</span>
                  </div>
                  {Number(completedBooking.fnb_amount || totalFnbPrice) > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#4B5563', marginBottom: 3 }}>
                      <span>Tiền bắp nước:</span>
                      <span>{Number(completedBooking.fnb_amount || totalFnbPrice).toLocaleString()}đ</span>
                    </div>
                  )}
                  {Number(completedBooking.discount_amount || 0) > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#16A34A', marginBottom: 3 }}>
                      <span>Chiết khấu / Giảm giá:</span>
                      <span>-{Number(completedBooking.discount_amount).toLocaleString()}đ</span>
                    </div>
                  )}
                  <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: 6, marginTop: 6, display: 'flex', justifyContent: 'space-between', fontSize: '15px', fontWeight: 800, color: '#111827' }}>
                    <span>TỔNG THANH TOÁN:</span>
                    <span style={{ color: '#DC2626' }}>{Number(completedBooking.final_amount).toLocaleString()}đ</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#6B7280', marginTop: 4 }}>
                    <span>Phương thức:</span>
                    <strong style={{ color: '#111827' }}>
                      {completedBooking.payment_method === 'vnpay' ? 'CHUYỂN KHOẢN (VNPAY)' : 'TIỀN MẶT (CASH)'}
                    </strong>
                  </div>
                </div>

                <div style={{ borderTop: '1px dashed #9CA3AF', margin: '12px 0' }} />

                {/* Barcode & Booking Code */}
                <div style={{ textAlign: 'center', margin: '14px 0 10px' }}>
                  {/* Stylized Barcode Graphic */}
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 2, height: 32, margin: '0 auto 6px', opacity: 0.85 }}>
                    {[3,1,2,4,1,3,2,1,4,2,3,1,2,3,1,4,2,1,3,2,4,1,3,2,1,3].map((w, idx) => (
                      <div key={idx} style={{ width: w, height: '100%', background: '#000' }} />
                    ))}
                  </div>
                  <div style={{ fontSize: '15px', fontWeight: 800, letterSpacing: '2px', color: '#111827' }}>
                    MÃ ĐƠN: {completedBooking.booking_code}
                  </div>
                </div>

                <div style={{ borderTop: '1px dashed #9CA3AF', margin: '12px 0' }} />

                {/* Footer Info */}
                <div style={{ fontSize: '11px', color: '#6B7280', display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <div>Khách hàng: <strong>{completedBooking.guest_name || completedBooking.customer_name || completedBooking.user?.full_name || 'Khách vãng lai'}</strong></div>
                  <div>Thu ngân: <strong>{completedBooking.staff_name || 'Nhân viên quầy'}</strong></div>
                  <div>Thời gian xuất vé: {new Date(completedBooking.booked_at || Date.now()).toLocaleString('vi-VN')}</div>
                  <div style={{ textAlign: 'center', fontStyle: 'italic', marginTop: 8, fontSize: '10.5px', color: '#9CA3AF' }}>
                    Quý khách vui lòng kiểm tra vé và có mặt trước giờ chiếu 15 phút. Chúc quý khách xem phim vui vẻ!
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer Controls */}
            <div className="modal-footer no-print" style={{ borderTop: '1px solid var(--border)', padding: 'var(--space-3) var(--space-4)', display: 'flex', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
              <button className="btn btn-secondary" onClick={resetForm} style={{ flex: 1 }}>
                <Plus size={16} /> Đặt vé tiếp theo
              </button>
              <button
                className="btn btn-primary"
                onClick={handlePrintReceipt}
                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: '#16A34A', borderColor: '#16A34A' }}
              >
                <Printer size={16} /> In Vé / Xuất PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── PRINT CSS INJECTION ─── */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #pos-ticket-receipt-area, #pos-ticket-receipt-area * {
            visibility: visible !important;
          }
          #pos-ticket-receipt-area {
            position: fixed !important;
            left: 50% !important;
            top: 10px !important;
            transform: translateX(-50%) !important;
            width: 80mm !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 12px !important;
            background: #ffffff !important;
            color: #000000 !important;
            box-shadow: none !important;
            border: none !important;
            z-index: 999999 !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
