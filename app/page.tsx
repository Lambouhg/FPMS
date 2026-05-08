'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Package, GitBranch, ListOrdered, Layers,
  TrendingUp, Clock, FileText, Plus, ArrowRight,
  CheckCircle, AlertCircle, Box, Users
} from 'lucide-react'
import { getDashboardStats, getRecentActivity } from '@/lib/fpms-api'
import type { DashboardStats, RecentActivity } from '@/lib/fpms-types'

const STAT_CARDS = [
  {
    key: 'totalProducts' as keyof DashboardStats,
    label: 'Tổng sản phẩm',
    sub: 'activeProducts',
    subLabel: 'đang hoạt động',
    icon: Package,
    color: '#58a6ff',
    bg: 'rgba(88,166,255,0.1)',
  },
  {
    key: 'totalRevisions' as keyof DashboardStats,
    label: 'Tổng revision',
    sub: 'recentRevisions',
    subLabel: 'trong 7 ngày',
    icon: GitBranch,
    color: '#bc8cff',
    bg: 'rgba(188,140,255,0.1)',
  },
  {
    key: 'totalBomItems' as keyof DashboardStats,
    label: 'Dòng BOM',
    icon: ListOrdered,
    color: '#3fb950',
    bg: 'rgba(63,185,80,0.1)',
  },
  {
    key: 'totalMaterials' as keyof DashboardStats,
    label: 'Vật tư',
    icon: Layers,
    color: '#d29922',
    bg: 'rgba(210,153,34,0.1)',
  },
]

const ACTIVITY_ICONS: Record<string, React.ElementType> = {
  product_created: Box,
  revision_added: GitBranch,
  bom_updated: ListOrdered,
  file_uploaded: FileText,
}

const ACTIVITY_COLORS: Record<string, string> = {
  product_created: '#58a6ff',
  revision_added: '#bc8cff',
  bom_updated: '#3fb950',
  file_uploaded: '#d29922',
}

function timeAgo(ts: string): string {
  const diff = Date.now() - new Date(ts).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 60) return `${m} phút trước`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} giờ trước`
  return `${Math.floor(h / 24)} ngày trước`
}

const QUICK_ACTIONS = [
  { href: '/products/new', label: 'Tạo sản phẩm mới', icon: Plus, color: '#58a6ff' },
  { href: '/materials', label: 'Thêm vật tư', icon: Layers, color: '#3fb950' },
  { href: '/search', label: 'Tìm kiếm', icon: Package, color: '#bc8cff' },
]

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [activities, setActivities] = useState<RecentActivity[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getDashboardStats(), getRecentActivity()])
      .then(([s, a]) => { setStats(s); setActivities(a) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-1">
          <TrendingUp size={20} style={{ color: 'var(--accent-blue)' }} />
          <span className="text-sm font-medium" style={{ color: 'var(--accent-blue)' }}>Dashboard</span>
        </div>
        <h1 className="text-3xl font-bold gradient-text mb-2">Tổng quan hệ thống</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Furniture Product Management System — Trung tâm dữ liệu sản phẩm nội thất
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {STAT_CARDS.map(({ key, label, sub, subLabel, icon: Icon, color, bg }) => (
          <div key={key} className="stat-card animate-slide-up">
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: bg }}>
                <Icon size={18} style={{ color }} />
              </div>
            </div>
            <div className="text-3xl font-bold mb-1" style={{ color }}>
              {loading ? '—' : stats?.[key] ?? 0}
            </div>
            <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{label}</div>
            {sub && (
              <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                <span style={{ color }}>{loading ? '—' : stats?.[sub as keyof DashboardStats] ?? 0}</span>
                {' '}{subLabel}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <div className="lg:col-span-2 card p-6">
          <div className="section-header">
            <div className="flex items-center gap-2">
              <Clock size={16} style={{ color: 'var(--accent-blue)' }} />
              <span className="section-title" style={{ fontSize: 15 }}>Hoạt động gần đây</span>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex gap-3 items-start animate-pulse-slow">
                  <div className="w-8 h-8 rounded-full" style={{ background: 'var(--border)' }} />
                  <div className="flex-1">
                    <div className="h-3.5 rounded mb-1.5" style={{ background: 'var(--border)', width: '60%' }} />
                    <div className="h-3 rounded" style={{ background: 'var(--border-subtle)', width: '40%' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : activities.length === 0 ? (
            <div className="text-center py-10" style={{ color: 'var(--text-muted)' }}>
              <Box size={36} className="mx-auto mb-3 opacity-40" />
              <p>Chưa có hoạt động nào</p>
            </div>
          ) : (
            <div className="space-y-1">
              {activities.map((act) => {
                const Icon = ACTIVITY_ICONS[act.type] || FileText
                const color = ACTIVITY_COLORS[act.type] || 'var(--accent-blue)'
                return (
                  <div key={act.id} className="flex gap-3 items-start py-3 table-row">
                    <div className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center"
                      style={{ background: `${color}20`, color }}>
                      <Icon size={14} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                        {act.title}
                      </div>
                      <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                        {act.subtitle}
                      </div>
                    </div>
                    <div className="text-xs flex-shrink-0" style={{ color: 'var(--text-muted)' }}>
                      {timeAgo(act.timestamp)}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-5">
          {/* Quick Actions */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Plus size={15} style={{ color: 'var(--accent-blue)' }} />
              <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Thao tác nhanh</span>
            </div>
            <div className="space-y-2">
              {QUICK_ACTIONS.map(({ href, label, icon: Icon, color }) => (
                <Link key={href} href={href}
                  className="flex items-center justify-between p-3 rounded-lg transition-all duration-200 group"
                  style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)' }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = color)}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}>
                  <div className="flex items-center gap-2.5">
                    <Icon size={15} style={{ color }} />
                    <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{label}</span>
                  </div>
                  <ArrowRight size={14} style={{ color: 'var(--text-muted)' }} />
                </Link>
              ))}
            </div>
          </div>

          {/* Status Summary */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle size={15} style={{ color: 'var(--accent-green)' }} />
              <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Trạng thái hệ thống</span>
            </div>
            <div className="space-y-3">
              {[
                { label: 'Database', ok: true },
                { label: 'File Storage', ok: true },
                { label: 'Supabase API', ok: true },
              ].map(({ label, ok }) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>{label}</span>
                  <div className={`badge ${ok ? 'badge-green' : 'badge-red'}`} style={{ fontSize: 11 }}>
                    {ok ? <CheckCircle size={10} /> : <AlertCircle size={10} />}
                    {ok ? 'Online' : 'Lỗi'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Departments */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Users size={15} style={{ color: 'var(--accent-purple)' }} />
              <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Đối tượng sử dụng</span>
            </div>
            <div className="space-y-2">
              {[
                { dept: 'Phòng Kỹ Thuật', role: 'Upload bản vẽ, quản lý revision', color: '#58a6ff' },
                { dept: 'Phòng Sản Xuất', role: 'Xem BOM, bản vẽ PDF', color: '#3fb950' },
                { dept: 'Phòng Cung Ứng', role: 'Xem vật tư, định mức', color: '#d29922' },
                { dept: 'Ban Quản Lý', role: 'Theo dõi trạng thái', color: '#bc8cff' },
              ].map(({ dept, role, color }) => (
                <div key={dept} className="flex gap-2 items-start">
                  <div className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0" style={{ background: color }} />
                  <div>
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{dept}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{role}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
