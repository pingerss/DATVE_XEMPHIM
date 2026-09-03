import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Play, Star, Clock, Filter } from 'lucide-react';
import api from '../../services/api';

export default function MovieListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [movies, setMovies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCity, setSelectedCity] = useState(() => localStorage.getItem('selectedCity') || 'TP. Hồ Chí Minh');

  const status = searchParams.get('status') || 'now_showing';

  useEffect(() => {
    const handleLocationChange = () => {
      setSelectedCity(localStorage.getItem('selectedCity') || 'TP. Hồ Chí Minh');
    };
    window.addEventListener('locationChanged', handleLocationChange);
    return () => window.removeEventListener('locationChanged', handleLocationChange);
  }, []);

  useEffect(() => {
    setLoading(true);
    const params: any = { status, limit: 50 };
    if (searchTerm) params.search = searchTerm;
    if (selectedCity) params.city = selectedCity;

    api.get('/movies', { params })
      .then((res: any) => setMovies(res.data.data?.movies || res.data.data?.items || (Array.isArray(res.data.data) ? res.data.data : [])))
      .catch(() => setMovies([]))
      .finally(() => setLoading(false));
  }, [status, searchTerm, selectedCity]);

  return (
    <div style={{ maxWidth: 'var(--max-content)', margin: '0 auto', padding: 'var(--space-8)' }}>
      <div className="page-header">
        <div>
          <h1>Phim</h1>
          <p>{status === 'now_showing' ? 'Đang chiếu tại các rạp ' : 'Sắp ra mắt'}</p>
        </div>
      </div>

      {/* Filters */}
      <div style={{
        display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-6)',
        alignItems: 'center', flexWrap: 'wrap',
      }}>
        <div className="tabs" style={{ borderBottom: 'none', marginBottom: 0 }}>
          <button
            className={`tab ${status === 'now_showing' ? 'active' : ''}`}
            onClick={() => setSearchParams({ status: 'now_showing' })}
          >
            Đang chiếu
          </button>
          <button
            className={`tab ${status === 'coming_soon' ? 'active' : ''}`}
            onClick={() => setSearchParams({ status: 'coming_soon' })}
          >
            Sắp chiếu
          </button>
        </div>
        <div className="search-bar" style={{ marginLeft: 'auto' }}>
          <span className="search-icon"><Search /></span>
          <input
            placeholder="Tìm phim..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Movie grid */}
      {loading ? (
        <div className="loading-spinner" style={{ minHeight: '40vh' }}>
          <span className="spinner" /> Đang tải...
        </div>
      ) : movies.length > 0 ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))',
          gap: 'var(--space-5)',
        }}>
          {movies.map((movie: any) => (
            <Link
              key={movie.id}
              to={`/phim/${movie.slug}`}
              style={{ textDecoration: 'none' }}
            >
              <div style={{
                borderRadius: 'var(--radius-md)', overflow: 'hidden',
                background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                transition: 'border-color var(--transition-fast), transform var(--transition-fast)',
              }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--border-light)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'translateY(0)'; }}
              >
                <div style={{ position: 'relative', paddingTop: '150%', background: 'var(--bg-tertiary)' }}>
                  {movie.poster_url ? (
                    <img src={movie.poster_url} alt={movie.title} style={{
                      position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover',
                    }} />
                  ) : (
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Play size={32} style={{ color: 'var(--text-muted)', opacity: 0.3 }} />
                    </div>
                  )}
                  {movie.age_limit > 0 && (
                    <div style={{
                      position: 'absolute', top: 8, left: 8, padding: '2px 6px',
                      borderRadius: 'var(--radius-sm)',
                      background: movie.age_limit >= 18 ? 'var(--danger)' : 'var(--warning)',
                      color: '#fff', fontSize: '11px', fontWeight: 700,
                    }}>{movie.age_limit}+</div>
                  )}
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
                <div style={{ padding: 'var(--space-3)' }}>
                  <div style={{
                    fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--text-primary)',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 4,
                  }}>{movie.title}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    {movie.genre && <span>{movie.genre.split(',')[0]}</span>}
                    {movie.duration_min > 0 && (
                      <><span>·</span><span style={{ display: 'flex', alignItems: 'center', gap: 2 }}><Clock size={10} /> {movie.duration_min}p</span></>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <Filter size={48} style={{ opacity: 0.3 }} />
              <p>Không tìm thấy phim nào</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
