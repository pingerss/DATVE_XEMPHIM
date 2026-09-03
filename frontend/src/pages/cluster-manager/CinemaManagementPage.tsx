import { useState, useEffect } from 'react';
import { Building2, Plus, ChevronRight, Home, Settings, Layers } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../stores/authStore';

interface Cinema {
  id: number;
  name: string;
  address: string;
  district: string;
  city: string;
  hotline: string;
  is_active: boolean;
  total_screens: number;
  rooms: Array<{ id: number; name: string; type: string; is_active: boolean }>;
  managerAssignments?: Array<{
    id: number;
    user?: {
      id: number;
      full_name: string;
      email: string;
      phone: string;
    }
  }>;
}

type View = 'cinemas' | 'rooms';

export default function CinemaManagementPage() {
  const [cinemas, setCinemas] = useState<Cinema[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>('cinemas');
  const [selectedCinema, setSelectedCinema] = useState<Cinema | null>(null);
  const [showCinemaForm, setShowCinemaForm] = useState(false);
  const [showRoomForm, setShowRoomForm] = useState(false);
  const [showManagerForm, setShowManagerForm] = useState(false);
  const [selectedCinemaForManager, setSelectedCinemaForManager] = useState<Cinema | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [cinemaForm, setCinemaForm] = useState({ name: '', address: '', district: '', city: 'Hồ Chí Minh', hotline: '' });
  const [roomForm, setRoomForm] = useState({ name: '', type: '2D', total_rows: '8', total_cols: '12' });
  const [managerForm, setManagerForm] = useState({
    email: '',
    phone: '',
    full_name: '',
    password: '',
  });

  const [seatMap, setSeatMap] = useState<any[][]>([]);
  const [brush, setBrush] = useState<string>('standard');
  const [isDrawing, setIsDrawing] = useState(false);

  // Initialize seat map when rows/cols change
  useEffect(() => {
    if (!showRoomForm) return;
    const rows = parseInt(roomForm.total_rows) || 0;
    const cols = parseInt(roomForm.total_cols) || 0;
    if (rows > 0 && cols > 0) {
      const newMap: any[][] = [];
      const rowLabels = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
      for (let r = 0; r < rows; r++) {
        const rowArr = [];
        for (let c = 1; c <= cols; c++) {
          rowArr.push({ row_label: rowLabels[r], col_number: c, seat_type: 'standard' });
        }
        newMap.push(rowArr);
      }
      setSeatMap(newMap);
    }
  }, [roomForm.total_rows, roomForm.total_cols, showRoomForm]);

  const handleResetDefault = () => {
    const rows = parseInt(roomForm.total_rows) || 0;
    const cols = parseInt(roomForm.total_cols) || 0;
    if (rows > 0 && cols > 0) {
      const newMap: any[][] = [];
      const rowLabels = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
      for (let r = 0; r < rows; r++) {
        const rowArr = [];
        for (let c = 1; c <= cols; c++) {
          let type = 'standard';
          if (rowLabels[r] >= 'G' && rowLabels[r] <= 'J') type = 'vip';
          if (c === 1 || c === cols) type = 'standard';
          rowArr.push({ row_label: rowLabels[r], col_number: c, seat_type: type });
        }
        newMap.push(rowArr);
      }
      setSeatMap(newMap);
    }
  };

  const handleSeatInteract = (r: number, c: number) => {
    const newMap = [...seatMap];
    newMap[r][c].seat_type = brush;
    setSeatMap(newMap);
  };

  const { user } = useAuthStore();
  const isCinemaManager = user?.role === 'cinema_manager';

  const fetchCinemas = () => {
    api.get('/cluster/cinemas')
      .then((res: any) => setCinemas(res.data.data || []))
      .catch(() => toast.error('Không thể tải danh sách rạp'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user?.role === 'cinema_manager') {
      setLoading(true);
      api.get('/cinema-manager/cinema')
        .then((res: any) => {
          setSelectedCinema(res.data.data || null);
          setView('rooms');
        })
        .catch(() => toast.error('Không thể tải thông tin rạp'))
        .finally(() => setLoading(false));
    } else {
      fetchCinemas();
    }
  }, [user]);

  const handleCreateCinema = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/cluster/cinemas', cinemaForm);
      toast.success('Tạo rạp mới thành công!');
      setShowCinemaForm(false);
      setCinemaForm({ name: '', address: '', district: '', city: 'Hồ Chí Minh', hotline: '' });
      fetchCinemas();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Tạo thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateManager = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCinemaForManager) return;
    setSubmitting(true);
    try {
      await api.post('/cluster/cinema-managers', {
        ...managerForm,
        cinema_id: selectedCinemaForManager.id,
      });
      toast.success(`Tạo tài khoản quản lý cho rạp "${selectedCinemaForManager.name}" thành công!`);
      setShowManagerForm(false);
      setManagerForm({ email: '', phone: '', full_name: '', password: '' });
      setSelectedCinemaForManager(null);
      fetchCinemas();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Tạo tài khoản quản lý thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCinema) return;
    setSubmitting(true);
    try {
      const url = isCinemaManager
        ? `/admin/cinemas/${selectedCinema.id}/rooms`
        : `/cluster/cinemas/${selectedCinema.id}/rooms`;
      await api.post(url, { ...roomForm, custom_seats: seatMap.flat() });
      toast.success(`Tạo phòng chiếu thành công!`);
      setShowRoomForm(false);
      setRoomForm({ name: '', type: '2D', total_rows: '8', total_cols: '12' });
      // Reload rooms for selected cinema
      if (isCinemaManager) {
        const res: any = await api.get('/cinema-manager/cinema');
        if (res.data.data) setSelectedCinema(res.data.data);
      } else {
        const res: any = await api.get('/cluster/cinemas');
        const updated = res.data.data?.find((c: Cinema) => c.id === selectedCinema.id);
        if (updated) setSelectedCinema(updated);
        setCinemas(res.data.data || []);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Tạo thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleCinema = async (cinema: Cinema) => {
    const msg = cinema.is_active ? `Đình chỉ rạp "${cinema.name}"?` : `Kích hoạt lại rạp "${cinema.name}"?`;
    if (!confirm(msg)) return;
    try {
      await api.patch(`/cluster/cinemas/${cinema.id}/status`);
      toast.success(cinema.is_active ? 'Đã đình chỉ rạp' : 'Đã kích hoạt rạp');
      fetchCinemas();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Thao tác thất bại');
    }
  };

  const ROOM_TYPES = ['2D', '3D', 'IMAX', '4DX', 'SCREENX'];
  const ROOM_TYPE_COLORS: Record<string, string> = {
    '2D': 'var(--text-secondary)', '3D': 'var(--accent)', 'IMAX': 'var(--accent-warm)',
    '4DX': 'var(--success)', 'SCREENX': 'var(--info)',
  };

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
            {!isCinemaManager ? (
              <span style={{ cursor: 'pointer', color: view === 'rooms' ? 'var(--accent)' : undefined }} onClick={() => { setView('cinemas'); setSelectedCinema(null); }}>
                <Home size={14} style={{ verticalAlign: 'middle' }} /> Danh sách Rạp
              </span>
            ) : (
              <span>
                <Home size={14} style={{ verticalAlign: 'middle' }} /> Rạp của bạn
              </span>
            )}
            {view === 'rooms' && selectedCinema && (
              <><ChevronRight size={14} /><span>{selectedCinema.name}</span></>
            )}
          </div>
          <h1>{view === 'cinemas' ? 'Quản lý Rạp' : `Phòng chiếu — ${selectedCinema?.name}`}</h1>
          <p>{view === 'cinemas' ? 'Xem và quản lý các rạp trong cụm của bạn' : `Quản lý phòng chiếu tại ${selectedCinema?.address}`}</p>
        </div>
        {(!isCinemaManager || view === 'cinemas') && (
          <button
            className="btn btn-primary"
            onClick={() => view === 'cinemas' ? setShowCinemaForm(!showCinemaForm) : setShowRoomForm(!showRoomForm)}
          >
            <Plus size={16} />
            {view === 'cinemas' ? 'Thêm Rạp' : 'Thêm Phòng chiếu'}
          </button>
        )}
      </div>

      {/* ═══ CINEMA VIEW ═══════════════════════════════════════ */}
      {view === 'cinemas' && (
        <>
          {/* Create Cinema Form */}
          {showCinemaForm && (
            <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
              <div className="card-header"><h3>Tạo Rạp Mới</h3></div>
              <div className="card-body">
                <form onSubmit={handleCreateCinema}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
                    <div className="form-group">
                      <label className="form-label">Tên rạp *</label>
                      <input className="form-input" value={cinemaForm.name} onChange={e => setCinemaForm({ ...cinemaForm, name: e.target.value })} placeholder="CGV Landmark 81" required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Địa chỉ *</label>
                      <input className="form-input" value={cinemaForm.address} onChange={e => setCinemaForm({ ...cinemaForm, address: e.target.value })} placeholder="720A Điện Biên Phủ" required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Quận / Huyện *</label>
                      <input className="form-input" value={cinemaForm.district} onChange={e => setCinemaForm({ ...cinemaForm, district: e.target.value })} placeholder="Bình Thạnh" required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Thành phố *</label>
                      <input className="form-input" value={cinemaForm.city} onChange={e => setCinemaForm({ ...cinemaForm, city: e.target.value })} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Hotline</label>
                      <input className="form-input" value={cinemaForm.hotline} onChange={e => setCinemaForm({ ...cinemaForm, hotline: e.target.value })} placeholder="1900xxxx" />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      {submitting ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : <Plus size={16} />} Tạo rạp
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => setShowCinemaForm(false)}>Hủy</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Create Cinema Manager Form */}
          {showManagerForm && selectedCinemaForManager && (
            <div className="card" style={{ marginBottom: 'var(--space-6)', border: '1px solid var(--accent)' }}>
              <div className="card-header">
                <h3>Tạo Tài khoản Quản lý cho Rạp: <span style={{ color: 'var(--accent-warm)' }}>{selectedCinemaForManager.name}</span></h3>
              </div>
              <div className="card-body">
                <form onSubmit={handleCreateManager}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
                    <div className="form-group">
                      <label className="form-label">Họ và tên *</label>
                      <input className="form-input" value={managerForm.full_name} onChange={e => setManagerForm({ ...managerForm, full_name: e.target.value })} placeholder="Nguyễn Văn A" required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Email *</label>
                      <input className="form-input" type="email" value={managerForm.email} onChange={e => setManagerForm({ ...managerForm, email: e.target.value })} placeholder="manager@gmail.com" required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Số điện thoại *</label>
                      <input className="form-input" value={managerForm.phone} onChange={e => setManagerForm({ ...managerForm, phone: e.target.value })} placeholder="0987xxxxxx" required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Mật khẩu đăng nhập *</label>
                      <input className="form-input" type="password" value={managerForm.password} onChange={e => setManagerForm({ ...managerForm, password: e.target.value })} placeholder="••••••••" required />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      {submitting ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : <Plus size={16} />} Tạo quản lý
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => { setShowManagerForm(false); setSelectedCinemaForManager(null); }}>Hủy</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Cinema list */}
          {loading ? (
            <div className="loading-spinner"><span className="spinner" /></div>
          ) : cinemas.length === 0 ? (
            <div className="card"><div className="card-body"><div className="empty-state">
              <Building2 size={48} style={{ opacity: 0.3 }} />
              <p>Chưa có rạp nào trong cụm</p>
              <button className="btn btn-primary" onClick={() => setShowCinemaForm(true)}><Plus size={16} /> Thêm rạp đầu tiên</button>
            </div></div></div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 'var(--space-4)' }}>
              {cinemas.map(cinema => (
                <div key={cinema.id} className="card" style={{ cursor: 'default' }}>
                  <div className="card-body">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-3)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-md)', background: 'var(--accent-warm-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Building2 size={20} style={{ color: 'var(--accent-warm)' }} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 'var(--text-base)' }}>{cinema.name}</div>
                          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{cinema.district}, {cinema.city}</div>
                        </div>
                      </div>
                      <span className={`badge ${cinema.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {cinema.is_active ? 'Hoạt động' : 'Đình chỉ'}
                      </span>
                    </div>

                    <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-3)' }}>
                      📍 {cinema.address}
                    </div>

                    {/* Room badges */}
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 'var(--space-4)' }}>
                      {cinema.rooms?.slice(0, 6).map(room => (
                        <span key={room.id} style={{
                          padding: '2px 8px', borderRadius: 4, fontSize: 'var(--text-xs)', fontWeight: 600,
                          background: 'var(--bg-tertiary)', border: '1px solid var(--border)',
                          color: ROOM_TYPE_COLORS[room.type] || 'var(--text-secondary)',
                        }}>
                          {room.name} ({room.type})
                        </span>
                      ))}
                      {(cinema.rooms?.length || 0) === 0 && (
                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Chưa có phòng chiếu</span>
                      )}
                    </div>

                    {/* Manager info */}
                    <div style={{
                      margin: 'var(--space-3) 0 var(--space-4) 0',
                      padding: '8px 12px',
                      background: 'var(--bg-tertiary)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--text-xs)',
                      border: '1px solid var(--border)'
                    }}>
                      {cinema.managerAssignments && cinema.managerAssignments.length > 0 && cinema.managerAssignments[0].user ? (
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>
                            👤 Quản lý: {cinema.managerAssignments[0].user.full_name}
                          </div>
                          <div style={{ color: 'var(--text-muted)' }}>
                            Email: {cinema.managerAssignments[0].user.email} | SĐT: {cinema.managerAssignments[0].user.phone}
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ color: 'var(--text-muted)' }}>👤 Chưa có quản lý rạp</span>
                          {!isCinemaManager && (
                            <button
                              type="button"
                              className="btn btn-xs btn-primary"
                              onClick={() => {
                                setSelectedCinemaForManager(cinema);
                                setShowManagerForm(true);
                              }}
                              style={{ padding: '2px 8px', fontSize: 'var(--text-xxs)' }}
                            >
                              + Cấp tài khoản
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                      <button
                        className="btn btn-sm btn-primary"
                        style={{ flex: 1 }}
                        onClick={() => { setSelectedCinema(cinema); setView('rooms'); }}
                      >
                        <Layers size={14} /> Phòng chiếu ({cinema.rooms?.length || 0})
                      </button>
                      <button
                        className={`btn btn-sm ${cinema.is_active ? 'btn-warning' : 'btn-success'}`}
                        onClick={() => handleToggleCinema(cinema)}
                      >
                        <Settings size={14} />
                        {cinema.is_active ? 'Đình chỉ' : 'Kích hoạt'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ═══ ROOM VIEW ═════════════════════════════════════════ */}
      {view === 'rooms' && selectedCinema && (
        <>
          {/* Create Room Form */}
          {showRoomForm && (
            <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
              <div className="card-header"><h3>Thêm Phòng Chiếu</h3></div>
              <div className="card-body">
                <form onSubmit={handleCreateRoom}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
                    <div className="form-group">
                      <label className="form-label">Tên phòng *</label>
                      <input className="form-input" value={roomForm.name} onChange={e => setRoomForm({ ...roomForm, name: e.target.value })} placeholder="Phòng 3" required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Loại phòng</label>
                      <select className="form-input" value={roomForm.type} onChange={e => setRoomForm({ ...roomForm, type: e.target.value })}>
                        {ROOM_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Số hàng</label>
                      <input className="form-input" type="number" min="4" max="20" value={roomForm.total_rows} onChange={e => setRoomForm({ ...roomForm, total_rows: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Số cột</label>
                      <input className="form-input" type="number" min="6" max="24" value={roomForm.total_cols} onChange={e => setRoomForm({ ...roomForm, total_cols: e.target.value })} />
                    </div>
                  </div>
                  <div style={{ marginTop: 'var(--space-4)', marginBottom: 'var(--space-4)', borderTop: '1px solid var(--border)', paddingTop: 'var(--space-4)' }}>
                    <h4>Thiết kế Sơ đồ ghế</h4>
                    <div style={{ display: 'flex', gap: 'var(--space-3)', marginBottom: 'var(--space-4)', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 'var(--text-sm)' }}>Cọ vẽ:</span>
                        <button type="button" className={`btn btn-sm ${brush === 'standard' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setBrush('standard')} style={{ padding: '4px 8px' }}>Thường</button>
                        <button type="button" className={`btn btn-sm ${brush === 'vip' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setBrush('vip')} style={{ padding: '4px 8px' }}>VIP</button>
                        <button type="button" className={`btn btn-sm ${brush === 'couple' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setBrush('couple')} style={{ padding: '4px 8px' }}>Ghế Đôi</button>
                        <button type="button" className={`btn btn-sm ${brush === 'empty' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setBrush('empty')} style={{ padding: '4px 8px' }}>Xóa (Lối đi)</button>
                      </div>
                      <div style={{ marginLeft: 'auto' }}>
                        <button type="button" className="btn btn-sm btn-ghost" onClick={handleResetDefault}>Khôi phục Mặc định</button>
                      </div>
                    </div>

                    <div style={{ overflowX: 'auto', paddingBottom: 'var(--space-4)' }}
                      onMouseLeave={() => setIsDrawing(false)}
                      onMouseUp={() => setIsDrawing(false)}
                    >
                      <div style={{ minWidth: 'max-content', display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
                        <div style={{ width: '80%', height: 24, background: '#ccc', color: '#000', textAlign: 'center', lineHeight: '24px', borderRadius: '0 0 100px 100px', fontSize: 12, fontWeight: 'bold', marginBottom: 20 }}>MÀN HÌNH</div>
                        {seatMap.map((row, rIndex) => (
                          <div key={rIndex} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <div style={{ width: 20, textAlign: 'center', fontWeight: 'bold', fontSize: 12, color: 'var(--text-secondary)' }}>{row[0]?.row_label}</div>
                            {row.map((seat: any, cIndex: number) => {
                              const isVIP = seat.seat_type === 'vip';
                              const isCouple = seat.seat_type === 'couple';
                              const isEmpty = seat.seat_type === 'empty';
                              let bg = '#444';
                              if (isVIP) bg = 'var(--danger)';
                              else if (isCouple) bg = 'var(--accent-warm)';
                              else if (isEmpty) bg = 'transparent';

                              return (
                                <div
                                  key={cIndex}
                                  onMouseDown={() => { setIsDrawing(true); handleSeatInteract(rIndex, cIndex); }}
                                  onMouseEnter={() => { if (isDrawing) handleSeatInteract(rIndex, cIndex); }}
                                  style={{
                                    width: isCouple ? 56 : 25,
                                    height: 25,
                                    backgroundColor: bg,
                                    borderRadius: 4,
                                    cursor: 'pointer',
                                    border: isEmpty ? '1px dashed var(--border)' : '1px solid rgba(255,255,255,0.1)',
                                    opacity: isEmpty ? 0.3 : 1
                                  }}
                                  title={`${seat.row_label}${seat.col_number}`}
                                />
                              );
                            })}
                            <div style={{ width: 20, textAlign: 'center', fontWeight: 'bold', fontSize: 12, color: 'var(--text-secondary)' }}>{row[0]?.row_label}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
                      Tổng số ghế hợp lệ: <strong>{seatMap.flat().filter(s => s.seat_type !== 'empty').length}</strong> ghế
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      {submitting ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : <Plus size={16} />} Tạo phòng
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => setShowRoomForm(false)}>Hủy</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Room list */}
          {selectedCinema.rooms?.length === 0 ? (
            <div className="card"><div className="card-body"><div className="empty-state">
              <Layers size={48} style={{ opacity: 0.3 }} />
              <p>Rạp này chưa có phòng chiếu nào</p>
              {!isCinemaManager && (
                <button className="btn btn-primary" onClick={() => setShowRoomForm(true)}><Plus size={16} /> Thêm phòng đầu tiên</button>
              )}
            </div></div></div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--space-4)' }}>
              {selectedCinema.rooms?.map(room => (
                <div key={room.id} className="card">
                  <div className="card-body">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 'var(--text-base)', marginBottom: 4 }}>{room.name}</div>
                        <span style={{
                          padding: '3px 10px', borderRadius: 4, fontSize: 'var(--text-xs)', fontWeight: 700,
                          background: 'var(--bg-tertiary)', color: ROOM_TYPE_COLORS[room.type] || 'var(--text-secondary)',
                        }}>
                          {room.type}
                        </span>
                      </div>
                      <span className={`badge ${room.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {room.is_active ? 'Hoạt động' : 'Đình chỉ'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
