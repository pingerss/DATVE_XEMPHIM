import { useState, useEffect } from 'react';
import { Film, Send, ShieldOff, Shield, Search, Calendar, Clock, X, Edit, Eye, CheckCircle, Lock, Building2 } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface Distribution {
  id: number;
  movie_id: number;
  status: 'active' | 'suspended' | 'expired';
  valid_from: string;
  valid_to: string;
  max_screenings_per_day: number | null;
  movie: { id: number; title: string; poster_url: string; duration_min: number; genre: string; status: string; release_date?: string; end_date?: string };
  cinema?: { id: number; name: string };
}

interface Movie {
  id: number;
  title: string;
  title_en?: string;
  poster_url: string;
  duration_min: number;
  genre: string;
  status: string;
  slug?: string;
  release_date?: string;
  end_date?: string;
  is_in_cluster?: boolean;
  assigned_cinemas?: Array<{ id: number; name: string; status: string }>;
  distributions?: any[];
}

interface Cinema {
  id: number;
  name: string;
  city: string;
}

const STATUS_BADGE: Record<string, string> = { active: 'badge-success', suspended: 'badge-danger', expired: 'badge-warning' };
const STATUS_LABEL: Record<string, string> = { active: 'Đang chiếu', suspended: 'Đình chỉ', expired: 'Hết hạn' };

