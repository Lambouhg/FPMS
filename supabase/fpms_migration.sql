-- =========================================================
-- FPMS — Furniture Product Management System
-- Supabase SQL Migration
-- Run this in your Supabase SQL editor
-- =========================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ─── Products ──────────────────────────────────────────────
create table if not exists products (
  id             uuid primary key default uuid_generate_v4(),
  code           text not null unique,
  name           text not null,
  category       text not null default 'other',
  customer       text not null default '',
  status         text not null default 'draft',
  description    text,
  current_revision text not null default 'R0',
  thumbnail_url  text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ─── Revisions ─────────────────────────────────────────────
create table if not exists revisions (
  id          uuid primary key default uuid_generate_v4(),
  product_id  uuid not null references products(id) on delete cascade,
  version     text not null,
  change_note text not null default '',
  created_by  text not null default 'System',
  is_current  boolean not null default true,
  created_at  timestamptz not null default now()
);

create index if not exists idx_revisions_product_id on revisions(product_id);

-- ─── Product Files ─────────────────────────────────────────
create table if not exists product_files (
  id          uuid primary key default uuid_generate_v4(),
  product_id  uuid not null references products(id) on delete cascade,
  revision_id uuid references revisions(id) on delete set null,
  name        text not null,
  file_type   text not null default 'other',
  file_url    text not null,
  file_size   bigint not null default 0,
  uploaded_by text not null default 'System',
  created_at  timestamptz not null default now()
);

create index if not exists idx_product_files_product_id on product_files(product_id);

-- ─── Materials ─────────────────────────────────────────────
create table if not exists materials (
  id       uuid primary key default uuid_generate_v4(),
  code     text not null unique,
  name     text not null,
  category text not null default 'other',
  spec     text not null default '',
  unit     text not null default 'pcs',
  supplier text,
  note     text,
  created_at timestamptz not null default now()
);

-- ─── BOM Items ─────────────────────────────────────────────
create table if not exists bom_items (
  id            uuid primary key default uuid_generate_v4(),
  product_id    uuid not null references products(id) on delete cascade,
  revision_id   uuid references revisions(id) on delete set null,
  material_id   uuid references materials(id) on delete set null,
  item_no       integer not null default 1,
  material_code text not null,
  material_name text not null,
  spec          text not null default '',
  quantity      numeric not null default 1,
  unit          text not null default 'pcs',
  note          text
);

create index if not exists idx_bom_items_product_id on bom_items(product_id);

-- ─── Storage Bucket ────────────────────────────────────────
insert into storage.buckets (id, name, public)
values ('fpms-files', 'fpms-files', true)
on conflict (id) do nothing;

-- ─── RLS Policies (permissive for dev) ────────────────────
alter table products enable row level security;
alter table revisions enable row level security;
alter table product_files enable row level security;
alter table materials enable row level security;
alter table bom_items enable row level security;

-- Allow all operations (adjust for production auth)
create policy "allow_all_products" on products for all using (true) with check (true);
create policy "allow_all_revisions" on revisions for all using (true) with check (true);
create policy "allow_all_product_files" on product_files for all using (true) with check (true);
create policy "allow_all_materials" on materials for all using (true) with check (true);
create policy "allow_all_bom_items" on bom_items for all using (true) with check (true);

-- Storage policy
create policy "allow_all_storage" on storage.objects for all using (true) with check (true);

-- ─── Sample Data ───────────────────────────────────────────
insert into materials (code, name, category, spec, unit, supplier) values
  ('MDF-001', 'MDF 18mm', 'mdf', '18mm x 1220 x 2440mm', 'tấm', 'Greenply'),
  ('MDF-002', 'MDF 12mm', 'mdf', '12mm x 1220 x 2440mm', 'tấm', 'Greenply'),
  ('MDF-003', 'MDF 9mm', 'mdf', '9mm x 1220 x 2440mm', 'tấm', 'Greenply'),
  ('VN-001', 'Veneer Sồi', 'veneer', '0.5mm x cuộn', 'm²', 'VN Wood'),
  ('VN-002', 'Veneer Óc Chó', 'veneer', '0.6mm x cuộn', 'm²', 'VN Wood'),
  ('FE-001', 'Sắt hộp 30x30', 'iron', '30x30x1.5mm x 6m', 'cây', 'Hòa Phát'),
  ('FE-002', 'Sắt hộp 40x40', 'iron', '40x40x2mm x 6m', 'cây', 'Hòa Phát'),
  ('FM-001', 'Foam D30', 'foam', 'D30 dày 100mm', 'm²', 'Kymdan'),
  ('FB-001', 'Vải nhung', 'fabric', 'Nhung bọc 1.5m rộng', 'm', 'Việt Thắng'),
  ('HW-001', 'Ray trượt 400mm', 'hardware', 'Ray bi 3 tầng 400mm', 'bộ', 'Blum')
on conflict (code) do nothing;

insert into products (code, name, category, customer, status, current_revision, description) values
  ('CH-001', 'Ghế Giám Đốc DA01', 'chair', 'ACME Corp', 'active', 'R2', 'Ghế giám đốc bọc da, khung sắt mạ chrome'),
  ('TB-001', 'Bàn Hội Nghị 2.4m', 'table', 'Global Office', 'active', 'R1', 'Bàn hội nghị 12 chỗ, mặt MDF veneer sồi'),
  ('SF-001', 'Sofa Góc L 2.8m', 'sofa', 'ACME Corp', 'prototype', 'R1', 'Sofa góc L, vải nhung xám, khung gỗ thông'),
  ('CB-001', 'Tủ Hồ Sơ 4 Ngăn', 'cabinet', 'City Hospital', 'active', 'R3', 'Tủ hồ sơ thép sơn tĩnh điện'),
  ('TB-002', 'Bàn Làm Việc 1.6m', 'table', 'StartUp VN', 'draft', 'R0', 'Bàn văn phòng cá nhân')
on conflict (code) do nothing;
