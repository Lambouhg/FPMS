import { supabase } from './supabase'
import type {
  Product, Revision, ProductFile, BomItem, Material,
  DashboardStats, RecentActivity, ProductStatus, ProductCategory, MaterialCategory
} from './fpms-types'

// ─── Products ────────────────────────────────────────────────────────────────

export async function getProducts(filters?: {
  search?: string
  status?: ProductStatus
  category?: ProductCategory
  customer?: string
}): Promise<Product[]> {
  let query = supabase.from('products').select('*').order('created_at', { ascending: false })

  if (filters?.search) {
    query = query.or(
      `code.ilike.%${filters.search}%,name.ilike.%${filters.search}%,customer.ilike.%${filters.search}%`
    )
  }
  if (filters?.status) query = query.eq('status', filters.status)
  if (filters?.category) query = query.eq('category', filters.category)
  if (filters?.customer) query = query.ilike('customer', `%${filters.customer}%`)

  const { data, error } = await query
  if (error) throw error
  return data || []
}

export async function getUniqueCustomers(): Promise<string[]> {
  const { data, error } = await supabase.from('products').select('customer')
  if (error) throw error
  const customers = data.map(d => d.customer).filter(Boolean) as string[]
  return Array.from(new Set(customers)).sort()
}

export async function getProduct(id: string): Promise<Product | null> {
  const { data, error } = await supabase.from('products').select('*').eq('id', id).single()
  if (error) return null
  return data
}

export async function createProduct(product: Omit<Product, 'id' | 'created_at' | 'updated_at'>): Promise<Product> {
  const { data, error } = await supabase.from('products').insert(product).select().single()
  if (error) throw error
  return data
}

