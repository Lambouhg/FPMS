'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import {
  Plus, Search, Filter, Package, Grid, List,
  MoreVertical, Edit2, Trash2, ExternalLink, ChevronDown, Image, Building2
} from 'lucide-react'
import { getProducts, deleteProduct, getUniqueCustomers } from '@/lib/fpms-api'
import type { Product, ProductStatus, ProductCategory } from '@/lib/fpms-types'

const STATUS_LABELS: Record<ProductStatus, string> = {
  active: 'Hoạt động', draft: 'Nháp', discontinued: 'Ngừng SX', prototype: 'Mẫu'
}
const STATUS_BADGE: Record<ProductStatus, string> = {
  active: 'badge-green', draft: 'badge-gray', discontinued: 'badge-red', prototype: 'badge-orange'
}
const CATEGORY_LABELS: Record<ProductCategory, string> = {
  chair: 'Ghế', table: 'Bàn', sofa: 'Sofa', cabinet: 'Tủ', bed: 'Giường', other: 'Khác'
}

const CATEGORIES: Array<{ value: string; label: string }> = [
  { value: '', label: 'Tất cả loại' },
  ...Object.entries(CATEGORY_LABELS).map(([v, l]) => ({ value: v, label: l }))
]
const STATUSES: Array<{ value: string; label: string }> = [
  { value: '', label: 'Tất cả trạng thái' },
  ...Object.entries(STATUS_LABELS).map(([v, l]) => ({ value: v, label: l }))
]

