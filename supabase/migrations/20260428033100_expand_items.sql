-- Thêm các cột mới vào bảng items
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS unit text DEFAULT 'Cái';
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS location text;
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS min_stock integer DEFAULT 5;
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS supplier text;

-- Thêm cột người thực hiện vào transactions
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS performed_by text;
