import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Clock, Star, Calendar, Globe, Play, MapPin } from 'lucide-react';
import api from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import toast from 'react-hot-toast';

export default function MovieDetailPage() {
  const { slug } = useParams();
  const [movie, setMovie] = useState<any>(null);
  const [screenings, setScreenings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedCity, setSelectedCity] = useState(() => localStorage.getItem('selectedCity') || 'TP. Hồ Chí Minh');
  
  // Review states
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    const handleLocationChange = () => {
      setSelectedCity(localStorage.getItem('selectedCity') || 'TP. Hồ Chí Minh');
    };
    window.addEventListener('locationChanged', handleLocationChange);
    return () => window.removeEventListener('locationChanged', handleLocationChange);
  }, []);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api.get(`/movies/${slug}`)
      .then((res: any) => {
        const m = res.data.data?.movie || res.data.data;
        setMovie(m);
        if (m?.id) {
          api.get(`/movies/${m.id}/screenings`)
            .then((sRes: any) => setScreenings(sRes.data.data || []))
            .catch(() => setScreenings([]));
        }
      })
      .catch(() => setMovie(null))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmittingReview(true);
    try {
      const res = await api.post(`/movies/${movie.id}/reviews`, {
        rating,
        comment: comment.trim(),
      });
      toast.success('Gửi đánh giá thành công!');
      setMovie((prev: any) => ({
        ...prev,
        reviews: [res.data.data, ...(prev.reviews || [])],
        review_count: (prev.review_count || 0) + 1,
        avg_rating: (((Number(prev.avg_rating) || 0) * (prev.review_count || 0) + rating) / ((prev.review_count || 0) + 1)).toFixed(2),
      }));
      setComment('');
      setRating(5);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể gửi đánh giá');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-spinner" style={{ minHeight: '60vh' }}>
        <span className="spinner" /> Đang tải...
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="empty-state" style={{ minHeight: '60vh' }}>
        <p>Không tìm thấy phim</p>
        <Link to="/phim" className="btn btn-secondary btn-sm" style={{ marginTop: 'var(--space-4)' }}>
          Quay lại danh sách phim
        </Link>
      </div>
    );
  }

  const safeParseDate = (dateStr: string) => {
    if (!dateStr) return new Date();
    const normalized = dateStr.includes(' ') && !dateStr.includes('T')
      ? dateStr.replace(' ', 'T')
      : dateStr;
    return new Date(normalized);
  };

  // 1. Lọc cụm rạp theo Tỉnh/Thành phố hiện tại
  const filteredClusters = screenings.filter((c: any) => c.cluster?.city === selectedCity);

  // 2. Gom tất cả các suất chiếu từ các cụm rạp đã lọc
  const allScreenings: any[] = [];
  filteredClusters.forEach((c: any) => {
    (c.screenings || []).forEach((s: any) => {
      const cinemaName = s.cinema?.name || c.cluster?.name || 'Rạp';
      const cinemaAddress = s.cinema?.address || c.cluster?.address || '';
      const cinemaId = s.cinema?.id || c.cluster?.id;
      allScreenings.push({
        ...s,
        clusterName: c.cluster?.name,
        clusterId: c.cluster?.id,
        cinemaId,
        cinemaName,
        cinemaAddress,
      });
    });
  });

  // 3. Lấy danh sách ngày chiếu độc nhất từ các suất chiếu
  const dates = [...new Set(
    allScreenings.map((s: any) => safeParseDate(s.start_time).toLocaleDateString('vi-VN'))
  )];

  // 4. Lọc suất chiếu theo ngày đã chọn
  const filteredScreenings = selectedDate
    ? allScreenings.filter((s: any) => safeParseDate(s.start_time).toLocaleDateString('vi-VN') === selectedDate)
    : allScreenings;

  // 5. Gom nhóm suất chiếu đã lọc theo từng Rạp cụ thể (Cinema)
  interface CinemaGroup {
    cinemaId: number;
    cinemaName: string;
    cinemaAddress: string;
    clusterName: string;
    showings: any[];
  }
  const groupedByCinema: Record<string, CinemaGroup> = {};
  filteredScreenings.forEach((s: any) => {
    const key = `${s.cinemaId}_${s.cinemaName}`;
    if (!groupedByCinema[key]) {
      groupedByCinema[key] = {
        cinemaId: s.cinemaId,
        cinemaName: s.cinemaName,
        cinemaAddress: s.cinemaAddress,
        clusterName: s.clusterName,
        showings: [],
      };
    }
    groupedByCinema[key].showings.push(s);
  });

  return (
    <div>
      {/* Banner */}
      <div style={{
        position: 'relative', height: 400,
        background: 'var(--bg-secondary)', overflow: 'hidden',
      }}>
        {movie.banner_url && (
          <img src={movie.banner_url} alt="" style={{
            width: '100%', height: '100%', objectFit: 'cover', opacity: 0.3,
          }} />
        )}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(to top, var(--bg-primary) 0%, rgba(13,13,13,0.6) 50%, rgba(13,13,13,0.8) 100%)',
        }} />
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          padding: '0 var(--space-8) var(--space-8)',
          maxWidth: 'var(--max-content)', margin: '0 auto',
          display: 'flex', gap: 'var(--space-6)', alignItems: 'flex-end',
        }}>
          {/* Poster */}
          <div style={{
            width: 200, height: 300, borderRadius: 'var(--radius-md)',
            overflow: 'hidden', border: '2px solid var(--border)',
            flexShrink: 0, background: 'var(--bg-tertiary)',
          }}>
            {movie.poster_url ? (
              <img src={movie.poster_url} alt={movie.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Play size={40} style={{ color: 'var(--text-muted)', opacity: 0.3 }} />
              </div>
            )}
          </div>

          {/* Info */}
          <div style={{ flex: 1, paddingBottom: 'var(--space-2)' }}>
            <h1 style={{
              fontFamily: 'var(--font-heading)', fontSize: 'var(--text-3xl)',
              fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-2)',
            }}>
              {movie.title}
            </h1>
            {movie.title_en && (
              <div style={{ fontSize: 'var(--text-md)', color: 'var(--text-muted)', marginBottom: 'var(--space-4)' }}>
                {movie.title_en}
              </div>
            )}

            <div style={{ display: 'flex', gap: 'var(--space-5)', flexWrap: 'wrap', fontSize: 'var(--text-sm)' }}>
              {movie.genre && (
                <MetaItem icon={<Play size={14} />} value={movie.genre} />
              )}
              {movie.duration_min > 0 && (
                <MetaItem icon={<Clock size={14} />} value={`${movie.duration_min} phút`} />
              )}
              {movie.avg_rating > 0 && (
                <MetaItem
                  icon={<Star size={14} fill="var(--accent-warm)" color="var(--accent-warm)" />}
                  value={`${Number(movie.avg_rating).toFixed(1)}/5`}
                  highlight
                />
              )}
              {movie.country && (
                <MetaItem icon={<Globe size={14} />} value={movie.country} />
              )}
              {movie.age_limit > 0 && (
                <span className={`badge ${movie.age_limit >= 18 ? 'badge-danger' : 'badge-warning'}`}>
                  {movie.age_limit}+
                </span>
              )}
            </div>

            {movie.trailer_url && (
              <a
                href={movie.trailer_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
                style={{ marginTop: 'var(--space-4)' }}
              >
                <Play size={16} /> Xem trailer
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: 'var(--max-content)', margin: '0 auto', padding: 'var(--space-8)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-8)' }}>
          {/* Left — Description + Screenings */}
          <div>
            {movie.description && (
              <div style={{ marginBottom: 'var(--space-8)' }}>
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 'var(--text-lg)', fontWeight: 700, marginBottom: 'var(--space-3)' }}>
                  Nội dung phim
                </h3>
                <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: 'var(--text-base)' }}>
                  {movie.description}
                </p>
              </div>
            )}

            {/* Screenings */}
            <div>
              <h3 style={{
                fontFamily: 'var(--font-heading)', fontSize: 'var(--text-lg)',
                fontWeight: 700, marginBottom: 'var(--space-4)',
              }}>
                Lịch chiếu
              </h3>

              {/* Date picker */}
              {dates.length > 0 && (
                <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-5)', flexWrap: 'wrap' }}>
                  <button
                    className={`btn btn-sm ${!selectedDate ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setSelectedDate('')}
                  >
                    Tất cả
                  </button>
                  {dates.map(d => (
                    <button
                      key={d}
                      className={`btn btn-sm ${selectedDate === d ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setSelectedDate(d)}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              )}

              {Object.values(groupedByCinema).length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                  {Object.values(groupedByCinema).map((cinemaGroup) => (
                    <div key={`${cinemaGroup.cinemaId}_${cinemaGroup.cinemaName}`} className="card" style={{ overflow: 'hidden' }}>
                      <div className="card-header" style={{ padding: 'var(--space-3) var(--space-4)', background: 'var(--bg-secondary)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                              <MapPin size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                              <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                                {cinemaGroup.cinemaName}
                              </h3>
                            </div>
                            {cinemaGroup.cinemaAddress && (
                              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', marginTop: 3, marginLeft: 24 }}>
                                {cinemaGroup.cinemaAddress}
                              </div>
                            )}
                          </div>
                          {cinemaGroup.clusterName && (
                            <span className="badge badge-info" style={{ fontSize: '11px', padding: '2px 8px' }}>
                              {cinemaGroup.clusterName}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="card-body" style={{ padding: 'var(--space-4)' }}>
                        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                          {cinemaGroup.showings.map((s: any) => (
                            <Link
                              key={s.id}
                              to={`/dat-ve/${s.id}`}
                              className="btn btn-secondary btn-sm"
                              style={{
                                fontFamily: 'var(--font-mono)',
                                fontSize: 'var(--text-sm)',
                                padding: '8px 14px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                border: '1px solid var(--border)',
                                transition: 'all var(--transition-fast)',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.borderColor = 'var(--accent)';
                                e.currentTarget.style.transform = 'translateY(-1px)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.borderColor = 'var(--border)';
                                e.currentTarget.style.transform = 'none';
                              }}
                            >
                              <strong style={{ color: 'var(--text-primary)' }}>
                                {safeParseDate(s.start_time).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                              </strong>
                              {s.room_name && (
                                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', background: 'var(--bg-tertiary)', padding: '2px 6px', borderRadius: 4 }}>
                                  {s.room_name} {s.room_type ? `• ${s.room_type.toUpperCase()}` : ''}
                                </span>
                              )}
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="card">
                  <div className="card-body">
                    <div className="empty-state" style={{ padding: 'var(--space-6)' }}>
                      <Calendar size={40} style={{ opacity: 0.3 }} />
                      <p>Chưa có lịch chiếu</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Reviews Section */}
            <div style={{ marginTop: 'var(--space-8)', borderTop: '1px solid var(--border)', paddingTop: 'var(--space-6)' }}>
              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 'var(--text-lg)', fontWeight: 700, marginBottom: 'var(--space-4)' }}>
                Đánh giá từ khách hàng ({movie.reviews?.length || 0})
              </h3>

              {/* Review submission form */}
              {isAuthenticated ? (
                <form onSubmit={handleReviewSubmit} className="card" style={{ marginBottom: 'var(--space-6)', padding: 'var(--space-4)' }}>
                  <h4 style={{ fontSize: 'var(--text-sm)', fontWeight: 600, marginBottom: 'var(--space-2)' }}>Viết đánh giá của bạn</h4>
                  <div style={{ display: 'flex', gap: 6, marginBottom: 'var(--space-3)' }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setRating(star)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                      >
                        <Star size={20} fill={star <= rating ? 'var(--accent-warm)' : 'none'} color={star <= rating ? 'var(--accent-warm)' : 'var(--text-muted)'} />
                      </button>
                    ))}
                  </div>
                  <textarea
                    placeholder="Chia sẻ cảm nghĩ của bạn về bộ phim..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    style={{
                      width: '100%',
                      minHeight: 80,
                      background: 'var(--bg-tertiary)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)',
                      color: 'var(--text-primary)',
                      padding: 'var(--space-2)',
                      fontSize: 'var(--text-sm)',
                      marginBottom: 'var(--space-3)',
                      outline: 'none',
                      resize: 'none',
                    }}
                    required
                  />
                  <button type="submit" className="btn btn-primary btn-sm" disabled={submittingReview} style={{ alignSelf: 'flex-start', marginTop: 'var(--space-2)' }}>
                    {submittingReview ? 'Đang gửi...' : 'Gửi đánh giá'}
                  </button>
                </form>
              ) : (
                <div className="card" style={{ marginBottom: 'var(--space-6)', padding: 'var(--space-4)', textAlign: 'center' }}>
                  <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)', marginBottom: 0 }}>
                    Vui lòng <Link to="/dang-nhap" style={{ color: 'var(--accent)', fontWeight: 600 }}>đăng nhập</Link> để viết đánh giá cho bộ phim này.
                  </p>
                </div>
              )}

              {/* Review list */}
              {movie.reviews && movie.reviews.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                  {movie.reviews.map((r: any) => (
                    <div key={r.id} className="card" style={{ padding: 'var(--space-4)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                          <div className="avatar avatar-sm" style={{ width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontWeight: 'bold' }}>
                            {r.user?.avatar_url ? (
                              <img src={r.user.avatar_url} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                            ) : (
                              (r.user?.full_name || '?').charAt(0).toUpperCase()
                            )}
                          </div>
                          <div>
                            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>{r.user?.full_name || 'Khách hàng'}</div>
                            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                              {new Date(r.created_at || r.createdAt).toLocaleDateString('vi-VN')}
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 2 }}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star key={star} size={12} fill={star <= r.rating ? 'var(--accent-warm)' : 'none'} color={star <= r.rating ? 'var(--accent-warm)' : 'var(--text-muted)'} />
                          ))}
                        </div>
                      </div>
                      <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
                        {r.comment}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)', fontStyle: 'italic' }}>Chưa có đánh giá nào cho phim này.</p>
              )}
            </div>
          </div>

          {/* Right — Movie info sidebar */}
          <div>
            <div className="card">
              <div className="card-header">
                <h3>Thông tin phim</h3>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                {movie.director && <SidebarInfo label="Đạo diễn" value={movie.director} />}
                {movie.actors && <SidebarInfo label="Diễn viên" value={movie.actors} />}
                {movie.language && <SidebarInfo label="Ngôn ngữ" value={movie.language} />}
                {movie.release_date && (
                  <SidebarInfo label="Khởi chiếu" value={new Date(movie.release_date).toLocaleDateString('vi-VN')} />
                )}
                {movie.imdb_rating && (
                  <SidebarInfo label="IMDb" value={`${movie.imdb_rating}/10`} />
                )}
                {movie.review_count > 0 && (
                  <SidebarInfo label="Đánh giá" value={`${movie.review_count} lượt`} />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetaItem({ icon, value, highlight }: { icon: React.ReactNode; value: string; highlight?: boolean }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 6,
      color: highlight ? 'var(--accent-warm)' : 'var(--text-secondary)',
    }}>
      {icon} {value}
    </div>
  );
}

function SidebarInfo({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}>{value}</div>
    </div>
  );
}
