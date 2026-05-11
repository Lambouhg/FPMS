'use client'

import { useEffect, useState, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, Package, Edit2, Plus, GitBranch,
  FileText, Upload, Trash2, Download, Eye,
  CheckCircle, Clock, ListOrdered, ChevronDown, BookOpen, X
} from 'lucide-react'
import {
  getProduct, getRevisions, getProductFiles, getBomItems,
  createRevision, uploadProductFile, deleteProductFile,
  addBomItem, updateBomItem, deleteBomItem, updateProduct
} from '@/lib/fpms-api'
import type { Product, Revision, ProductFile, BomItem, ProductStatus } from '@/lib/fpms-types'

function ProductAvatar({ url, size = 56 }: { url?: string | null; size?: number }) {
  const [err, setErr] = useState(false)
  if (url && !err) {
    return (
      <img src={url} alt="" onError={() => setErr(true)}
        className="rounded-2xl object-cover flex-shrink-0"
        style={{ width: size, height: size, border: '2px solid rgba(88,166,255,0.25)' }} />
    )
  }
  return (
    <div className="rounded-2xl flex items-center justify-center flex-shrink-0"
      style={{ width: size, height: size, background: 'rgba(88,166,255,0.12)' }}>
      <Package size={size * 0.43} style={{ color: 'var(--accent-blue)' }} />
    </div>
  )
}

