'use client'

import { useState, useCallback } from 'react'
import Link from 'next/link'
import { Search, Package, Layers, ArrowRight, FileText } from 'lucide-react'
import { globalSearch } from '@/lib/fpms-api'
import type { Product, Material } from '@/lib/fpms-types'

const STATUS_BADGE: Record<string, string> = {
  active: 'badge-green', draft: 'badge-gray', discontinued: 'badge-red', prototype: 'badge-orange'
}
const STATUS_LABELS: Record<string, string> = {
  active: 'Hoạt động', draft: 'Nháp', discontinued: 'Ngừng SX', prototype: 'Mẫu'
}
const CAT_COLORS: Record<string, string> = {
  mdf: '#58a6ff', veneer: '#d29922', iron: '#8b949e', foam: '#3fb950',
  fabric: '#bc8cff', hardware: '#f85149', paint: '#39d353', other: '#484f58'
}
const CAT_LABELS: Record<string, string> = {
  mdf: 'MDF', veneer: 'Veneer', iron: 'Sắt', foam: 'Foam',
  fabric: 'Vải', hardware: 'Phụ kiện', paint: 'Sơn', other: 'Khác'
}

export default function SearchPage() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<{ products: Product[]; materials: Material[] } | null>(null)
  const [loading, setLoading] = useState(false)
  const timerRef = { current: 0 as any }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value
    setQuery(v)
    clearTimeout(timerRef.current)
    if (!v.trim() || v.length < 2) { setResults(null); return }
    timerRef.current = setTimeout(async () => {
      setLoading(true)
      try { setResults(await globalSearch(v)) }
      catch (e) { console.error(e) }
      finally { setLoading(false) }
    }, 350)
  }

  const totalResults = (results?.products.length || 0) + (results?.materials.length || 0)

  return (
    <div className="p-6 max-w-4xl mx-auto animate-fade-in">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold gradient-text mb-2">Tìm kiếm toàn hệ thống</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Tìm sản phẩm, vật tư, khách hàng, revision…</p>
      </div>

      <div className="relative mb-8">
        <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
        <input id="global-search" className="input-field pl-12 pr-4"
          style={{ fontSize: 16, padding: '14px 14px 14px 48px', borderRadius: 12 }}
          placeholder="Nhập mã SP, tên sản phẩm, mã vật tư, khách hàng…"
          value={query} onChange={handleChange} autoFocus />
        {loading && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2">
            <div className="w-4 h-4 rounded-full border-2 animate-spin"
              style={{ borderColor: 'var(--accent-blue)', borderTopColor: 'transparent' }} />
          </div>
        )}
      </div>

      {!query && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { icon: Package, label: 'Mã sản phẩm', example: 'CH-001, TB-002…', color: 'var(--accent-blue)' },
            { icon: Layers, label: 'Mã vật tư', example: 'MDF-001, VN-002…', color: 'var(--accent-green)' },
            { icon: FileText, label: 'Khách hàng', example: 'ACME Corp, City Hospital…', color: 'var(--accent-purple)' },
          ].map(({ icon: Icon, label, example, color }) => (
            <div key={label} className="card p-4 text-center">
              <div className="w-10 h-10 rounded-xl mx-auto mb-3 flex items-center justify-center" style={{ background: `${color}18` }}>
                <Icon size={18} style={{ color }} />
              </div>
              <div className="text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>{label}</div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{example}</div>
            </div>
          ))}
        </div>
      )}

      {results && query && (
        <div className="animate-slide-up">
          <div className="text-sm mb-5" style={{ color: 'var(--text-muted)' }}>
            {totalResults === 0 ? `Không tìm thấy kết quả cho "${query}"` : `${totalResults} kết quả cho "${query}"`}
          </div>

          {results.products.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <Package size={15} style={{ color: 'var(--accent-blue)' }} />
                <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Sản phẩm</span>
                <span className="badge badge-blue" style={{ fontSize: 11 }}>{results.products.length}</span>
              </div>
              <div className="space-y-2">
                {results.products.map(p => (
                  <Link key={p.id} href={`/products/${p.id}`} className="card px-5 py-4 flex items-center gap-4 group glass-hover">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(88,166,255,0.1)' }}>
                      <Package size={16} style={{ color: 'var(--accent-blue)' }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-mono text-sm font-bold" style={{ color: 'var(--accent-blue)' }}>{p.code}</span>
                        <span className={`badge ${STATUS_BADGE[p.status]}`} style={{ fontSize: 10 }}>{STATUS_LABELS[p.status]}</span>
                        <span className="badge badge-purple" style={{ fontSize: 10 }}>Rev {p.current_revision}</span>
                      </div>
                      <div className="text-sm truncate" style={{ color: 'var(--text-primary)' }}>{p.name}</div>
                      {p.customer && <div className="text-xs" style={{ color: 'var(--text-muted)' }}>KH: {p.customer}</div>}
                    </div>
                    <ArrowRight size={15} style={{ color: 'var(--text-muted)' }} />
                  </Link>
                ))}
              </div>
            </div>
          )}

          {results.materials.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Layers size={15} style={{ color: 'var(--accent-green)' }} />
                <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Vật tư</span>
                <span className="badge badge-green" style={{ fontSize: 11 }}>{results.materials.length}</span>
              </div>
              <div className="space-y-2">
                {results.materials.map(m => {
                  const color = CAT_COLORS[m.category] || '#8b949e'
                  return (
                    <div key={m.id} className="card px-5 py-4 flex items-center gap-4">
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${color}18` }}>
                        <Layers size={16} style={{ color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="font-mono text-sm font-bold" style={{ color }}>{m.code}</span>
                          <span className="badge" style={{ fontSize: 10, background: `${color}18`, color, border: `1px solid ${color}40` }}>
                            {CAT_LABELS[m.category]}
                          </span>
                        </div>
                        <div className="text-sm" style={{ color: 'var(--text-primary)' }}>{m.name}</div>
                        {m.spec && <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{m.spec} · {m.unit}</div>}
                      </div>
                      {m.supplier && <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{m.supplier}</span>}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {totalResults === 0 && (
            <div className="text-center py-16 card">
              <Search size={40} className="mx-auto mb-3 opacity-30" />
              <p className="font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Không tìm thấy kết quả</p>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Thử từ khóa khác hoặc kiểm tra lại mã sản phẩm</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
