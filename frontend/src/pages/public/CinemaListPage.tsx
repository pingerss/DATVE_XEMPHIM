import { useState, useEffect } from 'react';
import { Building2, MapPin } from 'lucide-react';
import api from '../../services/api';

export default function CinemaListPage() {
  const [cinemas, setCinemas] = useState<any[]>([]);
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
    api.get('/cinemas', { params: { city: selectedCity } })
      .then((res: any) => {
        const data = res.data.data;
        if (data?.clusters) {
          const flatCinemas = data.clusters.flatMap((cluster: any) => {
            return (cluster.cinemas || []).map((cinema: any) => ({
              id: cinema.id,
              name: cinema.name,
              address: cinema.address,
              district: cinema.district,
              city: cluster.city,
              rooms_count: cinema.rooms?.length || 0,
              image_url: cluster.image_url
            }));
          });
          setCinemas(flatCinemas);
        } else {
          const rawList = data?.cinemas || (Array.isArray(data) ? data : []);
          setCinemas(rawList);
        }
      })
      .catch(() => setCinemas([]))
      .finally(() => setLoading(false));
  }, [selectedCity]);

  if (loading) {
    return <div className="loading-spinner" style={{ minHeight: '60vh' }}><span className="spinner" /> Đang tải...</div>;
  }

  return (
    <div style={{ maxWidth: 'var(--max-content)', margin: '0 auto', padding: 'var(--space-8)' }}>
      <div className="page-header">
        <div>
          <h1>Hệ thống Rạp</h1>
          <p>Danh sách cụm rạp chiếu phim CineMax</p>
        </div>
      </div>

      {cinemas.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 'var(--space-4)' }}>
          {cinemas.map((c: any) => (
            <div className="card" key={c.id} style={{
              transition: 'border-color var(--transition-fast)',
              cursor: 'pointer',
            }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--border-light)')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
            >
              {c.image_url && (
                <img src={c.image_url} alt={c.name} style={{
                  width: '100%', height: 160, objectFit: 'cover',
                }} />
              )}
              <div className="card-body">
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-2)' }}>
                  <Building2 size={18} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                  <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 'var(--text-md)', fontWeight: 700 }}>{c.name}</h3>
                </div>
                {c.address && (
                  <div style={{
                    display: 'flex', alignItems: 'flex-start', gap: 'var(--space-2)',
                    fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-3)',
                  }}>
                    <MapPin size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{c.address}</span>
                  </div>
                )}
                {c.rooms_count > 0 && (
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    {c.rooms_count} phòng chiếu
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <Building2 size={48} style={{ opacity: 0.3 }} />
              <p>Chưa có cụm rạp nào</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
