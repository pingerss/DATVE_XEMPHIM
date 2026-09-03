import { useState, useEffect, useRef } from 'react';
import { Building2, Search, Plus, X, Upload, Edit } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const VIETNAM_PROVINCES = [
  'Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng', 'Hải Phòng', 'Cần Thơ',
  'An Giang', 'Bà Rịa - Vũng Tàu', 'Bắc Giang', 'Bắc Kạn', 'Bạc Liêu',
  'Bắc Ninh', 'Bến Tre', 'Bình Định', 'Bình Dương', 'Bình Phước',
  'Bình Thuận', 'Cà Mau', 'Cao Bằng', 'Đắk Lắk', 'Đắk Nông',
  'Điện Biên', 'Đồng Nai', 'Đồng Tháp', 'Gia Lai', 'Hà Giang',
  'Hà Nam', 'Hà Tĩnh', 'Hải Dương', 'Hậu Giang', 'Hòa Bình',
  'Hưng Yên', 'Khánh Hòa', 'Kiên Giang', 'Kon Tum', 'Lai Châu',
  'Lâm Đồng', 'Lạng Sơn', 'Lào Cai', 'Long An', 'Nam Định',
  'Nghệ An', 'Ninh Bình', 'Ninh Thuận', 'Phú Thọ', 'Phú Yên',
  'Quảng Bình', 'Quảng Nam', 'Quảng Ngãi', 'Quảng Ninh', 'Quảng Trị',
  'Sóc Trăng', 'Sơn La', 'Tây Ninh', 'Thái Bình', 'Thái Nguyên',
  'Thanh Hóa', 'Thừa Thiên Huế', 'Tiền Giang', 'Trà Vinh', 'Tuyên Quang',
  'Vĩnh Long', 'Vĩnh Phúc', 'Yên Bái'
];

