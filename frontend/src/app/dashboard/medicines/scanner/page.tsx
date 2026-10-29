'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  User,
  Sparkles,
} from 'lucide-react'
import { fetchFamilyMembers } from '@/lib/services/family-members'
import { FamilyMember } from '@/lib/mock-data'
import { DashboardHeader } from '@/components/DashboardHeader'
import { MedicineScanner } from '@/components/MedicineScanner'
import { supabase } from '@/lib/supabase'

function MedicineScannerContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialMemberId = searchParams?.get('memberId') || ''

  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [members, setMembers] = useState<FamilyMember[]>([])
  const [selectedMemberId, setSelectedMemberId] = useState<string>(initialMemberId)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (isMounted && user) {
        setUserEmail(user.email || null)
      }
    })
    fetchFamilyMembers()
      .then((data) => {
        if (isMounted) {
          setMembers(data)
          if (data.length > 0 && !initialMemberId) {
            setSelectedMemberId(data[0].id)
          }
          setIsLoading(false)
        }
      })
      .catch((err) => {
        console.error('Failed to load family members:', err)
        if (isMounted) setIsLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [initialMemberId])

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1C1A] text-[#263633] dark:text-[#EEF4EF] font-sans transition-colors pb-24 lg:pb-12">
      <DashboardHeader userEmail={userEmail} />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 lg:pb-8 space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href="/dashboard/medicines"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-teal-600 dark:hover:text-teal-400 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Medicines</span>
          </Link>

          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-teal-600" />
            <span>₹0 Free In-Browser OCR</span>
          </span>
        </div>

        {/* Member Selector Bar */}
        <div className="bg-white dark:bg-[#122825] p-4 rounded-2xl border border-[#E3EAE5] dark:border-white/10 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <User className="h-4 w-4" />
            </div>
            <div>
              <label htmlFor="member-select" className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                Assign to Family Member
              </label>
              <p className="text-[11px] text-slate-500">
                Extracted medicine and reminders will be linked to this member
              </p>
            </div>
          </div>

          <select
            id="member-select"
            value={selectedMemberId}
            onChange={(e) => setSelectedMemberId(e.target.value)}
            disabled={isLoading || members.length === 0}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500 max-w-xs"
          >
            {members.length === 0 ? (
              <option value="">{isLoading ? 'Loading members...' : 'No family members found'}</option>
            ) : (
              members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.relationship || 'Self'})
                </option>
              ))
            )}
          </select>
        </div>

        {/* Full Interactive Medicine Scanner */}
        <MedicineScanner
          memberId={selectedMemberId}
          onMedicineAdded={() => {
            router.push('/dashboard/medicines')
          }}
        />
      </main>
    </div>
  )
}

export default function MedicineScannerPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500 text-xs">Loading medicine scanner...</div>}>
      <MedicineScannerContent />
    </Suspense>
  )
}