const STATUS_BADGE: Record<ProductStatus, string> = {
  active: 'badge-green', draft: 'badge-gray', discontinued: 'badge-red', prototype: 'badge-orange'
}
const STATUS_LABELS: Record<ProductStatus, string> = {
  active: 'Hoạt động', draft: 'Nháp', discontinued: 'Ngừng SX', prototype: 'Mẫu'
}
const FILE_TYPE_COLOR: Record<string, string> = {
  dwg: '#58a6ff', pdf: '#f85149', jpg: '#3fb950', png: '#3fb950', xlsx: '#3fb950', other: '#8b949e'
}
function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
function fmtDate(s: string) {
  return new Date(s).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

type Tab = 'overview' | 'instructions' | 'files' | 'bom' | 'revisions'

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [product, setProduct] = useState<Product | null>(null)
  const [revisions, setRevisions] = useState<Revision[]>([])
  const [files, setFiles] = useState<ProductFile[]>([])
  const [bomItems, setBomItems] = useState<BomItem[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('overview')
  const [uploading, setUploading] = useState(false)
  const [uploadType, setUploadType] = useState<'tech' | 'instruction' | null>(null)
  const [showFullImage, setShowFullImage] = useState(false)

  // Revision modal
  const [showRevModal, setShowRevModal] = useState(false)
  const [revForm, setRevForm] = useState({ version: '', change_note: '', created_by: 'Phòng Kỹ Thuật' })
  const [savingRev, setSavingRev] = useState(false)

  // BOM new row
  const [showBomForm, setShowBomForm] = useState(false)
  const [bomForm, setBomForm] = useState({ material_code: '', material_name: '', spec: '', quantity: '1', unit: 'pcs', note: '' })

  useEffect(() => {
    loadAll()
  }, [id])

  async function loadAll() {
    setLoading(true)
    try {
      const [p, r, f, b] = await Promise.all([
        getProduct(id), getRevisions(id), getProductFiles(id), getBomItems(id)
      ])
      setProduct(p)
      setRevisions(r)
      setFiles(f)
      setBomItems(b)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !uploadType) return
    const isInst = uploadType === 'instruction'
    setUploading(true)
    try {
      await uploadProductFile(id, file, undefined, isInst)
      const f = await getProductFiles(id)
      setFiles(f)
    } catch (err: any) { alert('Upload lỗi: ' + err.message) }
    finally { setUploading(false); setUploadType(null); e.target.value = '' }
  }

  async function handleDeleteFile(fileId: string) {
    if (!confirm('Xóa file này?')) return
    await deleteProductFile(fileId)
    setFiles(f => f.filter(x => x.id !== fileId))
  }

  async function handleAddRevision() {
    if (!revForm.version.trim()) return
    setSavingRev(true)
    try {
      await createRevision({ product_id: id, ...revForm, is_current: true })
      const [r, p] = await Promise.all([getRevisions(id), getProduct(id)])
      setRevisions(r); setProduct(p)
      setShowRevModal(false)
      setRevForm({ version: '', change_note: '', created_by: 'Phòng Kỹ Thuật' })
    } catch (e: any) { alert('Lỗi: ' + e.message) }
    finally { setSavingRev(false) }
  }

  async function handleAddBomItem() {
    if (!bomForm.material_code || !bomForm.material_name) return
    const nextNo = bomItems.length + 1
    await addBomItem({
      product_id: id,
      item_no: nextNo,
      material_code: bomForm.material_code,
      material_name: bomForm.material_name,
      spec: bomForm.spec,
      quantity: parseFloat(bomForm.quantity) || 1,
      unit: bomForm.unit,
      note: bomForm.note,
    })
    const b = await getBomItems(id)
    setBomItems(b)
    setShowBomForm(false)
    setBomForm({ material_code: '', material_name: '', spec: '', quantity: '1', unit: 'pcs', note: '' })
  }

  async function handleDeleteBomItem(bomId: string) {
    await deleteBomItem(bomId)
    setBomItems(b => b.filter(x => x.id !== bomId))
  }

  if (loading) return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="h-8 w-48 rounded mb-6 animate-pulse-slow" style={{ background: 'var(--border)' }} />
      <div className="card p-6 animate-pulse-slow" style={{ height: 240 }} />
    </div>
  )

  if (!product) return (
    <div className="p-6 text-center py-20">
      <p style={{ color: 'var(--text-muted)' }}>Không tìm thấy sản phẩm</p>
      <Link href="/products" className="btn-secondary mt-4">Quay lại</Link>
    </div>
  )

  const instructionFiles = files.filter(f => f.name.startsWith('[HDLR]_'))
  const techFiles = files.filter(f => !f.name.startsWith('[HDLR]_'))

  const TABS: { key: Tab; label: string; icon: React.ElementType; count?: number }[] = [
    { key: 'overview', label: 'Tổng quan', icon: Package },
    { key: 'instructions', label: 'Hướng dẫn lắp ráp', icon: BookOpen, count: instructionFiles.length },
    { key: 'files', label: 'File kỹ thuật', icon: FileText, count: techFiles.length },
    { key: 'bom', label: 'BOM', icon: ListOrdered, count: bomItems.length },
    { key: 'revisions', label: 'Revision', icon: GitBranch, count: revisions.length },
  ]

  return (
    <div className="p-6 max-w-5xl mx-auto animate-fade-in">
      {/* Back */}
      <Link href="/products" className="flex items-center gap-2 text-sm mb-5 transition-opacity hover:opacity-70"
        style={{ color: 'var(--text-secondary)' }}>
        <ArrowLeft size={14} /> Danh sách sản phẩm
      </Link>

      {/* Product Header */}
      <div className="card p-6 mb-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <ProductAvatar url={product.thumbnail_url} size={56} />
            <div>
              <div className="font-mono text-lg font-bold mb-0.5" style={{ color: 'var(--accent-blue)' }}>
                {product.code}
              </div>
              <h1 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>{product.name}</h1>
              <div className="flex flex-wrap gap-2">
                <span className={`badge ${STATUS_BADGE[product.status]}`}>
                  <CheckCircle size={10} /> {STATUS_LABELS[product.status]}
                </span>
                <span className="badge badge-purple">Rev {product.current_revision}</span>
                {product.customer && <span className="badge badge-gray">{product.customer}</span>}
              </div>
              {product.description && (
                <p className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>{product.description}</p>
              )}
            </div>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <button onClick={() => setShowRevModal(true)} className="btn-secondary">
              <GitBranch size={14} /> Thêm Revision
            </button>
            <Link href={`/products/${id}/edit`} className="btn-primary">
              <Edit2 size={14} /> Chỉnh sửa
            </Link>
          </div>
        </div>

        <div className="mt-4 pt-4 flex gap-6 text-xs" style={{ borderTop: '1px solid var(--border)', color: 'var(--text-muted)' }}>
          <span><Clock size={11} className="inline mr-1" />Tạo: {fmtDate(product.created_at)}</span>
          <span><Clock size={11} className="inline mr-1" />Cập nhật: {fmtDate(product.updated_at)}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-5 p-1 rounded-xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
        {TABS.map(({ key, label, icon: Icon, count }) => (
          <button key={key} onClick={() => setTab(key)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium flex-1 justify-center transition-all duration-200"
            style={{
              background: tab === key ? 'var(--bg-card-hover)' : 'transparent',
              color: tab === key ? 'var(--accent-blue)' : 'var(--text-secondary)',
              border: tab === key ? '1px solid rgba(88,166,255,0.2)' : '1px solid transparent'
            }}>
            <Icon size={14} />
            {label}
            {count !== undefined && count > 0 && (
              <span className="badge badge-blue" style={{ padding: '1px 6px', fontSize: 10 }}>{count}</span>
            )}
          </button>
        ))}
      </div>

      {/* Tab: Overview */}
      {tab === 'overview' && (
        <div className="flex flex-col md:flex-row gap-5 animate-slide-up">
          {/* Thumbnail */}
          {product.thumbnail_url && (
            <div className="md:w-1/3 flex-shrink-0">
              <div className="card overflow-hidden cursor-pointer group relative" onClick={() => setShowFullImage(true)}>
                <img src={product.thumbnail_url} alt={product.name}
                  className="w-full h-64 object-cover transition-transform duration-300 group-hover:scale-105" />
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30">
                  <div className="bg-white/90 text-black px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 shadow-lg">
                    <Eye size={14} /> Xem lớn
                  </div>
                </div>
              </div>
              <div className="mt-3 text-center">
                <Link href={`/products/${product.id}/edit`} className="text-xs hover:underline inline-flex items-center gap-1" style={{ color: 'var(--accent-blue)' }}>
                  <Edit2 size={12} /> Đổi ảnh sản phẩm
                </Link>
              </div>
            </div>
          )}
          
          <div className="grid grid-cols-2 gap-4 flex-1 content-start">
            {[
              { label: 'Mã sản phẩm', value: product.code, mono: true },
              { label: 'Tên sản phẩm', value: product.name },
              { label: 'Loại', value: product.category },
              { label: 'Khách hàng', value: product.customer || '—' },
              { label: 'Revision hiện tại', value: product.current_revision, mono: true },
              { label: 'Trạng thái', value: STATUS_LABELS[product.status] },
            ].map(({ label, value, mono }) => (
              <div key={label} className="card p-4">
                <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>{label}</div>
                <div className={`text-sm font-semibold ${mono ? 'font-mono' : ''}`}
                  style={{ color: 'var(--text-primary)' }}>{value}</div>
              </div>
            ))}
            {product.description && (
              <div className="card p-4 col-span-2">
                <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Mô tả</div>
                <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>{product.description}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Instructions */}
      {tab === 'instructions' && (() => {
        const FileRow = ({ f }: { f: ProductFile }) => {
          const displayName = f.name.substring(7)
          return (
            <div key={f.id} className="card px-4 py-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-bold"
                style={{ background: `${FILE_TYPE_COLOR[f.file_type]}20`, color: FILE_TYPE_COLOR[f.file_type] }}>
                {f.file_type.toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{displayName}</div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {fileSize(f.file_size)} · {fmtDate(f.created_at)} · {f.uploaded_by}
                </div>
              </div>
              <div className="flex gap-1">
                <a href={f.file_url} target="_blank" rel="noreferrer" className="btn-secondary" style={{ padding: '5px 10px' }}>
                  <Eye size={13} />
                </a>
                <a href={f.file_url} download className="btn-secondary" style={{ padding: '5px 10px' }}>
                  <Download size={13} />
                </a>
                <button className="btn-danger" style={{ padding: '5px 10px' }} onClick={() => handleDeleteFile(f.id)}>
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          )
        }
        return (
          <div className="animate-slide-up space-y-6">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                {instructionFiles.length} file
              </span>
              <div className="flex gap-2">
                <input ref={fileInputRef} type="file" className="hidden"
                  accept=".dwg,.pdf,.jpg,.jpeg,.png,.xlsx"
                  onChange={handleFileUpload} />
                <button className="btn-primary" 
                  onClick={() => { setUploadType('instruction'); fileInputRef.current?.click() }} 
                  disabled={uploading}>
                  <Upload size={14} />{uploading && uploadType === 'instruction' ? 'Đang upload…' : 'Upload Hướng dẫn'}
                </button>
              </div>
            </div>

            {instructionFiles.length === 0 ? (
              <div className="text-center py-16 card border-dashed">
                <BookOpen size={40} className="mx-auto mb-3 opacity-30" />
                <p style={{ color: 'var(--text-muted)' }}>Chưa có file hướng dẫn lắp ráp.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {instructionFiles.map(f => <FileRow key={f.id} f={f} />)}
              </div>
            )}
          </div>
        )
      })()}

      {/* Tab: Files */}
      {tab === 'files' && (() => {
        const FileRow = ({ f }: { f: ProductFile }) => {
          return (
            <div key={f.id} className="card px-4 py-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-bold"
                style={{ background: `${FILE_TYPE_COLOR[f.file_type]}20`, color: FILE_TYPE_COLOR[f.file_type] }}>
                {f.file_type.toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{f.name}</div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {fileSize(f.file_size)} · {fmtDate(f.created_at)} · {f.uploaded_by}
                </div>
              </div>
              <div className="flex gap-1">
                <a href={f.file_url} target="_blank" rel="noreferrer" className="btn-secondary" style={{ padding: '5px 10px' }}>
                  <Eye size={13} />
                </a>
                <a href={f.file_url} download className="btn-secondary" style={{ padding: '5px 10px' }}>
                  <Download size={13} />
                </a>
                <button className="btn-danger" style={{ padding: '5px 10px' }} onClick={() => handleDeleteFile(f.id)}>
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          )
        }
        return (
          <div className="animate-slide-up space-y-6">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                {techFiles.length} file
              </span>
              <div className="flex gap-2">
                <input ref={fileInputRef} type="file" className="hidden"
                  accept=".dwg,.pdf,.jpg,.jpeg,.png,.xlsx"
                  onChange={handleFileUpload} />
                <button className="btn-primary" 
                  onClick={() => { setUploadType('tech'); fileInputRef.current?.click() }} 
                  disabled={uploading}>
                  <Upload size={14} />{uploading && uploadType === 'tech' ? 'Đang upload…' : 'Upload File KT'}
                </button>
              </div>
            </div>

            {techFiles.length === 0 ? (
              <div className="text-center py-16 card border-dashed">
                <FileText size={40} className="mx-auto mb-3 opacity-30" />
                <p style={{ color: 'var(--text-muted)' }}>Chưa có file kỹ thuật nào. Upload DWG, XLSX, hoặc hình ảnh.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {techFiles.map(f => <FileRow key={f.id} f={f} />)}
              </div>
            )}
          </div>
        )
      })()}

      {/* Tab: BOM */}
      {tab === 'bom' && (
        <div className="animate-slide-up">
          <div className="flex justify-between items-center mb-4">
            <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
              {bomItems.length} vật tư
            </span>
            <button className="btn-primary" onClick={() => setShowBomForm(true)}>
              <Plus size={14} /> Thêm vật tư
            </button>
          </div>

          {bomItems.length === 0 && !showBomForm ? (
            <div className="text-center py-16 card">
              <ListOrdered size={40} className="mx-auto mb-3 opacity-30" />
              <p style={{ color: 'var(--text-muted)' }}>BOM trống. Thêm vật tư để bắt đầu.</p>
            </div>
          ) : (
            <div className="card overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['#', 'Mã VT', 'Tên vật tư', 'Quy cách', 'SL', 'ĐVT', 'Ghi chú', ''].map(h => (
                      <th key={h} className="px-3 py-3 text-left text-xs font-semibold"
                        style={{ color: 'var(--text-muted)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {bomItems.map(b => (
                    <tr key={b.id} className="table-row">
                      <td className="px-3 py-2.5 text-xs" style={{ color: 'var(--text-muted)' }}>{b.item_no}</td>
                      <td className="px-3 py-2.5 font-mono text-xs" style={{ color: 'var(--accent-blue)' }}>{b.material_code}</td>
                      <td className="px-3 py-2.5 text-sm" style={{ color: 'var(--text-primary)' }}>{b.material_name}</td>
                      <td className="px-3 py-2.5 text-xs" style={{ color: 'var(--text-secondary)' }}>{b.spec}</td>
                      <td className="px-3 py-2.5 text-sm font-bold" style={{ color: 'var(--accent-green)' }}>{b.quantity}</td>
                      <td className="px-3 py-2.5 text-xs" style={{ color: 'var(--text-muted)' }}>{b.unit}</td>
                      <td className="px-3 py-2.5 text-xs" style={{ color: 'var(--text-muted)' }}>{b.note || '—'}</td>
                      <td className="px-3 py-2.5">
                        <button onClick={() => handleDeleteBomItem(b.id)} className="btn-danger" style={{ padding: '3px 8px' }}>
                          <Trash2 size={11} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {/* New row form */}
                  {showBomForm && (
                    <tr style={{ background: 'rgba(88,166,255,0.04)', borderTop: '1px solid rgba(88,166,255,0.2)' }}>
                      <td className="px-3 py-2 text-xs" style={{ color: 'var(--text-muted)' }}>{bomItems.length + 1}</td>
                      <td className="px-2 py-2">
                        <input className="input-field font-mono" style={{ padding: '5px 8px', fontSize: 12 }}
                          placeholder="MDF-001" value={bomForm.material_code}
                          onChange={e => setBomForm(f => ({ ...f, material_code: e.target.value }))} />
                      </td>
                      <td className="px-2 py-2">
                        <input className="input-field" style={{ padding: '5px 8px', fontSize: 12 }}
                          placeholder="MDF 18mm" value={bomForm.material_name}
                          onChange={e => setBomForm(f => ({ ...f, material_name: e.target.value }))} />
                      </td>
                      <td className="px-2 py-2">
                        <input className="input-field" style={{ padding: '5px 8px', fontSize: 12 }}
                          placeholder="18x1220x2440" value={bomForm.spec}
                          onChange={e => setBomForm(f => ({ ...f, spec: e.target.value }))} />
                      </td>
                      <td className="px-2 py-2">
                        <input className="input-field" style={{ padding: '5px 8px', fontSize: 12, width: 64 }}
                          type="number" value={bomForm.quantity}
                          onChange={e => setBomForm(f => ({ ...f, quantity: e.target.value }))} />
                      </td>
                      <td className="px-2 py-2">
                        <input className="input-field" style={{ padding: '5px 8px', fontSize: 12, width: 64 }}
                          placeholder="pcs" value={bomForm.unit}
                          onChange={e => setBomForm(f => ({ ...f, unit: e.target.value }))} />
                      </td>
                      <td className="px-2 py-2">
                        <input className="input-field" style={{ padding: '5px 8px', fontSize: 12 }}
                          placeholder="Ghi chú" value={bomForm.note}
                          onChange={e => setBomForm(f => ({ ...f, note: e.target.value }))} />
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex gap-1">
                          <button onClick={handleAddBomItem} className="btn-primary" style={{ padding: '4px 10px', fontSize: 12 }}>✓</button>
                          <button onClick={() => setShowBomForm(false)} className="btn-secondary" style={{ padding: '4px 10px', fontSize: 12 }}>✕</button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab: Revisions */}
      {tab === 'revisions' && (
        <div className="animate-slide-up space-y-3">
          {revisions.length === 0 ? (
            <div className="text-center py-16 card">
              <GitBranch size={40} className="mx-auto mb-3 opacity-30" />
              <p style={{ color: 'var(--text-muted)' }}>Chưa có revision nào.</p>
            </div>
          ) : revisions.map((r, i) => (
            <div key={r.id} className="card p-5 flex items-start gap-4">
              <div className="flex flex-col items-center">
                <div className="w-9 h-9 rounded-full flex items-center justify-center font-mono text-sm font-bold"
                  style={{
                    background: r.is_current ? 'rgba(88,166,255,0.15)' : 'var(--bg-primary)',
                    color: r.is_current ? 'var(--accent-blue)' : 'var(--text-muted)',
                    border: `2px solid ${r.is_current ? 'var(--accent-blue)' : 'var(--border)'}`
                  }}>
                  {r.version}
                </div>
                {i < revisions.length - 1 && (
                  <div className="w-0.5 h-6 mt-1" style={{ background: 'var(--border)' }} />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                    {r.version}
                  </span>
                  {r.is_current && <span className="badge badge-blue" style={{ fontSize: 10 }}>Hiện tại</span>}
                </div>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{r.change_note || '—'}</p>
                <div className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
                  {r.created_by} · {fmtDate(r.created_at)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Revision Modal */}
      {showRevModal && (
        <div className="modal-overlay" onClick={() => setShowRevModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="flex items-center gap-2">
                <GitBranch size={16} style={{ color: 'var(--accent-purple)' }} />
                <span className="font-semibold">Thêm Revision mới</span>
              </div>
              <button onClick={() => setShowRevModal(false)} className="btn-secondary" style={{ padding: '4px 8px' }}>✕</button>
            </div>
            <div className="modal-body space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Phiên bản</label>
                <input className="input-field font-mono" placeholder="VD: R2, R3…"
                  value={revForm.version} onChange={e => setRevForm(f => ({ ...f, version: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Ghi chú thay đổi</label>
                <textarea className="input-field" rows={3} placeholder="Mô tả những thay đổi trong phiên bản này…"
                  value={revForm.change_note} onChange={e => setRevForm(f => ({ ...f, change_note: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Người thực hiện</label>
                <input className="input-field" placeholder="Tên / phòng ban"
                  value={revForm.created_by} onChange={e => setRevForm(f => ({ ...f, created_by: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setShowRevModal(false)}>Hủy</button>
              <button className="btn-primary" onClick={handleAddRevision} disabled={savingRev}>
                <GitBranch size={14} />{savingRev ? 'Đang lưu…' : 'Tạo Revision'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Image Modal */}
      {showFullImage && product?.thumbnail_url && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 animate-fade-in"
             onClick={() => setShowFullImage(false)}>
          <div className="relative max-w-5xl w-full h-full flex items-center justify-center">
            <button className="absolute top-4 right-4 bg-white/20 hover:bg-white/40 text-white rounded-full p-2 transition-colors"
                    onClick={() => setShowFullImage(false)}>
              <X size={24} />
            </button>
            <img src={product.thumbnail_url} alt={product.name} 
                 className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" 
                 onClick={(e) => e.stopPropagation()} />
          </div>
        </div>
      )}
    </div>
  )
}