export default function ClustersManagement() {
  const [clusters, setClusters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  const [form, setForm] = useState({
    id: '', name: '', city: '', hotline: '1900xxxx', amenities: '["2D", "3D", "IMAX"]'
  });

  const imageRef = useRef<HTMLInputElement>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const fetchClusters = () => {
    setLoading(true);
    api.get('/cinemas?all=true')
      .then((res: any) => {
        setClusters(res.data.data?.clusters || []);
      })
      .catch(() => toast.error('Không thể tải danh sách cụm rạp'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchClusters(); }, []);

  // Danh sách các Tỉnh/Thành đã có Cụm rạp
  const takenCities = clusters.map(c => (c.city || '').trim().toLowerCase());

  // Danh sách Tỉnh/Thành khả dụng khi tạo mới hoặc sửa
  const availableCities = isEditing
    ? VIETNAM_PROVINCES.filter(city => city.trim().toLowerCase() === form.city.trim().toLowerCase() || !takenCities.includes(city.trim().toLowerCase()))
    : VIETNAM_PROVINCES.filter(city => !takenCities.includes(city.trim().toLowerCase()));

  const handleOpenCreate = () => {
    const unassigned = VIETNAM_PROVINCES.filter(city => !takenCities.includes(city.trim().toLowerCase()));
    const initialCity = unassigned[0] || '';
    setIsEditing(false);
    setForm({
      id: '',
      name: initialCity ? `Cụm Rạp ${initialCity}` : '',
      city: initialCity,
      hotline: '1900xxxx',
      amenities: '["2D", "3D", "IMAX"]'
    });
    setImagePreview(null);
    setShowModal(true);
  };

  const handleOpenEdit = (cluster: any) => {
    setIsEditing(true);
    setForm({
      id: cluster.id,
      name: cluster.name || '',
      city: cluster.city || '',
      hotline: cluster.hotline || '',
      amenities: cluster.amenities ? JSON.stringify(cluster.amenities) : ''
    });
    setImagePreview(cluster.image_url || null);
    setShowModal(true);
  };

  const handleCityChange = (newCity: string) => {
    setForm(f => ({
      ...f,
      city: newCity,
      name: (!isEditing && (!f.name || f.name.startsWith('Cụm Rạp'))) ? `Cụm Rạp ${newCity}` : f.name
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.city) {
      toast.error('Vui lòng chọn Tỉnh/Thành phố');
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { 
        if (v !== '' && v !== null && k !== 'id') fd.append(k, v as string); 
      });
      if (imageRef.current?.files?.[0]) fd.append('image', imageRef.current.files[0]);

      if (isEditing) {
        await api.put(`/admin/cinemas/${form.id}`, fd);
        toast.success('Cập nhật cụm rạp thành công!');
      } else {
        await api.post('/admin/cinemas', fd);
        toast.success('Thêm cụm rạp mới thành công!');
      }
      setShowModal(false);
      fetchClusters();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Thao tác thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangeStatus = async (id: number) => {
    try {
      await api.patch(`/admin/cinemas/${id}/status`);
      toast.success('Đã thay đổi trạng thái');
      fetchClusters();
    } catch (err: any) {
      toast.error('Cập nhật thất bại');
    }
  };

  const filteredClusters = clusters.filter(c => !search || c.name.toLowerCase().includes(search.toLowerCase()) || (c.city && c.city.toLowerCase().includes(search.toLowerCase())));

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Quản lý Cụm Rạp</h1>
          <p>Mở rộng hệ thống kinh doanh, thêm địa điểm mới (Đã có {clusters.length}/63 Tỉnh/Thành phố)</p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenCreate} disabled={availableCities.length === 0 && !isEditing}>
          <Plus size={16} /> Thêm cụm rạp
        </button>
      </div>

      <div className="card">
        <div className="card-header" style={{ padding: 'var(--space-3) var(--space-4)' }}>
          <div className="input-wrapper">
            <span className="input-icon"><Search size={16} /></span>
            <input className="form-input" placeholder="Tìm theo tên, thành phố..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
        {loading ? (
          <div className="card-body"><div className="loading-spinner"><span className="spinner" /></div></div>
        ) : filteredClusters.length === 0 ? (
          <div className="card-body">
            <div className="empty-state">
              <Building2 size={48} style={{ opacity: 0.3 }} />
              <p>Chưa có cụm rạp nào</p>
            </div>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Cụm rạp</th>
                  <th>Tỉnh / Thành phố</th>
                  <th>Quy mô trực thuộc</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredClusters.map(cluster => (
                  <tr key={cluster.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        {cluster.image_url ? (
                          <img src={cluster.image_url} alt="" style={{ width: 60, height: 40, objectFit: 'cover', borderRadius: 4 }} />
                        ) : (
                          <div style={{ width: 60, height: 40, background: 'var(--bg-tertiary)', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Building2 size={20} style={{ opacity: 0.5 }} />
                          </div>
                        )}
                        <div>
                          <div style={{ fontWeight: 600 }}>{cluster.name}</div>
                          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{cluster.hotline}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="badge badge-cluster">{cluster.city}</span></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--text-sm)' }}>
                        <span style={{ fontWeight: 600, color: 'var(--primary)' }}>
                          🏛️ {cluster.cinemas?.length || 0} rạp chiếu
                        </span>
                      </div>
                    </td>
                    <td>
                      <button 
                        className={`btn btn-sm ${cluster.is_active ? 'btn-success' : 'btn-danger'}`}
                        style={{ padding: '4px 8px', fontSize: 11 }}
                        onClick={() => handleChangeStatus(cluster.id)}
                      >
                        {cluster.is_active ? 'Đang hoạt động' : 'Tạm dừng'}
                      </button>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="btn btn-ghost" onClick={() => handleOpenEdit(cluster)}><Edit size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 540, maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="modal-header">
              <h3>{isEditing ? 'Sửa Cụm rạp' : 'Thêm Cụm rạp mới'}</h3>
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}><X size={20} /></button>
            </div>
            <div className="modal-body" style={{ padding: 'var(--space-4)' }}>
              <form onSubmit={handleSubmit}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                  
                  {/* Note info box */}
                  <div style={{ padding: 'var(--space-3)', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                    📌 <strong>Cụm Rạp cấp Tỉnh / Thành:</strong> Mỗi Tỉnh / Thành phố gắn liền với <strong>1 Cụm rạp duy nhất</strong>. Các rạp chiếu chi nhánh chi tiết sẽ được tạo trực thuộc Cụm rạp này.
                  </div>

                  <div className="form-group">
                    <label className="form-label">Tỉnh / Thành phố *</label>
                    <select
                      className="form-input"
                      value={form.city}
                      onChange={e => handleCityChange(e.target.value)}
                      required
                    >
                      {availableCities.length === 0 ? (
                        <option value="">-- Đã có Cụm rạp tại tất cả Tỉnh/Thành phố --</option>
                      ) : (
                        availableCities.map(c => <option key={c} value={c}>{c}</option>)
                      )}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Tên Cụm rạp *</label>
                    <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="VD: Cụm Rạp An Giang" required />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Hotline đại diện khu vực</label>
                    <input className="form-input" value={form.hotline} onChange={e => setForm(f => ({ ...f, hotline: e.target.value }))} placeholder="VD: 1900xxxx" />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Tiện ích đặc trưng (JSON array)</label>
                    <input className="form-input" value={form.amenities} onChange={e => setForm(f => ({ ...f, amenities: e.target.value }))} placeholder='["2D", "3D", "IMAX"]' />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Hình ảnh đại diện Cụm rạp</label>
                    <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                      <div style={{ flex: 1 }}>
                        <input ref={imageRef} type="file" accept="image/*" style={{ display: 'none' }}
                          onChange={e => {
                            const f = e.target.files?.[0];
                            if (f) setImagePreview(URL.createObjectURL(f));
                          }}
                        />
                        <button type="button" className="btn btn-secondary btn-block" onClick={() => imageRef.current?.click()}>
                          <Upload size={16} /> Chọn ảnh đại diện
                        </button>
                      </div>
                      {imagePreview && (
                        <div style={{ position: 'relative', width: 150, height: 100 }}>
                          <img src={imagePreview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 8 }} />
                          <button type="button" onClick={() => { setImagePreview(null); if (imageRef.current) imageRef.current.value = ''; }}
                            style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,0.7)', border: 'none', borderRadius: '50%', width: 22, height: 22, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                            <X size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)', marginTop: 'var(--space-4)' }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Hủy</button>
                  <button type="submit" className="btn btn-primary" disabled={submitting || (availableCities.length === 0 && !isEditing)}>
                    {submitting ? <span className="spinner" style={{ width: 16, height: 16 }} /> : (isEditing ? 'Lưu thay đổi' : 'Tạo cụm rạp')}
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
