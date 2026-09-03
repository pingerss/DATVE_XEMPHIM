import { useState, useEffect } from 'react';
import { useAuthStore } from '../../stores/authStore';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { user, fetchMe } = useAuthStore();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ full_name: '', phone: '' });
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [changingPw, setChangingPw] = useState(false);
  const [showPwForm, setShowPwForm] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({ full_name: user.full_name || '', phone: user.phone || '' });
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/user/profile', form);
      await fetchMe();
      toast.success('Cập nhật thành công');
      setEditing(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Cập nhật thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwForm.new_password !== pwForm.confirm) {
      toast.error('Mật khẩu mới không khớp');
      return;
    }
    setChangingPw(true);
    try {
      await api.put('/user/change-password', {
        current_password: pwForm.current_password,
        new_password: pwForm.new_password,
      });
      toast.success('Đổi mật khẩu thành công');
      setPwForm({ current_password: '', new_password: '', confirm: '' });
      setShowPwForm(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Đổi mật khẩu thất bại');
    } finally {
      setChangingPw(false);
    }
  };

  if (!user) return null;

  return (
    <div style={{ maxWidth: 600, margin: '0 auto', padding: 'var(--space-8)' }}>
      <div className="page-header">
        <div>
          <h1>Tài khoản</h1>
          <p>Quản lý thông tin cá nhân</p>
        </div>
      </div>

      {/* Avatar & Name */}
      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-5)' }}>
          <div className="avatar avatar-xl" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
            {user.avatar_url
              ? <img src={user.avatar_url} alt="" />
              : user.full_name.charAt(0).toUpperCase()
            }
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 'var(--text-xl)', marginBottom: 2 }}>{user.full_name}</div>
            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>{user.email}</div>
          </div>
        </div>
      </div>

      {/* Profile form */}
      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-header">
          <h3>Thông tin cá nhân</h3>
          {!editing && (
            <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>Chỉnh sửa</button>
          )}
        </div>
        <div className="card-body">
          {editing ? (
            <form onSubmit={handleSaveProfile}>
              <div className="form-group">
                <label className="form-label">Họ và tên</label>
                <input className="form-input" value={form.full_name} onChange={(e) => setForm(p => ({ ...p, full_name: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Số điện thoại</label>
                <input className="form-input" value={form.phone} onChange={(e) => setForm(p => ({ ...p, phone: e.target.value }))} />
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(false)}>Hủy</button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving && <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />}
                  Lưu
                </button>
              </div>
            </form>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 2 }}>Họ và tên</div>
                <div>{user.full_name}</div>
              </div>
              <div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 2 }}>Email</div>
                <div>{user.email}</div>
              </div>
              <div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 2 }}>Số điện thoại</div>
                <div>{user.phone || '—'}</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Change password */}
      <div className="card">
        <div className="card-header">
          <h3>Mật khẩu</h3>
          {!showPwForm && (
            <button className="btn btn-ghost btn-sm" onClick={() => setShowPwForm(true)}>Đổi mật khẩu</button>
          )}
        </div>
        {showPwForm && (
          <div className="card-body">
            <form onSubmit={handleChangePassword}>
              <div className="form-group">
                <label className="form-label">Mật khẩu hiện tại</label>
                <input type="password" className="form-input" value={pwForm.current_password}
                  onChange={(e) => setPwForm(p => ({ ...p, current_password: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Mật khẩu mới</label>
                <input type="password" className="form-input" value={pwForm.new_password}
                  onChange={(e) => setPwForm(p => ({ ...p, new_password: e.target.value }))} required minLength={8} />
              </div>
              <div className="form-group">
                <label className="form-label">Xác nhận mật khẩu mới</label>
                <input type="password" className="form-input" value={pwForm.confirm}
                  onChange={(e) => setPwForm(p => ({ ...p, confirm: e.target.value }))} required />
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowPwForm(false)}>Hủy</button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={changingPw}>
                  {changingPw && <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />}
                  Đổi mật khẩu
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
