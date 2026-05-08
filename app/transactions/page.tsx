'use client';

import { useState, useEffect } from 'react';
import { ArrowUpRight, ArrowDownRight, Clock } from 'lucide-react';
import { getAllTransactions, Transaction } from '@/lib/api';
import { createClient } from '@/utils/supabase/client';

export default function TransactionsPage() {
  const supabase = createClient();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'IN' | 'OUT'>('ALL');

  useEffect(() => {
    async function load() {
      setLoading(true);
      const data = await getAllTransactions(supabase);
      setTransactions(data);
      setLoading(false);
    }
    load();
  }, []);

  const filtered = filter === 'ALL' ? transactions : transactions.filter(t => t.type === filter);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleString('vi-VN', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Lịch sử Giao dịch</h1>
        <p className="text-sm text-gray-500 mt-1">Tất cả lần nhập kho và xuất kho</p>
      </div>

      {/* Bộ lọc */}
      <div className="flex gap-2 mb-6">
        {(['ALL', 'IN', 'OUT'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              filter === f
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {f === 'ALL' ? 'Tất cả' : f === 'IN' ? '↓ Nhập kho' : '↑ Xuất kho'}
          </button>
        ))}
        <span className="ml-auto text-sm text-gray-400 self-center">{filtered.length} giao dịch</span>
      </div>

      {/* Danh sách */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Clock className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">Chưa có giao dịch nào</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filtered.map(tx => (
              <div key={tx.id} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-center min-w-0">
                  <div className={`flex-shrink-0 p-2.5 rounded-full mr-4 ${tx.type === 'IN' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'}`}>
                    {tx.type === 'IN' ? <ArrowDownRight className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{tx.items?.name || 'Không rõ'}</p>
                    <p className="text-xs text-gray-500 truncate">
                      {tx.items?.barcode && <span className="font-mono mr-2">{tx.items.barcode}</span>}
                      {tx.notes && <span>· {tx.notes}</span>}
                    </p>
                  </div>
                </div>
                <div className="text-right flex-shrink-0 ml-4">
                  <p className={`text-base font-bold ${tx.type === 'IN' ? 'text-green-600' : 'text-orange-600'}`}>
                    {tx.type === 'IN' ? '+' : '-'}{tx.quantity}
                  </p>
                  <p className="text-xs text-gray-400">{formatDate(tx.created_at)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
