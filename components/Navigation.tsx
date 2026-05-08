'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Package, ScanLine, Clock } from 'lucide-react';

export function Navigation() {
  const pathname = usePathname();

  const links = [
    { name: 'Tổng quan', href: '/', icon: LayoutDashboard },
    { name: 'Vật tư', href: '/items', icon: Package },
    { name: 'Quét mã', href: '/scanner', icon: ScanLine },
    { name: 'Lịch sử', href: '/transactions', icon: Clock },
  ];

  return (
    <>
      {/* Navbar Desktop */}
      <nav className="hidden md:flex bg-white/80 backdrop-blur-md border-b sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <span className="font-bold text-xl text-blue-600 flex items-center gap-2">
                  <ScanLine className="w-6 h-6" />
                  SmartStock
                </span>
              </div>
              <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
                {links.map((link) => {
                  const Icon = link.icon;
                  const isActive = pathname === link.href;
                  return (
                    <Link
                      key={link.name}
                      href={link.href}
                      className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium transition-colors ${
                        isActive
                          ? 'border-blue-500 text-gray-900'
                          : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                      }`}
                    >
                      <Icon className="w-4 h-4 mr-2" />
                      {link.name}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Bottom Navigation Mobile */}
      <nav className="md:hidden fixed bottom-0 w-full bg-white border-t z-50 pb-safe shadow-[0_-5px_15px_-5px_rgba(0,0,0,0.1)]">
        <div className="flex justify-around items-center h-16">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.name}
                href={link.href}
                className={`flex flex-col items-center justify-center w-full h-full transition-all ${
                  isActive ? 'text-blue-600' : 'text-gray-500'
                }`}
              >
                <div
                  className={`p-2 rounded-xl transition-all duration-300 ${
                    isActive ? 'bg-blue-50 text-blue-600 transform scale-110' : ''
                  }`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-[10px] mt-1 font-medium">{link.name}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
