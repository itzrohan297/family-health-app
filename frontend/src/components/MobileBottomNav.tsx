'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  Camera,
  HeartPulse,
  Bell,
} from 'lucide-react'

export function MobileBottomNav() {
  const pathname = usePathname()

  const navItems = [
    {
      href: '/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      isExact: true,
    },
    {
      href: '/dashboard/members',
      label: 'Members',
      icon: Users,
    },
    {
      href: '/dashboard/medicines/scanner',
      label: 'Scan',
      icon: Camera,
      isCenterAction: true,
    },
    {
      href: '/dashboard/metrics',
      label: 'Vitals',
      icon: HeartPulse,
    },
    {
      href: '/dashboard/notifications',
      label: 'Alerts',
      icon: Bell,
    },
  ]

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 inset-x-0 z-40 lg:hidden border-t border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6]/95 dark:bg-[#0D1C1A]/95 backdrop-blur-md px-2 py-1 shadow-lg transition-colors pb-[max(0.25rem,env(safe-area-inset-bottom))]"
    >
        <div className="flex items-center justify-around max-w-md mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = item.isExact
              ? pathname === item.href
              : pathname.startsWith(item.href)

            if (item.isCenterAction) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="relative -top-3.5 flex flex-col items-center group touch-manipulation focus:outline-none"
                  aria-label="Scan Medicine or Document"
                >
                  <div
                    className={`h-12 w-12 rounded-full flex items-center justify-center text-white shadow-card-elevated transition-transform active:scale-95 border-2 border-white dark:border-[#0D1C1A] ${
                      isActive
                        ? 'bg-[#123F3A] ring-2 ring-[#237C70]/50'
                        : 'bg-[#237C70] hover:bg-[#123F3A] group-hover:scale-105'
                    }`}
                  >
                    <Icon className="h-5 w-5 text-[#DDF2E8]" />
                  </div>
                  <span className="text-[10px] font-bold text-[#123F3A] dark:text-[#EEF4EF] mt-0.5">
                    {item.label}
                  </span>
                </Link>
              )
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center min-h-[44px] min-w-[56px] py-1 px-2.5 rounded-full text-center touch-manipulation transition-all active:scale-95 ${
                  isActive
                    ? 'text-[#237C70] dark:text-[#38A394] font-bold bg-[#DDF2E8]/60 dark:bg-[#193833]/60'
                    : 'text-[#697873] dark:text-[#8FA69F] hover:text-[#123F3A] dark:hover:text-[#EEF4EF]'
                }`}
              >
                <div className="relative">
                  <Icon className={`h-4.5 w-4.5 ${isActive ? 'stroke-[2.5px]' : 'stroke-[1.75px]'}`} />
                  {item.href === '/dashboard/notifications' && (
                    <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#237C70] ring-2 ring-white dark:ring-[#0D1C1A]" />
                  )}
                </div>
                <span className="text-[10px] tracking-tight mt-0.5 leading-none">
                  {item.label}
                </span>
              </Link>
            )
          })}
        </div>
      </nav>
    )
}
