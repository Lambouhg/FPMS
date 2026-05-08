-- Bảng items (Danh mục Vật tư)
CREATE TABLE public.items (
  id uuid default gen_random_uuid() primary key,
  barcode text not null unique,
  name text not null,
  description text,
  stock_quantity integer not null default 0,
  image_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Bảng transactions (Lịch sử Nhập/Xuất kho)
CREATE TABLE public.transactions (
  id uuid default gen_random_uuid() primary key,
  item_id uuid not null references public.items(id) on delete cascade,
  type text not null check (type in ('IN', 'OUT')),
  quantity integer not null,
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Kích hoạt Row Level Security (RLS)
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- -------------------------------------------------------------
-- BẢO MẬT: Tạm thời cho phép Public (anon) đọc ghi để phát triển
-- (Khi lên thực tế, bạn sẽ cần đổi lại chỉ cho User đã đăng nhập)
-- -------------------------------------------------------------

-- Policy cho items
CREATE POLICY "Allow public read access on items"
  ON public.items FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow public insert access on items"
  ON public.items FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow public update access on items"
  ON public.items FOR UPDATE
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow public delete access on items"
  ON public.items FOR DELETE
  TO anon, authenticated
  USING (true);

-- Policy cho transactions
CREATE POLICY "Allow public read access on transactions"
  ON public.transactions FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow public insert access on transactions"
  ON public.transactions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);
