'use client';

import { useState, useEffect } from 'react';
import { X, Save, Trash2, Printer } from 'lucide-react';
import { updateItem, deleteItem, Item } from '@/lib/api';
import { createClient } from '@/utils/supabase/client';
import { BarcodeDisplay, printBarcode } from '@/components/BarcodeGenerator';

interface EditItemModalProps {
  isOpen: boolean;
  item: Item | null;
  onClose: () => void;
  onUpdated: (item: Item) => void;
  onDeleted: (id: string) => void;
}

export function EditItemModal({ isOpen, item, onClose, onUpdated, onDeleted }: EditItemModalProps) {
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
    stock_quantity: 0,
    unit: 'Bộ',
    location: '',
    min_stock: 1,
    supplier: '',
    unit_price: 0,
    weight_per_meter: 0,
    status: 'active' as 'active' | 'damaged' | 'transferred' | 'repaired',
  });

  const units = ['Bộ', 'Cái', 'Cuộn', 'Hộp', 'Kg', 'Mét', 'Lít', 'Tấm', 'Thanh', 'Gói', 'Chai', 'Túi'];
  const statuses = [
    { value: 'active', label: 'Đang sử dụng' },
    { value: 'damaged', label: 'Hư hỏng' },
    { value: 'transferred', label: 'Đã chuyển giao' },
    { value: 'repaired', label: 'Đã sửa chữa' },
  ];

  useEffect(() => {
    if (item) {
      setForm({
        name: item.name || '',
        description: item.description || '',
        stock_quantity: item.stock_quantity || 0,
        unit: item.unit || 'Bộ',
        location: item.location || '',
        min_stock: item.min_stock ?? 1,
        supplier: item.supplier || '',
        unit_price: item.unit_price || 0,
        weight_per_meter: item.weight_per_meter || 0,
        status: item.status || 'active',
      });
      setConfirmDelete(false);
    }
  }, [item]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;

    setLoading(true);
    try {
      const updated = await updateItem(supabase, item.id, form);
      onUpdated(updated);
      onClose();
    } catch (error) {
      alert('Lỗi khi cập nhật vật tư.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!item) return;

    setLoading(true);
    try {
      await deleteItem(supabase, item.id);
      onDeleted(item.id);
      onClose();
    } catch (error) {
      alert('Lỗi khi xóa vật tư. Có thể đang có giao dịch liên quan.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !item) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
        <div className="sticky top-0 bg-white/90 backdrop-blur-md p-6 pb-4 border-b border-gray-100 rounded-t-3xl flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Chỉnh sửa Vật tư</h2>
            <p className="text-xs text-gray-400 font-mono mt-1">Mã: {item.barcode}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">
          {/* Preview mã vạch */}
          <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 flex flex-col items-center">
            <BarcodeDisplay value={item.barcode} height={55} />
            <button type="button" onClick={() => printBarcode(item.barcode, item.name)} className="mt-3 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors flex items-center">
              <Printer className="w-4 h-4 mr-1.5" /> In mã vạch
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tên vật tư</label>
              <input type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Mô tả</label>
              <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all resize-none" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tồn kho</label>
              <input type="number" min="0" value={form.stock_quantity} onChange={e => setForm({ ...form, stock_quantity: Number(e.target.value) })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-mono" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Đơn vị tính</label>
              <select value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all">
                {units.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Vị trí kho</label>
              <input type="text" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all" placeholder="VD: Kho A - Kệ B2" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Mức tồn tối thiểu</label>
              <input type="number" min="0" value={form.min_stock} onChange={e => setForm({ ...form, min_stock: Number(e.target.value) })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-mono" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Đơn giá (VNĐ)</label>
              <input type="number" min="0" value={form.unit_price} onChange={e => setForm({ ...form, unit_price: Number(e.target.value) })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-mono" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Trọng lượng (kg/m)</label>
              <input type="number" min="0" step="0.001" value={form.weight_per_meter} onChange={e => setForm({ ...form, weight_per_meter: Number(e.target.value) })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-mono" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Trạng thái</label>
              <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as 'active' | 'damaged' | 'transferred' | 'repaired' })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all">
                {statuses.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nhà cung cấp</label>
              <input type="text" value={form.supplier} onChange={e => setForm({ ...form, supplier: e.target.value })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all" />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={loading} className="flex-1 py-3.5 bg-blue-600 disabled:bg-blue-300 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-md flex items-center justify-center">
              {loading ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" /> : <><Save className="mr-2 w-4 h-4" /> Lưu thay đổi</>}
            </button>

            {!confirmDelete ? (
              <button type="button" onClick={() => setConfirmDelete(true)} className="px-5 py-3.5 bg-gray-100 text-gray-500 rounded-xl font-medium hover:bg-red-50 hover:text-red-600 transition-colors flex items-center">
                <Trash2 className="w-4 h-4" />
              </button>
            ) : (
              <button type="button" onClick={handleDelete} disabled={loading} className="px-5 py-3.5 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors flex items-center animate-in zoom-in duration-150">
                <Trash2 className="mr-1 w-4 h-4" /> Xác nhận xóa
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
