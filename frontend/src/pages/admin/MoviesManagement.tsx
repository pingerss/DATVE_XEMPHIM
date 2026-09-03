import { useState, useEffect, useRef } from 'react';
import { Film, Search, Plus, X, Upload, Edit, Play, Send, Clock, Star, CheckCircle, AlertCircle, Eye, EyeOff } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const GENRE_OPTIONS = [
  'Tất cả thể loại',
  'Hành động',
  'Kinh dị',
  'Hài hước',
  'Hoạt hình',
  'Tình cảm',
  'Tâm lý',
  'Khoa học viễn tưởng',
  'Phiêu lưu',
  'Gia đình',
  'Tài liệu',
];

const AGE_BADGE: Record<string, { label: string; color: string; bg: string }> = {
  '0': { label: 'P', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
  '13': { label: 'K (Dưới 13)', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)' },
  '16': { label: 'T16', color: '#f97316', bg: 'rgba(249, 115, 22, 0.15)' },
  '18': { label: 'T18', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)' },
};

export default function MoviesManagement() {
  const [movies, setMovies] = useState<any[]>([]);
  const [clusters, setClusters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [genreFilter, setGenreFilter] = useState<string>('Tất cả thể loại');

  // Modal tạo/sửa phim
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Modal xem trailer
  const [trailerModal, setTrailerModal] = useState<{ open: boolean; url: string; title: string }>({
    open: false,
    url: '',
    title: '',
  });

  // Modal phân phối nhanh
  const [distributeModal, setDistributeModal] = useState<{ open: boolean; movie: any | null }>({
    open: false,
    movie: null,
  });
  const [selectedClusterIds, setSelectedClusterIds] = useState<number[]>([]);
  const [distributeSubmitting, setDistributeSubmitting] = useState(false);

  const [movieForm, setMovieForm] = useState({
    id: '',
    title: '',
    title_en: '',
    genre: 'Hành động',
    sub_genre: '',
    duration_min: '120',
    description: '',
    director: '',
    actors: '',
    country: 'Việt Nam',
    language: 'VI',
    age_limit: '0',
    trailer_url: '',
    imdb_rating: '',
    status: 'coming_soon',
    release_date: '',
    end_date: '',
  });

  const posterRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLInputElement>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);

  const fetchMovies = () => {
    setLoading(true);
    api.get('/movies?limit=100')
      .then((res: any) => {
        const payload = res.data.data;
        setMovies(payload?.items || payload?.movies || (Array.isArray(payload) ? payload : []));
      })
      .catch(() => toast.error('Không thể tải danh sách phim'))
      .finally(() => setLoading(false));
  };

  const fetchClusters = () => {
    api.get('/cinemas')
      .then((res: any) => setClusters(res.data.data?.clusters || []))
      .catch(() => {});
  };

  useEffect(() => {
    fetchMovies();
    fetchClusters();
  }, []);

  const handleOpenCreate = () => {
    setIsEditing(false);
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const sixtyDaysLater = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    setMovieForm({
      id: '', title: '', title_en: '', genre: 'Hành động', sub_genre: '', duration_min: '120',
      description: '', director: '', actors: '', country: 'Việt Nam', language: 'VI',
      age_limit: '0', trailer_url: '', imdb_rating: '', status: 'coming_soon',
      release_date: tomorrow,
      end_date: sixtyDaysLater,
    });
    setPosterPreview(null);
    setBannerPreview(null);
    setShowModal(true);
  };

  const handleOpenEdit = async (movie: any) => {
    if (movie.status === 'ended') {
      toast.error('Phim đã kết thúc đợt chiếu, không thể chỉnh sửa!');
      return;
    }
    setIsEditing(true);
    try {
      const res: any = await api.get(`/movies/${movie.slug}`);
      const fullMovie = res.data.data?.movie || res.data.data;
      setMovieForm({
        id: fullMovie.id,
        title: fullMovie.title || '',
        title_en: fullMovie.title_en || '',
        genre: fullMovie.genre || '',
        sub_genre: fullMovie.sub_genre || '',
        duration_min: fullMovie.duration_min ? String(fullMovie.duration_min) : '',
        description: fullMovie.description || '',
        director: fullMovie.director || '',
        actors: fullMovie.actors || '',
        country: fullMovie.country || 'Việt Nam',
        language: fullMovie.language || 'VI',
        age_limit: fullMovie.age_limit !== undefined ? String(fullMovie.age_limit) : '0',
        trailer_url: fullMovie.trailer_url || '',
        imdb_rating: fullMovie.imdb_rating ? String(fullMovie.imdb_rating) : '',
        status: fullMovie.status || 'coming_soon',
        release_date: fullMovie.release_date ? fullMovie.release_date.split('T')[0] : '',
        end_date: fullMovie.end_date ? fullMovie.end_date.split('T')[0] : '',
      });
      setPosterPreview(fullMovie.poster_url || null);
      setBannerPreview(fullMovie.banner_url || null);
      setShowModal(true);
    } catch (err: any) {
      toast.error('Không tải được thông tin chi tiết phim');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date().toISOString().split('T')[0];

    // Ràng buộc ngày tháng
    if (!isEditing) {
      // Khi tạo mới
      if (movieForm.release_date && movieForm.end_date && new Date(movieForm.end_date) < new Date(movieForm.release_date)) {
        toast.error('Ngày kết thúc phải sau hoặc bằng Ngày khởi chiếu!');
        return;
      }
      if (movieForm.end_date && movieForm.end_date < today) {
        toast.error('Ngày kết thúc dự kiến không được nằm trong quá khứ!');
        return;
      }
    } else {
      // Khi sửa
      if (movieForm.status === 'coming_soon' && movieForm.release_date <= today) {
        toast.error('Với phim "Sắp chiếu", Ngày khởi chiếu phải lớn hơn ngày hiện tại!');
        return;
      }
      if (movieForm.release_date && movieForm.end_date && new Date(movieForm.end_date) < new Date(movieForm.release_date)) {
        toast.error('Ngày kết thúc phải sau hoặc bằng Ngày khởi chiếu!');
        return;
      }
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(movieForm).forEach(([k, v]) => {
        if (v !== '' && v !== null && k !== 'id') fd.append(k, v as string);
      });
      if (posterRef.current?.files?.[0]) fd.append('poster', posterRef.current.files[0]);
      if (bannerRef.current?.files?.[0]) fd.append('banner', bannerRef.current.files[0]);

      if (isEditing) {
        await api.put(`/admin/movies/${movieForm.id}`, fd);
        toast.success('Cập nhật thông tin phim thành công!');
      } else {
        await api.post('/admin/movies', fd);
        toast.success('Tạo phim mới thành công!');
      }
      setShowModal(false);
      fetchMovies();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Thao tác thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleHide = async (movie: any) => {
    const isHidden = movie.status === 'hidden';
    const confirmMsg = isHidden
      ? `Bạn có chắc muốn hiện lại phim "${movie.title}" trên toàn hệ thống?`
      : `Bạn có chắc muốn ẩn phim "${movie.title}" khỏi hệ thống?\n(Khách hàng sẽ không thấy phim và rạp không thể lên lịch, dữ liệu lịch sử vẫn giữ nguyên)`;
    if (!window.confirm(confirmMsg)) return;

    try {
      const res: any = await api.patch(`/admin/movies/${movie.id}/toggle-hide`);
      toast.success(res.data.message || (isHidden ? 'Đã hiện lại phim' : 'Đã ẩn phim thành công'));
      fetchMovies();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Thao tác thất bại');
    }
  };

  const handleOpenDistribute = (movie: any) => {
    const activeClusterIds = (movie.distributions || []).map((d: any) => d.cluster_id);
    setDistributeModal({ open: true, movie });
    setSelectedClusterIds(activeClusterIds.length > 0 ? activeClusterIds : clusters.map(c => c.id));
  };

  const handleDistributeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!distributeModal.movie) return;
    if (selectedClusterIds.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 Cụm rạp để phân phối');
      return;
    }

    setDistributeSubmitting(true);
    try {
      await api.post(`/admin/movies/${distributeModal.movie.id}/distribute-all`, {
        cluster_ids: selectedClusterIds,
        valid_from: distributeModal.movie.release_date || new Date().toISOString().split('T')[0],
        valid_to: distributeModal.movie.end_date || new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      });
      toast.success(`Đã phân phối phim cho ${selectedClusterIds.length} Cụm rạp!`);
      setDistributeModal({ open: false, movie: null });
      fetchMovies();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Phân phối thất bại');
    } finally {
      setDistributeSubmitting(false);
    }
  };

  const getYouTubeEmbedUrl = (url: string) => {
    if (!url) return '';
    if (url.includes('embed/')) return url;
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    return match ? `https://www.youtube.com/embed/${match[1]}?autoplay=1` : url;
  };

  // Counts for tabs
  const counts = {
    all: movies.length,
    now_showing: movies.filter(m => m.status === 'now_showing').length,
    coming_soon: movies.filter(m => m.status === 'coming_soon').length,
    ended: movies.filter(m => m.status === 'ended').length,
    hidden: movies.filter(m => m.status === 'hidden').length,
  };

  const filteredMovies = movies.filter(m => {
    const matchSearch =
      !search ||
      m.title?.toLowerCase().includes(search.toLowerCase()) ||
      m.title_en?.toLowerCase().includes(search.toLowerCase()) ||
      m.director?.toLowerCase().includes(search.toLowerCase()) ||
      m.actors?.toLowerCase().includes(search.toLowerCase());

    if (!matchSearch) return false;

    if (statusFilter !== 'all' && m.status !== statusFilter) return false;

    if (genreFilter !== 'Tất cả thể loại' && (!m.genre || !m.genre.toLowerCase().includes(genreFilter.toLowerCase()))) {
      return false;
    }

    return true;
  });

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>Quản lý Phim (Kho Chung)</h1>
          <p>Tạo, quản lý và phân phối phim trên toàn bộ hệ thống VieCinema ({movies.length} phim)</p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenCreate}>
          <Plus size={16} /> Thêm phim mới
        </button>
      </div>

      {/* KPI Cards */}
      <div className="stats-grid" style={{ marginBottom: 'var(--space-4)' }}>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(59, 130, 246, 0.15)' }}>
            <Film style={{ color: 'var(--info)' }} />
          </div>
          <div className="stat-card-content">
            <div className="stat-card-label">Tổng số phim</div>
            <div className="stat-card-value">{counts.all}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(16, 185, 129, 0.15)' }}>
            <CheckCircle style={{ color: 'var(--success)' }} />
          </div>
          <div className="stat-card-content">
            <div className="stat-card-label">Đang chiếu</div>
            <div className="stat-card-value">{counts.now_showing}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(245, 158, 11, 0.15)' }}>
            <Clock style={{ color: 'var(--warning)' }} />
          </div>
          <div className="stat-card-content">
            <div className="stat-card-label">Sắp chiếu</div>
            <div className="stat-card-value">{counts.coming_soon}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(107, 114, 128, 0.15)' }}>
            <AlertCircle style={{ color: 'var(--text-muted)' }} />
          </div>
          <div className="stat-card-content">
            <div className="stat-card-label">Đã kết thúc / Ẩn</div>
            <div className="stat-card-value">{counts.ended + counts.hidden}</div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-4)', flexWrap: 'wrap' }}>
        {[
          { key: 'all', label: 'Tất cả', count: counts.all },
          { key: 'now_showing', label: 'Đang chiếu', count: counts.now_showing },
          { key: 'coming_soon', label: 'Sắp chiếu', count: counts.coming_soon },
          { key: 'ended', label: 'Đã kết thúc', count: counts.ended },
          { key: 'hidden', label: 'Đang ẩn', count: counts.hidden },
        ].map(tab => (
          <button
            key={tab.key}
            className={`btn btn-sm ${statusFilter === tab.key ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setStatusFilter(tab.key)}
            style={{ borderRadius: 'var(--radius-full)', padding: '6px 14px' }}
          >
            {tab.label}
            <span style={{
              marginLeft: 6,
              padding: '1px 6px',
              fontSize: '11px',
              borderRadius: 'var(--radius-full)',
              background: statusFilter === tab.key ? 'rgba(255,255,255,0.25)' : 'var(--bg-tertiary)',
            }}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Search & Genre Filters */}
      <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
        <div className="card-body" style={{ padding: 'var(--space-3) var(--space-4)', display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="search-bar" style={{ flex: 1, minWidth: 260 }}>
            <span className="search-icon"><Search size={16} /></span>
            <input
              placeholder="Tìm theo tên phim, diễn viên, đạo diễn..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ minWidth: 180 }}>
            <select
              className="form-select"
              value={genreFilter}
              onChange={(e) => setGenreFilter(e.target.value)}
              style={{ width: '100%' }}
            >
              {GENRE_OPTIONS.map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Movies Table */}
      <div className="card">
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Thông tin phim</th>
                <th>Thể loại & Đánh giá</th>
                <th>Phạm vi phân phối</th>
                <th>Thời gian chiếu</th>
                <th>Trạng thái</th>
                <th style={{ textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
                    <div className="loading-spinner"><span className="spinner" /></div>
                  </td>
                </tr>
              ) : filteredMovies.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
                    <Film size={40} style={{ opacity: 0.3, margin: '0 auto 8px' }} />
                    <p style={{ color: 'var(--text-muted)' }}>Không tìm thấy bộ phim nào phù hợp</p>
                  </td>
                </tr>
              ) : (
                filteredMovies.map((movie) => {
                  const ageBadge = AGE_BADGE[String(movie.age_limit)] || AGE_BADGE['0'];
                  const distClusters = (movie.distributions || [])
                    .filter((d: any) => d.cluster?.name)
                    .map((d: any) => d.cluster.name);

                  return (
                    <tr key={movie.id}>
                      {/* Movie info */}
                      <td>
                        <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
                          {movie.poster_url ? (
                            <img
                              src={movie.poster_url}
                              alt={movie.title}
                              style={{ width: 44, height: 64, objectFit: 'cover', borderRadius: 'var(--radius-sm)', flexShrink: 0 }}
                            />
                          ) : (
                            <div style={{ width: 44, height: 64, background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              <Film size={20} style={{ opacity: 0.4 }} />
                            </div>
                          )}
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{movie.title}</span>
                              <span style={{
                                fontSize: '10px',
                                fontWeight: 700,
                                padding: '1px 5px',
                                borderRadius: 4,
                                color: ageBadge.color,
                                background: ageBadge.bg,
                              }}>
                                {ageBadge.label}
                              </span>
                            </div>
                            {movie.title_en && (
                              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 2 }}>
                                {movie.title_en}
                              </div>
                            )}
                            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Clock size={12} /> {movie.duration_min} phút {movie.language ? `• ${movie.language}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Genre & Rating */}
                      <td>
                        <div style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>{movie.genre}</div>
                        {movie.sub_genre && (
                          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{movie.sub_genre}</div>
                        )}
                        {movie.imdb_rating && (
                          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--warning)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 3 }}>
                            <Star size={12} fill="var(--warning)" /> IMDb {movie.imdb_rating}
                          </div>
                        )}
                      </td>

                      {/* Distribution scope */}
                      <td>
                        {distClusters.length > 0 ? (
                          <div>
                            <div style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '3px 8px',
                              borderRadius: 4,
                              background: 'rgba(59, 130, 246, 0.12)',
                              color: 'var(--info)',
                              fontSize: 'var(--text-xs)',
                              fontWeight: 600
                            }}>
                              🏢 {distClusters.length} Cụm rạp
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: 3, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={distClusters.join(', ')}>
                              {distClusters.join(', ')}
                            </div>
                          </div>
                        ) : (
                          <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '3px 8px',
                            borderRadius: 4,
                            background: 'rgba(245, 158, 11, 0.12)',
                            color: 'var(--warning)',
                            fontSize: 'var(--text-xs)',
                            fontWeight: 500
                          }}>
                            ⚠️ Chưa phân phối
                          </div>
                        )}
                      </td>

                      {/* Dates */}
                      <td>
                        <div style={{ fontSize: 'var(--text-xs)' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Khởi chiếu:</span> {movie.release_date ? new Date(movie.release_date).toLocaleDateString('vi-VN') : '—'}
                        </div>
                        {movie.end_date && (
                          <div style={{ fontSize: 'var(--text-xs)', marginTop: 3 }}>
                            <span style={{ color: 'var(--text-muted)' }}>Kết thúc:</span> {new Date(movie.end_date).toLocaleDateString('vi-VN')}
                          </div>
                        )}
                      </td>

                      {/* Status Badge (Static, no dropdown) */}
                      <td>
                        {movie.status === 'now_showing' ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '4px 10px',
                            borderRadius: 4,
                            background: 'rgba(16, 185, 129, 0.15)',
                            color: 'var(--success)',
                            fontSize: '12px',
                            fontWeight: 600
                          }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
                            Đang chiếu
                          </span>
                        ) : movie.status === 'coming_soon' ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '4px 10px',
                            borderRadius: 4,
                            background: 'rgba(245, 158, 11, 0.15)',
                            color: 'var(--warning)',
                            fontSize: '12px',
                            fontWeight: 600
                          }}>
                            <Clock size={12} />
                            Sắp chiếu
                          </span>
                        ) : movie.status === 'ended' ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '4px 10px',
                            borderRadius: 4,
                            background: 'rgba(107, 114, 128, 0.15)',
                            color: 'var(--text-muted)',
                            fontSize: '12px',
                            fontWeight: 500
                          }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#9ca3af', display: 'inline-block' }} />
                            Đã kết thúc
                          </span>
                        ) : (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '4px 10px',
                            borderRadius: 4,
                            background: 'rgba(168, 85, 247, 0.15)',
                            color: '#c084fc',
                            fontSize: '12px',
                            fontWeight: 500
                          }}>
                            <EyeOff size={12} />
                            Đang ẩn
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                          {/* Play Trailer */}
                          {movie.trailer_url && (
                            <button
                              className="btn btn-ghost btn-sm"
                              title="Xem Trailer"
                              onClick={() => setTrailerModal({ open: true, url: movie.trailer_url, title: movie.title })}
                              style={{ color: 'var(--accent-warm)' }}
                            >
                              <Play size={15} />
                            </button>
                          )}

                          {/* Quick Distribute */}
                          {movie.status !== 'ended' && movie.status !== 'hidden' && (
                            <button
                              className="btn btn-ghost btn-sm"
                              title="Phân phối phim về Cụm rạp"
                              onClick={() => handleOpenDistribute(movie)}
                              style={{ color: 'var(--info)' }}
                            >
                              <Send size={15} />
                            </button>
                          )}

                          {/* Edit */}
                          {movie.status === 'ended' ? (
                            <button
                              className="btn btn-ghost btn-sm"
                              style={{ opacity: 0.35, cursor: 'not-allowed' }}
                              title="Phim đã kết thúc đợt chiếu, không thể chỉnh sửa"
                              disabled
                            >
                              <Edit size={15} />
                            </button>
                          ) : (
                            <button
                              className="btn btn-ghost btn-sm"
                              title="Chỉnh sửa thông tin phim"
                              onClick={() => handleOpenEdit(movie)}
                            >
                              <Edit size={15} />
                            </button>
                          )}

                          {/* Toggle Hide */}
                          {movie.status === 'hidden' ? (
                            <button
                              className="btn btn-success btn-sm"
                              title="Bỏ ẩn phim (Hiện lại trên hệ thống)"
                              onClick={() => handleToggleHide(movie)}
                              style={{ fontSize: '11px', padding: '3px 8px', gap: 4 }}
                            >
                              <Eye size={13} /> Hiện lại
                            </button>
                          ) : (
                            <button
                              className="btn btn-ghost btn-sm"
                              title="Ẩn phim khỏi hệ thống"
                              onClick={() => handleToggleHide(movie)}
                              style={{ color: 'var(--text-muted)' }}
                            >
                              <EyeOff size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tạo / Sửa Phim */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 840, maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="modal-header">
              <h3>{isEditing ? 'Sửa thông tin phim' : 'Thêm phim mới'}</h3>
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}><X size={20} /></button>
            </div>
            <div className="modal-body" style={{ padding: 'var(--space-4)' }}>
              <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 'var(--space-6)' }}>
                {/* Poster & Banner Upload */}
                <div>
                  <div className="form-group">
                    <label className="form-label">Poster dọc (2:3) *</label>
                    <div
                      onClick={() => posterRef.current?.click()}
                      style={{
                        width: '100%', height: 320, borderRadius: 'var(--radius-md)',
                        border: '2px dashed var(--border-color)', display: 'flex', flexDirection: 'column',
                        alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                        overflow: 'hidden', position: 'relative', background: 'var(--bg-secondary)',
                      }}
                    >
                      {posterPreview ? (
                        <img src={posterPreview} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <>
                          <Upload size={32} style={{ opacity: 0.5, marginBottom: 8 }} />
                          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Chọn poster</span>
                        </>
                      )}
                    </div>
                    <input
                      ref={posterRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setPosterPreview(URL.createObjectURL(file));
                      }}
                    />
                  </div>

                  <div className="form-group" style={{ marginTop: 'var(--space-4)' }}>
                    <label className="form-label">Banner ngang (16:9)</label>
                    <div
                      onClick={() => bannerRef.current?.click()}
                      style={{
                        width: '100%', height: 110, borderRadius: 'var(--radius-md)',
                        border: '2px dashed var(--border-color)', display: 'flex', flexDirection: 'column',
                        alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                        overflow: 'hidden', position: 'relative', background: 'var(--bg-secondary)',
                      }}
                    >
                      {bannerPreview ? (
                        <img src={bannerPreview} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <>
                          <Upload size={24} style={{ opacity: 0.5, marginBottom: 4 }} />
                          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Chọn banner</span>
                        </>
                      )}
                    </div>
                    <input
                      ref={bannerRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setBannerPreview(URL.createObjectURL(file));
                      }}
                    />
                  </div>
                </div>

                {/* Form Fields */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">Tên phim *</label>
                    <input className="form-input" value={movieForm.title} onChange={e => setMovieForm(f => ({ ...f, title: e.target.value }))} placeholder="VD: Lật Mặt 7: Một Điều Ước" required />
                  </div>

                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">Tên tiếng Anh / Tên gốc</label>
                    <input className="form-input" value={movieForm.title_en} onChange={e => setMovieForm(f => ({ ...f, title_en: e.target.value }))} placeholder="VD: Face Off 7: One Wish" />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Thể loại chính *</label>
                    <select className="form-input" value={movieForm.genre} onChange={e => setMovieForm(f => ({ ...f, genre: e.target.value }))} required>
                      {GENRE_OPTIONS.filter(g => g !== 'Tất cả thể loại').map(g => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Thể loại phụ</label>
                    <input className="form-input" value={movieForm.sub_genre} onChange={e => setMovieForm(f => ({ ...f, sub_genre: e.target.value }))} placeholder="VD: Gia đình, Tâm lý" />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Thời lượng (phút) *</label>
                    <input className="form-input" type="number" min="30" value={movieForm.duration_min} onChange={e => setMovieForm(f => ({ ...f, duration_min: e.target.value }))} required />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Phân loại độ tuổi</label>
                    <select className="form-input" value={movieForm.age_limit} onChange={e => setMovieForm(f => ({ ...f, age_limit: e.target.value }))}>
                      <option value="0">P - Mọi lứa tuổi</option>
                      <option value="13">K - Dưới 13 tuổi xem cùng phụ huynh</option>
                      <option value="16">T16 - Từ 16 tuổi trở lên</option>
                      <option value="18">T18 - Từ 18 tuổi trở lên</option>
                    </select>
                  </div>

                  {/* Auto Calculated Status Display */}
                  <div className="form-group">
                    <label className="form-label">Trạng thái phát hành</label>
                    {isEditing ? (
                      <div style={{
                        padding: '8px 12px',
                        background: movieForm.status === 'now_showing' ? 'rgba(16, 185, 129, 0.12)' : movieForm.status === 'coming_soon' ? 'rgba(245, 158, 11, 0.12)' : 'rgba(107, 114, 128, 0.12)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: 'var(--text-sm)',
                        fontWeight: 600,
                        color: movieForm.status === 'now_showing' ? 'var(--success)' : movieForm.status === 'coming_soon' ? 'var(--warning)' : 'var(--text-muted)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6
                      }}>
                        {movieForm.status === 'now_showing' && <><span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} /> Đang chiếu</>}
                        {movieForm.status === 'coming_soon' && <><Clock size={14} /> Sắp chiếu</>}
                        {movieForm.status === 'ended' && <>🛑 Đã kết thúc</>}
                        {movieForm.status === 'hidden' && <><EyeOff size={14} /> Đang ẩn</>}
                      </div>
                    ) : (
                      <div style={{
                        padding: '8px 12px',
                        background: movieForm.release_date <= todayStr ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: 'var(--text-sm)',
                        fontWeight: 600,
                        color: movieForm.release_date <= todayStr ? 'var(--success)' : 'var(--warning)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6
                      }}>
                        {movieForm.release_date <= todayStr ? (
                          <><span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} /> Đang chiếu (Khởi chiếu &le; hôm nay)</>
                        ) : (
                          <><Clock size={14} /> Sắp chiếu (Khởi chiếu &gt; hôm nay)</>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Điểm IMDb (nếu có)</label>
                    <input className="form-input" type="number" step="0.1" min="0" max="10" value={movieForm.imdb_rating} onChange={e => setMovieForm(f => ({ ...f, imdb_rating: e.target.value }))} placeholder="VD: 8.5" />
                  </div>

                  {/* Ngày khởi chiếu */}
                  <div className="form-group">
                    <label className="form-label">
                      Ngày khởi chiếu * {isEditing && movieForm.status === 'now_showing' && <span style={{ color: 'var(--warning)', fontSize: '11px' }}>(🔒 Đang chiếu - Cố định)</span>}
                    </label>
                    <input
                      className="form-input"
                      type="date"
                      value={movieForm.release_date}
                      onChange={e => setMovieForm(f => ({ ...f, release_date: e.target.value }))}
                      disabled={isEditing && movieForm.status === 'now_showing'}
                      style={isEditing && movieForm.status === 'now_showing' ? { opacity: 0.7, cursor: 'not-allowed', background: 'var(--bg-tertiary)' } : {}}
                      required
                    />
                    {isEditing && movieForm.status === 'now_showing' && (
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: 4 }}>
                        Phim đang chiếu không thể thay đổi ngày khởi chiếu
                      </div>
                    )}
                  </div>

                  {/* Ngày kết thúc */}
                  <div className="form-group">
                    <label className="form-label">Ngày kết thúc dự kiến</label>
                    <input
                      className="form-input"
                      type="date"
                      value={movieForm.end_date}
                      onChange={e => setMovieForm(f => ({ ...f, end_date: e.target.value }))}
                      min={movieForm.release_date || todayStr}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Quốc gia</label>
                    <input className="form-input" value={movieForm.country} onChange={e => setMovieForm(f => ({ ...f, country: e.target.value }))} placeholder="Việt Nam, Mỹ..." />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Ngôn ngữ</label>
                    <input className="form-input" value={movieForm.language} onChange={e => setMovieForm(f => ({ ...f, language: e.target.value }))} placeholder="Tiếng Việt, Phụ đề EN..." />
                  </div>

                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">Đạo diễn</label>
                    <input className="form-input" value={movieForm.director} onChange={e => setMovieForm(f => ({ ...f, director: e.target.value }))} placeholder="VD: Lý Hải" />
                  </div>

                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">Diễn viên chính</label>
                    <input className="form-input" value={movieForm.actors} onChange={e => setMovieForm(f => ({ ...f, actors: e.target.value }))} placeholder="VD: Quách Ngọc Tuyên, Trương Minh Cường..." />
                  </div>

                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">Link Trailer (YouTube)</label>
                    <input className="form-input" value={movieForm.trailer_url} onChange={e => setMovieForm(f => ({ ...f, trailer_url: e.target.value }))} placeholder="VD: https://www.youtube.com/watch?v=..." />
                  </div>

                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">Tóm tắt nội dung phim *</label>
                    <textarea className="form-input" rows={3} value={movieForm.description} onChange={e => setMovieForm(f => ({ ...f, description: e.target.value }))} placeholder="Mô tả cốt truyện của bộ phim..." required />
                  </div>

                  <div className="form-group" style={{ gridColumn: 'span 2', display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
                    <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Hủy</button>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      {submitting ? <span className="spinner" style={{ width: 16, height: 16 }} /> : (isEditing ? 'Lưu thay đổi' : 'Tạo phim')}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal Xem Trailer */}
      {trailerModal.open && (
        <div className="modal-overlay" onClick={() => setTrailerModal({ open: false, url: '', title: '' })}>
          <div className="modal-content" style={{ maxWidth: 780, padding: 0, overflow: 'hidden', background: '#000' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)' }}>
              <h4 style={{ margin: 0, fontSize: 'var(--text-sm)', display: 'flex', alignItems: 'center', gap: 6 }}>
                🎬 Trailer: {trailerModal.title}
              </h4>
              <button className="btn btn-ghost btn-sm" onClick={() => setTrailerModal({ open: false, url: '', title: '' })}>
                <X size={18} />
              </button>
            </div>
            <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0 }}>
              <iframe
                src={getYouTubeEmbedUrl(trailerModal.url)}
                title="Trailer"
                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal Phân Phối Nhanh Về Cụm Rạp */}
      {distributeModal.open && distributeModal.movie && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <h3>🚀 Phân phối phim về Cụm Rạp</h3>
              <button className="btn btn-ghost" onClick={() => setDistributeModal({ open: false, movie: null })}><X size={20} /></button>
            </div>
            <div className="modal-body" style={{ padding: 'var(--space-4)' }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 'var(--space-4)', padding: 'var(--space-3)', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                {distributeModal.movie.poster_url && (
                  <img src={distributeModal.movie.poster_url} alt="" style={{ width: 44, height: 62, objectFit: 'cover', borderRadius: 4 }} />
                )}
                <div>
                  <div style={{ fontWeight: 600 }}>{distributeModal.movie.title}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    Thời lượng: {distributeModal.movie.duration_min} phút • Thể loại: {distributeModal.movie.genre}
                  </div>
                </div>
              </div>

              <form onSubmit={handleDistributeSubmit}>
                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Chọn Cụm Rạp được cấp phép chiếu *</span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ fontSize: '11px', color: 'var(--primary)' }}
                      onClick={() => {
                        if (selectedClusterIds.length === clusters.length) setSelectedClusterIds([]);
                        else setSelectedClusterIds(clusters.map(c => c.id));
                      }}
                    >
                      {selectedClusterIds.length === clusters.length ? 'Bỏ chọn' : 'Chọn tất cả'}
                    </button>
                  </label>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 220, overflowY: 'auto', padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)' }}>
                    {clusters.map(cluster => (
                      <label key={cluster.id} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 'var(--text-sm)' }}>
                        <input
                          type="checkbox"
                          checked={selectedClusterIds.includes(cluster.id)}
                          onChange={e => {
                            if (e.target.checked) setSelectedClusterIds([...selectedClusterIds, cluster.id]);
                            else setSelectedClusterIds(selectedClusterIds.filter(id => id !== cluster.id));
                          }}
                        />
                        <span>🏢 {cluster.name} {cluster.city ? `(${cluster.city})` : ''}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)', marginTop: 'var(--space-4)' }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setDistributeModal({ open: false, movie: null })}>Hủy</button>
                  <button type="submit" className="btn btn-primary" disabled={distributeSubmitting || selectedClusterIds.length === 0}>
                    {distributeSubmitting ? <span className="spinner" style={{ width: 16, height: 16 }} /> : 'Cấp phép phân phối'}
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
