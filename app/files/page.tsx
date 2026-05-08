'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { FileText, Upload, Search, Download, Eye, Trash2, Filter, ChevronDown } from 'lucide-react'
import { getProducts, getProductFiles, uploadProductFile, deleteProductFile } from '@/lib/fpms-api'
import type { Product, ProductFile } from '@/lib/fpms-types'

const FILE_TYPE_COLOR: Record<string, string> = {
  dwg: '#58a6ff', pdf: '#f85149', jpg: '#3fb950', png: '#3fb950', xlsx: '#3fb950', other: '#8b949e'
}
const FILE_TYPES = ['', 'dwg', 'pdf', 'jpg', 'png', 'xlsx']

function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
function fmtDate(s: string) {
  return new Date(s).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

interface FileWithProduct extends ProductFile {
  productCode: string
  productName: string
}

export default function FilesPage() {
  const [allFiles, setAllFiles] = useState<FileWithProduct[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [selectedProduct, setSelectedProduct] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const prods = await getProducts()
      setProducts(prods)
      const fileArrays = await Promise.all(
        prods.map(p => getProductFiles(p.id).then(files =>
          files.map(f => ({ ...f, productCode: p.code, productName: p.name }))
        ))
      )
      setAllFiles(fileArrays.flat())
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = allFiles.filter(f => {
    const q = search.toLowerCase()
    const matchSearch = !q || f.name.toLowerCase().includes(q) || f.productCode.toLowerCase().includes(q) || f.productName.toLowerCase().includes(q)
    const matchType = !typeFilter || f.file_type === typeFilter
    const matchProd = !selectedProduct || f.product_id === selectedProduct
    return matchSearch && matchType && matchProd
  })

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !selectedProduct) {
      alert('Vui lòng chọn sản phẩm trước khi upload.')
      e.target.value = ''
      return
    }
    setUploading(true)
    try {
      await uploadProductFile(selectedProduct, file)
      await load()
    } catch (err: any) { alert('Upload lỗi: ' + err.message) }
    finally { setUploading(false); e.target.value = '' }
  }

  async function handleDelete(id: string) {
    if (!confirm('Xóa file này?')) return
    await deleteProductFile(id)
    setAllFiles(f => f.filter(x => x.id !== id))
  }

  return (
    <div className="p-6 max-w-6xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="section-header mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>File kỹ thuật</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {allFiles.length} file · DWG, PDF, hình ảnh, Excel
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select className="input-field" style={{ width: 200 }}
            value={selectedProduct} onChange={e => setSelectedProduct(e.target.value)}>
            <option value="">— Chọn sản phẩm —</option>
            {products.map(p => (
              <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
            ))}
          </select>
          <input ref={fileInputRef} type="file" className="hidden"
            accept=".dwg,.pdf,.jpg,.jpeg,.png,.xlsx" onChange={handleUpload} />
          <button className="btn-primary" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
            <Upload size={14} />{uploading ? 'Đang upload…' : 'Upload'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-52">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input className="input-field pl-9" placeholder="Tìm tên file, mã sản phẩm…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="relative">
          <Filter size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <select className="input-field pl-8 pr-8 appearance-none" style={{ width: 140 }}
            value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            {FILE_TYPES.map(t => (
              <option key={t} value={t}>{t ? t.toUpperCase() : 'Tất cả loại'}</option>
            ))}
          </select>
          <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
        </div>
      </div>

      {/* File type pills */}
      <div className="flex gap-2 mb-5 flex-wrap">
        {FILE_TYPES.map(t => {
          const count = t ? allFiles.filter(f => f.file_type === t).length : allFiles.length
          const color = t ? FILE_TYPE_COLOR[t] : 'var(--accent-blue)'
          return (
            <button key={t}
              onClick={() => setTypeFilter(typeFilter === t ? '' : t)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200"
              style={{
                background: typeFilter === t ? `${color}25` : 'var(--bg-card)',
                color: typeFilter === t ? color : 'var(--text-muted)',
                border: `1px solid ${typeFilter === t ? color + '50' : 'var(--border)'}`,
              }}>
              {t ? t.toUpperCase() : 'Tất cả'}
              <span className="opacity-60">{count}</span>
            </button>
          )
        })}
      </div>

      {/* Loading */}
      {loading && (
        <div className="space-y-2">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card p-4 animate-pulse-slow" style={{ height: 68 }} />
          ))}
        </div>
      )}

      {/* Files list */}
      {!loading && filtered.length === 0 && (
        <div className="text-center py-20">
          <FileText size={48} className="mx-auto mb-4 opacity-30" />
          <p style={{ color: 'var(--text-muted)' }}>Không có file nào</p>
          {!selectedProduct && (
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Chọn sản phẩm để upload file mới</p>
          )}
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Loại', 'Tên file', 'Sản phẩm', 'Kích thước', 'Ngày upload', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(f => {
                const color = FILE_TYPE_COLOR[f.file_type] || '#8b949e'
                return (
                  <tr key={f.id} className="table-row">
                    <td className="px-4 py-3">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-bold"
                        style={{ background: `${color}20`, color }}>
                        {f.file_type.toUpperCase().slice(0, 3)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{f.name}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-bold" style={{ color: 'var(--accent-blue)' }}>{f.productCode}</div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{f.productName}</div>
                    </td>
                    <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-secondary)' }}>{fileSize(f.file_size)}</td>
                    <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>{fmtDate(f.created_at)}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <a href={f.file_url} target="_blank" rel="noreferrer" className="btn-secondary" style={{ padding: '4px 9px' }}>
                          <Eye size={12} />
                        </a>
                        <a href={f.file_url} download className="btn-secondary" style={{ padding: '4px 9px' }}>
                          <Download size={12} />
                        </a>
                        <button className="btn-danger" style={{ padding: '4px 9px' }} onClick={() => handleDelete(f.id)}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
