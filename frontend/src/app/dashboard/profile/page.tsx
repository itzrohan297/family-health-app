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
      if (userProfile) {
        setProfile(userProfile)
        setAvatarError(false)
        const members = await fetchFamilyMembers()
        setMemberCount(members.length)
        const reports = await fetchHealthReports()
        setReportCount(reports.length)
      } else if (process.env.NEXT_PUBLIC_SCREENSHOT_MODE === '1') {
        setProfile({
          id: 'demo-user-id',
          fullName: 'Rajesh Sharma',
          displayName: 'Rajesh Sharma',
          email: 'rajesh.sharma@healthvault.org',
          avatarChoice: 'sage_healer',
          isProfileSetup: true,
        })
        setMemberCount(4)
        setReportCount(12)
      }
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
    <div className="min-h-screen bg-[#F7F1E8] dark:bg-[#0F2420] text-[#1D1D1F] dark:text-[#F5F5F7] flex flex-col font-sans">
      <DashboardHeader
        userEmail={profile?.email}
        userName={profile?.displayName || undefined}
      />

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#64666A] dark:text-[#868685]">
          <Link href="/dashboard" className="hover:text-[#006241] transition-colors flex items-center gap-1">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Dashboard</span>
          </Link>
          <span>/</span>
          <span className="font-semibold text-[#1D1D1F] dark:text-white">Profile &amp; Security</span>
        </div>

        {/* User Hero Identity Card */}
        <div className="rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5 min-w-0">
            {/* User Avatar with Edit Overlay */}
            <div className="relative group shrink-0">
              <div className="h-20 w-20 rounded-2xl overflow-hidden bg-gradient-to-tr from-[#123F3A] to-[#006241] text-[#E3FAF2] font-bold text-3xl flex items-center justify-center shadow-md">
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
                className="absolute inset-0 bg-black/40 text-white rounded-2xl opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                title="Change Avatar or Edit Profile"
              >
                <Camera className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                {profile?.displayName ? (
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1D1D1F] dark:text-white truncate capitalize">
                    {profile.displayName}
                  </h1>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(true)}
                    className="text-lg sm:text-xl font-bold text-[#006241] dark:text-[#9FE870] hover:underline cursor-pointer"
                  >
                    Set up your display name &rarr;
                  </button>
                )}

                <span className="inline-flex items-center rounded-full bg-[#E3FAF2] dark:bg-[#123F3A] px-2.5 py-0.5 text-[10px] font-bold text-[#006241] dark:text-[#9FE870] border border-[#006241]/20 shrink-0">
                  <ShieldCheck className="mr-1 h-3 w-3 text-[#006241]" /> Master Vault
                </span>
              </div>

              {profile?.fullName && (
                <p className="text-xs font-medium text-[#1D1D1F] dark:text-white">
                  Legal Name: <span className="font-semibold">{profile.fullName}</span>
                </p>
              )}

              <p className="text-xs text-[#64666A] dark:text-[#868685] truncate">
                Account Email: {profile?.email || 'Authenticated User'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#006241] hover:bg-[#123F3A] text-white px-5 py-2.5 text-xs font-semibold shadow-sm active:scale-95 transition-all cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit Profile</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={isLoggingOut}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 active:scale-95 transition-all shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{isLoggingOut ? 'Signing out...' : 'Sign Out'}</span>
            </button>
          </div>
        </div>

        {/* Vault Statistics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-5 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-[#64666A] dark:text-[#868685] uppercase tracking-wider">
              Family Members
            </span>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black text-[#1D1D1F] dark:text-white">{memberCount}</p>
              <span className="text-xs text-[#64666A] dark:text-[#868685]">profiles managed</span>
            </div>
            <Link
              href="/dashboard/members"
              className="text-xs font-bold text-[#006241] hover:underline inline-block pt-1"
            >
              Manage Profiles &rarr;
            </Link>
          </div>

          <div className="rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-5 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-[#64666A] dark:text-[#868685] uppercase tracking-wider">
              Digitized Reports
            </span>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black text-[#1D1D1F] dark:text-white">{reportCount}</p>
              <span className="text-xs text-[#64666A] dark:text-[#868685]">clinical records</span>
            </div>
            <Link
              href="/dashboard/documents"
              className="text-xs font-bold text-[#006241] hover:underline inline-block pt-1"
            >
              Browse Documents &rarr;
            </Link>
          </div>

          <div className="rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-5 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-[#64666A] dark:text-[#868685] uppercase tracking-wider">
              Vault Encryption
            </span>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black text-[#006241] dark:text-[#9FE870]">AES-256</p>
              <span className="text-xs text-[#64666A] dark:text-[#868685]">RLS active</span>
            </div>
            <p className="text-[11px] text-[#64666A] dark:text-[#868685] pt-1">Private Supabase Storage</p>
          </div>
        </div>

        {/* Security & Access Policies Card */}
        <div className="rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-6 sm:p-8 shadow-sm space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[#1D1D1F] dark:text-white">
              Security &amp; Data Governance
            </h2>
            <p className="text-xs text-[#64666A] dark:text-[#868685]">
              Your health information is isolated by PostgreSQL Row-Level Security policies.
            </p>
          </div>

          <div className="divide-y divide-[#E1DCD3] dark:divide-white/5 text-xs">
            <div className="py-3 flex items-center justify-between">
              <div>
                <span className="font-bold text-[#1D1D1F] dark:text-white">Session Persistence</span>
                <p className="text-[11px] text-[#64666A] dark:text-[#868685]">
                  Supabase Auth Cookie with automated HTTP-only JWT token refresh
                </p>
              </div>
              <span className="rounded-full bg-[#E3FAF2] dark:bg-[#123F3A] text-[#006241] dark:text-[#9FE870] px-2.5 py-0.5 font-bold text-[10px]">
                Active
              </span>
            </div>

            <div className="py-3 flex items-center justify-between">
              <div>
                <span className="font-bold text-[#1D1D1F] dark:text-white">Password &amp; Credentials</span>
                <p className="text-[11px] text-[#64666A] dark:text-[#868685]">
                  Update master password or trigger reset verification link
                </p>
              </div>
              <Link
                href="/reset-password"
                className="rounded-xl border border-[#E1DCD3] dark:border-white/10 px-3 py-1.5 font-semibold text-[#1D1D1F] dark:text-white hover:bg-[#F6F5F4] transition-colors"
              >
                Change Password
              </Link>
            </div>

            <div className="py-3 flex items-center justify-between">
              <div>
                <span className="font-bold text-[#1D1D1F] dark:text-white">Emergency Access Link</span>
                <p className="text-[11px] text-[#64666A] dark:text-[#868685]">
                  Generate dynamic time-limited QR access token for first responders
                </p>
              </div>
              <Link
                href="/dashboard/emergency"
                className="rounded-xl border border-rose-200 dark:border-rose-900 px-3 py-1.5 font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 transition-colors"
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
