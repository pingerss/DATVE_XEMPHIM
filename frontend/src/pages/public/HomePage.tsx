import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Play, Star, Clock, ChevronRight } from 'lucide-react';
import api from '../../services/api';

export default function HomePage() {
  const [nowShowing, setNowShowing] = useState<any[]>([]);
  const [comingSoon, setComingSoon] = useState<any[]>([]);
  const [banners, setBanners] = useState<any[]>([]);
  const [currentBanner, setCurrentBanner] = useState(0);
  const [loading, setLoading] = useState(true);

  const [selectedCity, setSelectedCity] = useState(() => localStorage.getItem('selectedCity') || 'TP. Hồ Chí Minh');

  useEffect(() => {
    const handleLocationChange = () => {
      setSelectedCity(localStorage.getItem('selectedCity') || 'TP. Hồ Chí Minh');
    };
    window.addEventListener('locationChanged', handleLocationChange);
    return () => window.removeEventListener('locationChanged', handleLocationChange);
  }, []);

  useEffect(() => {
    setLoading(true);
    // Đã bổ sung query lọc theo city để chỉ hiển thị phim được phân phối tại khu vực
    const cityParam = selectedCity ? `&city=${encodeURIComponent(selectedCity)}` : '';
    Promise.all([
      api.get(`/movies?status=now_showing&limit=8${cityParam}`).catch(() => ({ data: { data: { movies: [] } } })),
      api.get(`/movies?status=coming_soon&limit=6${cityParam}`).catch(() => ({ data: { data: { movies: [] } } })),
      api.get('/banners').catch(() => ({ data: { data: [] } })),
    ]).then(([nowRes, soonRes, bannerRes]) => {
      setNowShowing(nowRes.data.data?.movies || nowRes.data.data?.items || (Array.isArray(nowRes.data.data) ? nowRes.data.data : []));
      setComingSoon(soonRes.data.data?.movies || soonRes.data.data?.items || (Array.isArray(soonRes.data.data) ? soonRes.data.data : []));
      setBanners(bannerRes.data.data?.banners || (Array.isArray(bannerRes.data.data) ? bannerRes.data.data : []));
    }).finally(() => setLoading(false));
  }, [selectedCity]);

  // Auto slide banners
  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentBanner(prev => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [banners.length]);

  if (loading) {
    return (
      <div className="loading-spinner" style={{ minHeight: '60vh' }}>
        <span className="spinner" /> Đang tải...
      </div>
    );
  }

  return (
    <div>
      {/* Hero Banner */}
      {banners.length > 0 ? (
        <div style={{
          position: 'relative',
          height: 480,
          overflow: 'hidden',
          background: 'var(--bg-secondary)',
        }}>
          {banners.map((b: any, i: number) => (
            <div
              key={b.id || i}
              style={{
                position: 'absolute', inset: 0,
                opacity: i === currentBanner ? 1 : 0,
                transition: 'opacity 0.6s ease',
              }}
            >
              <img
                src={b.image_url}
                alt={b.title || ''}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div style={{
                position: 'absolute', inset: 0,
                background: 'linear-gradient(to top, var(--bg-primary) 0%, transparent 60%)',
              }} />
              {b.title && (
                <div style={{
                  position: 'absolute', bottom: 60, left: 0, right: 0,
                  padding: '0 var(--space-8)', maxWidth: 'var(--max-content)', margin: '0 auto',
                }}>
                  <h2 style={{
                    fontFamily: 'var(--font-heading)', fontSize: 'var(--text-3xl)',
                    fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-3)',
                  }}>{b.title}</h2>
                  {b.description && (
                    <p style={{ fontSize: 'var(--text-md)', color: 'var(--text-secondary)', maxWidth: 500 }}>
                      {b.description}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
          {/* Dots */}
          {banners.length > 1 && (
            <div style={{
              position: 'absolute', bottom: 24, left: '50%', transform: 'translateX(-50%)',
              display: 'flex', gap: 8,
            }}>
              {banners.map((_: any, i: number) => (
                <button
                  key={i}
                  onClick={() => setCurrentBanner(i)}
                  style={{
                    width: i === currentBanner ? 24 : 8, height: 8,
                    borderRadius: 4, border: 'none', cursor: 'pointer',
                    background: i === currentBanner ? 'var(--accent)' : 'rgba(255,255,255,0.3)',
                    transition: 'all var(--transition)',
                  }}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Default hero if no banners */
        <div style={{
          height: 320, display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'var(--bg-secondary)',
        }}>
          <div style={{ textAlign: 'center' }}>
            <h1 style={{
              fontFamily: 'var(--font-heading)', fontSize: 'var(--text-4xl)',
              fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)',
            }}>
              Chào mừng đến VieCinema 
            </h1>
            <p style={{ fontSize: 'var(--text-lg)', color: 'var(--text-secondary)' }}>
              Trải nghiệm điện ảnh đỉnh cao
            </p>
          </div>
        </div>
      )}

      {/* Now Showing */}
      <section style={{ padding: 'var(--space-10) var(--space-8)', maxWidth: 'var(--max-content)', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 'var(--text-xl)', fontWeight: 700 }}>
            Phim Đang Chiếu
          </h2>
          <Link to="/phim?status=now_showing" style={{
            display: 'flex', alignItems: 'center', gap: 4,
            fontSize: 'var(--text-sm)', color: 'var(--accent)', fontWeight: 600,
          }}>
            Xem tất cả <ChevronRight size={16} />
          </Link>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
          gap: 'var(--space-5)',
        }}>
          {nowShowing.map((movie: any) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>

        {nowShowing.length === 0 && (
          <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
            <p>Chưa có phim đang chiếu</p>
          </div>
        )}
      </section>

      {/* Coming Soon */}
      {comingSoon.length > 0 && (
        <section style={{
          padding: 'var(--space-10) var(--space-8)',
          maxWidth: 'var(--max-content)', margin: '0 auto',
          borderTop: '1px solid var(--border)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 'var(--text-xl)', fontWeight: 700 }}>
              Phim Sắp Chiếu
            </h2>
            <Link to="/phim?status=coming_soon" style={{
              display: 'flex', alignItems: 'center', gap: 4,
              fontSize: 'var(--text-sm)', color: 'var(--accent)', fontWeight: 600,
            }}>
              Xem tất cả <ChevronRight size={16} />
            </Link>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
            gap: 'var(--space-5)',
          }}>
            {comingSoon.map((movie: any) => (
              <MovieCard key={movie.id} movie={movie} showDate />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function MovieCard({ movie, showDate }: { movie: any; showDate?: boolean }) {
  return (
    <Link
      to={`/phim/${movie.slug}`}
      style={{ textDecoration: 'none', display: 'block' }}
    >
      <div style={{
        position: 'relative',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        background: 'var(--bg-secondary)',
        border: '1px solid var(--border)',
        transition: 'border-color var(--transition-fast), transform var(--transition-fast)',
      }}
        onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--border-light)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'translateY(0)'; }}
      >
        {/* Poster */}
        <div style={{ position: 'relative', paddingTop: '150%', background: 'var(--bg-tertiary)' }}>
          {movie.poster_url ? (
            <img
              src={movie.poster_url}
              alt={movie.title}
              style={{
                position: 'absolute', inset: 0,
                width: '100%', height: '100%', objectFit: 'cover',
              }}
            />
          ) : (
            <div style={{
              position: 'absolute', inset: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Play size={32} style={{ color: 'var(--text-muted)', opacity: 0.3 }} />
            </div>
          )}
          {/* Age limit badge */}
          {movie.age_limit > 0 && (
            <div style={{
              position: 'absolute', top: 8, left: 8,
              padding: '2px 6px', borderRadius: 'var(--radius-sm)',
              background: movie.age_limit >= 18 ? 'var(--danger)' : 'var(--warning)',
              color: '#fff', fontSize: '11px', fontWeight: 700,
            }}>
              {movie.age_limit}+
            </div>
          )}
          {/* Rating */}
          {movie.avg_rating > 0 && (
            <div style={{
              position: 'absolute', top: 8, right: 8,
              display: 'flex', alignItems: 'center', gap: 3,
              padding: '2px 6px', borderRadius: 'var(--radius-sm)',
              background: 'rgba(0,0,0,0.7)', color: 'var(--accent-warm)',
              fontSize: '11px', fontWeight: 700,
            }}>
              <Star size={10} fill="var(--accent-warm)" /> {Number(movie.avg_rating).toFixed(1)}
            </div>
          )}
        </div>

        {/* Info */}
        <div style={{ padding: 'var(--space-3)' }}>
          <div style={{
            fontWeight: 600, fontSize: 'var(--text-sm)',
            color: 'var(--text-primary)',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            marginBottom: 4,
          }}>
            {movie.title}
          </div>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 'var(--space-2)',
            fontSize: 'var(--text-xs)', color: 'var(--text-muted)',
          }}>
            {movie.genre && <span>{movie.genre.split(',')[0]}</span>}
            {movie.duration_min > 0 && (
              <>
                <span>·</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Clock size={10} /> {movie.duration_min}p
                </span>
              </>
            )}
          </div>
          {showDate && movie.release_date && (
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--accent)', marginTop: 4, fontWeight: 600 }}>
              {new Date(movie.release_date).toLocaleDateString('vi-VN')}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
