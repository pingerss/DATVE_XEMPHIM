import { useState, useEffect, useRef } from 'react';
import { Image as ImageIcon, Search, Plus, X, Upload, Edit, Trash2 } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function BannersManagement() {
  const [banners, setBanners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  const [form, setForm] = useState({
    id: '', title: '', link_url: '', position: '1', is_active: 'true'
  });

  const imageRef = useRef<HTMLInputElement>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const fetchBanners = () => {
    setLoading(true);
    api.get('/banners')
      .then((res: any) => {
        const payload = res.data.data;
        setBanners(payload?.banners || (Array.isArray(payload) ? payload : []));
      })
      .catch(() => toast.error('Không thể tải danh sách banner'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchBanners(); }, []);

  const handleOpenCreate = () => {
    setIsEditing(false);
    setForm({
      id: '', title: '', link_url: '', position: '1', is_active: 'true'
    });
    setImagePreview(null);
    setShowModal(true);
  };

  const handleOpenEdit = (banner: any) => {
    setIsEditing(true);
    setForm({
      id: banner.id,
      title: banner.title || '',
      link_url: banner.link_url || '',
      position: banner.position ? String(banner.position) : '1',
      is_active: banner.is_active ? 'true' : 'false'
    });
    setImagePreview(banner.image_url || null);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { 
        if (v !== '' && v !== null && k !== 'id') fd.append(k, v as string); 
      });
      if (imageRef.current?.files?.[0]) fd.append('image', imageRef.current.files[0]);

      if (isEditing) {
        await api.put(`/admin/banners/${form.id}`, fd);
        toast.success('Cập nhật banner thành công!');
      } else {
        await api.post('/admin/banners', fd);
        toast.success('Thêm banner mới thành công!');
      }
      setShowModal(false);
      fetchBanners();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Thao tác thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa banner này?')) return;
    try {
      await api.delete(`/admin/banners/${id}`);
      toast.success('Đã xóa banner');
      fetchBanners();
    } catch (err: any) {
      toast.error('Xóa thất bại');
    }
  };

  const filteredBanners = banners.filter(b => !search || b.title?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Quản lý Banner</h1>
          <p>Quản lý các hình ảnh trình chiếu trên trang chủ hệ thống</p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenCreate}>
          <Plus size={16} /> Thêm banner mới
        </button>
      </div>

      <div className="card">
        <div className="card-header" style={{ padding: 'var(--space-3) var(--space-4)' }}>
          <div className="input-wrapper">
            <span className="input-icon"><Search size={16} /></span>
            <input className="form-input" placeholder="Tìm theo tiêu đề..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
        {loading ? (
          <div className="card-body"><div className="loading-spinner"><span className="spinner" /></div></div>
        ) : filteredBanners.length === 0 ? (
          <div className="card-body">
            <div className="empty-state">
              <ImageIcon size={48} style={{ opacity: 0.3 }} />
              <p>Chưa có banner nào</p>
            </div>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Banner</th>
                  <th>Tiêu đề</th>
                  <th>Vị trí (Thứ tự)</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredBanners.map(banner => (
                  <tr key={banner.id}>
                    <td>
                      {banner.image_url ? (
                        <img src={banner.image_url} alt="" style={{ width: 120, height: 60, objectFit: 'cover', borderRadius: 4 }} />
                      ) : (
                        <div style={{ width: 120, height: 60, background: 'var(--bg-tertiary)', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <ImageIcon size={20} style={{ opacity: 0.5 }} />
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{banner.title || 'Không có tiêu đề'}</div>
                      {banner.link_url && <a href={banner.link_url} target="_blank" rel="noreferrer" style={{ fontSize: 'var(--text-xs)', color: 'var(--accent)' }}>{banner.link_url}</a>}
                    </td>
                    <td>{banner.position}</td>
                    <td>
                      <span className={`badge ${banner.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {banner.is_active ? 'Hiển thị' : 'Đang ẩn'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="btn btn-ghost" onClick={() => handleOpenEdit(banner)}><Edit size={16} /></button>
                      <button className="btn btn-ghost" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(banner.id)}><Trash2 size={16} /></button>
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
          <div className="modal-content" style={{ maxWidth: 600, maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="modal-header">
              <h3>{isEditing ? 'Sửa Banner' : 'Thêm Banner mới'}</h3>
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}><X size={20} /></button>
            </div>
            <div className="modal-body" style={{ padding: 'var(--space-4)' }}>
              <form onSubmit={handleSubmit}>
                <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
                  
                  <div className="form-group">
                    <label className="form-label">Hình ảnh banner *</label>
                    <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                      <div style={{ flex: 1 }}>
                        <input ref={imageRef} type="file" accept="image/*" style={{ display: 'none' }}
                          onChange={e => {
                            const f = e.target.files?.[0];
                            if (f) setImagePreview(URL.createObjectURL(f));
                          }}
                        />
                        <button type="button" className="btn btn-secondary btn-block" onClick={() => imageRef.current?.click()}>
                          <Upload size={16} /> Chọn ảnh mới
                        </button>
                      </div>
                      {imagePreview && (
                        <div style={{ position: 'relative', width: 240, height: 120 }}>
                          <img src={imagePreview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 8 }} />
                          <button type="button" onClick={() => { setImagePreview(null); if (imageRef.current) imageRef.current.value = ''; }}
                            style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,0.7)', border: 'none', borderRadius: '50%', width: 22, height: 22, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                            <X size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Tiêu đề (Không bắt buộc)</label>
                    <input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Link chuyển hướng khi click (Không bắt buộc)</label>
                    <input className="form-input" value={form.link_url} onChange={e => setForm(f => ({ ...f, link_url: e.target.value }))} placeholder="https://..." />
                  </div>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                    <div className="form-group">
                      <label className="form-label">Thứ tự hiển thị (Số nhỏ xếp trước)</label>
                      <input className="form-input" type="number" min="1" value={form.position} onChange={e => setForm(f => ({ ...f, position: e.target.value }))} required />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Trạng thái hiển thị</label>
                      <select className="form-input" value={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.value }))}>
                        <option value="true">Hiển thị</option>
                        <option value="false">Ẩn</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)', marginTop: 'var(--space-4)' }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Hủy</button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? <span className="spinner" style={{ width: 16, height: 16 }} /> : (isEditing ? 'Lưu thay đổi' : 'Thêm banner')}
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
