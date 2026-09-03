import { useState, useEffect } from 'react';
import { Users, Search, Plus, X, ToggleLeft, ToggleRight, Building2, MapPin } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../stores/authStore';

const ROLE_OPTIONS = [
  { value: 'dev', label: 'Developer', badgeClass: 'badge-dev' },
  { value: 'investor', label: 'Nhà đầu tư', badgeClass: 'badge-investor' },
  { value: 'cluster_manager', label: 'Quản lý cụm', badgeClass: 'badge-cluster' },
  { value: 'cinema_manager', label: 'Quản lý rạp', badgeClass: 'badge-manager' },
  { value: 'cinema_staff', label: 'Nhân viên', badgeClass: 'badge-staff' },
  { value: 'customer', label: 'Khách hàng', badgeClass: 'badge-customer' },
];

export default function UsersManagement() {
  const { user: currentUser } = useAuthStore();
  const [users, setUsers] = useState<any[]>([]);
  const [clusters, setClusters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    role: 'cinema_staff',
    cluster_id: '',
    cinema_id: '',
  });
  const [creating, setCreating] = useState(false);

  const fetchUsers = () => {
    setLoading(true);
    api.get('/admin/users?limit=all')
      .then((res: any) => setUsers(res.data.data?.users || res.data.data || []))
      .catch(() => toast.error('Không thể tải danh sách users'))
      .finally(() => setLoading(false));
  };

  const fetchClusters = () => {
    api.get('/cinemas')
      .then((res: any) => setClusters(res.data.data?.clusters || res.data.data || []))
      .catch(() => {});
  };

  useEffect(() => {
    fetchUsers();
    fetchClusters();
  }, []);

  const handleToggleStatus = async (userId: number, isActive: boolean) => {
    if (userId === currentUser?.id) {
      toast.error('Bạn không thể tự khóa tài khoản của chính mình');
      return;
    }
    try {
      await api.patch(`/admin/users/${userId}/status`);
      toast.success(isActive ? 'Đã vô hiệu hóa tài khoản' : 'Đã kích hoạt tài khoản');
      fetchUsers();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Thao tác thất bại');
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createForm.role === 'cluster_manager' && !createForm.cluster_id) {
      toast.error('Vui lòng chọn Cụm rạp phụ trách');
      return;
    }
    if ((createForm.role === 'cinema_manager' || createForm.role === 'cinema_staff') && !createForm.cinema_id) {
      toast.error('Vui lòng chọn Rạp chiếu trực thuộc');
      return;
    }

    setCreating(true);
    try {
      await api.post('/admin/users/create-staff', {
        full_name: createForm.full_name,
        email: createForm.email,
        phone: createForm.phone,
        password: createForm.password,
        role: createForm.role,
        cluster_id: createForm.cluster_id ? Number(createForm.cluster_id) : undefined,
        cinema_id: createForm.cinema_id ? Number(createForm.cinema_id) : undefined,
      });
      toast.success('Tạo tài khoản thành công');
      setShowCreateModal(false);
      setCreateForm({ full_name: '', email: '', phone: '', password: '', role: 'cinema_staff', cluster_id: '', cinema_id: '' });
      fetchUsers();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Tạo thất bại');
    } finally {
      setCreating(false);
    }
  };

  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [filterCluster, setFilterCluster] = useState<string>('all');
  const [filterCinema, setFilterCinema] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const selectedClusterObj = clusters.find(c => String(c.id) === String(createForm.cluster_id));
  const availableCinemas = selectedClusterObj?.cinemas || [];

  const filterClusterObj = clusters.find(c => String(c.id) === String(filterCluster));
  const filterAvailableCinemas = filterClusterObj?.cinemas || [];

  const countsByRole: Record<string, number> = {
    all: users.length,
    customer: users.filter(u => u.role === 'customer').length,
    cinema_staff: users.filter(u => u.role === 'cinema_staff').length,
    cinema_manager: users.filter(u => u.role === 'cinema_manager').length,
    cluster_manager: users.filter(u => u.role === 'cluster_manager').length,
    investor: users.filter(u => u.role === 'investor').length,
    dev: users.filter(u => u.role === 'dev').length,
  };

  const renderUserUnit = (u: any) => {
    if (u.role === 'cluster_manager') {
      const clusterName = u.clusterAssignments?.[0]?.cluster?.name;
      return clusterName ? (
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--accent-warm)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
          🏢 {clusterName}
        </div>
      ) : <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Chưa gán cụm</div>;
    }
    if (u.role === 'cinema_manager') {
      const cinema = u.cinemaManagerAssignments?.[0]?.cinema;
      return cinema ? (
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--info)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
          🎬 {cinema.name} {cinema.cluster?.name ? `(${cinema.cluster.name})` : ''}
        </div>
      ) : <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Chưa gán rạp</div>;
    }
    if (u.role === 'cinema_staff') {
      const cinema = u.staffAssignments?.[0]?.cinema;
      return cinema ? (
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--success)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
          📍 {cinema.name} {cinema.cluster?.name ? `(${cinema.cluster.name})` : ''}
        </div>
      ) : <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Chưa gán rạp</div>;
    }
    if (u.role === 'dev' || u.role === 'investor') {
      return (
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 2 }}>
          🌐 Toàn hệ thống
        </div>
      );
    }
    if (u.member) {
      const tierLabels: Record<string, { label: string; icon: string; color: string }> = {
        silver: { label: 'Hạng Bạc (Silver)', icon: '🥈', color: 'var(--text-secondary)' },
        gold: { label: 'Hạng Vàng (Gold)', icon: '🥇', color: 'var(--accent-warm)' },
        platinum: { label: 'Hạng Bạch Kim (Platinum)', icon: '💎', color: 'var(--info)' },
      };
      const tierInfo = tierLabels[u.member.tier] || { label: `Hạng ${u.member.tier}`, icon: '⭐', color: 'var(--accent-warm)' };
      return (
        <div style={{ fontSize: 'var(--text-xs)', color: tierInfo.color, marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
          <span>{tierInfo.icon}</span>
          <span style={{ fontWeight: 600 }}>{tierInfo.label}</span>
          <span style={{ color: 'var(--text-muted)' }}>• {Number(u.member.points || 0).toLocaleString()}đ</span>
        </div>
      );
    }
    return (
      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 2 }}>
        👤 Khách hàng
      </div>
    );
  };

  const filteredUsers = users.filter((u: any) => {
    // Search keyword
    const matchSearch =
      u.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.phone && u.phone.includes(searchTerm));

    if (!matchSearch) return false;

    // Role filter
    if (selectedRole !== 'all' && u.role !== selectedRole) return false;

    // Status filter
    if (filterStatus === 'active' && !u.is_active) return false;
    if (filterStatus === 'inactive' && u.is_active) return false;

    // Cluster filter
    if (filterCluster !== 'all') {
      const uClusterId =
        u.clusterAssignments?.[0]?.cluster_id ||
        u.clusterAssignments?.[0]?.cluster?.id ||
        u.cinemaManagerAssignments?.[0]?.cinema?.cluster_id ||
        u.cinemaManagerAssignments?.[0]?.cinema?.cluster?.id ||
        u.staffAssignments?.[0]?.cinema?.cluster_id ||
        u.staffAssignments?.[0]?.cinema?.cluster?.id ||
        u.staffAssignments?.[0]?.cluster_id;

      if (String(uClusterId) !== String(filterCluster)) return false;
    }

    // Cinema filter
    if (filterCinema !== 'all') {
      const uCinemaId =
        u.cinemaManagerAssignments?.[0]?.cinema_id ||
        u.cinemaManagerAssignments?.[0]?.cinema?.id ||
        u.staffAssignments?.[0]?.cinema_id ||
        u.staffAssignments?.[0]?.cinema?.id;

      if (String(uCinemaId) !== String(filterCinema)) return false;
    }

    return true;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Quản lý Users</h1>
          <p>Quản lý tài khoản và phân quyền người dùng ({users.length} tài khoản)</p>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            <Plus size={18} /> Tạo tài khoản
          </button>
        </div>
      </div>

      {/* Role Filter Tabs */}
      <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', marginBottom: 'var(--space-3)' }}>
        {[
          { key: 'all', label: 'Tất cả' },
          { key: 'customer', label: 'Khách hàng' },
          { key: 'cinema_staff', label: 'Nhân viên' },
          { key: 'cinema_manager', label: 'Quản lý rạp' },
          { key: 'cluster_manager', label: 'Quản lý cụm' },
          { key: 'investor', label: 'Nhà đầu tư' },
          { key: 'dev', label: 'Developer' },
        ].map(({ key, label }) => {
          const count = countsByRole[key] || 0;
          const isActive = selectedRole === key;
          return (
            <button
              key={key}
              type="button"
              className={`btn btn-sm ${isActive ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setSelectedRole(key)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.2s' }}
            >
              <span>{label}</span>
              <span style={{
                fontSize: '11px',
                padding: '1px 6px',
                borderRadius: '10px',
                background: isActive ? 'rgba(255,255,255,0.25)' : 'var(--bg-tertiary)',
                fontWeight: 700
              }}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Location Filter Toolbar */}
      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
        <div className="search-bar" style={{ flex: 1, minWidth: 220 }}>
          <span className="search-icon"><Search /></span>
          <input
            placeholder="Tìm theo tên, email, số điện thoại..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Filter Cluster */}
        <select
          className="form-select"
          value={filterCluster}
          onChange={(e) => {
            setFilterCluster(e.target.value);
            setFilterCinema('all');
          }}
          style={{ width: 'auto', minWidth: 150 }}
        >
          <option value="all">🏢 Tất cả Cụm rạp</option>
          {clusters.map((c: any) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        {/* Filter Cinema */}
        <select
          className="form-select"
          value={filterCinema}
          onChange={(e) => setFilterCinema(e.target.value)}
          style={{ width: 'auto', minWidth: 150 }}
          disabled={filterCluster === 'all'}
        >
          <option value="all">📍 {filterCluster === 'all' ? 'Tất cả Rạp' : 'Tất cả Rạp thuộc Cụm'}</option>
          {filterAvailableCinemas.map((cin: any) => (
            <option key={cin.id} value={cin.id}>{cin.name}</option>
          ))}
        </select>

        {/* Filter Status */}
        <select
          className="form-select"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          style={{ width: 'auto', minWidth: 140 }}
        >
          <option value="all">⚡ Tất cả trạng thái</option>
          <option value="active">Hoạt động</option>
          <option value="inactive">Bị khóa</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="loading-spinner"><span className="spinner" /> Đang tải...</div>
      ) : (
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Người dùng</th>
                <th>Email</th>
                <th>Điện thoại</th>
                <th>Role & Đơn vị phụ trách</th>
                <th>Trạng thái</th>
                <th style={{ textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
                      <Users size={40} style={{ opacity: 0.3 }} />
                      <p>Không tìm thấy user nào</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u: any) => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                        <div className="avatar">
                          {u.avatar_url
                            ? <img src={u.avatar_url} alt="" />
                            : (u.full_name || '?').charAt(0).toUpperCase()
                          }
                        </div>
                        <span style={{ fontWeight: 600 }}>{u.full_name}</span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{u.phone || '—'}</td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                        {(() => {
                          const roleConfig = ROLE_OPTIONS.find(r => r.value === u.role) || { label: u.role, badgeClass: 'badge-default' };
                          return (
                            <span className={`badge ${roleConfig.badgeClass}`} style={{ fontWeight: 600, fontSize: '11px', textTransform: 'uppercase' }}>
                              {roleConfig.label}
                            </span>
                          );
                        })()}
                        {renderUserUnit(u)}
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${u.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {u.is_active ? 'Hoạt động' : 'Bị khóa'}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        {(() => {
                          const isSelf = u.id === currentUser?.id;
                          return (
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => !isSelf && handleToggleStatus(u.id, u.is_active)}
                              disabled={isSelf}
                              title={isSelf ? 'Không thể tự khóa tài khoản của chính mình' : (u.is_active ? 'Khóa tài khoản' : 'Mở khóa tài khoản')}
                              style={{ opacity: isSelf ? 0.35 : 1, cursor: isSelf ? 'not-allowed' : 'pointer' }}
                            >
                              {u.is_active
                                ? <ToggleRight size={20} style={{ color: isSelf ? 'var(--text-muted)' : 'var(--success)' }} />
                                : <ToggleLeft size={20} style={{ color: 'var(--danger)' }} />
                              }
                            </button>
                          );
                        })()}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowCreateModal(false); }}>
          <div className="modal" style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <h2>Tạo tài khoản mới</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowCreateModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateStaff}>
              <div className="modal-body" style={{ maxHeight: '75vh', overflowY: 'auto' }}>
                <div className="form-group">
                  <label className="form-label">Họ và tên <span style={{ color: 'var(--danger)' }}>*</span></label>
                  <input
                    className="form-input"
                    value={createForm.full_name}
                    onChange={(e) => setCreateForm(p => ({ ...p, full_name: e.target.value }))}
                    placeholder="Ví dụ: Nguyễn Văn A"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email <span style={{ color: 'var(--danger)' }}>*</span></label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.email}
                    onChange={(e) => setCreateForm(p => ({ ...p, email: e.target.value }))}
                    placeholder="staff@cinema.vn"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Số điện thoại <span style={{ color: 'var(--danger)' }}>*</span></label>
                  <input
                    className="form-input"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm(p => ({ ...p, phone: e.target.value }))}
                    placeholder="0987654321"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Mật khẩu <span style={{ color: 'var(--danger)' }}>*</span></label>
                  <input
                    type="password"
                    className="form-input"
                    value={createForm.password}
                    onChange={(e) => setCreateForm(p => ({ ...p, password: e.target.value }))}
                    required
                    minLength={8}
                    placeholder="Tối thiểu 8 ký tự"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Chức vụ (Role) <span style={{ color: 'var(--danger)' }}>*</span></label>
                  <select
                    className="form-select"
                    value={createForm.role}
                    onChange={(e) => setCreateForm(p => ({
                      ...p,
                      role: e.target.value,
                      cluster_id: '',
                      cinema_id: '',
                    }))}
                  >
                    {ROLE_OPTIONS.map(r => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                </div>

                {/* ─── Dynamic Assignment Dropdowns ─── */}
                {createForm.role === 'cluster_manager' && (
                  <div className="form-group" style={{ background: 'var(--bg-tertiary)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--accent-warm)' }}>
                      <Building2 size={16} /> Chọn Cụm Rạp phụ trách <span style={{ color: 'var(--danger)' }}>*</span>
                    </label>
                    <select
                      className="form-select"
                      value={createForm.cluster_id}
                      onChange={(e) => setCreateForm(p => ({ ...p, cluster_id: e.target.value }))}
                      required
                    >
                      <option value="">-- Chọn Cụm Rạp --</option>
                      {clusters.map((c: any) => (
                        <option key={c.id} value={c.id}>{c.name} ({c.city})</option>
                      ))}
                    </select>
                  </div>
                )}

                {(createForm.role === 'cinema_manager' || createForm.role === 'cinema_staff') && (
                  <div style={{ background: 'var(--bg-tertiary)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--accent-warm)' }}>
                        <Building2 size={16} /> Chọn Cụm Rạp (để lọc) <span style={{ color: 'var(--danger)' }}>*</span>
                      </label>
                      <select
                        className="form-select"
                        value={createForm.cluster_id}
                        onChange={(e) => setCreateForm(p => ({ ...p, cluster_id: e.target.value, cinema_id: '' }))}
                        required
                      >
                        <option value="">-- Chọn Cụm Rạp trước --</option>
                        {clusters.map((c: any) => (
                          <option key={c.id} value={c.id}>{c.name} ({c.city})</option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--info)' }}>
                        <MapPin size={16} /> {createForm.role === 'cinema_manager' ? 'Rạp phụ trách' : 'Rạp trực thuộc'} <span style={{ color: 'var(--danger)' }}>*</span>
                      </label>
                      <select
                        className="form-select"
                        value={createForm.cinema_id}
                        onChange={(e) => setCreateForm(p => ({ ...p, cinema_id: e.target.value }))}
                        required
                        disabled={!createForm.cluster_id}
                      >
                        <option value="">{createForm.cluster_id ? '-- Chọn Rạp chiếu --' : '-- Hãy chọn Cụm Rạp ở trên trước --'}</option>
                        {availableCinemas.map((cin: any) => (
                          <option key={cin.id} value={cin.id}>{cin.name} ({cin.address})</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {['dev', 'investor', 'customer'].includes(createForm.role) && (
                  <div style={{ padding: 'var(--space-3)', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                    ℹ️ <strong>Phạm vi hoạt động:</strong> {createForm.role === 'customer' ? 'Tài khoản khách hàng có thể đặt vé tại tất cả các rạp trên toàn quốc.' : 'Tài khoản Quản trị / Đầu tư cấp toàn hệ thống (không giới hạn cụm hay rạp cụ thể).'}
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Hủy</button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating && <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />}
                  Tạo tài khoản
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
