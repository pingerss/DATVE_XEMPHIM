import { useState, useEffect } from 'react';
import { Package, Plus, RefreshCw, AlertTriangle, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface FnbStock {
  id: number;
  stock_quantity: number;
  is_active: boolean;
  fnbItem?: {
    id: number;
    name: string;
    description: string;
    price: number;
    image_url: string;
    category?: { id: number; name: string };
  };
}

export default function FnbStockManagementPage() {
  const [stocks, setStocks] = useState<FnbStock[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [editingStock, setEditingStock] = useState<Record<number, string>>({});

  const fetchStock = () => {
    setLoading(true);
    api.get('/cinema-manager/fnb-stock')
      .then((res: any) => {
        const list = res.data.data || [];
        setStocks(list);
        
        // Initialize editing inputs
        const inputs: Record<number, string> = {};
        list.forEach((s: FnbStock) => {
          inputs[s.id] = String(s.stock_quantity);
        });
        setEditingStock(inputs);
      })
      .catch(() => setStocks([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStock();
  }, []);

  const handleUpdateStock = async (stockId: number) => {
    const newVal = parseInt(editingStock[stockId]);
    if (isNaN(newVal) || newVal < 0) return toast.error('Số lượng tồn kho phải là số không âm');

    setUpdatingId(stockId);
    try {
      await api.put(`/cinema-manager/fnb-stock/${stockId}`, { stock_quantity: newVal });
      toast.success('Cập nhật tồn kho thành công!');
      fetchStock();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể cập nhật tồn kho');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleQuickAdd = async (stock: FnbStock, amount: number) => {
    const newVal = stock.stock_quantity + amount;
    setUpdatingId(stock.id);
    try {
      await api.put(`/cinema-manager/fnb-stock/${stock.id}`, { stock_quantity: newVal });
      toast.success(`Đã nhập thêm +${amount} vào kho!`);
      fetchStock();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể nhập kho');
    } finally {
      setUpdatingId(null);
    }
  };

  const getStockStatus = (qty: number) => {
    if (qty === 0) return { label: 'Hết hàng', color: 'badge-danger', icon: AlertTriangle };
    if (qty <= 15) return { label: 'Sắp hết hàng', color: 'badge-warning', icon: AlertTriangle };
    return { label: 'Đang kinh doanh', color: 'badge-success', icon: CheckCircle2 };
  };

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
        <div>
          <h1>Quản lý Kho Bắp Nước tại Rạp</h1>
          <p>Theo dõi số lượng tồn kho thực tế của các mặt hàng bắp nước tại rạp của bạn. Điều chỉnh và nhập thêm kho khi cần thiết.</p>
        </div>
        <button className="btn btn-secondary" onClick={fetchStock} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <RefreshCw size={16} /> Làm mới
        </button>
      </div>

      {loading ? (
        <div className="card" style={{ padding: 'var(--space-8)', textAlign: 'center' }}>
          <div className="loading-spinner"><span className="spinner" /> Đang tải kho hàng...</div>
        </div>
      ) : stocks.length > 0 ? (
        <div className="card">
          <div className="card-header">
            <h3>Danh sách tồn kho sản phẩm</h3>
            <span className="badge badge-info">{stocks.length} sản phẩm</span>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Tên sản phẩm</th>
                  <th>Phân loại</th>
                  <th>Giá bán lẻ</th>
                  <th style={{ width: 180 }}>Số lượng tồn kho</th>
                  <th>Trạng thái kho</th>
                  <th style={{ textAlign: 'right' }}>Nhập kho nhanh</th>
                </tr>
              </thead>
              <tbody>
                {stocks.map((stock) => {
                  const status = getStockStatus(stock.stock_quantity);
                  const StatusIcon = status.icon;
                  const item = stock.fnbItem;
                  if (!item) return null;

                  return (
                    <tr key={stock.id}>
                      <td>
                        <strong style={{ color: 'var(--text-primary)' }}>{item.name}</strong>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 2 }}>{item.description || 'Không có mô tả'}</div>
                      </td>
                      <td>
                        <span className={`badge ${item.category?.name === 'Combo' ? 'badge-accent' : 'badge-default'}`}>
                          {item.category?.name || 'Món đơn'}
                        </span>
                      </td>
                      <td>
                        <strong style={{ color: 'var(--text-secondary)' }}>{Number(item.price).toLocaleString()}đ</strong>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <input
                            type="number"
                            className="form-input"
                            style={{ width: 80, padding: '4px 8px', fontSize: 'var(--text-sm)' }}
                            value={editingStock[stock.id] || ''}
                            onChange={(e) => setEditingStock(prev => ({ ...prev, [stock.id]: e.target.value }))}
                            min={0}
                          />
                          <button
                            className="btn btn-primary btn-sm"
                            style={{ padding: '5px 10px', fontSize: 'var(--text-xs)' }}
                            onClick={() => handleUpdateStock(stock.id)}
                            disabled={updatingId === stock.id}
                          >
                            Lưu
                          </button>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${status.color}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <StatusIcon size={12} />
                          {status.label} ({stock.stock_quantity})
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '4px 8px', fontSize: 'var(--text-xs)', display: 'flex', alignItems: 'center', gap: 2 }}
                            onClick={() => handleQuickAdd(stock, 50)}
                            disabled={updatingId === stock.id}
                          >
                            <Plus size={10} /> 50
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '4px 8px', fontSize: 'var(--text-xs)', display: 'flex', alignItems: 'center', gap: 2 }}
                            onClick={() => handleQuickAdd(stock, 100)}
                            disabled={updatingId === stock.id}
                          >
                            <Plus size={10} /> 100
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: 'var(--space-8)', textAlign: 'center' }}>
          <Package size={48} style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-4)' }} />
          <h3>Không tìm thấy sản phẩm F&B nào</h3>
          <p style={{ color: 'var(--text-muted)' }}>Cụm rạp chưa tạo mặt hàng bắp nước nào trong hệ thống.</p>
        </div>
      )}
    </div>
  );
}
