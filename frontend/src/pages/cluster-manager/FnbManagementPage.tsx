import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Eye, EyeOff, ShoppingBag } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface FnbItem {
  id: number;
  name: string;
  description: string;
  price: number;
  image_url: string;
  is_combo: boolean;
  is_active: boolean;
  category?: { id: number; name: string };
  category_id: number;
}

export default function FnbManagementPage() {
  const [items, setItems] = useState<FnbItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    category: 'Combo', // 'Bắp rang' | 'Nước uống' | 'Combo' | 'Đồ ăn nhẹ'
  });

  const fetchItems = () => {
    setLoading(true);
    api.get('/fnb?all=true')
      .then((res: any) => setItems(res.data.data || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleOpenCreate = () => {
    setEditId(null);
    setForm({
      name: '',
      description: '',
      price: '',
      category: 'Combo',
    });
    setShowModal(true);
  };

  const handleOpenEdit = (item: FnbItem) => {
    setEditId(item.id);
    setForm({
      name: item.name,
      description: item.description || '',
      price: String(item.price),
      category: item.category?.name || 'Combo',
    });
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa mặt hàng này?')) return;
    try {
      await api.delete(`/admin/fnb/${id}`);
      toast.success('Xóa mặt hàng F&B thành công!');
      fetchItems();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể xóa mặt hàng');
    }
  };

  const handleToggleActive = async (item: FnbItem) => {
    try {
      const nextStatus = !item.is_active;
      await api.patch(`/admin/fnb/${item.id}/availability`, { is_available: nextStatus });
      toast.success(`Đã chuyển trạng thái sang ${nextStatus ? 'Hoạt động' : 'Ngừng hoạt động'}`);
      fetchItems();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể thay đổi trạng thái');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.price) return toast.error('Vui lòng điền tên và giá bán');

    setSubmitting(true);
    const payload = {
      name: form.name,
      description: form.description,
      price: Number(form.price),
      category: form.category,
    };

    try {
      if (editId) {
        await api.put(`/admin/fnb/${editId}`, payload);
        toast.success('Cập nhật mặt hàng F&B thành công!');
      } else {
        await api.post('/admin/fnb', payload);
        toast.success('Tạo mặt hàng F&B mới thành công!');
      }
      setShowModal(false);
      fetchItems();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Có lỗi xảy ra khi lưu');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
        <div>
          <h1>Quản lý Combo & Bắp Nước</h1>
          <p>Tạo mới, chỉnh sửa thông tin và phân phối các gói combo bắp nước cho toàn cụm rạp</p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenCreate} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Plus size={16} /> Tạo Combo / Sản phẩm
        </button>
      </div>

      {loading ? (
        <div className="card" style={{ padding: 'var(--space-8)', textAlign: 'center' }}>
          <div className="loading-spinner"><span className="spinner" /> Đang tải dữ liệu bắp nước...</div>
        </div>
      ) : items.length > 0 ? (
        <div className="card">
          <div className="card-header">
            <h3>Danh sách sản phẩm hiện tại</h3>
            <span className="badge badge-info">{items.length} mặt hàng</span>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Tên sản phẩm</th>
                  <th>Phân loại</th>
                  <th>Mô tả</th>
                  <th>Giá bán</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: 'right' }}>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong style={{ color: 'var(--text-primary)' }}>{item.name}</strong>
                    </td>
                    <td>
                      <span className={`badge ${item.is_combo || item.category?.name === 'Combo' ? 'badge-accent' : 'badge-default'}`}>
                        {item.category?.name || 'Món đơn'}
                      </span>
                    </td>
                    <td style={{ maxWidth: 260, color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
                      {item.description || '—'}
                    </td>
                    <td>
                      <strong style={{ color: 'var(--accent-warm)' }}>{Number(item.price).toLocaleString()}đ</strong>
                    </td>
                    <td>
                      <button
                        onClick={() => handleToggleActive(item)}
                        className={`badge ${item.is_active ? 'badge-success' : 'badge-danger'}`}
                        style={{ cursor: 'pointer', border: 'none', background: 'none' }}
                        title="Click để thay đổi trạng thái hoạt động"
                      >
                        {item.is_active ? 'Hoạt động' : 'Tạm ngưng'}
                      </button>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => handleOpenEdit(item)} title="Chỉnh sửa">
                          <Pencil size={14} />
                        </button>
                        <button className="btn btn-ghost btn-sm" onClick={() => handleToggleActive(item)} title={item.is_active ? 'Ngưng hoạt động' : 'Kích hoạt'}>
                          {item.is_active ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(item.id)} title="Xóa">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: 'var(--space-8)', textAlign: 'center' }}>
          <ShoppingBag size={48} style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-4)' }} />
          <h3>Không có combo bắp nước nào</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-4)' }}>Hãy tạo mới combo đầu tiên cho hệ thống rạp của bạn.</p>
          <button className="btn btn-primary" onClick={handleOpenCreate}>Tạo Combo ngay</button>
        </div>
      )}

      {/* CREATE/EDIT MODAL */}
      {showModal && (
        <div className="modal-overlay" style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div className="card" style={{ width: '100%', maxWidth: 500, margin: 'var(--space-4)' }}>
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>{editId ? 'Chỉnh sửa mặt hàng F&B' : 'Tạo mới Combo / Mặt hàng'}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                <div className="form-group">
                  <label className="form-label">Tên sản phẩm / Combo *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="VD: Double Combo (1 Bắp + 2 Nước)"
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
                  <div className="form-group">
                    <label className="form-label">Phân loại</label>
                    <select
                      className="form-input"
                      value={form.category}
                      onChange={(e) => setForm(f => ({ ...f, category: e.target.value }))}
                    >
                      <option value="Bắp rang">Bắp rang</option>
                      <option value="Nước uống">Nước uống</option>
                      <option value="Combo">Combo</option>
                      <option value="Đồ ăn nhẹ">Đồ ăn nhẹ</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Giá bán (VNĐ) *</label>
                    <input
                      type="number"
                      className="form-input"
                      value={form.price}
                      onChange={(e) => setForm(f => ({ ...f, price: e.target.value }))}
                      placeholder="VD: 85000"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Mô tả sản phẩm</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
                    placeholder="Nhập mô tả về sản phẩm (Thành phần, định lượng...)"
                  />
                </div>

                {/* No image field */}
              </div>
              <div className="card-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting && <span className="spinner" style={{ width: 14, height: 14, marginRight: 8 }} />}
                  {editId ? 'Cập nhật' : 'Tạo mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