export default function MovieDistributionPage() {
  const [tab, setTab] = useState<'distributed' | 'assign' | 'catalog'>('distributed');
  const [distributions, setDistributions] = useState<Distribution[]>([]);
  const [allMovies, setAllMovies] = useState<Movie[]>([]);
  const [cinemas, setCinemas] = useState<Cinema[]>([]);
  const [selectedCinemaIds, setSelectedCinemaIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogFilter, setCatalogFilter] = useState<'all' | 'in_cluster' | 'not_in_cluster'>('all');
  const [submitting, setSubmitting] = useState(false);

  // Modal chỉnh sửa phân phối
  const [editingDist, setEditingDist] = useState<Distribution | null>(null);
  const [editForm, setEditForm] = useState({ valid_from: '', valid_to: '', max_screenings_per_day: '' });

  // Form phân bổ phim cho rạp con
  const [assignForm, setAssignForm] = useState({
    movie_id: '',
    valid_from: new Date().toISOString().split('T')[0],
    valid_to: '',
    max_screenings_per_day: '4',
  });

  const fetchDistributions = () => {
    api.get('/cluster/distributions')
      .then((res: any) => setDistributions(res.data.data || []))
      .catch(() => toast.error('Không tải được danh sách phân phối của cụm'))
      .finally(() => setLoading(false));
  };

  const fetchMovies = () => {
    api.get('/cluster/movies/all')
      .then((res: any) => setAllMovies(res.data.data || []))
      .catch(() => {});
  };

  const fetchCinemas = () => {
    api.get('/cluster/cinemas')
      .then((res: any) => {
        const list = res.data.data || [];
        setCinemas(list);
        setSelectedCinemaIds(list.map((c: any) => c.id));
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchDistributions();
    fetchMovies();
    fetchCinemas();
  }, []);

  // Lọc danh sách các phim Cụm đang sở hữu (loại bỏ trùng lặp movie_id)
  const clusterOwnedMovies = Array.from(
    new Map(distributions.map(d => [d.movie_id, d.movie])).values()
  ).filter(Boolean);

  const handleAssignToCinemas = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignForm.movie_id) return toast.error('Vui lòng chọn phim trước');
    if (!assignForm.valid_to) return toast.error('Vui lòng chọn ngày hết hạn');
    if (selectedCinemaIds.length === 0) return toast.error('Vui lòng chọn ít nhất một rạp con để phân bổ');
    setSubmitting(true);
    try {
      await api.post('/cluster/distributions', {
        movie_id: Number(assignForm.movie_id),
        valid_from: assignForm.valid_from,
        valid_to: assignForm.valid_to,
        max_screenings_per_day: Number(assignForm.max_screenings_per_day) || null,
        cinema_ids: selectedCinemaIds,
      });
      toast.success('Phân bổ phim cho các rạp con thành công!');
      setAssignForm({ movie_id: '', valid_from: new Date().toISOString().split('T')[0], valid_to: '', max_screenings_per_day: '4' });
      setTab('distributed');
      fetchDistributions();
      fetchMovies();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Phân bổ thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSuspend = async (dist: Distribution) => {
    if (!confirm(`Đình chỉ phim "${dist.movie?.title}"? Các suất chiếu chưa bắt đầu sẽ bị hủy.`)) return;
    try {
      await api.patch(`/cluster/distributions/${dist.id}/suspend`, { reason: 'Đình chỉ bởi quản lý cụm' });
      toast.success('Đã đình chỉ phim');
      fetchDistributions();
      fetchMovies();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Thao tác thất bại');
    }
  };

  const handleReactivate = async (dist: Distribution) => {
    try {
      await api.patch(`/cluster/distributions/${dist.id}/reactivate`);
      toast.success('Đã kích hoạt lại phim');
      fetchDistributions();
      fetchMovies();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Thao tác thất bại');
    }
  };

  const handleEditClick = (dist: Distribution) => {
    setEditingDist(dist);
    setEditForm({
      valid_from: dist.valid_from,
      valid_to: dist.valid_to || '',
      max_screenings_per_day: dist.max_screenings_per_day ? String(dist.max_screenings_per_day) : '',
    });
  };

  const handleUpdateDistribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDist) return;
    setSubmitting(true);
    try {
      await api.patch(`/cluster/distributions/${editingDist.id}`, {
        valid_from: editForm.valid_from,
        valid_to: editForm.valid_to,
        max_screenings_per_day: editForm.max_screenings_per_day ? Number(editForm.max_screenings_per_day) : null,
      });
      toast.success('Cập nhật phân phối thành công!');
      setEditingDist(null);
      fetchDistributions();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Cập nhật thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredDist = distributions.filter(d => !search || d.movie?.title?.toLowerCase().includes(search.toLowerCase()));

  const filteredCatalog = allMovies.filter(m => {
    const matchSearch = !catalogSearch ||
      m.title.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      (m.genre && m.genre.toLowerCase().includes(catalogSearch.toLowerCase()));
    if (!matchSearch) return false;

    if (catalogFilter === 'in_cluster') return m.is_in_cluster;
    if (catalogFilter === 'not_in_cluster') return !m.is_in_cluster;
    return true;
  });

  const selectedMovieForAssign = clusterOwnedMovies.find(m => m.id === Number(assignForm.movie_id));

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>Quản lý Phim & Phân phối Cụm Rạp</h1>
          <p>Quản lý các bộ phim đã được Dev phân phối về Cụm và phân bổ suất chiếu cho các Rạp con</p>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
          <button
            className={`btn btn-sm ${tab === 'distributed' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('distributed')}
          >
            <Film size={14} /> Phim Được Cấp Phép ({clusterOwnedMovies.length})
          </button>
          <button
            className={`btn btn-sm ${tab === 'assign' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('assign')}
          >
            <Send size={14} /> Phân Bổ Cho Rạp Con
          </button>
          <button
            className={`btn btn-sm ${tab === 'catalog' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('catalog')}
          >
            <Eye size={14} /> Kho Phim Hệ Thống ({allMovies.length})
          </button>
        </div>
      </div>

      {/* TAB 1: Danh sách phim thuộc Cụm Rạp (Được Dev cấp phép) */}
      {tab === 'distributed' && (
        <div className="card">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div className="search-bar" style={{ minWidth: 260 }}>
              <span className="search-icon"><Search size={15} /></span>
              <input
                placeholder="Tìm phim được cấp phép trong cụm..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
              Dev đã phân phối <strong>{clusterOwnedMovies.length} bộ phim</strong> cho Cụm này ({distributions.length} lượt phân bổ rạp con)
            </div>
          </div>

          {loading ? (
            <div className="card-body"><div className="loading-spinner"><span className="spinner" /></div></div>
          ) : filteredDist.length === 0 ? (
            <div className="card-body">
              <div className="empty-state">
                <Film size={48} style={{ opacity: 0.3 }} />
                <p>Cụm rạp hiện chưa được Dev phân phối bộ phim nào</p>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 4 }}>
                  Vui lòng liên hệ Dev (Admin Hệ Thống) để được phân phối phim về Cụm rạp này
                </div>
              </div>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Thông tin phim</th>
                    <th>Rạp con tiếp nhận</th>
                    <th>Thời hạn hiệu lực</th>
                    <th>Suất chiếu tối đa</th>
                    <th>Trạng thái</th>
                    <th style={{ textAlign: 'right' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDist.map(d => (
                    <tr key={d.id}>
                      {/* Phim */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          {d.movie?.poster_url ? (
                            <img src={d.movie.poster_url} alt="" style={{ width: 38, height: 56, objectFit: 'cover', borderRadius: 4 }} />
                          ) : (
                            <div style={{ width: 38, height: 56, background: 'var(--bg-tertiary)', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Film size={18} style={{ opacity: 0.5 }} />
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{d.movie?.title}</div>
                            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 2 }}>
                              {d.movie?.duration_min} phút • {d.movie?.genre}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Rạp con */}
                      <td>
                        <span className="badge badge-accent" style={{ fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Building2 size={12} /> {d.cinema?.name || 'Tất cả rạp trong cụm'}
                        </span>
                      </td>

                      {/* Thời hạn */}
                      <td style={{ fontSize: 'var(--text-xs)' }}>
                        <div>Từ: {new Date(d.valid_from).toLocaleDateString('vi-VN')}</div>
                        <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>
                          Đến: {d.valid_to ? new Date(d.valid_to).toLocaleDateString('vi-VN') : '—'}
                        </div>
                      </td>

                      {/* Suất chiếu/ngày */}
                      <td>
                        <span style={{ fontWeight: 600, color: 'var(--accent-warm)', fontSize: 'var(--text-xs)' }}>
                          {d.max_screenings_per_day ? `${d.max_screenings_per_day} suất/ngày` : 'Không giới hạn'}
                        </span>
                      </td>

                      {/* Trạng thái */}
                      <td>
                        <span className={`badge ${STATUS_BADGE[d.status] || 'badge-default'}`}>
                          {STATUS_LABEL[d.status] || d.status}
                        </span>
                      </td>

                      {/* Thao tác */}
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => handleEditClick(d)}>
                            <Edit size={14} /> Sửa
                          </button>
                          {d.status === 'active' ? (
                            <button className="btn btn-warning btn-sm" onClick={() => handleSuspend(d)}>
                              <ShieldOff size={14} /> Đình chỉ
                            </button>
                          ) : d.status === 'suspended' ? (
                            <button className="btn btn-success btn-sm" onClick={() => handleReactivate(d)}>
                              <Shield size={14} /> Mở lại
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Phân bổ cho Rạp con trong tỉnh */}
      {tab === 'assign' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 420px', gap: 'var(--space-6)', alignItems: 'start' }}>
          <div className="card">
            <div className="card-header">
              <h3>1. Chọn phim được Dev cấp phép ({clusterOwnedMovies.length} phim)</h3>
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 4 }}>
                Chỉ những phim đã được Dev phân phối về Cụm rạp mới có thể phân bổ cho các Rạp con
              </p>
            </div>

            <div style={{ maxHeight: 460, overflowY: 'auto' }}>
              {clusterOwnedMovies.length === 0 ? (
                <div style={{ padding: 'var(--space-8)', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <Film size={40} style={{ opacity: 0.3, margin: '0 auto 12px' }} />
                  <p>Cụm rạp chưa có bộ phim nào được Dev phân phối</p>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 4 }}>
                    Hãy đăng nhập tài khoản Dev để phân phối phim về Cụm rạp này
                  </div>
                </div>
              ) : (
                clusterOwnedMovies.map(movie => {
                  const isSelected = assignForm.movie_id === String(movie.id);
                  return (
                    <div
                      key={movie.id}
                      onClick={() => {
                        setAssignForm(f => ({
                          ...f,
                          movie_id: String(movie.id),
                          valid_from: movie.release_date || new Date().toISOString().split('T')[0],
                          valid_to: movie.end_date || new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                        }));
                      }}
                      style={{
                        display: 'flex', gap: 12, padding: 'var(--space-3) var(--space-4)',
                        borderBottom: '1px solid var(--border-color)', cursor: 'pointer',
                        background: isSelected ? 'rgba(59, 130, 246, 0.12)' : 'transparent',
                        borderLeft: isSelected ? '3px solid var(--primary)' : '3px solid transparent',
                        transition: 'all var(--transition-fast)',
                      }}
                    >
                      {movie.poster_url && (
                        <img src={movie.poster_url} alt="" style={{ width: 42, height: 62, objectFit: 'cover', borderRadius: 4, flexShrink: 0 }} />
                      )}
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{movie.title}</div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 2 }}>
                          {movie.duration_min} phút • {movie.genre}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: 4 }}>
                          Thời hạn: {movie.release_date ? new Date(movie.release_date).toLocaleDateString('vi-VN') : '—'} 
                          {movie.end_date ? ` đến ${new Date(movie.end_date).toLocaleDateString('vi-VN')}` : ''}
                        </div>
                      </div>
                      {isSelected && (
                        <div style={{ color: 'var(--primary)', alignSelf: 'center', fontWeight: 700 }}>✓ Đã chọn</div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Form cấu hình phân bổ */}
          <div className="card">
            <div className="card-header">
              <h3>2. Thông tin phân bổ cho Rạp con</h3>
            </div>
            <div className="card-body">
              {selectedMovieForAssign ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 'var(--space-3)', background: 'rgba(59, 130, 246, 0.1)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', border: '1px solid var(--primary)' }}>
                  {selectedMovieForAssign.poster_url && (
                    <img src={selectedMovieForAssign.poster_url} alt="" style={{ width: 36, height: 54, objectFit: 'cover', borderRadius: 4 }} />
                  )}
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 'var(--text-sm)' }}>{selectedMovieForAssign.title}</div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                      {selectedMovieForAssign.duration_min} phút • {selectedMovieForAssign.genre}
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ padding: 'var(--space-4)', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)' }}>
                  👈 Hãy chọn một bộ phim từ danh sách bên trái
                </div>
              )}

              <form onSubmit={handleAssignToCinemas}>
                <div className="form-group">
                  <label className="form-label"><Calendar size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />Ngày bắt đầu phân bổ</label>
                  <input className="form-input" type="date" value={assignForm.valid_from} onChange={e => setAssignForm(f => ({ ...f, valid_from: e.target.value }))} required />
                </div>

                <div className="form-group">
                  <label className="form-label"><Calendar size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />Ngày hết hạn phân bổ *</label>
                  <input className="form-input" type="date" value={assignForm.valid_to} onChange={e => setAssignForm(f => ({ ...f, valid_to: e.target.value }))} min={assignForm.valid_from} required />
                </div>

                <div className="form-group">
                  <label className="form-label"><Clock size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />Số suất chiếu tối đa / ngày</label>
                  <input className="form-input" type="number" min="1" max="30" placeholder="4" value={assignForm.max_screenings_per_day} onChange={e => setAssignForm(f => ({ ...f, max_screenings_per_day: e.target.value }))} />
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 4 }}>
                    Mỗi rạp được phép lên lịch tối đa bao nhiêu suất/ngày
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Chọn Rạp con tiếp nhận phim *</span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ fontSize: '11px', color: 'var(--primary)' }}
                      onClick={() => {
                        if (selectedCinemaIds.length === cinemas.length) setSelectedCinemaIds([]);
                        else setSelectedCinemaIds(cinemas.map(c => c.id));
                      }}
                    >
                      {selectedCinemaIds.length === cinemas.length ? 'Bỏ chọn' : 'Chọn tất cả'}
                    </button>
                  </label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 150, overflowY: 'auto', padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)' }}>
                    {cinemas.map(cinema => (
                      <label key={cinema.id} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 'var(--text-sm)' }}>
                        <input
                          type="checkbox"
                          checked={selectedCinemaIds.includes(cinema.id)}
                          onChange={e => {
                            if (e.target.checked) setSelectedCinemaIds([...selectedCinemaIds, cinema.id]);
                            else setSelectedCinemaIds(selectedCinemaIds.filter(id => id !== cinema.id));
                          }}
                        />
                        <span>🏛️ {cinema.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-block"
                  disabled={!assignForm.movie_id || submitting || selectedCinemaIds.length === 0}
                  style={{ marginTop: 'var(--space-4)' }}
                >
                  {submitting ? <span className="spinner" style={{ width: 16, height: 16 }} /> : <Send size={16} />}
                  Phân bổ phim cho ({selectedCinemaIds.length}) Rạp con
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Kho Phim Toàn Hệ Thống (Master Catalog - Read Only) */}
      {tab === 'catalog' && (
        <div className="card">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', flex: 1 }}>
              <div className="search-bar" style={{ minWidth: 260 }}>
                <span className="search-icon"><Search size={15} /></span>
                <input
                  placeholder="Tìm phim trong kho hệ thống..."
                  value={catalogSearch}
                  onChange={e => setCatalogSearch(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: 6 }}>
                {[
                  { key: 'all', label: 'Tất cả' },
                  { key: 'in_cluster', label: '🟢 Đã được Dev cấp phép' },
                  { key: 'not_in_cluster', label: '🔒 Chưa được phân phối' },
                ].map(opt => (
                  <button
                    key={opt.key}
                    className={`btn btn-sm ${catalogFilter === opt.key ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setCatalogFilter(opt.key as any)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
              Kho chung của Dev: <strong>{allMovies.length} phim</strong>
            </div>
          </div>

          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Thông tin phim</th>
                  <th>Thể loại & Thời lượng</th>
                  <th>Thời gian phát hành</th>
                  <th>Quyền phát hành tại Cụm này</th>
                  <th style={{ textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredCatalog.map(movie => {
                  const isInCluster = movie.is_in_cluster;
                  const assignedCount = movie.assigned_cinemas?.length || 0;

                  return (
                    <tr key={movie.id}>
                      {/* Movie Info */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          {movie.poster_url ? (
                            <img src={movie.poster_url} alt="" style={{ width: 40, height: 60, objectFit: 'cover', borderRadius: 4 }} />
                          ) : (
                            <div style={{ width: 40, height: 60, background: 'var(--bg-tertiary)', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Film size={18} style={{ opacity: 0.5 }} />
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{movie.title}</div>
                            {movie.title_en && (
                              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 2 }}>{movie.title_en}</div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Genre & Duration */}
                      <td>
                        <div style={{ fontSize: 'var(--text-sm)' }}>{movie.genre}</div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 2 }}>{movie.duration_min} phút</div>
                      </td>

                      {/* Dates */}
                      <td style={{ fontSize: 'var(--text-xs)' }}>
                        <div>Khởi chiếu: {movie.release_date ? new Date(movie.release_date).toLocaleDateString('vi-VN') : '—'}</div>
                        <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>
                          Kết thúc: {movie.end_date ? new Date(movie.end_date).toLocaleDateString('vi-VN') : '—'}
                        </div>
                      </td>

                      {/* Cluster status */}
                      <td>
                        {isInCluster ? (
                          <div>
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '3px 8px',
                              borderRadius: 4,
                              background: 'rgba(16, 185, 129, 0.15)',
                              color: 'var(--success)',
                              fontSize: 'var(--text-xs)',
                              fontWeight: 600
                            }}>
                              <CheckCircle size={13} /> Được Dev cấp phép
                            </span>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: 3 }}>
                              Đã phân bổ: {assignedCount} Rạp con
                            </div>
                          </div>
                        ) : (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '3px 8px',
                            borderRadius: 4,
                            background: 'rgba(107, 114, 128, 0.15)',
                            color: 'var(--text-muted)',
                            fontSize: 'var(--text-xs)',
                            fontWeight: 500
                          }}>
                            <Lock size={12} /> Chưa được Dev phân phối
                          </span>
                        )}
                      </td>

                      {/* Action */}
                      <td style={{ textAlign: 'right' }}>
                        {isInCluster ? (
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setAssignForm(f => ({ ...f, movie_id: String(movie.id) }));
                              setTab('assign');
                            }}
                          >
                            <Send size={14} /> Phân bổ cho Rạp con
                          </button>
                        ) : (
                          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                            Chờ Dev cấp phép
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Chỉnh Sửa Phân Phối */}
      {editingDist && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h3>Chỉnh sửa phân phối: {editingDist.movie?.title}</h3>
              <button className="btn btn-ghost" onClick={() => setEditingDist(null)}><X size={20} /></button>
            </div>
            <div className="modal-body" style={{ padding: 'var(--space-4)' }}>
              <form onSubmit={handleUpdateDistribution}>
                <div className="form-group">
                  <label className="form-label">Ngày bắt đầu</label>
                  <input className="form-input" type="date" value={editForm.valid_from} onChange={e => setEditForm(f => ({ ...f, valid_from: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Ngày hết hạn *</label>
                  <input className="form-input" type="date" value={editForm.valid_to} onChange={e => setEditForm(f => ({ ...f, valid_to: e.target.value }))} min={editForm.valid_from} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Suất chiếu tối đa / ngày</label>
                  <input className="form-input" type="number" min="1" max="30" value={editForm.max_screenings_per_day} onChange={e => setEditForm(f => ({ ...f, max_screenings_per_day: e.target.value }))} />
                </div>
                <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)', marginTop: 'var(--space-4)' }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setEditingDist(null)}>Hủy</button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? <span className="spinner" style={{ width: 16, height: 16 }} /> : 'Lưu thay đổi'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