/** Thumbnail nhỏ trong card, fallback về icon Package */
function ProductThumb({ url, size = 40 }: { url?: string | null; size?: number }) {
  const [err, setErr] = useState(false)
  if (url && !err) {
    return (
      <img
        src={url}
        alt=""
        onError={() => setErr(true)}
        className="rounded-xl object-cover flex-shrink-0"
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <div
      className="rounded-xl flex items-center justify-center flex-shrink-0"
      style={{ width: size, height: size, background: 'rgba(88,166,255,0.1)' }}
    >
      <Package size={size * 0.45} style={{ color: 'var(--accent-blue)' }} />
    </div>
  )
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [category, setCategory] = useState('')
  const [customer, setCustomer] = useState('')
  const [customerList, setCustomerList] = useState<string[]>([])
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [menuOpen, setMenuOpen] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getProducts({
        search: search || undefined,
        status: (status as ProductStatus) || undefined,
        category: (category as ProductCategory) || undefined,
        customer: customer || undefined,
      })
      setProducts(data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [search, status, category, customer])

  useEffect(() => {
    load()
    getUniqueCustomers().then(setCustomerList).catch(console.error)
  }, [load])

  async function handleDelete(id: string, code: string) {
    if (!confirm(`Xóa sản phẩm ${code}? Thao tác không thể hoàn tác.`)) return
    await deleteProduct(id)
    load()
    setMenuOpen(null)
  }

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="section-header mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Quản lý sản phẩm
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {products.length} sản phẩm
          </p>
        </div>
        <Link href="/products/new" className="btn-primary">
          <Plus size={15} /> Tạo sản phẩm
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-52">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input
            id="product-search"
            className="input-field pl-9"
            placeholder="Tìm mã SP, tên, khách hàng…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div className="relative">
          <Filter size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <select id="category-filter" className="input-field pl-8 pr-8 appearance-none" style={{ width: 140 }}
            value={category} onChange={e => setCategory(e.target.value)}>
            {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
          <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
        </div>

        <div className="relative">
          <Building2 size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <select id="customer-filter" className="input-field pl-8 pr-8 appearance-none" style={{ width: 160 }}
            value={customer} onChange={e => setCustomer(e.target.value)}>
            <option value="">Tất cả khách hàng</option>
            {customerList.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
        </div>

        <div className="relative">
          <select id="status-filter" className="input-field pr-8 appearance-none" style={{ width: 160 }}
            value={status} onChange={e => setStatus(e.target.value)}>
            {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
        </div>

        {/* View Toggle */}
        <div className="flex gap-1 p-1 rounded-lg" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          {(['grid', 'list'] as const).map(v => (
            <button key={v} onClick={() => setView(v)}
              className="p-2 rounded-md transition-all duration-200"
              style={{ background: view === v ? 'var(--bg-card-hover)' : 'transparent', color: view === v ? 'var(--accent-blue)' : 'var(--text-muted)' }}>
              {v === 'grid' ? <Grid size={15} /> : <List size={15} />}
            </button>
          ))}
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className={view === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-3'}>
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card p-5 animate-pulse-slow" style={{ height: 180 }} />
          ))}
        </div>
      )}

      {/* Empty */}
      {!loading && products.length === 0 && (
        <div className="text-center py-20">
          <Package size={48} className="mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium" style={{ color: 'var(--text-secondary)' }}>Không tìm thấy sản phẩm</p>
          <p className="text-sm mt-1 mb-6" style={{ color: 'var(--text-muted)' }}>
            {search ? 'Thử từ khóa khác' : 'Bắt đầu bằng cách tạo sản phẩm đầu tiên'}
          </p>
          <Link href="/products/new" className="btn-primary">
            <Plus size={14} /> Tạo sản phẩm
          </Link>
        </div>
      )}

      {/* Grid View */}
      {!loading && products.length > 0 && view === 'grid' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map(p => (
            <div key={p.id} className="card relative group animate-slide-up overflow-hidden">
              {/* Thumbnail banner */}
              {p.thumbnail_url ? (
                <div className="relative w-full overflow-hidden" style={{ height: 160 }}>
                  <img
                    src={p.thumbnail_url}
                    alt={p.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none' }}
                  />
                  <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, transparent 50%, rgba(15,17,23,0.85))' }} />
                  {/* badges overlaid on image */}
                  <div className="absolute bottom-2 left-3 flex flex-wrap gap-1">
                    <span className={`badge ${STATUS_BADGE[p.status]}`} style={{ fontSize: 10, padding: '2px 8px' }}>{STATUS_LABELS[p.status]}</span>
                    <span className="badge badge-purple" style={{ fontSize: 10, padding: '2px 8px' }}>Rev {p.current_revision}</span>
                  </div>
                </div>
              ) : (
                <div className="w-full flex items-center justify-center" style={{ height: 100, background: 'rgba(88,166,255,0.05)' }}>
                  <Package size={36} style={{ color: 'rgba(88,166,255,0.25)' }} />
                </div>
              )}

              {/* Actions menu */}
              <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                <button onClick={() => setMenuOpen(menuOpen === p.id ? null : p.id)}
                  className="p-1.5 rounded-lg" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                  <MoreVertical size={13} style={{ color: 'var(--text-muted)' }} />
                </button>
                {menuOpen === p.id && (
                  <div className="absolute right-0 top-8 rounded-lg overflow-hidden z-20 min-w-36"
                    style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
                    <Link href={`/products/${p.id}`}
                      className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-white/5 transition-colors"
                      style={{ color: 'var(--text-primary)' }}
                      onClick={() => setMenuOpen(null)}>
                      <ExternalLink size={13} /> Xem chi tiết
                    </Link>
                    <Link href={`/products/${p.id}/edit`}
                      className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-white/5 transition-colors"
                      style={{ color: 'var(--text-primary)' }}
                      onClick={() => setMenuOpen(null)}>
                      <Edit2 size={13} /> Chỉnh sửa
                    </Link>
                    <button onClick={() => handleDelete(p.id, p.code)}
                      className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-white/5 w-full text-left transition-colors"
                      style={{ color: 'var(--accent-red)' }}>
                      <Trash2 size={13} /> Xóa
                    </button>
                  </div>
                )}
              </div>

              {/* Card body */}
              <div className="p-4">
                <div className="flex items-start gap-3 mb-2">
                  {!p.thumbnail_url && <ProductThumb url={null} size={36} />}
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-sm font-bold" style={{ color: 'var(--accent-blue)' }}>{p.code}</div>
                    <div className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>{p.name}</div>
                  </div>
                </div>

                {!p.thumbnail_url && (
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    <span className={`badge ${STATUS_BADGE[p.status]}`}>{STATUS_LABELS[p.status]}</span>
                    <span className="badge badge-blue">{CATEGORY_LABELS[p.category]}</span>
                    <span className="badge badge-purple">Rev {p.current_revision}</span>
                  </div>
                )}

                {p.thumbnail_url && (
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    <span className="badge badge-blue" style={{ fontSize: 10, padding: '2px 8px' }}>{CATEGORY_LABELS[p.category]}</span>
                  </div>
                )}

                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>KH: </span>{p.customer || '—'}
                </div>

                <Link href={`/products/${p.id}`}
                  className="mt-3 flex items-center gap-1 text-xs font-medium transition-colors"
                  style={{ color: 'var(--accent-blue)' }}>
                  Xem chi tiết <ExternalLink size={11} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* List View */}
      {!loading && products.length > 0 && view === 'list' && (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['', 'Mã SP', 'Tên sản phẩm', 'Loại', 'Khách hàng', 'Revision', 'Trạng thái', ''].map((h, i) => (
                  <th key={i} className="px-4 py-3 text-left text-xs font-semibold"
                    style={{ color: 'var(--text-muted)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id} className="table-row">
                  <td className="px-3 py-2.5">
                    <ProductThumb url={p.thumbnail_url} size={36} />
                  </td>
                  <td className="px-4 py-3 font-mono text-sm font-bold" style={{ color: 'var(--accent-blue)' }}>{p.code}</td>
                  <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-primary)' }}>{p.name}</td>
                  <td className="px-4 py-3"><span className="badge badge-blue text-xs">{CATEGORY_LABELS[p.category]}</span></td>
                  <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>{p.customer}</td>
                  <td className="px-4 py-3"><span className="badge badge-purple text-xs">{p.current_revision}</span></td>
                  <td className="px-4 py-3"><span className={`badge ${STATUS_BADGE[p.status]} text-xs`}>{STATUS_LABELS[p.status]}</span></td>
                  <td className="px-4 py-3">
                    <Link href={`/products/${p.id}`} className="btn-secondary" style={{ padding: '5px 10px', fontSize: 12 }}>
                      Chi tiết
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* click outside to close menu */}
      {menuOpen && <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(null)} />}
    </div>
  )
}
