import { SupabaseClient } from '@supabase/supabase-js';

export interface Item {
  id: string;
  barcode: string;
  name: string;
  description?: string;
  stock_quantity: number;
  image_url?: string;
  unit?: string;
  location?: string;
  min_stock?: number;
  supplier?: string;
  unit_price?: number;
  weight_per_meter?: number;
  status?: 'active' | 'damaged' | 'transferred' | 'repaired';
  created_at?: string;
}

export interface Transaction {
  id?: string;
  item_id: string;
  type: 'IN' | 'OUT';
  quantity: number;
  notes?: string;
  performed_by?: string;
  created_at?: string;
  // Joined
  items?: { name: string; barcode: string };
}

export interface DashboardStats {
  totalItems: number;
  totalInThisMonth: number;
  totalOutThisMonth: number;
  lowStockCount: number;
}

// ============ ITEMS ============

// Lấy thông tin vật tư dựa trên mã vạch
export async function getItemByBarcode(supabase: SupabaseClient, barcode: string) {
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .eq('barcode', barcode)
    .single();

  if (error && error.code !== 'PGRST116') {
    console.error('Lỗi khi tìm vật tư:', error);
  }

  return data as Item | null;
}

// Tạo vật tư mới
export async function createItem(supabase: SupabaseClient, item: Omit<Item, 'id' | 'created_at'>) {
  const { data, error } = await supabase
    .from('items')
    .insert([item])
    .select()
    .single();

  if (error) {
    console.error('Lỗi khi tạo vật tư:', error);
    throw error;
  }
  return data as Item;
}

// Cập nhật vật tư
export async function updateItem(supabase: SupabaseClient, id: string, updates: Partial<Item>) {
  const { data, error } = await supabase
    .from('items')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Lỗi khi cập nhật vật tư:', error);
    throw error;
  }
  return data as Item;
}

// Xóa vật tư
export async function deleteItem(supabase: SupabaseClient, id: string) {
  const { error } = await supabase
    .from('items')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Lỗi khi xóa vật tư:', error);
    throw error;
  }
  return true;
}

// Lấy danh sách toàn bộ vật tư (có tìm kiếm)
export async function getAllItems(supabase: SupabaseClient, searchQuery?: string) {
  let query = supabase
    .from('items')
    .select('*')
    .order('created_at', { ascending: false });

  if (searchQuery && searchQuery.trim()) {
    query = query.or(`name.ilike.%${searchQuery}%,barcode.ilike.%${searchQuery}%,location.ilike.%${searchQuery}%`);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Lỗi khi lấy danh sách vật tư:', error);
    return [];
  }
  return data as Item[];
}

// ============ TRANSACTIONS ============

// Nhập/Xuất kho
export async function processTransaction(
  supabase: SupabaseClient,
  itemId: string,
  type: 'IN' | 'OUT',
  quantity: number,
  notes?: string
) {
  // 1. Tạo bản ghi giao dịch
  const { error: txError } = await supabase
    .from('transactions')
    .insert([{ item_id: itemId, type, quantity, notes }]);

  if (txError) {
    console.error('Lỗi khi tạo giao dịch:', txError);
    throw txError;
  }

  // 2. Cập nhật số lượng vật tư
  const { data: item, error: fetchError } = await supabase
    .from('items')
    .select('stock_quantity')
    .eq('id', itemId)
    .single();

  if (fetchError || !item) {
    console.error('Lỗi khi lấy thông tin vật tư:', fetchError);
    throw fetchError;
  }

  const newQuantity =
    type === 'IN'
      ? item.stock_quantity + quantity
      : item.stock_quantity - quantity;

  const { error: updateError } = await supabase
    .from('items')
    .update({ stock_quantity: newQuantity })
    .eq('id', itemId);

  if (updateError) {
    console.error('Lỗi khi cập nhật số lượng tồn kho:', updateError);
    throw updateError;
  }

  return true;
}

// Lấy giao dịch gần đây (cho Dashboard)
export async function getRecentTransactions(supabase: SupabaseClient, limit = 10) {
  const { data, error } = await supabase
    .from('transactions')
    .select('*, items(name, barcode)')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Lỗi khi lấy giao dịch gần đây:', error);
    return [];
  }
  return data as Transaction[];
}

// Lấy tất cả giao dịch (cho trang lịch sử)
export async function getAllTransactions(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from('transactions')
    .select('*, items(name, barcode)')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Lỗi khi lấy lịch sử giao dịch:', error);
    return [];
  }
  return data as Transaction[];
}

// ============ DASHBOARD ============

export async function getDashboardStats(supabase: SupabaseClient): Promise<DashboardStats> {
  // Tổng số vật tư
  const { count: totalItems } = await supabase
    .from('items')
    .select('*', { count: 'exact', head: true });

  // Vật tư sắp hết hàng (stock_quantity <= min_stock)
  const { data: lowStockData } = await supabase
    .from('items')
    .select('id, stock_quantity, min_stock');

  const lowStockCount = (lowStockData || []).filter(
    (item) => item.stock_quantity <= (item.min_stock || 5)
  ).length;

  // Giao dịch trong tháng này
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const { data: monthlyTx } = await supabase
    .from('transactions')
    .select('type, quantity')
    .gte('created_at', startOfMonth.toISOString());

  let totalInThisMonth = 0;
  let totalOutThisMonth = 0;
  (monthlyTx || []).forEach((tx) => {
    if (tx.type === 'IN') totalInThisMonth += tx.quantity;
    else totalOutThisMonth += tx.quantity;
  });

  return {
    totalItems: totalItems || 0,
    totalInThisMonth,
    totalOutThisMonth,
    lowStockCount,
  };
}
