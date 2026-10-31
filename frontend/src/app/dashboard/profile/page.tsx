'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  LogOut,
  ArrowLeft,
  ShieldCheck,
  Pencil,
  Camera,
} from 'lucide-react'
import { DashboardHeader } from '@/components/DashboardHeader'
import { EditProfileModal } from '@/components/EditProfileModal'
import { supabase } from '@/lib/supabase'
import { fetchFamilyMembers } from '@/lib/services/family-members'
import { fetchHealthReports } from '@/lib/services/reports'
import {
  UserProfile,
  BUILT_IN_AVATARS,
  fetchUserProfile,
  PROFILE_UPDATED_EVENT,
} from '@/lib/services/user-profile'

export default function ProfilePage() {
  const router = useRouter()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [memberCount, setMemberCount] = useState<number>(0)
  const [reportCount, setReportCount] = useState<number>(0)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [avatarError, setAvatarError] = useState(false)

  const loadProfileData = async () => {
    try {
      const userProfile = await fetchUserProfile()
      setProfile(userProfile)
      setAvatarError(false)

      const members = await fetchFamilyMembers()
      setMemberCount(members.length)
      const reports = await fetchHealthReports()
      setReportCount(reports.length)
    } catch (err) {
      console.warn('Error loading profile data:', err)
    }
  }

  useEffect(() => {
    loadProfileData()

    const handleProfileUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<UserProfile>
      if (customEvent.detail) {
        setProfile(customEvent.detail)
        setAvatarError(false)
      }
    }

    window.addEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdate)
    return () => window.removeEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdate)
  }, [])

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

  const selectedBuiltIn = BUILT_IN_AVATARS.find((a) => a.id === profile?.avatarChoice)
  const hasCustomAvatar = Boolean(profile?.avatarUrl) && !avatarError
  const initial = profile?.displayName ? profile.displayName.charAt(0).toUpperCase() : 'U'

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1C1A] text-[#263633] dark:text-[#EEF4EF] flex flex-col font-sans">
      <DashboardHeader
        userEmail={profile?.email}
        userName={profile?.displayName || undefined}
      />

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#697873] dark:text-[#8FA69F]">
          <Link href="/dashboard" className="hover:text-[#237C70] transition-colors flex items-center gap-1">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Dashboard</span>
          </Link>
          <span>/</span>
          <span className="font-semibold text-[#123F3A] dark:text-[#EEF4EF]">Profile &amp; Security</span>
        </div>

        {/* User Hero Identity Card */}
        <div className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 sm:p-8 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5 min-w-0">
            {/* User Avatar with Edit Overlay */}
            <div className="relative group shrink-0">
              <div className="h-20 w-20 rounded-2xl overflow-hidden bg-gradient-to-tr from-[#123F3A] to-[#237C70] text-[#DDF2E8] font-bold text-3xl flex items-center justify-center shadow-md">
                {hasCustomAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile?.avatarUrl || ''}
                    alt={profile?.displayName || 'Personal avatar'}
                    onError={() => setAvatarError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : selectedBuiltIn ? (
                  <span className="text-3xl">{selectedBuiltIn.symbol}</span>
                ) : (
                  <span>{initial}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(true)}
                className="absolute inset-0 bg-black/40 text-white rounded-2xl opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                title="Change Avatar or Edit Profile"
              >
                <Camera className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                {profile?.displayName ? (
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#123F3A] dark:text-[#EEF4EF] truncate capitalize">
                    {profile.displayName}
                  </h1>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(true)}
                    className="text-lg sm:text-xl font-bold text-[#237C70] dark:text-[#38A394] hover:underline"
                  >
                    Set up your display name &rarr;
                  </button>
                )}

                <span className="inline-flex items-center rounded-full bg-[#DDF2E8] dark:bg-[#193833] px-2.5 py-0.5 text-[10px] font-bold text-[#123F3A] dark:text-[#DDF2E8] border border-[#237C70]/20 shrink-0">
                  <ShieldCheck className="mr-1 h-3 w-3 text-[#237C70]" /> Master Vault
                </span>
              </div>

              {profile?.fullName && (
                <p className="text-xs font-medium text-[#123F3A] dark:text-[#EEF4EF]">
                  Legal Name: <span className="font-semibold">{profile.fullName}</span>
                </p>
              )}

              <p className="text-xs text-[#697873] dark:text-[#8FA69F] truncate">
                Account Email: {profile?.email || 'Authenticated User'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#237C70] hover:bg-[#123F3A] text-white px-5 py-2.5 text-xs font-semibold shadow-sm active:scale-[0.98] transition-all"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit Profile</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={isLoggingOut}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 active:scale-[0.98] transition-all shadow-sm disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{isLoggingOut ? 'Signing out...' : 'Sign Out'}</span>
            </button>
          </div>
        </div>

        {/* Vault Statistics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-5 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-[#697873] dark:text-[#8FA69F] uppercase tracking-wider">
              Family Members
            </span>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black text-[#123F3A] dark:text-[#EEF4EF]">{memberCount}</p>
              <span className="text-xs text-[#697873]">profiles managed</span>
            </div>
            <Link
              href="/dashboard/members"
              className="text-xs font-bold text-[#237C70] hover:text-[#123F3A] inline-block pt-1"
            >
              Manage Profiles &rarr;
            </Link>
          </div>

          <div className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-5 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-[#697873] dark:text-[#8FA69F] uppercase tracking-wider">
              Digitized Reports
            </span>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black text-[#123F3A] dark:text-[#EEF4EF]">{reportCount}</p>
              <span className="text-xs text-[#697873]">clinical records</span>
            </div>
            <Link
              href="/dashboard/documents"
              className="text-xs font-bold text-[#237C70] hover:text-[#123F3A] inline-block pt-1"
            >
              Browse Documents &rarr;
            </Link>
          </div>

          <div className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-5 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-[#697873] dark:text-[#8FA69F] uppercase tracking-wider">
              Vault Encryption
            </span>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">AES-256</p>
              <span className="text-xs text-[#697873]">RLS active</span>
            </div>
            <p className="text-[11px] text-[#697873] dark:text-[#8FA69F] pt-1">Private Supabase Storage</p>
          </div>
        </div>

        {/* Security & Access Policies Card */}
        <div className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 sm:p-8 shadow-card space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[#123F3A] dark:text-[#EEF4EF]">
              Security &amp; Data Governance
            </h2>
            <p className="text-xs text-[#697873] dark:text-[#8FA69F]">
              Your health information is isolated by PostgreSQL Row-Level Security policies.
            </p>
          </div>

          <div className="divide-y divide-[#E3EAE5] dark:divide-white/5 text-xs">
            <div className="py-3 flex items-center justify-between">
              <div>
                <span className="font-bold text-[#123F3A] dark:text-[#EEF4EF]">Session Persistence</span>
                <p className="text-[11px] text-[#697873] dark:text-[#8FA69F]">
                  Supabase Auth Cookie with automated HTTP-only JWT token refresh
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5 font-bold text-[10px]">
                Active
              </span>
            </div>

            <div className="py-3 flex items-center justify-between">
              <div>
                <span className="font-bold text-[#123F3A] dark:text-[#EEF4EF]">Password &amp; Credentials</span>
                <p className="text-[11px] text-[#697873] dark:text-[#8FA69F]">
                  Update master password or trigger reset verification link
                </p>
              </div>
              <Link
                href="/reset-password"
                className="rounded-xl border border-[#E3EAE5] dark:border-white/10 px-3 py-1.5 font-semibold text-[#123F3A] dark:text-[#EEF4EF] hover:bg-[#EEF4EF] transition-colors"
              >
                Change Password
              </Link>
            </div>

            <div className="py-3 flex items-center justify-between">
              <div>
                <span className="font-bold text-[#123F3A] dark:text-[#EEF4EF]">Emergency Access Link</span>
                <p className="text-[11px] text-[#697873] dark:text-[#8FA69F]">
                  Generate dynamic time-limited QR access token for first responders
                </p>
              </div>
              <Link
                href="/dashboard/emergency"
                className="rounded-xl border border-[#E3EAE5] dark:border-white/10 px-3 py-1.5 font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 transition-colors"
              >
                Configure Pass
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        initialProfile={profile}
        onProfileSaved={(updated) => setProfile(updated)}
      />
    </div>
  )
}
