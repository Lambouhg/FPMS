'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Save, Package, ImagePlus, X } from 'lucide-react'
import { createProduct, uploadProductThumbnail } from '@/lib/fpms-api'
import type { ProductCategory, ProductStatus } from '@/lib/fpms-types'

const CATEGORIES: { value: ProductCategory; label: string }[] = [
  { value: 'chair', label: 'Ghế' },
  { value: 'table', label: 'Bàn' },
  { value: 'sofa', label: 'Sofa' },
  { value: 'cabinet', label: 'Tủ' },
  { value: 'bed', label: 'Giường' },
  { value: 'other', label: 'Khác' },
]

const STATUSES: { value: ProductStatus; label: string }[] = [
  { value: 'draft', label: 'Nháp' },
  { value: 'active', label: 'Hoạt động' },
  { value: 'prototype', label: 'Mẫu thử' },
  { value: 'discontinued', label: 'Ngừng SX' },
]

export default function NewProductPage() {
  const router = useRouter()
  const imgInputRef = useRef<HTMLInputElement>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [imgFile, setImgFile] = useState<File | null>(null)
  const [imgPreview, setImgPreview] = useState<string | null>(null)

  const [form, setForm] = useState({
    code: '',
    name: '',
    category: 'chair' as ProductCategory,
    customer: '',
    status: 'draft' as ProductStatus,
    description: '',
    current_revision: 'R1',
  })

  function set(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }))
  }

  function handleImgChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImgFile(file)
    const url = URL.createObjectURL(file)
    setImgPreview(url)
    e.target.value = ''
  }

  function removeImg() {
    setImgFile(null)
    if (imgPreview) URL.revokeObjectURL(imgPreview)
    setImgPreview(null)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.code.trim() || !form.name.trim()) {
      setError('Vui lòng nhập mã và tên sản phẩm.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const prod = await createProduct({ ...form, thumbnail_url: undefined })
      // Upload thumbnail after product is created (need product ID)
      if (imgFile) {
        try {
          await uploadProductThumbnail(prod.id, imgFile)
        } catch {
          // Non-blocking — product created, thumbnail upload failed
          console.warn('Thumbnail upload failed')
        }
      }
      router.push(`/products/${prod.id}`)
    } catch (err: any) {
      setError(err?.message || 'Có lỗi xảy ra. Vui lòng thử lại.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="p-6 max-w-2xl mx-auto animate-fade-in">
      {/* Back */}
      <Link href="/products" className="flex items-center gap-2 text-sm mb-6 transition-colors hover:opacity-80"
        style={{ color: 'var(--text-secondary)' }}>
        <ArrowLeft size={15} /> Quay lại danh sách
      </Link>

      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: 'rgba(88,166,255,0.12)' }}>
          <Package size={18} style={{ color: 'var(--accent-blue)' }} />
        </div>
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Tạo sản phẩm mới</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Điền thông tin cơ bản của sản phẩm</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* ── Ảnh sản phẩm ── */}
        <div className="card p-6">
          <h2 className="font-semibold text-xs uppercase tracking-wider mb-4" style={{ color: 'var(--text-muted)' }}>
            Ảnh sản phẩm
          </h2>
          <input ref={imgInputRef} type="file" className="hidden"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleImgChange} />

          {imgPreview ? (
            <div className="relative inline-block">
              <img
                src={imgPreview}
                alt="Preview"
                className="rounded-xl object-cover"
                style={{ width: 200, height: 160, border: '2px solid rgba(88,166,255,0.3)' }}
              />
              <button
                type="button"
                onClick={removeImg}
                className="absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center"
                style={{ background: 'var(--accent-red)', color: '#fff', border: '2px solid var(--bg-card)' }}
              >
                <X size={12} />
              </button>
              <button
                type="button"
                onClick={() => imgInputRef.current?.click()}
                className="mt-2 block text-xs transition-colors"
                style={{ color: 'var(--accent-blue)' }}
              >
                Đổi ảnh
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => imgInputRef.current?.click()}
              className="flex flex-col items-center justify-center gap-2 w-full rounded-xl transition-all duration-200"
              style={{
                height: 140,
                border: '2px dashed var(--border)',
                color: 'var(--text-muted)',
                background: 'var(--bg-primary)',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.borderColor = 'rgba(88,166,255,0.5)'
                ;(e.currentTarget as HTMLElement).style.color = 'var(--accent-blue)'
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'
                ;(e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'
              }}
            >
              <ImagePlus size={28} />
              <span className="text-sm font-medium">Click để chọn ảnh</span>
              <span className="text-xs">JPG, PNG, WebP · Tối đa 5MB</span>
            </button>
          )}
        </div>

        {/* ── Thông tin cơ bản ── */}
        <div className="card p-6 space-y-5">
          <h2 className="font-semibold text-sm uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Thông tin cơ bản
          </h2>

          {/* Code + Revision */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>
                Mã sản phẩm <span style={{ color: 'var(--accent-red)' }}>*</span>
              </label>
              <input id="product-code" className="input-field font-mono"
                placeholder="VD: CH-001" value={form.code}
                onChange={e => set('code', e.target.value.toUpperCase())} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>
                Revision đầu
              </label>
              <input id="product-revision" className="input-field font-mono"
                placeholder="R1" value={form.current_revision}
                onChange={e => set('current_revision', e.target.value)} />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>
              Tên sản phẩm <span style={{ color: 'var(--accent-red)' }}>*</span>
            </label>
            <input id="product-name" className="input-field"
              placeholder="VD: Ghế Giám Đốc Model DA01" value={form.name}
              onChange={e => set('name', e.target.value)} />
          </div>

          {/* Category + Status */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Loại sản phẩm</label>
              <select id="product-category" className="input-field" value={form.category}
                onChange={e => set('category', e.target.value)}>
                {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Trạng thái</label>
              <select id="product-status" className="input-field" value={form.status}
                onChange={e => set('status', e.target.value)}>
                {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Khách hàng</label>
            <input id="product-customer" className="input-field"
              placeholder="Tên khách hàng / công ty" value={form.customer}
              onChange={e => set('customer', e.target.value)} />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Mô tả</label>
            <textarea id="product-description" className="input-field" rows={3}
              placeholder="Mô tả ngắn về sản phẩm, vật liệu chính, đặc điểm…"
              value={form.description}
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
          <Link href="/products" className="btn-secondary">Hủy</Link>
          <button type="submit" className="btn-primary" disabled={saving}>
            <Save size={14} />
            {saving ? 'Đang lưu…' : 'Tạo sản phẩm'}
          </button>
        </div>
      </form>
    </div>
  )
}
