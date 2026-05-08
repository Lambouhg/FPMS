'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, Filter, Plus, PackageOpen, MapPin, AlertTriangle } from 'lucide-react';
import { getAllItems, Item } from '@/lib/api';
import { createClient } from '@/utils/supabase/client';
import { AddItemModal } from '@/components/AddItemModal';
import { EditItemModal } from '@/components/EditItemModal';

export default function ItemsPage() {
  const supabase = createClient();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);

  const fetchItems = useCallback(async (query?: string) => {
    setLoading(true);
    const data = await getAllItems(supabase, query);
    setItems(data);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    fetchItems();
  }, []);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchItems(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleItemAdded = (newItem: Item) => {
    setItems(prev => [newItem, ...prev]);
  };

  const handleItemUpdated = (updated: Item) => {
    setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
  };

  const handleItemDeleted = (id: string) => {
    setItems(prev => prev.filter(i => i.id !== id));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Danh sách Vật tư</h1>
          <p className="text-sm text-gray-500 mt-1">{items.length} vật tư trong kho</p>
        </div>
        <button onClick={() => setShowAddModal(true)} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl flex items-center text-sm font-medium transition-colors shadow-sm hover:shadow-md">
          <Plus className="w-4 h-4 mr-2" />
          Thêm mới
        </button>
      </div>

      {/* Tìm kiếm */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-6">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="block w-full pl-10 pr-3 py-2.5 border border-gray-200 rounded-xl leading-5 bg-gray-50 placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm transition-colors"
            placeholder="Tìm kiếm theo tên, mã vạch, vị trí kho..."
          />
        </div>
      </div>

      {/* Bảng danh sách */}
      <div className="bg-white shadow-sm border border-gray-100 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Mã vạch</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Tên vật tư</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Tồn kho</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">Vị trí</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Trạng thái</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Thao tác</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <PackageOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500 font-medium">Chưa có vật tư nào trong kho</p>
                      <p className="text-gray-400 text-sm mt-1">Bấm &quot;Thêm mới&quot; hoặc quét mã để bắt đầu</p>
                    </td>
                  </tr>
                ) : (
                  items.map((item) => {
                    const isLowStock = item.stock_quantity <= (item.min_stock || 5);
                    return (
                      <tr key={item.id} className="hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => setEditingItem(item)}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-500">
                          {item.barcode}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className={`h-10 w-10 flex-shrink-0 rounded-lg flex items-center justify-center ${isLowStock ? 'bg-red-100 text-red-500' : 'bg-blue-50 text-blue-500'}`}>
                              {isLowStock ? <AlertTriangle className="w-5 h-5" /> : <PackageOpen className="w-5 h-5" />}
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">{item.name}</div>
                              <div className="text-xs text-gray-500">{item.description || item.supplier || '—'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-gray-900 font-bold">{item.stock_quantity}</span>
                          <span className="text-xs text-gray-400 ml-1">{item.unit || 'Cái'}</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap hidden md:table-cell">
                          {item.location ? (
                            <span className="text-sm text-gray-600 flex items-center">
                              <MapPin className="w-3.5 h-3.5 mr-1 text-gray-400" />{item.location}
                            </span>
                          ) : (
                            <span className="text-sm text-gray-300">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${isLowStock ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                            {isLowStock ? 'Sắp hết' : 'Đủ hàng'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <button onClick={(e) => { e.stopPropagation(); setEditingItem(item); }} className="text-blue-600 hover:text-blue-900 font-medium">
                            Sửa
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      <AddItemModal isOpen={showAddModal} onClose={() => setShowAddModal(false)} onSuccess={handleItemAdded} />
      <EditItemModal isOpen={!!editingItem} item={editingItem} onClose={() => setEditingItem(null)} onUpdated={handleItemUpdated} onDeleted={handleItemDeleted} />
    </div>
  );
}
