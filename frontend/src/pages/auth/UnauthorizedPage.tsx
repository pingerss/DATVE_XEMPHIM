import { useNavigate } from 'react-router-dom';
import { ShieldOff, ArrowLeft } from 'lucide-react';

export default function UnauthorizedPage() {
  const navigate = useNavigate();

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-primary)',
      padding: 'var(--space-6)',
    }}>
      <div style={{ textAlign: 'center', maxWidth: 400 }}>
        <ShieldOff size={56} style={{ color: 'var(--danger)', marginBottom: 'var(--space-6)', opacity: 0.6 }} />
        <h1 style={{
          fontFamily: 'var(--font-heading)',
          fontSize: 'var(--text-3xl)',
          fontWeight: 800,
          color: 'var(--text-primary)',
          marginBottom: 'var(--space-3)',
        }}>
          403
        </h1>
        <p style={{
          fontSize: 'var(--text-md)',
          color: 'var(--text-secondary)',
          marginBottom: 'var(--space-8)',
          lineHeight: 1.6,
        }}>
          Bạn không có quyền truy cập trang này.
          Vui lòng liên hệ quản trị viên nếu cần hỗ trợ.
        </p>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          <ArrowLeft size={18} /> Quay lại
        </button>
      </div>
    </div>
  );
}