export async function updateProduct(id: string, updates: Partial<Product>): Promise<Product> {
  const { data, error } = await supabase
    .from('products')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteProduct(id: string): Promise<void> {
  const { error } = await supabase.from('products').delete().eq('id', id)
  if (error) throw error
}

// ─── Revisions ───────────────────────────────────────────────────────────────

export async function getRevisions(productId: string): Promise<Revision[]> {
  const { data, error } = await supabase
    .from('revisions')
    .select('*')
    .eq('product_id', productId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function createRevision(revision: Omit<Revision, 'id' | 'created_at'>): Promise<Revision> {
  // Mark old revisions as not current
  await supabase.from('revisions').update({ is_current: false }).eq('product_id', revision.product_id)
  const { data, error } = await supabase.from('revisions').insert({ ...revision, is_current: true }).select().single()
  if (error) throw error
  // Update product's current_revision
  await supabase.from('products').update({
    current_revision: revision.version,
    updated_at: new Date().toISOString()
  }).eq('id', revision.product_id)
  return data
}

// ─── Files ───────────────────────────────────────────────────────────────────

export async function getProductFiles(productId: string): Promise<ProductFile[]> {
  const { data, error } = await supabase
    .from('product_files')
    .select('*')
    .eq('product_id', productId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function uploadProductFile(
  productId: string,
  file: File,
  revisionId?: string,
  isInstruction?: boolean
): Promise<ProductFile> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'bin'
  const originalName = file.name
  const finalName = isInstruction ? `[HDLR]_${originalName}` : originalName

  const safeFilename = finalName.replace(/[^a-zA-Z0-9.\-_]/g, '_')
  const path = `products/${productId}/${Date.now()}_${safeFilename}`

  const { error: uploadError } = await supabase.storage.from('fpms-files').upload(path, file)
  if (uploadError) throw uploadError

  const { data: { publicUrl } } = supabase.storage.from('fpms-files').getPublicUrl(path)

  const fileType = (['dwg','pdf','jpg','jpeg','png','xlsx'].includes(ext)
    ? (ext === 'jpeg' ? 'jpg' : ext)
    : 'other') as ProductFile['file_type']

  const { data, error } = await supabase.from('product_files').insert({
    product_id: productId,
    revision_id: revisionId || null,
    name: finalName,
    file_type: fileType,
    file_url: publicUrl,
    file_size: file.size,
    uploaded_by: 'System',
  }).select().single()
  if (error) throw error
  return data
}

export async function deleteProductFile(id: string): Promise<void> {
  const { error } = await supabase.from('product_files').delete().eq('id', id)
  if (error) throw error
}

export async function uploadProductThumbnail(productId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const path = `thumbnails/${productId}/${Date.now()}.${ext}`

  const { error: uploadError } = await supabase.storage.from('fpms-files').upload(path, file, { upsert: true })
  if (uploadError) throw uploadError

  const { data: { publicUrl } } = supabase.storage.from('fpms-files').getPublicUrl(path)

  const { error } = await supabase.from('products').update({
    thumbnail_url: publicUrl,
    updated_at: new Date().toISOString(),
  }).eq('id', productId)
  if (error) throw error

  return publicUrl
}

// ─── BOM ─────────────────────────────────────────────────────────────────────

export async function getBomItems(productId: string): Promise<BomItem[]> {
  const { data, error } = await supabase
    .from('bom_items')
    .select('*')
    .eq('product_id', productId)
    .order('item_no', { ascending: true })
  if (error) throw error
  return data || []
}

export async function upsertBomItems(productId: string, items: Omit<BomItem, 'id'>[]): Promise<BomItem[]> {
  // Delete existing then insert fresh
  await supabase.from('bom_items').delete().eq('product_id', productId)
  if (items.length === 0) return []
  const { data, error } = await supabase.from('bom_items').insert(items).select()
  if (error) throw error
  // Update product updated_at
  await supabase.from('products').update({ updated_at: new Date().toISOString() }).eq('id', productId)
  return data || []
}

export async function addBomItem(item: Omit<BomItem, 'id'>): Promise<BomItem> {
  const { data, error } = await supabase.from('bom_items').insert(item).select().single()
  if (error) throw error
  return data
}

export async function updateBomItem(id: string, updates: Partial<BomItem>): Promise<BomItem> {
  const { data, error } = await supabase.from('bom_items').update(updates).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteBomItem(id: string): Promise<void> {
  const { error } = await supabase.from('bom_items').delete().eq('id', id)
  if (error) throw error
}

// ─── Materials ───────────────────────────────────────────────────────────────

export async function getMaterials(filters?: {
  search?: string
  category?: MaterialCategory
}): Promise<Material[]> {
  let query = supabase.from('materials').select('*').order('code')
  if (filters?.search) {
    query = query.or(`code.ilike.%${filters.search}%,name.ilike.%${filters.search}%`)
  }
  if (filters?.category) query = query.eq('category', filters.category)
  const { data, error } = await query
  if (error) throw error
  return data || []
}

export async function createMaterial(material: Omit<Material, 'id' | 'created_at'>): Promise<Material> {
  const { data, error } = await supabase.from('materials').insert(material).select().single()
  if (error) throw error
  return data
}

export async function updateMaterial(id: string, updates: Partial<Material>): Promise<Material> {
  const { data, error } = await supabase.from('materials').update(updates).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteMaterial(id: string): Promise<void> {
  const { error } = await supabase.from('materials').delete().eq('id', id)
  if (error) throw error
}

// ─── Dashboard ───────────────────────────────────────────────────────────────

export async function getDashboardStats(): Promise<DashboardStats> {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

  const [products, activeProducts, revisions, recentRevisions, bomItems, materials] = await Promise.all([
    supabase.from('products').select('id', { count: 'exact', head: true }),
    supabase.from('products').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('revisions').select('id', { count: 'exact', head: true }),
    supabase.from('revisions').select('id', { count: 'exact', head: true }).gte('created_at', sevenDaysAgo),
    supabase.from('bom_items').select('id', { count: 'exact', head: true }),
    supabase.from('materials').select('id', { count: 'exact', head: true }),
  ])

  return {
    totalProducts: products.count || 0,
    activeProducts: activeProducts.count || 0,
    totalRevisions: revisions.count || 0,
    recentRevisions: recentRevisions.count || 0,
    totalBomItems: bomItems.count || 0,
    totalMaterials: materials.count || 0,
  }
}

export async function getRecentActivity(): Promise<RecentActivity[]> {
  const [recentProducts, recentRevisions, recentFiles] = await Promise.all([
    supabase.from('products').select('id,code,name,created_at').order('created_at', { ascending: false }).limit(5),
    supabase.from('revisions').select('id,version,change_note,created_at,product_id,products(code,name)').order('created_at', { ascending: false }).limit(5),
    supabase.from('product_files').select('id,name,created_at,product_id,products(code,name)').order('created_at', { ascending: false }).limit(5),
  ])

  const activities: RecentActivity[] = []

  recentProducts.data?.forEach(p => activities.push({
    id: p.id, type: 'product_created',
    title: `Sản phẩm mới: ${p.code}`,
    subtitle: p.name,
    timestamp: p.created_at,
  }))

  recentRevisions.data?.forEach((r: any) => activities.push({
    id: r.id, type: 'revision_added',
    title: `Revision ${r.version} — ${r.products?.code || ''}`,
    subtitle: r.change_note,
    timestamp: r.created_at,
  }))

  recentFiles.data?.forEach((f: any) => activities.push({
    id: f.id, type: 'file_uploaded',
    title: `File upload: ${f.name}`,
    subtitle: f.products?.name || '',
    timestamp: f.created_at,
  }))

  return activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 10)
}

// ─── Global Search ────────────────────────────────────────────────────────────

export async function globalSearch(query: string): Promise<{
  products: Product[]
  materials: Material[]
}> {
  const [products, materials] = await Promise.all([
    supabase.from('products').select('*')
      .or(`code.ilike.%${query}%,name.ilike.%${query}%,customer.ilike.%${query}%`)
      .limit(10),
    supabase.from('materials').select('*')
      .or(`code.ilike.%${query}%,name.ilike.%${query}%`)
      .limit(10),
  ])
  return {
    products: products.data || [],
    materials: materials.data || [],
  }
}
