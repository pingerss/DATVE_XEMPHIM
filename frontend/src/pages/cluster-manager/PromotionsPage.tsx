import { useState, useEffect, useMemo } from 'react';
import { Plus, Save, X, Building2, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface Cinema {
  id: number;
  name: string;
}

interface Promotion {
  id: number;
  code: string;
  name: string;
  description: string;
  type: string;
  value: string;
  valid_from: string;
  valid_to: string;
  max_discount: string | null;
  min_booking_amount: string;
  is_active: boolean;
  is_public: boolean;
  cinemas: Cinema[];
}

export default function PromotionsPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [cinemas, setCinemas] = useState<Cinema[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showDistribute, setShowDistribute] = useState(false);
  const [selectedPromo, setSelectedPromo] = useState<Promotion | null>(null);
  const [currentTab, setCurrentTab] = useState<'all' | 'active' | 'expired' | 'unassigned'>('all');
  
  const [form, setForm] = useState({
    code: '',
    name: '',
    description: '',
    value: '',
    valid_from: '',
    valid_to: '',
    max_discount: '',
    min_booking_amount: '0',
    is_public: true,
  });

  const [selectedCinemas, setSelectedCinemas] = useState<number[]>([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [promoRes, cinemaRes] = await Promise.all([
        api.get('/cluster/promotions'),
        api.get('/cluster/cinemas')
      ]);
      setPromotions(promoRes.data.data || []);
      setCinemas(cinemaRes.data.data || []);
    } catch (err: any) {
      console.error("Fetch Data Error:", err.response || err);
      toast.error('Lỗi khi tải dữ liệu: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const isExpired = (validTo: string) => {
    return new Date(validTo) < new Date();
  };

  const isUpcoming = (validFrom: string) => {
    return new Date(validFrom) > new Date();
  };

  const counts = useMemo(() => {
    const now = new Date();
    let active = 0;
    let expired = 0;
    let unassigned = 0;

    promotions.forEach(p => {
      const exp = new Date(p.valid_to) < now;
      if (exp) {
        expired++;
      } else {
        active++;
        if (!p.cinemas || p.cinemas.length === 0) {
          unassigned++;
        }
      }
    });

    return { all: promotions.length, active, expired, unassigned };
  }, [promotions]);

  const filteredPromotions = useMemo(() => {
    const now = new Date();
    return promotions.filter(p => {
      const exp = new Date(p.valid_to) < now;
      if (currentTab === 'active') return !exp;
      if (currentTab === 'expired') return exp;
      if (currentTab === 'unassigned') return !exp && (!p.cinemas || p.cinemas.length === 0);
      return true;
    });
  }, [promotions, currentTab]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code || !form.name || !form.value || !form.valid_from || !form.valid_to) {
      return toast.error('Vui lòng điền đủ thông tin bắt buộc');
    }

    if (new Date(form.valid_to) < new Date(form.valid_from)) {
      return toast.error('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu');
    }

    if (new Date(form.valid_to) < new Date()) {
      return toast.error('Ngày kết thúc không được ở trong quá khứ');
    }
    
    try {
      await api.post('/cluster/promotions', {
        ...form,
        max_discount: form.max_discount || null
      });
      toast.success('Tạo mã giảm giá thành công!');
      setShowForm(false);
      setForm({ code: '', name: '', description: '', value: '', valid_from: '', valid_to: '', max_discount: '', min_booking_amount: '0', is_public: true });
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Tạo thất bại');
    }
  };

  const openDistribute = (promo: Promotion) => {
    if (isExpired(promo.valid_to)) {
      return toast.error('Mã giảm giá đã hết hạn, không thể phân phối');
    }
    setSelectedPromo(promo);
    setSelectedCinemas(promo.cinemas ? promo.cinemas.map(c => c.id) : []);
    setShowDistribute(true);
  };

  const handleDistribute = async () => {
    if (!selectedPromo) return;
    try {
      await api.post(`/cluster/promotions/${selectedPromo.id}/distribute`, {
        cinema_ids: selectedCinemas
      });
      toast.success('Phân phối thành công');
      setShowDistribute(false);
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Phân phối thất bại');
    }
  };

  const toggleCinema = (id: number) => {
    setSelectedCinemas(prev => 
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    );
  };

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
        <div>
          <h1>Mã Giảm Giá</h1>
          <p>Quản lý các chương trình khuyến mãi và phân phối mã giảm giá cho các rạp trong cụm</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Plus size={16} /> Tạo Mã Mới
        </button>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-4)', flexWrap: 'wrap' }}>
        <button
          className={`btn btn-sm ${currentTab === 'all' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setCurrentTab('all')}
        >
          Tất cả ({counts.all})
        </button>
        <button
          className={`btn btn-sm ${currentTab === 'active' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setCurrentTab('active')}
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <CheckCircle2 size={14} style={{ color: currentTab === 'active' ? '#fff' : 'var(--success)' }} />
          Đang hiệu lực ({counts.active})
        </button>
        <button
          className={`btn btn-sm ${currentTab === 'unassigned' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setCurrentTab('unassigned')}
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <AlertTriangle size={14} style={{ color: currentTab === 'unassigned' ? '#fff' : 'var(--accent-warm)' }} />
          Chưa phân phối ({counts.unassigned})
        </button>
        <button
          className={`btn btn-sm ${currentTab === 'expired' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setCurrentTab('expired')}
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <Clock size={14} style={{ color: currentTab === 'expired' ? '#fff' : 'var(--danger)' }} />
          Đã hết hạn ({counts.expired})
        </button>
      </div>

      {loading ? (
        <div className="card" style={{ padding: 'var(--space-8)', textAlign: 'center' }}>
          <div className="loading-spinner"><span className="spinner" /> Đang tải dữ liệu...</div>
        </div>
      ) : (
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>Mã (Code)</th>
                <th>Chương trình</th>
                <th>Mức giảm (%)</th>
                <th>Thời hạn & Trạng thái</th>
                <th>Rạp áp dụng</th>
                <th style={{ textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredPromotions.map(promo => {
                const expired = isExpired(promo.valid_to);
                const upcoming = isUpcoming(promo.valid_from);

                return (
                  <tr key={promo.id} style={{ opacity: expired ? 0.7 : 1 }}>
                    <td>
                      <strong style={{ fontFamily: 'var(--font-mono)', color: expired ? 'var(--text-muted)' : 'var(--accent-primary)', fontSize: 'var(--text-md)' }}>
                        {promo.code}
                      </strong>
                      <div style={{ marginTop: 4 }}>
                        {promo.is_public ? (
                          <span className="badge badge-success" style={{ fontSize: '10px' }}>Voucher Công khai</span>
                        ) : (
                          <span className="badge badge-secondary" style={{ fontSize: '10px' }}>Mã Ẩn</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: expired ? 'var(--text-muted)' : 'inherit' }}>{promo.name}</div>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{promo.description || '—'}</div>
                    </td>
                    <td>
                      <strong style={{ color: expired ? 'var(--text-muted)' : 'var(--accent-warm)' }}>
                        {Number(promo.value)}%
                      </strong>
                    </td>
                    <td>
                      <div style={{ fontSize: 'var(--text-xs)', lineHeight: '1.5' }}>
                        <div>Từ: {new Date(promo.valid_from).toLocaleDateString('vi-VN')}</div>
                        <div>Đến: <strong style={{ color: expired ? 'var(--danger)' : 'inherit' }}>{new Date(promo.valid_to).toLocaleDateString('vi-VN')}</strong></div>
                      </div>
                      <div style={{ marginTop: 4 }}>
                        {expired ? (
                          <span className="badge badge-danger" style={{ fontSize: '10px' }}>🛑 Đã hết hạn</span>
                        ) : upcoming ? (
                          <span className="badge badge-warning" style={{ fontSize: '10px' }}>⏳ Sắp diễn ra</span>
                        ) : (
                          <span className="badge badge-success" style={{ fontSize: '10px' }}>🟢 Đang hiệu lực</span>
                        )}
                      </div>
                    </td>
                    <td>
                      {promo.cinemas && promo.cinemas.length > 0 ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {promo.cinemas.map(c => (
                            <span 
                              key={c.id} 
                              className={`badge ${expired ? 'badge-secondary' : 'badge-info'}`} 
                              style={{ fontSize: '10px' }}
                            >
                              📍 {c.name}
                            </span>
                          ))}
                        </div>
                      ) : expired ? (
                        <span className="badge badge-secondary" style={{ fontSize: '10px' }}>Không có rạp</span>
                      ) : (
                        <span className="badge badge-warning" style={{ fontSize: '10px' }}>⚠️ Chưa phân phối</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {expired ? (
                        <button
                          disabled
                          className="btn btn-secondary btn-sm"
                          style={{ opacity: 0.45, cursor: 'not-allowed', padding: '4px 10px', fontSize: 'var(--text-xs)' }}
                          title="Mã giảm giá đã hết hạn, không thể phân phối"
                        >
                          Hết hạn
                        </button>
                      ) : (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => openDistribute(promo)}
                          style={{ padding: '4px 12px', fontSize: 'var(--text-xs)' }}
                        >
                          Phân phối
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredPromotions.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 'var(--space-8)', color: 'var(--text-muted)' }}>
                    Không có mã giảm giá nào trong mục này.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Form Tạo Mã */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 600 }}>
            <div className="modal-header">
              <h2>Tạo Mã Giảm Giá</h2>
              <button className="btn-close" onClick={() => setShowForm(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Mã Code (Chữ in hoa, không dấu)</label>
                  <input type="text" className="form-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} required placeholder="VD: SUMMER50" />
                </div>
                <div className="form-group">
                  <label>Tên chương trình</label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Mô tả (Không bắt buộc)</label>
                  <textarea className="form-input" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Mức giảm (%)</label>
                  <input type="number" min="1" max="100" className="form-input" value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} required />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                  <div className="form-group">
                    <label>Giảm tối đa (VNĐ) - Tùy chọn</label>
                    <input type="number" className="form-input" value={form.max_discount} onChange={e => setForm({ ...form, max_discount: e.target.value })} placeholder="VD: 50000" />
                  </div>
                  <div className="form-group">
                    <label>Đơn hàng tối thiểu (VNĐ)</label>
                    <input type="number" className="form-input" value={form.min_booking_amount} onChange={e => setForm({ ...form, min_booking_amount: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                  <div className="form-group">
                    <label>Từ ngày</label>
                    <input type="date" className="form-input" value={form.valid_from} onChange={e => setForm({ ...form, valid_from: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>Đến ngày</label>
                    <input type="date" className="form-input" value={form.valid_to} onChange={e => setForm({ ...form, valid_to: e.target.value })} required />
                  </div>
                </div>
                <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <input type="checkbox" id="is_public" checked={form.is_public !== false} onChange={e => setForm({ ...form, is_public: e.target.checked })} style={{ width: 16, height: 16 }} />
                  <label htmlFor="is_public" style={{ margin: 0, fontWeight: 500, cursor: 'pointer' }}>
                    Hiển thị công khai trong ví Voucher của khách (Chỉ cần nhấn để dùng, không cần nhập tay)
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Hủy</button>
                <button type="submit" className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Save size={16} /> Lưu</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Phân Phối */}
      {showDistribute && selectedPromo && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <h2>Phân phối Mã: {selectedPromo.code}</h2>
              <button className="btn-close" onClick={() => setShowDistribute(false)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: 'var(--space-4)', color: 'var(--text-muted)' }}>Chọn các rạp được phép sử dụng mã giảm giá này:</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {cinemas.map(cinema => (
                  <label key={cinema.id} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', padding: 'var(--space-3)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}>
                    <input 
                      type="checkbox" 
                      checked={selectedCinemas.includes(cinema.id)}
                      onChange={() => toggleCinema(cinema.id)}
                      style={{ width: 18, height: 18 }}
                    />
                    <Building2 size={18} style={{ color: 'var(--text-muted)' }} />
                    <span style={{ fontWeight: 500 }}>{cinema.name}</span>
                  </label>
                ))}
                {cinemas.length === 0 && <p>Chưa có rạp nào trong cụm.</p>}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowDistribute(false)}>Hủy</button>
              <button className="btn btn-primary" onClick={handleDistribute}>Lưu phân phối</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
