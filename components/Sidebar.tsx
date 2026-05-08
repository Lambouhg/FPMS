'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Package, FileText, ListOrdered,
  Layers, Search, ChevronRight, Armchair
} from 'lucide-react'

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/products', label: 'Sản phẩm', icon: Package },
  { href: '/bom', label: 'Quản lý BOM', icon: ListOrdered },
  { href: '/materials', label: 'Thư viện vật tư', icon: Layers },
  { href: '/files', label: 'File kỹ thuật', icon: FileText },
  { href: '/search', label: 'Tìm kiếm', icon: Search },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="w-64 flex-shrink-0 flex flex-col h-full" style={{ background: 'var(--bg-secondary)', borderRight: '1px solid var(--border)' }}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #1f6feb, #bc8cff)' }}>
          <Armchair size={18} color="white" />
        </div>
        <div>
          <div className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>FPMS</div>
          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Furniture Product Mgmt</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return (
            <Link key={href} href={href} className={`sidebar-link ${isActive ? 'active' : ''}`}>
              <Icon size={16} />
              <span className="flex-1">{label}</span>
              {isActive && <ChevronRight size={14} style={{ opacity: 0.5 }} />}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="text-xs px-2" style={{ color: 'var(--text-muted)' }}>
          <div className="font-semibold mb-0.5" style={{ color: 'var(--text-secondary)' }}>Phòng Kỹ Thuật</div>
          <div>v1.0.0 — FPMS</div>
        </div>
      </div>
    </aside>
  )
}
