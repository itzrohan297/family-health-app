'use client'

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import {
  HeartPulse,
  LogOut,
  Bell,
  User,
  ShieldCheck,
  LayoutDashboard,
  FolderOpen,
  Bot,
  Settings,
  ShieldAlert,
  Pill,
  Clock,
  Menu,
  X,
  Users,
  UploadCloud,
  ChevronRight,
  Compass,
  Sparkles,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useTranslation } from '@/lib/i18n'
import { LanguageSelector } from '@/components/LanguageSelector'
import { MobileBottomNav } from '@/components/MobileBottomNav'
import { EditProfileModal } from '@/components/EditProfileModal'
import {
  UserProfile,
  BUILT_IN_AVATARS,
  fetchUserProfile,
  PROFILE_UPDATED_EVENT,
} from '@/lib/services/user-profile'

interface DashboardHeaderProps {
  userEmail?: string | null
  userName?: string | null
}

export function DashboardHeader({ userEmail, userName }: DashboardHeaderProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { t } = useTranslation()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [avatarError, setAvatarError] = useState(false)

  const [profile, setProfile] = useState<UserProfile | null>(null)

  useEffect(() => {
    setMounted(true)

    async function initProfile() {
      const p = await fetchUserProfile()
      if (p) {
        setProfile(p)
      } else if (userName || userEmail) {
        setProfile({
          id: '',
          email: userEmail || undefined,
          displayName: userName || '',
          isProfileSetup: Boolean(userName),
        })
      }
    }
    initProfile()

    const handleProfileUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<UserProfile>
      if (customEvent.detail) {
        setProfile(customEvent.detail)
        setAvatarError(false)
      }
    }

    window.addEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdate)
    return () => window.removeEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdate)
  }, [userName, userEmail])

  // Close drawer on route change
  useEffect(() => {
    setIsMenuOpen(false)
  }, [pathname])

  // Escape key closes drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMenuOpen(false)
      }
    }
    if (isMenuOpen) {
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isMenuOpen])

  const handleSignOut = async () => {
    try {
      setIsLoggingOut(true)
      await supabase.auth.signOut()
      router.push('/login')
      router.refresh()
    } catch (err) {
      console.error('Logout error:', err)
    } finally {
      setIsLoggingOut(false)
    }
  }

  const displayName = profile?.displayName || userName || ''
  const hasDisplayName = Boolean(displayName.trim())
  const selectedBuiltIn = BUILT_IN_AVATARS.find((a) => a.id === profile?.avatarChoice)
  const hasCustomAvatar = Boolean(profile?.avatarUrl) && !avatarError
  const initial = hasDisplayName ? displayName.charAt(0).toUpperCase() : 'U'

  // Desktop navigation with complete routes as specified
  const primaryNavItems = [
    { href: '/dashboard', label: t('nav.dashboard', 'Dashboard'), icon: LayoutDashboard },
    { href: '/dashboard/members', label: t('nav.members', 'Members'), icon: Users },
    { href: '/dashboard/medicines', label: t('nav.medicines', 'Medicines'), icon: Pill },
    { href: '/dashboard/documents', label: t('nav.documents', 'Reports'), icon: FolderOpen },
    { href: '/dashboard/metrics', label: t('nav.metrics', 'Vitals'), icon: HeartPulse },
    { href: '/dashboard/timeline', label: 'Timeline', icon: Clock },
  ]

  // Complete organized sections for the Universal Navigation Drawer
  const drawerSections = [
    {
      title: 'MAIN',
      items: [
        { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/dashboard/members', label: 'Family Members', icon: Users },
        { href: '/dashboard/documents', label: 'Medical Records', icon: FolderOpen },
        { href: '/dashboard/documents/upload', label: 'Upload Medical Record', icon: UploadCloud },
      ],
    },
    {
      title: 'HEALTH & CARE',
      items: [
        { href: '/dashboard/medicines', label: 'Medicines & Reminders', icon: Pill },
        { href: '/dashboard/metrics', label: 'Vitals & Health Tracking', icon: HeartPulse },
        { href: '/dashboard/timeline', label: 'Health History', icon: Clock },
        { href: '/dashboard/assistant', label: 'AI Health Assistant', icon: Bot },
        { href: '/dashboard/emergency', label: 'Emergency Profile & QR', icon: ShieldAlert, emergency: true },
        { href: '/dashboard#nearby-hospitals', label: 'Nearby Hospitals & Maps', icon: Compass },
      ],
    },
    {
      title: 'ACCOUNT',
      items: [
        { href: '/dashboard/notifications', label: 'Notifications Center', icon: Bell },
        { href: '/dashboard/profile', label: 'Profile & Security', icon: User },
        { href: '/dashboard/settings', label: 'Privacy & Vault Settings', icon: Settings },
      ],
    },
  ]

  return (
    <>
      <header className="sticky top-0 z-40 w-full min-h-[64px] border-b border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6]/95 dark:bg-[#0D1C1A]/95 backdrop-blur-md transition-colors">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-3 sm:px-6 lg:px-8 py-3">
          {/* Left: Brand + Desktop Primary Nav */}
          <div className="flex items-center gap-3 xl:gap-5 min-w-0">
            <Link href="/dashboard" className="flex items-center gap-2.5 group shrink-0">
              {/* Healthcare Shield Emblem */}
              <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-[#123F3A] to-[#006241] text-white shadow-md shadow-[#123F3A]/20 group-hover:scale-105 transition-transform shrink-0">
                <HeartPulse className="h-5 w-5 text-[#E3FAF2]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-base sm:text-lg font-bold tracking-tight text-[#1D1D1F] dark:text-[#EEF4EF] truncate">
                    Family Health
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0 border border-emerald-500/20 font-mono tracking-tight">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>VAULT ACTIVE</span>
                  </span>
                </div>
                <p className="text-[11px] text-[#64666A] dark:text-[#8FA69F] hidden xl:block truncate">
                  Calm, Intelligent Care &amp; Health Vault
                </p>
              </div>
            </Link>

            {/* Desktop Streamlined Navigation */}
            <nav className="hidden lg:flex items-center gap-1 pl-3 border-l border-[#E1DCD3] dark:border-white/10">
              {primaryNavItems.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.href
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all shrink-0 active:scale-95 ${
                      isActive
                        ? 'bg-[#E3FAF2] dark:bg-[#193833] text-[#006241] dark:text-[#E3FAF2] shadow-sm border border-[#006241]/20'
                        : 'text-[#64666A] dark:text-[#8FA69F] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] hover:text-[#123F3A] dark:hover:text-[#EEF4EF]'
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-[#006241] dark:text-[#38A394]' : ''}`} />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </nav>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Emergency SOS 108 Header Pill */}
            <a
              href="tel:108"
              aria-label="Emergency SOS: Call 108"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#DC2626] hover:bg-[#b91c1c] text-white text-xs font-bold shadow-sm active:scale-95 transition-all shrink-0"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
              <span>SOS 108</span>
            </a>

            {/* Language Selector */}
            <div className="hidden sm:block">
              <LanguageSelector compact />
            </div>

            {/* Notifications Button */}
            <Link
              href="/dashboard/notifications"
              className="relative rounded-xl p-2 text-[#64666A] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] hover:text-[#123F3A] dark:hover:text-[#EEF4EF] transition-colors shrink-0"
              title={t('notifications', 'Notifications')}
            >
              <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
              <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#006241] ring-2 ring-[#FAF9F6] dark:ring-[#0D1C1A]" />
            </Link>

            {/* Settings Quick Link */}
            <Link
              href="/dashboard/settings"
              className="hidden sm:flex rounded-xl p-2 text-[#64666A] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] hover:text-[#123F3A] dark:hover:text-[#EEF4EF] transition-colors shrink-0"
              title={t('settings', 'Settings')}
            >
              <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
            </Link>

            {/* User Profile Badge (Clickable, opens EditProfileModal) */}
            <button
              type="button"
              onClick={() => setIsProfileModalOpen(true)}
              className="hidden md:flex items-center gap-2 rounded-full border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] px-2.5 py-1 shadow-sm hover:border-[#237C70]/40 transition-colors shrink-0 text-left cursor-pointer"
              title="Personal Profile Settings"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full overflow-hidden bg-[#DDF2E8] dark:bg-[#193833] text-[#123F3A] dark:text-[#DDF2E8] font-bold text-xs shrink-0">
                {hasCustomAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile?.avatarUrl || ''}
                    alt={displayName || 'Avatar'}
                    onError={() => setAvatarError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : selectedBuiltIn ? (
                  <span className="text-sm">{selectedBuiltIn.symbol}</span>
                ) : (
                  <span>{initial}</span>
                )}
              </div>

              <div className="text-left max-w-[110px] lg:max-w-[130px]">
                {hasDisplayName ? (
                  <>
                    <p className="text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF] truncate leading-none capitalize">
                      {displayName}
                    </p>
                    <p className="text-[10px] text-[#697873] dark:text-[#8FA69F] truncate leading-tight mt-0.5">
                      Personal Vault
                    </p>
                  </>
                ) : (
                  <span className="text-[11px] font-bold text-[#237C70] dark:text-[#38A394] hover:underline flex items-center gap-1">
                    <Sparkles className="h-3 w-3" /> Set up profile
                  </span>
                )}
              </div>
            </button>

            {/* Sign Out Button */}
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isLoggingOut}
              className="hidden lg:inline-flex items-center gap-1.5 rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:border-rose-200 transition-all disabled:opacity-50 shrink-0"
              title={t('signOut', 'Sign Out')}
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span>{isLoggingOut ? 'Signing out...' : 'Sign Out'}</span>
            </button>

            {/* UNIVERSAL HAMBURGER MENU BUTTON */}
            <button
              type="button"
              onClick={() => setIsMenuOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] px-2.5 py-1.5 text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] hover:border-[#237C70]/30 transition-all shadow-sm shrink-0"
              aria-label="Open comprehensive navigation menu"
              title="Open navigation menu"
            >
              <Menu className="h-4 w-4 text-[#237C70] dark:text-[#38A394]" />
              <span className="hidden sm:inline">Menu</span>
            </button>
          </div>
        </div>
      </header>

      {/* UNIVERSAL SANCTUARY NAVIGATION DRAWER */}
      {mounted &&
        isMenuOpen &&
        createPortal(
          <div className="fixed inset-0 z-50 animate-in fade-in duration-200">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
              onClick={() => setIsMenuOpen(false)}
            />

            {/* Slide-over Drawer Panel */}
            <div className="fixed inset-y-0 right-0 z-50 w-full max-w-sm sm:max-w-md bg-[#FAF9F6] dark:bg-[#0D1C1A] border-l border-[#E3EAE5] dark:border-white/10 p-5 sm:p-6 shadow-2xl flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-200">
              <div className="space-y-6">
                {/* Drawer Top Bar */}
                <div className="flex items-center justify-between border-b border-[#E3EAE5] dark:border-white/10 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-[#123F3A] to-[#237C70] text-white shadow-sm">
                      <HeartPulse className="h-5 w-5 text-[#DDF2E8]" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#123F3A] dark:text-[#EEF4EF]">Family Health Sanctuary</h3>
                      <p className="text-[11px] text-[#697873] dark:text-[#8FA69F]">Comprehensive Navigation Index</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsMenuOpen(false)}
                    className="rounded-xl p-2 text-[#697873] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] hover:text-[#123F3A] transition-colors"
                    aria-label="Close menu"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* User Account Quick Link */}
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false)
                    setIsProfileModalOpen(true)
                  }}
                  className="w-full group rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-3.5 flex items-center justify-between hover:border-[#237C70]/40 transition-all shadow-sm text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full overflow-hidden bg-[#DDF2E8] dark:bg-[#193833] text-[#123F3A] dark:text-[#DDF2E8] font-bold text-sm shrink-0">
                      {hasCustomAvatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={profile?.avatarUrl || ''}
                          alt={displayName || 'Avatar'}
                          onError={() => setAvatarError(true)}
                          className="h-full w-full object-cover"
                        />
                      ) : selectedBuiltIn ? (
                        <span className="text-lg">{selectedBuiltIn.symbol}</span>
                      ) : (
                        <span>{initial}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      {hasDisplayName ? (
                        <p className="text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] truncate capitalize">
                          {displayName}
                        </p>
                      ) : (
                        <p className="text-xs font-bold text-[#237C70] dark:text-[#38A394] truncate">
                          Set up your profile &rarr;
                        </p>
                      )}
                      <p className="text-[11px] text-[#697873] dark:text-[#8FA69F] truncate">
                        {profile?.email || userEmail || 'Authenticated Session'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#697873] group-hover:text-[#237C70] transition-colors shrink-0" />
                </button>

                {/* Categorized Navigation Sections */}
                <div className="space-y-5">
                  {drawerSections.map((section) => (
                    <div key={section.title} className="space-y-2">
                      <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#697873] dark:text-[#8FA69F] px-1">
                        {section.title}
                      </h4>
                      <div className="space-y-1">
                        {section.items.map((item) => {
                          const Icon = item.icon
                          const isActive = pathname === item.href
                          const isEmergency = Boolean((item as { emergency?: boolean }).emergency)
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setIsMenuOpen(false)}
                              className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                                isActive
                                  ? isEmergency
                                    ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300 font-bold border border-rose-300'
                                    : 'bg-[#DDF2E8] dark:bg-[#193833] text-[#123F3A] dark:text-[#DDF2E8] font-bold shadow-sm border border-[#237C70]/30'
                                  : isEmergency
                                  ? 'text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                                  : 'text-[#697873] dark:text-[#8FA69F] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] hover:text-[#123F3A] dark:hover:text-[#EEF4EF]'
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <Icon
                                  className={`h-4 w-4 ${
                                    isEmergency
                                      ? 'text-rose-600 dark:text-rose-400'
                                      : isActive
                                      ? 'text-[#237C70] dark:text-[#38A394]'
                                      : 'text-[#697873]'
                                  }`}
                                />
                                <span>{item.label}</span>
                              </div>
                              {isActive && (
                                <span className="h-1.5 w-1.5 rounded-full bg-[#237C70] dark:bg-[#38A394]" />
                              )}
                            </Link>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Language Selection in Drawer */}
                <div className="pt-3 border-t border-[#E3EAE5] dark:border-white/10">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[#697873] dark:text-[#8FA69F] block mb-2 px-1">
                    Language Preference
                  </label>
                  <LanguageSelector />
                </div>
              </div>

              {/* Drawer Footer: Sign Out Button */}
              <div className="pt-5 mt-6 border-t border-[#E3EAE5] dark:border-white/10">
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={isLoggingOut}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 transition-colors disabled:opacity-50 shadow-sm"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{isLoggingOut ? 'Signing out...' : 'Sign Out of Sanctuary'}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        initialProfile={profile}
        onProfileSaved={(updated) => setProfile(updated)}
      />

      {/* Persistent Mobile Bottom Navigation Bar */}
      <MobileBottomNav />
    </>
  )
}
