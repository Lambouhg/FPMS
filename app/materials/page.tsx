'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import {
  Layers, Plus, Search, Filter, Edit2, Trash2,
  ChevronDown, X, Save
} from 'lucide-react'
import { getMaterials, createMaterial, updateMaterial, deleteMaterial } from '@/lib/fpms-api'
import type { Material, MaterialCategory } from '@/lib/fpms-types'

const CAT_LABELS: Record<MaterialCategory, string> = {
  mdf: 'MDF', veneer: 'Veneer', iron: 'Sắt', foam: 'Foam',
  fabric: 'Vải', hardware: 'Phụ kiện', paint: 'Sơn', other: 'Khác'
}
const CAT_COLORS: Record<MaterialCategory, string> = {
  mdf: '#58a6ff', veneer: '#d29922', iron: '#8b949e', foam: '#3fb950',
  fabric: '#bc8cff', hardware: '#f85149', paint: '#39d353', other: '#484f58'
}
const CATS: Array<{ value: string; label: string }> = [
  { value: '', label: 'Tất cả' },
  ...Object.entries(CAT_LABELS).map(([v, l]) => ({ value: v, label: l }))
]

const emptyForm = { code: '', name: '', category: 'mdf' as MaterialCategory, spec: '', unit: 'tấm', supplier: '', note: '' }

export default function MaterialsPage() {
  const [materials, setMaterials] = useState<Material[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Material | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getMaterials({
        search: search || undefined,
        category: (category as MaterialCategory) || undefined
      })
      setMaterials(data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [search, category])

  useEffect(() => { load() }, [load])

  function openCreate() {
    setEditing(null)
    setForm(emptyForm)
    setShowModal(true)
  }

  function openEdit(m: Material) {
    setEditing(m)
    setForm({ code: m.code, name: m.name, category: m.category, spec: m.spec, unit: m.unit, supplier: m.supplier || '', note: m.note || '' })
    setShowModal(true)
  }

  async function handleSave() {
    if (!form.code || !form.name) return
    setSaving(true)
    try {
      if (editing) {
        await updateMaterial(editing.id, form)
      } else {
        await createMaterial(form)
      }
      setShowModal(false)
      load()
    } catch (e: any) { alert(e.message) }
    finally { setSaving(false) }
  }

  async function handleDelete(m: Material) {
    if (!confirm(`Xóa vật tư ${m.code}?`)) return
    await deleteMaterial(m.id)
    load()
  }

  // Group by category
  const grouped = materials.reduce<Record<string, Material[]>>((acc, m) => {
    ;(acc[m.category] = acc[m.category] || []).push(m)
    return acc
  }, {})

  return (
    <div className="p-6 max-w-6xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="section-header mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Thư viện vật tư</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>{materials.length} vật tư</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>
          <Plus size={15} /> Thêm vật tư
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <div className="relative flex-1 min-w-52">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input className="input-field pl-9" placeholder="Tìm mã, tên vật tư…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="relative">
          <Filter size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <select className="input-field pl-8 pr-8 appearance-none" style={{ width: 160 }}
            value={category} onChange={e => setCategory(e.target.value)}>
            {CATS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
          <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
        </div>
      </div>

      {/* Category pills */}
      <div className="flex flex-wrap gap-2 mb-6">
        {CATS.map(c => {
          const count = c.value ? (grouped[c.value] || []).length : materials.length
          const color = c.value ? CAT_COLORS[c.value as MaterialCategory] : 'var(--accent-blue)'
          return (
            <button key={c.value}
              onClick={() => setCategory(category === c.value ? '' : c.value)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200"
              style={{
                background: category === c.value ? `${color}25` : 'var(--bg-card)',
                color: category === c.value ? color : 'var(--text-muted)',
                border: `1px solid ${category === c.value ? color + '50' : 'var(--border)'}`,
              }}>
              {c.label}
              <span className="opacity-60">{count}</span>
            </button>
          )
        })}
      </div>

      {/* Loading */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="card p-4 animate-pulse-slow" style={{ height: 120 }} />
          ))}
        </div>
      )}

      {/* Material Cards */}
      {!loading && (
        category
          ? renderGroup(grouped[category] || [], category as MaterialCategory, openEdit, handleDelete)
          : Object.entries(grouped).map(([cat, items]) =>
            renderGroup(items, cat as MaterialCategory, openEdit, handleDelete)
          )
      )}

      {!loading && materials.length === 0 && (
        <div className="text-center py-20">
          <Layers size={48} className="mx-auto mb-4 opacity-30" />
          <p style={{ color: 'var(--text-muted)' }}>Thư viện vật tư trống</p>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="flex items-center gap-2">
                <Layers size={16} style={{ color: 'var(--accent-blue)' }} />
                <span className="font-semibold">{editing ? 'Chỉnh sửa vật tư' : 'Thêm vật tư mới'}</span>
              </div>
              <button onClick={() => setShowModal(false)} className="btn-secondary" style={{ padding: '4px 8px' }}>
                <X size={14} />
              </button>
            </div>
            <div className="modal-body space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Mã vật tư *</label>
                  <input className="input-field font-mono" placeholder="MDF-001"
                    value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Đơn vị</label>
                  <input className="input-field" placeholder="tấm, m², kg…"
                    value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Tên vật tư *</label>
                <input className="input-field" placeholder="MDF 18mm Greenply"
                  value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Danh mục</label>
                <select className="input-field" value={form.category}
                  onChange={e => setForm(f => ({ ...f, category: e.target.value as MaterialCategory }))}>
                  {Object.entries(CAT_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Quy cách</label>
                <input className="input-field" placeholder="18mm x 1220 x 2440mm"
                  value={form.spec} onChange={e => setForm(f => ({ ...f, spec: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Nhà cung cấp</label>
                <input className="input-field" placeholder="Tên công ty cung cấp"
                  value={form.supplier} onChange={e => setForm(f => ({ ...f, supplier: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
              <button className="btn-primary" onClick={handleSave} disabled={saving}>
                <Save size={14} />{saving ? 'Đang lưu…' : 'Lưu vật tư'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function renderGroup(
  items: Material[],
  cat: MaterialCategory,
  onEdit: (m: Material) => void,
  onDelete: (m: Material) => void
) {
  const color = CAT_COLORS[cat]
  return (
    <div key={cat} className="mb-8">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
        <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          {CAT_LABELS[cat]}
        </span>
        <span className="badge badge-gray" style={{ fontSize: 11 }}>{items.length}</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {items.map(m => (
          <div key={m.id} className="card p-4 group relative">
            <div className="flex items-start justify-between mb-2">
              <div className="font-mono text-xs font-bold" style={{ color }}>{m.code}</div>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => onEdit(m)} className="btn-secondary" style={{ padding: '3px 7px' }}>
                  <Edit2 size={11} />
                </button>
                <button onClick={() => onDelete(m)} className="btn-danger" style={{ padding: '3px 7px' }}>
                  <Trash2 size={11} />
                </button>
              </div>
            </div>
            <div className="text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>{m.name}</div>
            {m.spec && <div className="text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>{m.spec}</div>}
            <div className="flex items-center justify-between mt-2">
              <span className="badge" style={{ fontSize: 11, background: `${color}18`, color, border: `1px solid ${color}40` }}>
                {m.unit}
              </span>
              {m.supplier && <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{m.supplier}</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
