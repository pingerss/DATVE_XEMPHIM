import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Clock, MapPin, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../stores/authStore';
import { io } from 'socket.io-client';

export default function BookingPage() {
  const { screeningId } = useParams();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [screening, setScreening] = useState<any>(null);
  const [seats, setSeats] = useState<any[]>([]);
  const [selectedSeats, setSelectedSeats] = useState<number[]>([]);
  const [fnbItems, setFnbItems] = useState<any[]>([]);
  const [selectedFnb, setSelectedFnb] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [bookingResult, setBookingResult] = useState<any>(null);
  const [countdown, setCountdown] = useState(0);
  const [holdingSeats, setHoldingSeats] = useState(false);

  // Guest checkout
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');

  const [clientSessionId] = useState(() => {
    let id = sessionStorage.getItem('client_session_id');
    if (!id) {
      id = 'client_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
      sessionStorage.setItem('client_session_id', id);
    }
    return id;
  });

  // Coupon & Points states
  const [promoCode, setPromoCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [verifyingPromo, setVerifyingPromo] = useState(false);

  const [usePoints, setUsePoints] = useState(false);
  const [availablePromos, setAvailablePromos] = useState<any[]>([]);
  const [showPromoModal, setShowPromoModal] = useState(false);

  const { isAuthenticated, user, fetchMe } = useAuthStore();

  // Khôi phục ghế đã chọn và combo bắp nước nếu chuyển hướng đăng nhập
  useEffect(() => {
    const savedSeats = sessionStorage.getItem(`pending_seats_${screeningId}`);
    const savedFnb = sessionStorage.getItem(`pending_fnb_${screeningId}`);
    const savedStep = sessionStorage.getItem(`pending_step_${screeningId}`);
    const savedCountdown = sessionStorage.getItem(`pending_countdown_${screeningId}`);

    if (savedSeats) {
      setSelectedSeats(JSON.parse(savedSeats));
      sessionStorage.removeItem(`pending_seats_${screeningId}`);
    }
    if (savedFnb) {
      setSelectedFnb(JSON.parse(savedFnb));
      sessionStorage.removeItem(`pending_fnb_${screeningId}`);
    }
    if (savedStep) {
      setStep(Number(savedStep));
      sessionStorage.removeItem(`pending_step_${screeningId}`);
    }
    if (savedCountdown) {
      setCountdown(Number(savedCountdown));
      sessionStorage.removeItem(`pending_countdown_${screeningId}`);
    }
  }, [screeningId]);

  useEffect(() => {
    if (!screeningId) return;
    Promise.all([
      api.get(`/screenings/${screeningId}`),
      api.get(`/screenings/${screeningId}/seats`),
      api.get('/fnb'),
    ])
      .then(async ([sRes, seatsRes, fnbRes]) => {
        const scr = sRes.data.data;
        setScreening(scr);
        setSeats(seatsRes.data.data || []);
        setFnbItems(Array.isArray(fnbRes.data.data) ? fnbRes.data.data : fnbRes.data.data?.items || []);

        const cinemaId = scr?.room?.cinema_id || scr?.room?.cinema?.id;
        if (cinemaId) {
          try {
            const promoRes = await api.get(`/promotions?cinema_id=${cinemaId}`);
            setAvailablePromos(promoRes.data.data || []);
          } catch {
            setAvailablePromos([]);
          }
        } else {
          setAvailablePromos([]);
        }
      })
      .catch(() => toast.error('Không thể tải thông tin suất chiếu'))
      .finally(() => setLoading(false));

    // Setup Socket.io
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const socketUrl = apiUrl.replace('/api', '');
    const socket = io(socketUrl, { withCredentials: true });

    socket.emit('join_screening', screeningId);

    socket.on('seat_status_changed', () => {
      api.get(`/screenings/${screeningId}/seats`).then(res => setSeats(res.data.data || []));
    });

    return () => {
      socket.disconnect();
    };
  }, [screeningId]);

  // Làm mới thông tin thành viên (điểm, hạng) khi người dùng đổi bước
  useEffect(() => {
    if (isAuthenticated) {
      fetchMe().catch(() => { });
    }
  }, [isAuthenticated, fetchMe, step]);

  // Countdown timer
  useEffect(() => {
    if (step < 2) return;
    if (bookingResult && step === 4) {
      // Ở bước 4, countdown không reset mà tiếp tục đếm xuống dựa trên expires_at
      // Tuy nhiên nếu đã set initial countdown từ api response ở handleBooking rồi thì cứ để nó chạy
    }

    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev === 60) {
          toast.error('Bạn còn 1 phút để hoàn tất thanh toán trước khi ghế bị hủy!', { icon: '⏱️', duration: 5000 });
        }
        if (prev <= 1) {
          clearInterval(timer);
          toast.error('Hết thời gian giữ ghế!');
          setStep(1);
          setSelectedSeats([]);
          // Tải lại sơ đồ ghế
          api.get(`/screenings/${screeningId}/seats`).then(res => setSeats(res.data.data || []));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [step, bookingResult, screeningId]);

  const toggleSeat = async (seatId: number) => {
    const isCurrentlySelected = selectedSeats.includes(seatId);

    if (isCurrentlySelected) {
      setSelectedSeats(prev => prev.filter(id => id !== seatId));
      try {
        await api.post('/bookings/release', {
          screening_id: Number(screeningId),
          seat_ids: [seatId],
          client_session_id: clientSessionId
        });
      } catch (err) {
        console.error("Lỗi khi giải phóng ghế:", err);
      }
    } else {
      if (selectedSeats.length >= 1) {
        toast.error('Chỉ được chọn tối đa 1 ghế!');
        return;
      }
      setSelectedSeats(prev => [...prev, seatId]);
    }
  };

  const handleProceedToStep2 = async () => {
    if (selectedSeats.length === 0) return;
    if (selectedSeats.length > 1) {
      toast.error('Chỉ được chọn tối đa 1 ghế!');
      return;
    }
    setHoldingSeats(true);
    try {
      await api.post('/bookings/hold', {
        screening_id: Number(screeningId),
        seat_ids: selectedSeats,
        client_session_id: clientSessionId
      });
      setCountdown(300); // Khởi tạo đếm ngược 5 phút
      setStep(2);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể giữ ghế, ghế đã bị người khác chọn');
      // Tải lại sơ đồ ghế
      api.get(`/screenings/${screeningId}/seats`).then(res => setSeats(res.data.data || []));
    } finally {
      setHoldingSeats(false);
    }
  };

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return;
    setVerifyingPromo(true);
    const cinemaId = screening?.room?.cinema_id || screening?.room?.cinema?.id;
    try {
      const res = await api.post('/promotions/verify', {
        code: promoCode.trim().toUpperCase(),
        booking_amount: grandTotal,
        movie_id: screening?.movie_id,
        seats_count: selectedSeats.length,
        screening_id: screening?.id,
        cinema_id: cinemaId,
      });
      const discount = res.data.data?.discount_amount || 0;
      setDiscountAmount(discount);
      setAppliedPromo(res.data.data?.code || promoCode.trim().toUpperCase());
      toast.success(`Đã áp dụng mã giảm giá: Giảm ${discount.toLocaleString()}đ`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể áp dụng mã giảm giá');
      setDiscountAmount(0);
      setAppliedPromo(null);
    } finally {
      setVerifyingPromo(false);
    }
  };

  const handleRemovePromo = () => {
    setPromoCode('');
    setDiscountAmount(0);
    setAppliedPromo(null);
    toast.success('Đã hủy áp dụng mã giảm giá');
  };

  const handleBooking = async () => {
    if (!screeningId || selectedSeats.length === 0) return;
    if (selectedSeats.length > 1) {
      toast.error('Chỉ được chọn tối đa 1 ghế!');
      return;
    }

    if (!isAuthenticated) {
      if (!guestName.trim() || !guestEmail.trim()) {
        toast.error('Vui lòng nhập họ tên và email để nhận vé!');
        return;
      }
    }

    setSubmitting(true);
    try {
      const fnb = Object.entries(selectedFnb)
        .filter(([, qty]) => qty > 0)
        .map(([id, quantity]) => ({ fnb_item_id: Number(id), quantity }));

      const res = await api.post('/bookings', {
        screening_id: Number(screeningId),
        seat_ids: selectedSeats,
        fnb_items: fnb,
        promotion_code: appliedPromo || undefined,
        use_points: usePoints,
        client_session_id: clientSessionId,
        guest_name: !isAuthenticated ? guestName.trim() : undefined,
        guest_email: !isAuthenticated ? guestEmail.trim() : undefined,
      });

      setBookingResult(res.data.data);
      // Cập nhật lại countdown 15 phút từ Backend
      if (res.data.data?.expires_at) {
        const remaining = Math.floor((new Date(res.data.data.expires_at).getTime() - Date.now()) / 1000);
        setCountdown(remaining > 0 ? remaining : 900);
      } else {
        setCountdown(900);
      }
      setStep(4);
      toast.success('Đặt vé thành công!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Đặt vé thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayment = async (method: 'vnpay' | 'momo') => {
    const bookingId = bookingResult?.booking_id || bookingResult?.booking?.id;
    if (!bookingId) return;
    try {
      const res = await api.post(`/payments/${method}`, {
        booking_id: bookingId,
      });
      const url = res.data.data?.payment_url || res.data.data?.payUrl || res.data.data?.payUrl;
      if (url) window.location.href = url;
      else toast.error('Không thể tạo link thanh toán');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Lỗi thanh toán');
    }
  };

  if (loading) {
    return <div className="loading-spinner" style={{ minHeight: '60vh' }}><span className="spinner" /> Đang tải...</div>;
  }

  if (!screening) {
    return <div className="empty-state" style={{ minHeight: '60vh' }}><p>Không tìm thấy suất chiếu</p></div>;
  }

  const groupedSeats: Record<string, any[]> = {};
  seats.forEach(s => {
    const row = s.row_label || 'X';
    if (!groupedSeats[row]) groupedSeats[row] = [];
    groupedSeats[row].push(s);
  });

  const totalSeatPrice = selectedSeats.reduce((sum, id) => {
    const seat = seats.find(s => s.id === id);
    return sum + (seat?.price || 0);
  }, 0);
  const totalFnbPrice = Object.entries(selectedFnb).reduce((sum, [id, qty]) => {
    const item = fnbItems.find((f: any) => f.id === Number(id));
    return sum + (item?.price || 0) * qty;
  }, 0);
  const grandTotal = totalSeatPrice + totalFnbPrice;

  // Giảm giá F&B theo hạng thành viên
  const memberTier = user?.member?.tier || 'silver';
  let fnbDiscount = 0;
  if (memberTier === 'gold') {
    fnbDiscount = Math.round(totalFnbPrice * 0.1);
  } else if (memberTier === 'platinum') {
    fnbDiscount = Math.round(totalFnbPrice * 0.2);
  }

  // Giảm giá từ điểm tích lũy
  const availablePoints = user?.member?.points || 0;
  const pointsDiscount = usePoints ? Math.min(availablePoints, Math.max(0, grandTotal - discountAmount - fnbDiscount)) : 0;

  const totalDiscountAmount = discountAmount + fnbDiscount + pointsDiscount;
  const finalAmount = Math.max(0, grandTotal - totalDiscountAmount);

  const formatCountdown = () => {
    const m = Math.floor(countdown / 60);
    const s = countdown % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div style={{ maxWidth: 'var(--max-content)', margin: '0 auto', padding: 'var(--space-6) var(--space-8)' }}>
      {/* Screening info bar */}
      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-body" style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-4)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-5)' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 'var(--text-lg)' }}>{screening?.movie?.title || '—'}</div>
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', display: 'flex', gap: 'var(--space-4)', marginTop: 4, flexWrap: 'wrap' }}>
                {screening?.start_time && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={12} />
                    {new Date(screening.start_time.replace(' ', 'T')).toLocaleString('vi-VN', {
                      day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', year: 'numeric'
                    })}
                  </span>
                )}
                {screening?.room && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <MapPin size={12} />
                    <strong style={{ color: 'var(--text-primary)' }}>
                      {screening.room.cinema?.name || screening.room.cluster?.name || ''}
                    </strong>
                    {screening.room.cinema?.address && (
                      <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>
                        ({screening.room.cinema.address})
                      </span>
                    )}
                    <span>— {screening.room.name} ({screening.room.type?.toUpperCase()})</span>
                  </span>
                )}
              </div>
            </div>
          </div>
          {step < 4 && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 'var(--space-2)',
              padding: '6px 12px', background: countdown < 120 ? 'var(--danger-light)' : 'var(--bg-tertiary)',
              borderRadius: 'var(--radius)', fontFamily: 'var(--font-mono)', fontWeight: 700,
              color: countdown < 120 ? 'var(--danger)' : 'var(--text-primary)',
            }}>
              <AlertCircle size={14} />
              {formatCountdown()}
            </div>
          )}
        </div>
      </div>

      {/* Step 1 — Seat selection */}
      {step === 1 && (
        <div className="card">
          <div className="card-header">
            <h3>Chọn ghế</h3>
            <span className="badge badge-accent">{selectedSeats.length} ghế</span>
          </div>
          <div className="card-body">
            <div style={{ textAlign: 'center', marginBottom: 'var(--space-6)', padding: '6px 0', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', letterSpacing: '4px' }}>
              MÀN HÌNH
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center', marginBottom: 'var(--space-6)' }}>
              {Object.entries(groupedSeats).sort().map(([row, rowSeats]) => (
                <div key={row} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 24, textAlign: 'center', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', fontWeight: 600 }}>{row}</span>
                  {rowSeats.sort((a: any, b: any) => (a.col_number || a.seat_number) - (b.col_number || b.seat_number)).map((seat: any) => {
                    const isBooked = seat.status === 'booked';
                    const isHeld = seat.status === 'held';
                    const isSelected = selectedSeats.includes(seat.id);
                    const isLocked = isBooked || (isHeld && !isSelected);

                    // Xác định màu sắc & kích thước theo loại ghế
                    let borderCol = 'var(--border)';
                    let bgCol = 'var(--bg-tertiary)';
                    let textCol = 'var(--text-secondary)';
                    let widthVal = 32;
                    let label = `${seat.col_number || seat.seat_number}`;

                    if (seat.seat_type === 'vip') {
                      borderCol = '#E6A23C'; // Vàng cam
                      bgCol = 'rgba(230, 162, 60, 0.1)';
                      textCol = '#E6A23C';
                    } else if (seat.seat_type === 'couple') {
                      borderCol = '#F56C6C'; // Đỏ hồng
                      bgCol = 'rgba(245, 108, 108, 0.1)';
                      textCol = '#F56C6C';
                      widthVal = 68; // Ghế đôi rộng gấp đôi
                      label = `${seat.row_label}${seat.col_number || seat.seat_number}`;
                    } else if (seat.seat_type === 'disabled') {
                      borderCol = '#409EFF'; // Xanh dương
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
                      <button key={seat.id} onClick={() => !isLocked && toggleSeat(seat.id)} disabled={isLocked}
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
                        title={`${seat.seat_type.toUpperCase()} - ${seat.row_label}${seat.col_number || seat.seat_number} (${Number(seat.price).toLocaleString()}đ)`}
                      >
                        {isLocked ? 'X' : label}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-4)', justifyContent: 'center', flexWrap: 'wrap', marginBottom: 'var(--space-6)' }}>
              {[
                { bg: 'var(--bg-tertiary)', bd: 'var(--border)', label: 'Thường' },
                { bg: 'rgba(230, 162, 60, 0.1)', bd: '#E6A23C', label: 'VIP' },
                { bg: 'rgba(245, 108, 108, 0.1)', bd: '#F56C6C', label: 'Couple (Đôi)' },
                { bg: 'rgba(64, 158, 255, 0.1)', bd: '#409EFF', label: 'Ưu tiên' },
                { bg: 'var(--accent)', bd: 'var(--accent)', label: 'Đang chọn' },
                { bg: 'var(--bg-hover)', bd: 'transparent', label: 'Đã đặt', opacity: 0.35 },
              ].map(l => (
                <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                  <div style={{ width: 16, height: 16, borderRadius: 3, background: l.bg, border: `1px solid ${l.bd}`, opacity: l.opacity || 1 }} />
                  {l.label}
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 'var(--space-4)', borderTop: '1px solid var(--border)' }}>
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                Ghế đã chọn ({selectedSeats.length}):{' '}
                <strong style={{ color: 'var(--accent-warm)' }}>{totalSeatPrice.toLocaleString()}đ</strong>
              </span>
              <button className="btn btn-primary" onClick={handleProceedToStep2} disabled={selectedSeats.length === 0 || holdingSeats}>
                {holdingSeats ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : 'Tiếp tục'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 2 — F&B */}
      {step === 2 && (
        <div className="card">
          <div className="card-header"><h3>Bắp nước (tùy chọn)</h3></div>
          <div className="card-body">
            {fnbItems.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 'var(--space-3)', marginBottom: 'var(--space-6)' }}>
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
                        <button className="btn btn-ghost btn-sm" onClick={() => setSelectedFnb(p => ({ ...p, [item.id]: Math.max(0, (p[item.id] || 0) - 1) }))} disabled={qty === 0}>−</button>
                        <span style={{ minWidth: 24, textAlign: 'center', fontWeight: 600 }}>{qty}</span>
                        <button className="btn btn-ghost btn-sm" onClick={() => setSelectedFnb(p => ({ ...p, [item.id]: (p[item.id] || 0) + 1 }))}>+</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: 'var(--space-4)' }}><p>Không có mặt hàng F&B</p></div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button className="btn btn-secondary" onClick={() => setStep(1)}>Quay lại</button>
              <button className="btn btn-primary" onClick={() => setStep(3)}>Xác nhận</button>
            </div>
          </div>
        </div>
      )}

      {/* Step 3 — Confirm */}
      {step === 3 && (
        <div className="card">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3>Xác nhận đặt vé</h3>
            {user?.member && (
              <span className="badge badge-warning" style={{ fontSize: 'var(--text-xs)' }}>
                Hạng: {user.member.tier.toUpperCase()}
              </span>
            )}
          </div>
          <div className="card-body">
            {/* Promo Code Input & Modal Select */}
            <div style={{ marginBottom: 'var(--space-5)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label className="form-label" style={{ margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                  Mã khuyến mãi (Voucher)
                </label>
                {availablePromos.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm"
                    onClick={() => setShowPromoModal(true)}
                    style={{ padding: 0, fontSize: 'var(--text-xs)', height: 'auto' }}
                  >
                    Chọn Voucher từ ví
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
                <input
                  className="form-input"
                  style={{ textTransform: 'uppercase', fontFamily: 'var(--font-mono)', flex: 1 }}
                  placeholder="Nhập mã giảm giá"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  disabled={appliedPromo !== null}
                />
                {appliedPromo ? (
                  <button className="btn btn-danger" onClick={handleRemovePromo} style={{ minWidth: 80 }}>Hủy</button>
                ) : (
                  <button className="btn btn-secondary" onClick={handleApplyPromo} disabled={verifyingPromo || !promoCode.trim()} style={{ minWidth: 100 }}>
                    {verifyingPromo ? <span className="spinner" style={{ width: 14, height: 14 }} /> : 'Áp dụng'}
                  </button>
                )}
              </div>
            </div>

            {/* Loyalty points discount option */}
            {isAuthenticated && user?.member && user.member.points > 0 && (
              <div style={{
                padding: 'var(--space-4)',
                background: 'var(--bg-tertiary)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)',
                marginBottom: 'var(--space-5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>Sử dụng điểm tích lũy</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 2 }}>
                    Bạn đang có <strong>{user.member.points.toLocaleString()}</strong> điểm (Quy đổi: 1 điểm = 1đ)
                  </div>
                </div>
                <label className="switch-label" style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={usePoints}
                    onChange={(e) => setUsePoints(e.target.checked)}
                    style={{ width: 18, height: 18, cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>Dùng điểm</span>
                </label>
              </div>
            )}

            {/* Guest Form */}
            {!isAuthenticated && (
              <div style={{ padding: 'var(--space-4)', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', marginBottom: 'var(--space-5)' }}>
                <h4 style={{ marginBottom: 'var(--space-3)' }}>Thông tin nhận vé</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                  <div>
                    <label className="form-label" style={{ fontSize: 'var(--text-xs)' }}>Họ tên</label>
                    <input className="form-input" value={guestName} onChange={e => setGuestName(e.target.value)} placeholder="Nhập họ tên..." />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: 'var(--text-xs)' }}>Email (để nhận mã QR)</label>
                    <input className="form-input" type="email" value={guestEmail} onChange={e => setGuestEmail(e.target.value)} placeholder="Nhập email..." />
                  </div>
                </div>
                <div style={{ marginTop: 'var(--space-3)', fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
                  Hoặc <button className="btn btn-link" style={{ padding: 0, height: 'auto', display: 'inline', color: 'var(--accent-warm)' }} onClick={() => {
                    sessionStorage.setItem(`pending_seats_${screeningId}`, JSON.stringify(selectedSeats));
                    sessionStorage.setItem(`pending_fnb_${screeningId}`, JSON.stringify(selectedFnb));
                    sessionStorage.setItem(`pending_step_${screeningId}`, '3');
                    sessionStorage.setItem(`pending_countdown_${screeningId}`, String(countdown));
                    navigate(`/dang-nhap?redirect=/dat-ve/${screeningId}`);
                  }}>Đăng nhập</button> để tích điểm thành viên.
                </div>
              </div>
            )}

            {/* Order breakdown */}
            <div style={{ padding: 'var(--space-4)', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-5)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-2)', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                <span>Vé ({selectedSeats.length} ghế)</span>
                <span>{totalSeatPrice.toLocaleString()}đ</span>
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
              {discountAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-2)', fontSize: 'var(--text-sm)', color: 'var(--success)' }}>
                  <span>Voucher giảm giá ({appliedPromo})</span>
                  <span>-{discountAmount.toLocaleString()}đ</span>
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
                <span style={{ color: 'var(--accent-warm)' }}>{finalAmount.toLocaleString()}đ</span>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button className="btn btn-secondary" onClick={() => setStep(2)}>Quay lại</button>
              <button className="btn btn-primary btn-lg" onClick={handleBooking} disabled={submitting}>
                {submitting && <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />}
                Đặt vé
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Voucher Selector Modal */}
      {showPromoModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', zIndex: 1000, padding: 'var(--space-4)'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: 450, background: 'var(--bg-secondary)' }}>
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Chọn Voucher / Khuyến mãi</h3>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowPromoModal(false)}
                style={{ padding: '4px 8px', fontSize: 'var(--text-md)' }}
              >
                ✕
              </button>
            </div>
            <div className="card-body" style={{ maxHeight: '400px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {availablePromos.length > 0 ? (
                availablePromos.map((promo: any) => {
                  const isEligible = grandTotal >= parseFloat(promo.min_booking_amount || 0) &&
                    selectedSeats.length >= (promo.min_seats || 1) &&
                    (!promo.applicable_movie_id || promo.applicable_movie_id === screening?.movie_id) &&
                    (!promo.is_member_only || !!user?.member);

                  return (
                    <div key={promo.id} style={{
                      padding: 'var(--space-4)',
                      background: 'var(--bg-tertiary)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-md)',
                      opacity: isEligible ? 1 : 0.6,
                      position: 'relative'
                    }}>
                      <div style={{ fontWeight: 700, fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}>{promo.name}</div>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--accent-warm)', fontWeight: 600, marginTop: 2 }}>
                        Giảm {promo.type === 'percent' ? `${parseFloat(promo.value)}%` : `${Number(promo.value).toLocaleString()}đ`}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: 6, lineHeight: '1.4' }}>
                        {promo.min_booking_amount > 0 && <div>• Đơn tối thiểu: {Number(promo.min_booking_amount).toLocaleString()}đ</div>}
                        {promo.is_member_only && <span className="badge badge-warning" style={{ fontSize: '9px', marginTop: 4, display: 'inline-block' }}>Chỉ thành viên</span>}
                      </div>

                      {isEligible ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ position: 'absolute', right: 'var(--space-4)', bottom: 'var(--space-4)', padding: '4px 10px' }}
                          onClick={() => {
                            setPromoCode(promo.code);
                            setShowPromoModal(false);
                            // Auto apply
                            setTimeout(() => {
                              const btn = document.querySelector('button[disabled=""]') || document.querySelectorAll('.card-body button')[1];
                              if (btn && btn.textContent === 'Áp dụng') (btn as HTMLButtonElement).click();
                            }, 100);
                          }}
                        >
                          Áp dụng
                        </button>
                      ) : (
                        <span style={{ position: 'absolute', right: 'var(--space-4)', bottom: 'var(--space-4)', fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600 }}>
                          Không đủ đk
                        </span>
                      )}
                    </div>
                  );
                })
              ) : (
                <div style={{ textAlign: 'center', padding: 'var(--space-4)', color: 'var(--text-muted)' }}>
                  Không có voucher khả dụng
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Step 4 — Payment */}
      {step === 4 && bookingResult && (
        <div className="card">
          <div className="card-header">
            <h3>Thanh toán</h3>
            <span className="badge badge-success">Chờ thanh toán</span>
          </div>
          <div className="card-body" style={{ textAlign: 'center' }}>
            <div style={{
              padding: 'var(--space-4)',
              background: 'var(--bg-tertiary)',
              borderRadius: 'var(--radius-md)',
              marginBottom: 'var(--space-5)',
              textAlign: 'left',
              fontSize: 'var(--text-sm)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}>
              <div>Phim: <strong style={{ color: 'var(--text-primary)' }}>{screening?.movie?.title || screening?.movie_title}</strong></div>
              <div>Rạp: <strong style={{ color: 'var(--text-primary)' }}>{screening?.room?.cinema?.name || screening?.room?.cluster?.name} ({screening?.room?.name} - {screening?.room?.type?.toUpperCase()})</strong></div>
              {screening?.room?.cinema?.address && (
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>📍 {screening.room.cinema.address}</div>
              )}
              <div>Suất chiếu: <strong style={{ color: 'var(--text-primary)' }}>{screening?.start_time ? new Date(screening.start_time).toLocaleString('vi-VN') : ''}</strong></div>
              <div>Ghế đã chọn: <strong style={{ color: 'var(--accent-warm)' }}>{selectedSeats.map(id => seats.find(s => s.id === id)?.seat_label).join(', ')}</strong></div>
            </div>

            <div style={{ fontSize: 'var(--text-md)', marginBottom: 'var(--space-5)', color: 'var(--text-muted)', lineHeight: '1.5' }}>
              Vui lòng hoàn tất thanh toán VNPay để nhận Vé và Mã đặt vé chính thức.
            </div>

            <div style={{ fontSize: 'var(--text-lg)', fontWeight: 600, marginBottom: 'var(--space-6)' }}>
              Tổng tiền: <strong style={{ color: 'var(--accent-warm)' }}>{finalAmount.toLocaleString()}đ</strong>
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-4)', justifyContent: 'center' }}>
              <button className="btn btn-primary btn-lg" onClick={() => handlePayment('vnpay')} style={{ background: '#1a4fa0', borderColor: '#1a4fa0', width: '100%', maxWidth: 300 }}>
                Thanh toán VNPay
              </button>
            </div>
            <button className="btn btn-ghost" onClick={() => navigate('/lich-su-dat-ve')} style={{ marginTop: 'var(--space-4)' }}>
              Xem lịch sử đặt vé
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
