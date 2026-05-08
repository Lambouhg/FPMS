-- Thêm các cột mới cho quản lý khuôn nhôm
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS unit_price numeric DEFAULT 0;
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS weight_per_meter numeric;
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS status text DEFAULT 'active' CHECK (status IN ('active', 'damaged', 'transferred', 'repaired'));
