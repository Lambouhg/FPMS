// ─── Product ────────────────────────────────────────────────────────────────
export type ProductStatus = 'active' | 'draft' | 'discontinued' | 'prototype'
export type ProductCategory = 'chair' | 'table' | 'sofa' | 'cabinet' | 'bed' | 'other'

export interface Product {
  id: string
  code: string           // e.g. CH-001
  name: string
  category: ProductCategory
  customer: string
  status: ProductStatus
  description?: string
  current_revision: string   // e.g. R1, R2
  thumbnail_url?: string
  created_at: string
  updated_at: string
}

// ─── Revision ───────────────────────────────────────────────────────────────
export interface Revision {
  id: string
  product_id: string
  version: string        // R1, R2, R3 …
  change_note: string
  created_by: string
  is_current: boolean
  created_at: string
}

// ─── Technical File ──────────────────────────────────────────────────────────
export type FileType = 'dwg' | 'pdf' | 'jpg' | 'png' | 'xlsx' | 'other'

export interface ProductFile {
  id: string
  product_id: string
  revision_id?: string
  name: string
  file_type: FileType
  file_url: string
  file_size: number      // bytes
  uploaded_by: string
  created_at: string
}

// ─── BOM ────────────────────────────────────────────────────────────────────
export interface BomItem {
  id: string
  product_id: string
  revision_id?: string
  material_id?: string
  item_no: number
  material_code: string
  material_name: string
  spec: string           // e.g. 18mm x 1220 x 2440
  quantity: number
  unit: string           // pcs, m², m, kg …
  note?: string
}

// ─── Material ────────────────────────────────────────────────────────────────
export type MaterialCategory = 'mdf' | 'veneer' | 'iron' | 'foam' | 'fabric' | 'hardware' | 'paint' | 'other'

export interface Material {
  id: string
  code: string
  name: string
  category: MaterialCategory
  spec: string
  unit: string
  supplier?: string
  note?: string
  created_at: string
}

// ─── Dashboard stats ─────────────────────────────────────────────────────────
export interface DashboardStats {
  totalProducts: number
  activeProducts: number
  totalRevisions: number
  recentRevisions: number   // last 7 days
  totalBomItems: number
  totalMaterials: number
}

export interface RecentActivity {
  id: string
  type: 'product_created' | 'revision_added' | 'bom_updated' | 'file_uploaded'
  title: string
  subtitle: string
  timestamp: string
}
