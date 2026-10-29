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
  PhoneCall,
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
    <>
      {/* Floating Emergency SOS Pill for mobile devices */}
      <a
        href="tel:108"
        aria-label="Emergency SOS: Call 108"
        className="fixed bottom-[4.25rem] right-3 z-40 lg:hidden flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-600 text-white text-xs font-black shadow-lg shadow-rose-900/30 border border-white/30 active:scale-95 transition-transform"
      >
        <PhoneCall className="h-3.5 w-3.5 text-white animate-bounce" />
        <span>SOS 108</span>
      </a>

      {/* Mobile Bottom Navigation Bar */}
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
                  className="relative -top-3 flex flex-col items-center group touch-manipulation focus:outline-none"
                  aria-label="Scan Medicine or Document"
                >
                  <div
                    className={`h-12 w-12 rounded-full flex items-center justify-center text-white shadow-md transition-transform active:scale-95 border-2 border-white dark:border-[#0D1C1A] ${
                      isActive
                        ? 'bg-gradient-to-tr from-[#123F3A] to-[#237C70] ring-2 ring-[#237C70]/50 shadow-[#237C70]/30'
                        : 'bg-gradient-to-tr from-[#237C70] to-[#38A394] shadow-[#237C70]/20 group-hover:scale-105'
                    }`}
                  >
                    <Icon className="h-5 w-5 animate-pulse" />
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
                className={`flex flex-col items-center justify-center min-h-[44px] min-w-[56px] py-1 px-2 rounded-xl text-center touch-manipulation transition-colors ${
                  isActive
                    ? 'text-[#237C70] dark:text-[#38A394] font-bold'
                    : 'text-[#697873] dark:text-[#8FA69F] hover:text-[#123F3A] dark:hover:text-[#EEF4EF]'
                }`}
              >
                <div className="relative">
                  <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.5px]' : 'stroke-[1.75px]'}`} />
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
    </>
  )
}
