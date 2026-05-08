'use client';

import { useState, useCallback } from 'react';
import { BarcodeScanner } from '@/components/BarcodeScanner';
import { getItemByBarcode, createItem, processTransaction, Item } from '@/lib/api';
import { Package, Plus, ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';

export default function ScannerPage() {
  const supabase = createClient();
  const [scannedCode, setScannedCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [item, setItem] = useState<Item | null>(null);
  
  // Trạng thái cho Form
  const [isNewItem, setIsNewItem] = useState(false);
  const [name, setName] = useState('');
  const [qty, setQty] = useState(1);
  const [unit, setUnit] = useState('Cái');
  const [location, setLocation] = useState('');
  const [supplier, setSupplier] = useState('');

  const units = ['Cái', 'Cuộn', 'Hộp', 'Kg', 'Mét', 'Bộ', 'Lít', 'Tấm', 'Thanh', 'Gói', 'Chai', 'Túi'];

  const handleScan = useCallback(async (decodedText: string) => {
    if (loading || scannedCode === decodedText) return;
    
    // Rung điện thoại khi quét thành công
    if (typeof window !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(200);
    }

    setLoading(true);
    setScannedCode(decodedText);

    try {
      const foundItem = await getItemByBarcode(supabase, decodedText);
      if (foundItem) {
        setItem(foundItem);
        setIsNewItem(false);
      } else {
        setItem(null);
        setIsNewItem(true);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [loading, scannedCode]);

  const handleCreate = async () => {
    if (!scannedCode || !name) return;
    setLoading(true);
    try {
      const newItem = await createItem(supabase, {
        barcode: scannedCode,
        name: name,
        stock_quantity: qty,
        unit: unit,
        location: location || undefined,
        supplier: supplier || undefined,
      });
      setItem(newItem);
      setIsNewItem(false);
      alert('Đã thêm vật tư mới thành công!');
    } catch (error) {
      alert('Lỗi khi thêm vật tư mới. Kiểm tra lại kết nối cơ sở dữ liệu.');
    } finally {
      setLoading(false);
    }
  };

  const handleTransaction = async (type: 'IN' | 'OUT') => {
    if (!item) return;
    setLoading(true);
    try {
      await processTransaction(supabase, item.id, type, qty);
      alert(`Đã ${type === 'IN' ? 'NHẬP' : 'XUẤT'} ${qty} ${item.name} thành công!`);
      // Quét xong thì reset để quét mã tiếp theo
      setScannedCode(null);
      setItem(null);
      setQty(1);
    } catch (error) {
      alert('Lỗi giao dịch. Kiểm tra lại kết nối!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Quét mã Vật tư</h1>
        <p className="text-gray-500">Đưa mã vạch vào khung hình để quét hoặc nhập tay</p>
      </div>

      {/* Hiển thị Camera khi chưa quét được mã */}
      {!scannedCode && (
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 mb-8 animate-in fade-in zoom-in duration-500">
          <BarcodeScanner onScanSuccess={handleScan} />
          
          <div className="mt-8 text-center border-t border-gray-100 pt-6">
             <p className="text-sm text-gray-500 mb-3">Nhập mã vạch thủ công</p>
             <input
              type="text"
              placeholder="VD: 89350495..."
              className="px-4 py-3 border border-gray-200 rounded-xl w-full max-w-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow bg-gray-50"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleScan(e.currentTarget.value);
                }
              }}
            />
          </div>
        </div>
      )}

      {loading && (
        <div className="text-center py-12">
           <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
           <p className="text-gray-500 font-medium">Đang xử lý dữ liệu...</p>
        </div>
      )}

      {/* Màn hình sau khi quét thành công */}
      {scannedCode && !loading && (
        <div className="bg-white rounded-3xl p-6 shadow-lg border border-gray-100 animate-in slide-in-from-bottom-4 duration-300">
          <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-100">
            <h2 className="text-xl font-bold text-gray-900">
              Mã vạch: <span className="text-blue-600 font-mono tracking-wider">{scannedCode}</span>
            </h2>
            <button 
              onClick={() => { setScannedCode(null); setItem(null); setQty(1); }} 
              className="text-sm font-medium text-gray-500 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-4 py-2 rounded-lg transition-colors"
            >
              Hủy & Quét lại
            </button>
          </div>

          {/* Trường hợp 1: Mã MỚI TINH (Chưa có trong DB) */}
          {isNewItem ? (
            <div className="animate-in fade-in">
              <div className="bg-yellow-50 text-yellow-800 p-4 rounded-xl mb-6 font-medium text-sm border border-yellow-200">
                Mã vật tư chưa tồn tại trong hệ thống. Hãy thêm mới để quản lý!
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">Tên vật tư <span className="text-red-500">*</span></label>
                  <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-3 bg-gray-50 focus:bg-white rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all" placeholder="VD: Đinh 5 phân mạ kẽm" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Số lượng</label>
                    <input type="number" min="0" value={qty} onChange={e => setQty(Number(e.target.value))} className="w-full px-4 py-3 bg-gray-50 focus:bg-white rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-mono" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Đơn vị</label>
                    <select value={unit} onChange={e => setUnit(e.target.value)} className="w-full px-4 py-3 bg-gray-50 focus:bg-white rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all">
                      {units.map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">Vị trí kho</label>
                  <input type="text" value={location} onChange={e => setLocation(e.target.value)} className="w-full px-4 py-3 bg-gray-50 focus:bg-white rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all" placeholder="VD: Kho A - Kệ B2" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">Nhà cung cấp</label>
                  <input type="text" value={supplier} onChange={e => setSupplier(e.target.value)} className="w-full px-4 py-3 bg-gray-50 focus:bg-white rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all" placeholder="VD: Công ty TNHH ABC" />
                </div>
                <button onClick={handleCreate} disabled={!name} className="w-full mt-2 py-4 bg-blue-600 disabled:bg-blue-300 disabled:cursor-not-allowed text-white rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-md hover:shadow-lg flex items-center justify-center">
                  <Plus className="mr-2" /> Lưu Vật Tư Mới
                </button>
              </div>
            </div>
          ) : (
            /* Trường hợp 2: ĐÃ TÌM THẤY TRONG DB */
            <div className="animate-in fade-in">
              <div className="flex items-center p-5 bg-gray-50 rounded-2xl mb-8 border border-gray-100">
                <div className="bg-white p-3 rounded-xl shadow-sm mr-5 text-blue-600">
                  <Package className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-1">{item?.name}</h3>
                  <p className="text-sm text-gray-500">Tồn kho hiện tại: <span className="font-bold text-lg text-gray-900 ml-1">{item?.stock_quantity}</span></p>
                </div>
              </div>

              <div className="space-y-8">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 text-center">Số lượng Giao dịch</label>
                  <div className="flex items-center justify-center gap-4 max-w-xs mx-auto">
                     <button onClick={() => setQty(Math.max(1, qty - 1))} className="w-14 h-14 bg-gray-100 hover:bg-gray-200 rounded-2xl text-2xl font-bold text-gray-600 transition-colors">-</button>
                     <input type="number" min="1" value={qty} onChange={e => setQty(Number(e.target.value))} className="flex-1 w-full text-center text-3xl font-bold py-3 bg-gray-50 focus:bg-white border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
                     <button onClick={() => setQty(qty + 1)} className="w-14 h-14 bg-gray-100 hover:bg-gray-200 rounded-2xl text-2xl font-bold text-gray-600 transition-colors">+</button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <button onClick={() => handleTransaction('IN')} className="group flex flex-col items-center justify-center py-6 bg-green-50 hover:bg-green-100 border-2 border-transparent hover:border-green-200 text-green-700 rounded-3xl font-bold transition-all">
                    <ArrowDownRight className="w-8 h-8 mb-2 group-hover:scale-110 transition-transform" /> 
                    <span className="text-lg">Nhập Kho</span>
                  </button>
                  <button onClick={() => handleTransaction('OUT')} className="group flex flex-col items-center justify-center py-6 bg-orange-50 hover:bg-orange-100 border-2 border-transparent hover:border-orange-200 text-orange-700 rounded-3xl font-bold transition-all">
                    <ArrowUpRight className="w-8 h-8 mb-2 group-hover:scale-110 transition-transform" /> 
                    <span className="text-lg">Xuất Kho</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
