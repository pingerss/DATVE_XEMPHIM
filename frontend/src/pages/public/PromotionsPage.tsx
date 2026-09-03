import { useState, useEffect } from 'react';
import { Gift, Calendar, Copy, Check, Ticket, BadgePercent, Building2, MapPin } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function PromotionsPage() {
  const [promotions, setPromotions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [city, setCity] = useState(() => localStorage.getItem('selectedCity') || 'TP. Hồ Chí Minh');

  const fetchPromotions = (currentCity: string) => {
    setLoading(true);
    api.get(`/promotions?city=${encodeURIComponent(currentCity)}`)
      .then(res => {
        setPromotions(res.data.data || []);
      })
      .catch(() => {
        toast.error('Không thể tải danh sách khuyến mãi');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchPromotions(city);

    const handleLocationChange = () => {
      const newCity = localStorage.getItem('selectedCity') || 'TP. Hồ Chí Minh';
      setCity(newCity);
      fetchPromotions(newCity);
    };

    window.addEventListener('locationChanged', handleLocationChange);
    return () => window.removeEventListener('locationChanged', handleLocationChange);
  }, []);

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success(`Đã sao chép mã: ${code}`);
    setTimeout(() => {
      setCopiedCode(null);
    }, 2000);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('vi-VN', {
      day: '2-digit', month: '2-digit', year: 'numeric'
    });
  };

  return (
    <div style={{ maxWidth: 'var(--max-content)', margin: '0 auto', padding: 'var(--space-6) var(--space-8)' }}>
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <h1 style={{ margin: 0 }}>Tin tức & Khuyến mãi</h1>
            <span className="badge badge-info" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 'var(--text-xs)' }}>
              <MapPin size={12} /> {city}
            </span>
          </div>
          <p style={{ marginTop: 6 }}>Danh sách các mã giảm giá và chương trình ưu đãi đang áp dụng tại khu vực <strong>{city}</strong></p>
        </div>
      </div>

      {loading ? (
        <div className="loading-spinner" style={{ minHeight: '50vh' }}>
          <span className="spinner" /> Đang tải khuyến mãi tại {city}...
        </div>
      ) : promotions.length > 0 ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
          gap: 'var(--space-5)',
        }}>
          {promotions.map((promo: any) => {
            const isPercent = promo.type === 'percent';
            const valueText = isPercent 
              ? `${parseFloat(promo.value)}%` 
              : `${Number(promo.value).toLocaleString()}đ`;
            
            return (
              <div key={promo.id} className="card" style={{
                display: 'flex',
                flexDirection: 'column',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-lg)',
                overflow: 'hidden',
                background: 'var(--bg-secondary)',
                transition: 'transform var(--transition-normal), border-color var(--transition-normal)',
              }}>
                <div style={{
                  padding: 'var(--space-5)',
                  background: 'linear-gradient(135deg, var(--bg-tertiary) 0%, rgba(233, 69, 96, 0.05) 100%)',
                  borderBottom: '1px dashed var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-4)',
                  position: 'relative'
                }}>
                  <div style={{
                    width: 48,
                    height: 48,
                    borderRadius: 'var(--radius)',
                    background: 'var(--accent-warm)',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    {isPercent ? <BadgePercent size={24} /> : <Ticket size={24} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 style={{ fontSize: 'var(--text-md)', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>
                      {promo.name}
                    </h3>
                    <span style={{ 
                      fontSize: 'var(--text-xs)', 
                      fontWeight: 600, 
                      color: 'var(--accent-warm)',
                      display: 'inline-block',
                    }}>
                      Giảm {valueText}
                    </span>
                  </div>
                  {promo.is_member_only && (
                    <span className="badge badge-warning" style={{
                      position: 'absolute',
                      right: 'var(--space-4)',
                      top: 'var(--space-4)',
                      fontSize: '10px'
                    }}>
                      Thành viên
                    </span>
                  )}
                </div>

                <div style={{ padding: 'var(--space-5)', display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <p style={{ 
                    fontSize: 'var(--text-sm)', 
                    color: 'var(--text-secondary)', 
                    lineHeight: '1.5',
                    marginBottom: 'var(--space-4)',
                    flex: 1
                  }}>
                    {promo.description || 'Chương trình ưu đãi đặt vé tại rạp.'}
                  </p>

                  {/* Cụm & Rạp áp dụng */}
                  <div style={{ marginBottom: 'var(--space-4)', fontSize: 'var(--text-xs)' }}>
                    {promo.cluster && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6, color: 'var(--text-primary)', fontWeight: 600 }}>
                        <Building2 size={13} style={{ color: 'var(--accent)' }} />
                        <span>{promo.cluster.name}</span>
                      </div>
                    )}
                    {promo.cinemas && promo.cinemas.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <span style={{ color: 'var(--text-muted)' }}>Rạp áp dụng:</span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {promo.cinemas.map((cin: any) => (
                            <span key={cin.id} className="badge badge-info" style={{ fontSize: '10px' }}>
                              📍 {cin.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={{ 
                    fontSize: 'var(--text-xs)', 
                    color: 'var(--text-muted)', 
                    display: 'flex', 
                    flexDirection: 'column',
                    gap: 6,
                    marginBottom: 'var(--space-5)',
                    borderTop: '1px solid var(--border)',
                    paddingTop: 'var(--space-3)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Calendar size={12} />
                      <span>Hạn sử dụng: {formatDate(promo.valid_from)} - {formatDate(promo.valid_to)}</span>
                    </div>
                    {promo.min_booking_amount > 0 && (
                      <div>• Áp dụng cho đơn hàng từ {Number(promo.min_booking_amount).toLocaleString()}đ</div>
                    )}
                    {promo.applicableMovie && (
                      <div>• Áp dụng cho phim: <strong>{promo.applicableMovie.title}</strong></div>
                    )}
                  </div>

                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-3)',
                    background: 'var(--bg-tertiary)',
                    borderRadius: 'var(--radius)',
                    padding: '8px 12px',
                    justifyContent: 'space-between',
                    border: '1px solid var(--border)'
                  }}>
                    <span style={{ 
                      fontFamily: 'var(--font-mono)', 
                      fontWeight: 700, 
                      fontSize: 'var(--text-md)',
                      letterSpacing: '1px',
                      color: 'var(--text-primary)'
                    }}>
                      {promo.code}
                    </span>
                    <button 
                      className={`btn btn-sm ${copiedCode === promo.code ? 'btn-success' : 'btn-primary'}`}
                      onClick={() => handleCopyCode(promo.code)}
                      style={{ padding: '6px 12px', minWidth: 100 }}
                    >
                      {copiedCode === promo.code ? (
                        <>
                          <Check size={14} />
                          Đã chép
                        </>
                      ) : (
                        <>
                          <Copy size={14} />
                          Sao chép
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card">
          <div className="card-body">
            <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
              <Gift size={48} style={{ opacity: 0.3, marginBottom: 'var(--space-3)' }} />
              <h3>Hiện chưa có khuyến mãi nào tại {city}!</h3>
              <p>Các chương trình ưu đãi của cụm rạp sẽ được cập nhật sớm nhất. Quý khách có thể chuyển sang tỉnh thành khác để xem thêm.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
