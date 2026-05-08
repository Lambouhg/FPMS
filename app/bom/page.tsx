'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { ListOrdered, Search, Package, ChevronDown, ExternalLink, Filter } from 'lucide-react'
import { getProducts, getBomItems } from '@/lib/fpms-api'
import type { Product, BomItem } from '@/lib/fpms-types'

interface ProductWithBom extends Product {
  bom: BomItem[]
}

export default function BomPage() {
  const [data, setData] = useState<ProductWithBom[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const products = await getProducts({ search: search || undefined })
      const withBom = await Promise.all(
        products.map(async p => ({ ...p, bom: await getBomItems(p.id) }))
      )
      setData(withBom)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [search])

  useEffect(() => { load() }, [load])

  function toggle(id: string) {
    setExpanded(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const totalBomLines = data.reduce((acc, p) => acc + p.bom.length, 0)

  return (
    <div className="p-6 max-w-6xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="section-header mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Quản lý BOM</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {data.length} sản phẩm · {totalBomLines} dòng vật tư
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-6 max-w-md">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
        <input className="input-field pl-9" placeholder="Tìm sản phẩm theo mã, tên, khách hàng…"
          value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* Quick expand/collapse */}
      {data.length > 0 && (
        <div className="flex gap-2 mb-4">
          <button className="btn-secondary" style={{ fontSize: 12, padding: '5px 12px' }}
            onClick={() => setExpanded(new Set(data.map(p => p.id)))}>
            Mở tất cả
          </button>
          <button className="btn-secondary" style={{ fontSize: 12, padding: '5px 12px' }}
            onClick={() => setExpanded(new Set())}>
            Đóng tất cả
          </button>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card p-5 animate-pulse-slow" style={{ height: 72 }} />
          ))}
        </div>
      )}

      {/* BOM Accordion */}
      {!loading && data.length === 0 && (
        <div className="text-center py-20">
          <ListOrdered size={48} className="mx-auto mb-4 opacity-30" />
          <p style={{ color: 'var(--text-muted)' }}>Không có sản phẩm nào</p>
        </div>
      )}

      {!loading && (
        <div className="space-y-3">
          {data.map(p => {
            const open = expanded.has(p.id)
            return (
              <div key={p.id} className="card overflow-hidden">
                {/* Product row */}
                <button
                  onClick={() => toggle(p.id)}
                  className="w-full flex items-center gap-4 p-4 text-left transition-colors hover:bg-white/5"
                >
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: 'rgba(88,166,255,0.1)' }}>
                    <Package size={16} style={{ color: 'var(--accent-blue)' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-mono text-sm font-bold" style={{ color: 'var(--accent-blue)' }}>{p.code}</span>
                      <span className="badge badge-purple" style={{ fontSize: 10 }}>{p.current_revision}</span>
                      {p.customer && <span className="badge badge-gray" style={{ fontSize: 10 }}>{p.customer}</span>}
                    </div>
                    <div className="text-sm truncate" style={{ color: 'var(--text-primary)' }}>{p.name}</div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="badge badge-blue" style={{ fontSize: 11 }}>{p.bom.length} vật tư</span>
                    <ChevronDown size={16}
                      style={{ color: 'var(--text-muted)', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                  </div>
                </button>

                {/* BOM Table */}
                {open && (
                  <div style={{ borderTop: '1px solid var(--border)' }}>
                    {p.bom.length === 0 ? (
                      <div className="px-5 py-6 text-sm text-center" style={{ color: 'var(--text-muted)' }}>
                        Chưa có vật tư nào.{' '}
                        <Link href={`/products/${p.id}?tab=bom`} className="underline" style={{ color: 'var(--accent-blue)' }}>
                          Thêm vật tư
                        </Link>
                      </div>
                    ) : (
                      <>
                        <table className="w-full">
                          <thead>
                            <tr style={{ background: 'var(--bg-primary)' }}>
                              {['#', 'Mã VT', 'Tên vật tư', 'Quy cách', 'SL', 'ĐVT', 'Ghi chú'].map(h => (
                                <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold"
                                  style={{ color: 'var(--text-muted)' }}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {p.bom.map(b => (
                              <tr key={b.id} className="table-row">
                                <td className="px-4 py-2.5 text-xs" style={{ color: 'var(--text-muted)' }}>{b.item_no}</td>
                                <td className="px-4 py-2.5 font-mono text-xs font-bold" style={{ color: 'var(--accent-blue)' }}>{b.material_code}</td>
                                <td className="px-4 py-2.5 text-sm" style={{ color: 'var(--text-primary)' }}>{b.material_name}</td>
                                <td className="px-4 py-2.5 text-xs" style={{ color: 'var(--text-secondary)' }}>{b.spec || '—'}</td>
                                <td className="px-4 py-2.5 text-sm font-bold" style={{ color: 'var(--accent-green)' }}>{b.quantity}</td>
                                <td className="px-4 py-2.5 text-xs" style={{ color: 'var(--text-muted)' }}>{b.unit}</td>
                                <td className="px-4 py-2.5 text-xs" style={{ color: 'var(--text-muted)' }}>{b.note || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        <div className="px-4 py-3 flex justify-end" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                          <Link href={`/products/${p.id}`} className="btn-secondary" style={{ fontSize: 12, padding: '5px 12px' }}>
                            <ExternalLink size={12} /> Mở sản phẩm
                          </Link>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
