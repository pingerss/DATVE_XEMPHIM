import { useState, useEffect } from 'react';
import { CalendarDays, Plus, X, Edit, Trash2, Clock } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function ScreeningManagement() {
  const [screenings, setScreenings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [movies, setMovies] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [form, setForm] = useState({
    movie_id: '', room_id: '', start_time: '', price: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchScreenings = () => {
    setLoading(true);
    api.get('/cinema-manager/screenings')
      .then((res: any) => setScreenings(res.data.data || []))
      .catch(() => setScreenings([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchScreenings();
    api.get('/cinema-manager/movies')
      .then((res: any) => {
        const dists = res.data.data || [];
        const moviesList = dists
          .map((d: any) => d.movie)
          .filter((m: any) => m && m.status !== 'ended' && m.status !== 'hidden');
        setMovies(moviesList);
      })
      .catch(() => {});
    api.get('/cinema-manager/cinema').then((res: any) => {
      const cinema = res.data.data;
      const cinemaRooms = (cinema?.rooms || [])
        .filter((r: any) => r.is_active)
        .map((r: any) => ({
          ...r,
          cluster_name: cinema.name
        }));
      setRooms(cinemaRooms);
    }).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        movie_id: Number(form.movie_id),
        room_id: Number(form.room_id),
        start_time: form.start_time,
        base_price: Number(form.price),
      };
      if (editId) {
        await api.put(`/admin/screenings/${editId}`, payload);
        toast.success('Cập nhật suất chiếu thành công');
      } else {
        await api.post('/admin/screenings', payload);
        toast.success('Tạo suất chiếu thành công');
      }
      closeModal();
      fetchScreenings();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Thao tác thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn chắc chắn muốn xóa suất chiếu này?')) return;
    try {
      await api.delete(`/admin/screenings/${id}`);
      toast.success('Đã xóa');
      fetchScreenings();
    } catch {
      toast.error('Xóa thất bại');
    }
  };

  const openEdit = (s: any) => {
    setEditId(s.id);
    setForm({
      movie_id: String(s.movie_id),
      room_id: String(s.room_id),
      start_time: s.start_time?.slice(0, 16) || '',
      price: String(s.base_price || s.price || ''),
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditId(null);
    setForm({ movie_id: '', room_id: '', start_time: '', price: '' });
  };

  const formatDateTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleString('vi-VN', {
      day: '2-digit', month: '2-digit',
      hour: '2-digit', minute: '2-digit',
    });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Quản lý Suất chiếu</h1>
          <p>Tạo và quản lý lịch chiếu phim</p>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-primary" onClick={() => { closeModal(); setShowModal(true); }}>
            <Plus size={18} /> Tạo suất chiếu
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading-spinner"><span className="spinner" /> Đang tải...</div>
      ) : screenings.length > 0 ? (
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Phim</th>
                <th>Phòng</th>
                <th>Giá vé</th>
                <th>Trạng thái</th>
                <th style={{ textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {screenings.map((s: any) => {
                const isPast = new Date(s.start_time) < new Date();
                return (
                  <tr key={s.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                        <Clock size={14} style={{ color: 'var(--text-muted)' }} />
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)' }}>
                          {formatDateTime(s.start_time)}
                        </span>
                      </div>
                    </td>
                    <td style={{ fontWeight: 600 }}>{s.Movie?.title || s.movie?.title || s.movie_title || '—'}</td>
                    <td>{s.Room?.name || s.room?.name || s.room_name || '—'}</td>
                    <td>{s.base_price || s.price ? `${Number(s.base_price || s.price).toLocaleString()}đ` : '—'}</td>
                    <td>
                      <span className={`badge ${isPast ? 'badge-default' : s.status === 'cancelled' ? 'badge-danger' : 'badge-success'}`}>
                        {isPast ? 'Đã chiếu' : s.status === 'cancelled' ? 'Hủy' : 'Sắp chiếu'}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(s)} title="Sửa">
                          <Edit size={16} />
                        </button>
                        <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(s.id)} title="Xóa">
                          <Trash2 size={16} style={{ color: 'var(--danger)' }} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <CalendarDays size={48} style={{ opacity: 0.3 }} />
              <p>Chưa có suất chiếu nào</p>
              <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
                <Plus size={16} /> Tạo suất chiếu đầu tiên
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}>
          <div className="modal">
            <div className="modal-header">
              <h2>{editId ? 'Sửa suất chiếu' : 'Tạo suất chiếu mới'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={closeModal}><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Phim</label>
                  <select
                    className="form-select"
                    value={form.movie_id}
                    onChange={(e) => setForm(p => ({ ...p, movie_id: e.target.value }))}
                    required
                  >
                    <option value="">Chọn phim...</option>
                    {movies.map((m: any) => (
                      <option key={m.id} value={m.id}>{m.title}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phòng chiếu</label>
                  <select
                    className="form-select"
                    value={form.room_id}
                    onChange={(e) => setForm(p => ({ ...p, room_id: e.target.value }))}
                    required
                  >
                    <option value="">Chọn phòng...</option>
                    {rooms.map((r: any) => (
                      <option key={r.id} value={r.id}>
                        {r.name}{r.cluster_name ? ` (${r.cluster_name})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Thời gian bắt đầu</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={form.start_time}
                    onChange={(e) => setForm(p => ({ ...p, start_time: e.target.value }))}
                    required
                    min={new Date(new Date().getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Giá vé (VNĐ)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.price}
                    onChange={(e) => setForm(p => ({ ...p, price: e.target.value }))}
                    placeholder="75000"
                    required
                    min={0}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Hủy</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting && <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />}
                  {editId ? 'Cập nhật' : 'Tạo suất chiếu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
