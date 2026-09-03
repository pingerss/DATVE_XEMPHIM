import { useState, useEffect } from 'react';
import { Users, Plus, Shield, ShieldOff, Trash2, Search } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface Staff {
  id: number;
  user_id: number;
  is_active: boolean;
  user: {
    id: number;
    full_name: string;
    email: string;
    phone: string;
    is_active: boolean;
    created_at: string;
  };
}

export default function StaffManagementPage() {
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '' });
  const [submitting, setSubmitting] = useState(false);

  const fetchStaff = () => {
    api.get('/cinema-manager/staff')
      .then((res: any) => setStaffList(res.data.data || []))
      .catch(() => toast.error('Không thể tải danh sách nhân viên'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchStaff(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name || !form.password) return toast.error('Vui lòng điền đủ thông tin');
    setSubmitting(true);
    try {
      await api.post('/cinema-manager/staff', form);
      toast.success('Tạo tài khoản nhân viên thành công!');
      setShowForm(false);
      setForm({ full_name: '', email: '', phone: '', password: '' });
      fetchStaff();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Tạo thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (userId: number, currentActive: boolean) => {
    const msg = currentActive ? 'Đình chỉ tài khoản nhân viên này?' : 'Kích hoạt lại tài khoản nhân viên này?';
    if (!confirm(msg)) return;
    try {
      await api.patch(`/cinema-manager/staff/${userId}/status`);
      toast.success(currentActive ? 'Đã đình chỉ tài khoản' : 'Đã kích hoạt tài khoản');
      setStaffList(prev => prev.map(s =>
        s.user?.id === userId ? { ...s, user: { ...s.user, is_active: !currentActive } } : s
      ));
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Thao tác thất bại');
    }
  };

  const handleRemove = async (userId: number, name: string) => {
    if (!confirm(`Xóa nhân viên "${name}" khỏi rạp? Tài khoản của họ vẫn còn nhưng sẽ không thể truy cập dashboard.`)) return;
    try {
      await api.delete(`/cinema-manager/staff/${userId}`);
      toast.success('Đã xóa nhân viên khỏi rạp');
      setStaffList(prev => prev.filter(s => s.user?.id !== userId));
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Xóa thất bại');
    }
  };

  const filtered = staffList.filter(s =>
    !search || s.user?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    s.user?.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Quản lý Nhân viên</h1>
          <p>Thêm, đình chỉ hoặc xóa tài khoản nhân viên rạp của bạn</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          <Plus size={16} /> Thêm Nhân viên
        </button>
      </div>

      {/* Create Form */}
      {showForm && (
        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={18} style={{ color: 'var(--success)' }} />
              <h3>Tạo Tài khoản Nhân viên Mới</h3>
            </div>
          </div>
          <div className="card-body">
            <form onSubmit={handleCreate}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
                <div className="form-group">
                  <label className="form-label">Họ và tên *</label>
                  <input className="form-input" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} placeholder="Nguyễn Văn A" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="nhanvien@cinema.vn" />
                </div>
                <div className="form-group">
                  <label className="form-label">Số điện thoại</label>
                  <input className="form-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="0901234567" />
                </div>
                <div className="form-group">
                  <label className="form-label">Mật khẩu *</label>
                  <input className="form-input" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="Tối thiểu 8 ký tự" required />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : <Plus size={16} />}
                  Tạo tài khoản
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Hủy</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
        <div className="card-body" style={{ padding: 'var(--space-3) var(--space-4)' }}>
          <div className="input-wrapper">
            <span className="input-icon"><Search size={16} /></span>
            <input
              className="form-input"
              placeholder="Tìm kiếm nhân viên theo tên hoặc email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Staff List */}
      <div className="card">
        <div className="card-header">
          <h3>Danh sách Nhân viên ({filtered.length})</h3>
        </div>
        {loading ? (
          <div className="card-body"><div className="loading-spinner"><span className="spinner" /></div></div>
        ) : filtered.length === 0 ? (
          <div className="card-body">
            <div className="empty-state">
              <Users size={48} style={{ opacity: 0.3 }} />
              <p>{search ? 'Không tìm thấy nhân viên nào' : 'Chưa có nhân viên nào trong rạp'}</p>
            </div>
          </div>
        ) : (
          <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Nhân viên</th>
                  <th>Liên hệ</th>
                  <th>Ngày thêm</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: '50%',
                          background: 'var(--success-light)', display: 'flex',
                          alignItems: 'center', justifyContent: 'center',
                          fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--success)',
                        }}>
                          {s.user?.full_name?.split(' ').map(n => n[0]).slice(-2).join('').toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600 }}>{s.user?.full_name}</div>
                          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Nhân viên rạp</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: 'var(--text-sm)' }}>{s.user?.email || '—'}</div>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{s.user?.phone || '—'}</div>
                    </td>
                    <td style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                      {new Date(s.user?.created_at).toLocaleDateString('vi-VN')}
                    </td>
                    <td>
                      <span className={`badge ${s.user?.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {s.user?.is_active ? 'Đang hoạt động' : 'Đã đình chỉ'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
                        <button
                          className={`btn btn-sm ${s.user?.is_active ? 'btn-warning' : 'btn-success'}`}
                          onClick={() => handleToggleStatus(s.user?.id, s.user?.is_active)}
                          title={s.user?.is_active ? 'Đình chỉ' : 'Kích hoạt'}
                        >
                          {s.user?.is_active ? <ShieldOff size={14} /> : <Shield size={14} />}
                          {s.user?.is_active ? 'Đình chỉ' : 'Kích hoạt'}
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleRemove(s.user?.id, s.user?.full_name)}
                          title="Xóa khỏi rạp"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
