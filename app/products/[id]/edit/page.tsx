'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Save, Package } from 'lucide-react'
import { getProduct, updateProduct } from '@/lib/fpms-api'
import type { Product, ProductCategory, ProductStatus } from '@/lib/fpms-types'

const CATEGORIES: { value: ProductCategory; label: string }[] = [
  { value: 'chair', label: 'Ghế' }, { value: 'table', label: 'Bàn' },
  { value: 'sofa', label: 'Sofa' }, { value: 'cabinet', label: 'Tủ' },
  { value: 'bed', label: 'Giường' }, { value: 'other', label: 'Khác' },
]
const STATUSES: { value: ProductStatus; label: string }[] = [
  { value: 'draft', label: 'Nháp' }, { value: 'active', label: 'Hoạt động' },
  { value: 'prototype', label: 'Mẫu thử' }, { value: 'discontinued', label: 'Ngừng SX' },
]

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    code: '', name: '', category: 'chair' as ProductCategory,
    customer: '', status: 'draft' as ProductStatus, description: '', current_revision: '',
  })

  useEffect(() => {
    getProduct(id).then(p => {
      if (p) setForm({ code: p.code, name: p.name, category: p.category, customer: p.customer, status: p.status, description: p.description || '', current_revision: p.current_revision })
      setLoading(false)
    })
  }, [id])

  function set(field: string, value: string) { setForm(f => ({ ...f, [field]: value })) }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.code.trim() || !form.name.trim()) { setError('Vui lòng nhập mã và tên sản phẩm.'); return }
    setSaving(true); setError('')
    try {
      await updateProduct(id, form)
      router.push(`/products/${id}`)
    } catch (err: any) { setError(err?.message || 'Có lỗi xảy ra.') }
    finally { setSaving(false) }
  }

  if (loading) return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="card p-6 animate-pulse-slow" style={{ height: 400 }} />
    </div>
  )

  return (
    <div className="p-6 max-w-2xl mx-auto animate-fade-in">
      <Link href={`/products/${id}`} className="flex items-center gap-2 text-sm mb-6 hover:opacity-70"
        style={{ color: 'var(--text-secondary)' }}>
        <ArrowLeft size={15} /> Quay lại sản phẩm
      </Link>

      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(88,166,255,0.12)' }}>
          <Package size={18} style={{ color: 'var(--accent-blue)' }} />
        </div>
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Chỉnh sửa sản phẩm</h1>
          <p className="text-sm font-mono" style={{ color: 'var(--accent-blue)' }}>{form.code}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="card p-6 space-y-5">
          <h2 className="font-semibold text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Thông tin cơ bản</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Mã sản phẩm *</label>
              <input className="input-field font-mono" value={form.code}
                onChange={e => set('code', e.target.value.toUpperCase())} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Revision hiện tại</label>
              <input className="input-field font-mono" value={form.current_revision}
                onChange={e => set('current_revision', e.target.value)} />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Tên sản phẩm *</label>
            <input className="input-field" value={form.name} onChange={e => set('name', e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Loại sản phẩm</label>
              <select className="input-field" value={form.category} onChange={e => set('category', e.target.value)}>
                {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Trạng thái</label>
              <select className="input-field" value={form.status} onChange={e => set('status', e.target.value)}>
                {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Khách hàng</label>
            <input className="input-field" value={form.customer} onChange={e => set('customer', e.target.value)} />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Mô tả</label>
            <textarea className="input-field" rows={3} value={form.description}
              onChange={e => set('description', e.target.value)} />
          </div>
        </div>

        {error && (
          <div className="px-4 py-3 rounded-lg text-sm"
            style={{ background: 'rgba(248,81,73,0.1)', border: '1px solid rgba(248,81,73,0.3)', color: 'var(--accent-red)' }}>
            {error}
          </div>
        )}

        <div className="flex gap-3 justify-end">
          <Link href={`/products/${id}`} className="btn-secondary">Hủy</Link>
          <button type="submit" className="btn-primary" disabled={saving}>
            <Save size={14} />{saving ? 'Đang lưu…' : 'Lưu thay đổi'}
          </button>
        </div>
      </form>
    </div>
  )
}
