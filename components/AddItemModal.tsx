'use client';

import { useState } from 'react';
import { X, Plus, Wand2 } from 'lucide-react';
import { createItem, Item } from '@/lib/api';
import { createClient } from '@/utils/supabase/client';
import { BarcodeDisplay, generateBarcode } from '@/components/BarcodeGenerator';

interface AddItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (item: Item) => void;
}

export function AddItemModal({ isOpen, onClose, onSuccess }: AddItemModalProps) {
  const supabase = createClient();
  type ItemStatus = 'active' | 'damaged' | 'transferred' | 'repaired';

  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<{
    barcode: string;
    name: string;
    description: string;
    stock_quantity: number;
    unit: string;
    location: string;
    min_stock: number;
    supplier: string;
    unit_price: number;
    weight_per_meter: number;
    status: ItemStatus;
  }>({
    barcode: '',
    name: '',
    description: '',
    stock_quantity: 0,
    unit: 'Bộ',
    location: '',
    min_stock: 1,
    supplier: '',
    unit_price: 0,
    weight_per_meter: 0,
    status: 'active' as const,
  });

  const units = ['Bộ', 'Cái', 'Cuộn', 'Hộp', 'Kg', 'Mét', 'Lít', 'Tấm', 'Thanh', 'Gói', 'Chai', 'Túi'];
  const statuses = [
    { value: 'active', label: 'Đang sử dụng' },
    { value: 'damaged', label: 'Hư hỏng' },
    { value: 'transferred', label: 'Đã chuyển giao' },
    { value: 'repaired', label: 'Đã sửa chữa' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.barcode || !form.name) return;

    setLoading(true);
    try {
      const newItem = await createItem(supabase, {
        ...form,
        weight_per_meter: form.weight_per_meter || undefined,
        unit_price: form.unit_price || undefined,
      });
      onSuccess(newItem);
      setForm({ barcode: '', name: '', description: '', stock_quantity: 0, unit: 'Bộ', location: '', min_stock: 1, supplier: '', unit_price: 0, weight_per_meter: 0, status: 'active' });
      onClose();
    } catch (error) {
      alert('Lỗi khi tạo vật tư. Mã vạch có thể đã tồn tại.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
        <div className="sticky top-0 bg-white/90 backdrop-blur-md p-6 pb-4 border-b border-gray-100 rounded-t-3xl flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-900">Thêm Vật tư Mới</h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Mã vạch <span className="text-red-500">*</span></label>
              <div className="flex gap-2">
                <input type="text" required value={form.barcode} onChange={e => setForm({ ...form, barcode: e.target.value })} className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-mono" placeholder="Nhập hoặc tự tạo mã" />
                <button type="button" onClick={() => setForm({ ...form, barcode: generateBarcode() })} className="px-4 py-2.5 bg-purple-50 text-purple-600 border border-purple-200 rounded-xl font-medium hover:bg-purple-100 transition-colors flex items-center text-sm whitespace-nowrap">
                  <Wand2 className="w-4 h-4 mr-1.5" /> Tự tạo
                </button>
              </div>
              {form.barcode && (
                <div className="mt-3 p-3 bg-gray-50 rounded-xl border border-gray-100 flex justify-center">
                  <BarcodeDisplay value={form.barcode} height={50} />
                </div>
              )}
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tên vật tư <span className="text-red-500">*</span></label>
              <input type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all" placeholder="VD: Bulong M8 mạ kẽm" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Mô tả</label>
              <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all resize-none" placeholder="Ghi chú thêm về vật tư..." />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Số lượng ban đầu</label>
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
              <input type="number" min="0" value={form.unit_price} onChange={e => setForm({ ...form, unit_price: Number(e.target.value) })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-mono" placeholder="VD: 9000000" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Trọng lượng (kg/m)</label>
              <input type="number" min="0" step="0.001" value={form.weight_per_meter} onChange={e => setForm({ ...form, weight_per_meter: Number(e.target.value) })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-mono" placeholder="VD: 0.590" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Trạng thái</label>
              <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as 'active' | 'damaged' | 'transferred' | 'repaired' })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all">
                {statuses.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nhà cung cấp</label>
              <input type="text" value={form.supplier} onChange={e => setForm({ ...form, supplier: e.target.value })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all" placeholder="VD: Công ty TNHH ABC" />
            </div>
          </div>

          <button type="submit" disabled={loading || !form.barcode || !form.name} className="w-full py-3.5 bg-blue-600 disabled:bg-blue-300 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-md flex items-center justify-center">
            {loading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
            ) : (
              <><Plus className="mr-2 w-5 h-5" /> Lưu Vật Tư</>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
