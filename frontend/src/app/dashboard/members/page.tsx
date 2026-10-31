'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Users,
  Plus,
  ArrowLeft,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react'
import { DashboardHeader } from '@/components/DashboardHeader'
import { FamilyMemberCard } from '@/components/FamilyMemberCard'
import { FamilyMemoryCard } from '@/components/FamilyMemoryCard'
import { FamilyPhotoStudio } from '@/components/FamilyPhotoStudio'
import { AddMemberModal } from '@/components/AddMemberModal'
import { EditMemberModal } from '@/components/EditMemberModal'
import { DeleteMemberConfirmModal } from '@/components/DeleteMemberConfirmModal'
import { supabase } from '@/lib/supabase'
import {
  fetchFamilyMembers,
  createFamilyMember,
  updateFamilyMember,
  deleteFamilyMember,
} from '@/lib/services/family-members'
import { FamilyMember } from '@/lib/mock-data'

export default function FamilyMembersPage() {
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [userEmail, setUserEmail] = useState<string | null>(null)

  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<FamilyMember | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<FamilyMember | null>(null)
  const [isStudioOpen, setIsStudioOpen] = useState(false)

  const loadMembers = async () => {
    try {
      setIsLoading(true)
      setError(null)
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        setUserEmail(user.email || null)
        const members = await fetchFamilyMembers()
        setFamilyMembers(members)
      } else if (process.env.NEXT_PUBLIC_SCREENSHOT_MODE === '1') {
        const { INITIAL_FAMILY_MEMBERS: mockMems } = await import('@/lib/mock-data')
        setUserEmail('rajesh.sharma@healthvault.org')
        setFamilyMembers(mockMems)
      } else {
        setError('Authentication required to access family profiles.')
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load family members'
      console.error('Error fetching members:', err)
      setError(msg)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadMembers()
  }, [])

  const handleAddSubmit = async (payload: {
    name: string
    relation: string
    dateOfBirth?: string
    bloodGroup?: FamilyMember['bloodGroup']
    allergies?: string
    username?: string
  }) => {
    const created = await createFamilyMember(payload)
    setFamilyMembers((prev) => [created, ...prev])
  }

  const handleEditSave = async (
    id: string,
    payload: {
      name: string
      relation: string
      dateOfBirth?: string
      bloodGroup: FamilyMember['bloodGroup']
      allergies?: string
      username?: string | null
      avatarUrl?: string | null
    }
  ) => {
    const updated = await updateFamilyMember(id, payload)
    setFamilyMembers((prev) => prev.map((m) => (m.id === id ? updated : m)))
  }

  const handleDeleteConfirm = async (id: string) => {
    await deleteFamilyMember(id)
    setFamilyMembers((prev) => prev.filter((m) => m.id !== id))
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1C1A] text-[#263633] dark:text-[#EEF4EF] flex flex-col font-sans">
      <DashboardHeader userEmail={userEmail} />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 pb-28 lg:pb-8 sm:px-6 lg:px-8 space-y-6">
        {/* Breadcrumb & Sub-Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#697873] dark:text-[#8FA69F]">
              <Link href="/dashboard" className="hover:text-[#237C70] transition-colors flex items-center gap-1">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Dashboard</span>
              </Link>
              <span>/</span>
              <span className="font-semibold text-[#123F3A] dark:text-[#EEF4EF]">Family Members</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#123F3A] dark:text-[#EEF4EF]">
              Family Member Profiles
            </h1>
            <p className="text-xs sm:text-sm text-[#697873] dark:text-[#8FA69F]">
              Manage health baselines, clinical allergies, emergency contacts, and personalized records for all family members.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={loadMembers}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] px-4 py-2 text-xs font-semibold text-[#697873] hover:text-[#123F3A] hover:bg-[#EEF4EF] transition-all shadow-sm active:scale-[0.98] disabled:opacity-50"
              title="Refresh profiles"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#006241] hover:bg-[#004e34] px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm active:scale-95 transition-all"
            >
              <Plus className="h-4 w-4 text-[#E3FAF2]" />
              <span>Add Member</span>
            </button>
          </div>
        </div>

        {/* Status / Error Banner */}
        {error && (
          <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/30 p-4 flex items-center justify-between text-xs text-rose-800 dark:text-rose-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={loadMembers}
              className="font-bold underline hover:text-rose-900 ml-4 shrink-0"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Family Memories Frame Highlight */}
        <FamilyMemoryCard onOpenStudio={() => setIsStudioOpen(true)} />

        {/* Member Cards Grid */}
        {isLoading ? (
          <div className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-12 text-center shadow-card">
            <Loader2 className="h-8 w-8 text-[#237C70] animate-spin mx-auto mb-3" />
            <p className="text-sm font-semibold text-[#123F3A] dark:text-[#EEF4EF]">Loading family members...</p>
            <p className="text-xs text-[#697873] dark:text-[#8FA69F] mt-1">Connecting to private healthcare database</p>
          </div>
        ) : familyMembers.length === 0 ? (
          <div className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-12 text-center shadow-card space-y-4">
            <div className="h-14 w-14 rounded-2xl bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394] flex items-center justify-center mx-auto">
              <Users className="h-7 w-7" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#123F3A] dark:text-[#EEF4EF]">No Family Members Added Yet</h3>
              <p className="text-xs text-[#697873] dark:text-[#8FA69F] max-w-md mx-auto mt-1">
                Add your parents, spouse, children, or yourself to centralize medical records and monitor vitals in one sanctuary.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#006241] text-white px-5 py-2.5 text-xs font-semibold shadow-sm hover:bg-[#004e34] transition-all active:scale-95"
            >
              <Plus className="h-4 w-4" />
              <span>Create First Profile</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {familyMembers.map((member) => (
              <FamilyMemberCard
                key={member.id}
                member={member}
                onEdit={(m) => setEditTarget(m)}
                onDelete={(m) => setDeleteTarget(m)}
              />
            ))}
          </div>
        )}
      </main>

      {/* Add / Edit / Delete Modals */}
      <AddMemberModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onAddMember={handleAddSubmit}
      />

      <EditMemberModal
        isOpen={Boolean(editTarget)}
        member={editTarget}
        onClose={() => setEditTarget(null)}
        onSave={handleEditSave}
      />

      <DeleteMemberConfirmModal
        isOpen={Boolean(deleteTarget)}
        member={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirmDelete={handleDeleteConfirm}
      />

      {/* Family Photo Memories Studio Modal */}
      <FamilyPhotoStudio
        isModal
        isOpen={isStudioOpen}
        onClose={() => setIsStudioOpen(false)}
      />
    </div>
  )
}
