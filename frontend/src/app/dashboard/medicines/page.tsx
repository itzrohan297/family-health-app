'use client'

import React, { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import {
  Pill,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Plus,
  Check,
  Edit3,
  X,
  User,
  ExternalLink,
  ShieldCheck,
  Bell,
  RefreshCw,
  Calendar,
  ToggleLeft,
  ToggleRight,
  History as HistoryIcon,
  Filter,
  Camera,
  Search,
} from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { fetchFamilyMembers } from '@/lib/services/family-members'
import { FamilyMember } from '@/lib/mock-data'
import {
  MedicineItem,
  TodayDoseItem,
  DoseHistoryItem,
  fetchMedicines,
  confirmMedicine,
  createManualMedicine,
  updateMedicineStatus,
  ignoreMedicine,
  saveMedicineReminders,
  toggleMedicineReminder,
  fetchTodaysDoses,
  logDoseAction,
  fetchDoseHistory,
} from '@/lib/services/medicines'
import { DrugInteractionCheckItem, fetchMemberInteractions } from '@/lib/services/drug-interactions'
import { DrugSafetyInspector } from '@/components/DrugSafetyInspector'
import { DashboardHeader } from '@/components/DashboardHeader'
import { supabase } from '@/lib/supabase'
import { triggerWhatsAppReminder } from '@/lib/services/whatsapp'

export default function MedicinesPage() {
  const { t } = useTranslation()
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [members, setMembers] = useState<FamilyMember[]>([])
  const [selectedMemberId, setSelectedMemberId] = useState<string>('')

  const [activeTab, setActiveTab] = useState<'today' | 'pending' | 'active' | 'history' | 'completed' | 'traceability'>('today')
  const [medicines, setMedicines] = useState<MedicineItem[]>([])
  const [todaysDoses, setTodaysDoses] = useState<TodayDoseItem[]>([])
  const [doseHistory, setDoseHistory] = useState<DoseHistoryItem[]>([])
  const [historyMedicineFilter, setHistoryMedicineFilter] = useState<string>('ALL')
  const [interactionChecks, setInteractionChecks] = useState<DrugInteractionCheckItem[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [searchQuery, setSearchQuery] = useState<string>('')

  // Modals state
  const [selectedMedForConfirm, setSelectedMedForConfirm] = useState<MedicineItem | null>(null)
  const [editFormData, setEditFormData] = useState<{
    medicine_name: string
    dosage: string
    strength: string
    form: string
    frequency: string
    instructions: string
    prescribing_doctor: string
    start_date: string
    end_date: string
  }>({
    medicine_name: '',
    dosage: '',
    strength: '',
    form: '',
    frequency: '',
    instructions: '',
    prescribing_doctor: '',
    start_date: '',
    end_date: '',
  })

  const [selectedMedForReminder, setSelectedMedForReminder] = useState<MedicineItem | null>(null)
  const [reminderTimes, setReminderTimes] = useState<string[]>(['08:00'])
  const [newTimeInput, setNewTimeInput] = useState<string>('12:00')
  const [sendingWhatsAppTest, setSendingWhatsAppTest] = useState<boolean>(false)
  const [whatsAppTestStatus, setWhatsAppTestStatus] = useState<string | null>(null)

  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false)
  const [addFormData, setAddFormData] = useState({
    medicine_name: '',
    dosage: '',
    strength: '',
    form: 'Tablet',
    frequency: 'Once daily',
    instructions: '',
    prescribing_doctor: '',
    start_date: new Date().toISOString().split('T')[0],
    end_date: '',
  })

  // Load family members & auth user
  useEffect(() => {
    async function loadMembers() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          setUserEmail(user.email || null)
        }
        const data = await fetchFamilyMembers()
        setMembers(data)
        if (data.length > 0) {
          setSelectedMemberId(data[0].id)
        }
      } catch (err) {
        console.error('Error loading family members:', err)
      }
    }
    loadMembers()
  }, [])

  // Load medicines, reminders, today's doses, and dose history for selected family member
  const loadMemberMedicines = useCallback(async () => {
    if (!selectedMemberId) return
    try {
      setIsLoading(true)
      let [allMeds, todayData, histData, checks] = await Promise.all([
        fetchMedicines(selectedMemberId),
        fetchTodaysDoses(selectedMemberId),
        fetchDoseHistory(selectedMemberId, historyMedicineFilter === 'ALL' ? undefined : historyMedicineFilter),
        fetchMemberInteractions(selectedMemberId),
      ])
      if (allMeds.length === 0 && process.env.NEXT_PUBLIC_SCREENSHOT_MODE === '1') {
        allMeds = [
          {
            id: 'm1',
            member_id: selectedMemberId,
            medicine_name: 'Metformin Hydrochloride',
            dosage: '500 mg',
            strength: '500 mg',
            form: 'Tablet',
            frequency: 'Twice daily',
            instructions: 'Take after breakfast and dinner',
            prescribing_doctor: 'Dr. Anita Desai',
            status: 'active',
            is_active: true,
            reminders: ['08:00', '20:00'],
            created_at: new Date().toISOString(),
          },
          {
            id: 'm2',
            member_id: selectedMemberId,
            medicine_name: 'Telmisartan 40mg',
            dosage: '40 mg',
            strength: '40 mg',
            form: 'Tablet',
            frequency: 'Once daily',
            instructions: 'Take in the morning',
            prescribing_doctor: 'Dr. Vikram Seth',
            status: 'active',
            is_active: true,
            reminders: ['09:00'],
            created_at: new Date().toISOString(),
          }
        ]
        todayData = [
          { id: 'd1', medicine_id: 'm1', medicine_name: 'Metformin 500mg', dosage: '500mg', family_member_id: selectedMemberId, scheduled_date: new Date().toISOString().split('T')[0], scheduled_time: '08:00', status: 'TAKEN', actual_action_time: '08:15 AM', timezone: 'Asia/Kolkata' },
          { id: 'd2', medicine_id: 'm2', medicine_name: 'Telmisartan 40mg', dosage: '40mg', family_member_id: selectedMemberId, scheduled_date: new Date().toISOString().split('T')[0], scheduled_time: '09:00', status: 'UPCOMING', timezone: 'Asia/Kolkata' },
          { id: 'd3', medicine_id: 'm1', medicine_name: 'Metformin 500mg', dosage: '500mg', family_member_id: selectedMemberId, scheduled_date: new Date().toISOString().split('T')[0], scheduled_time: '20:00', status: 'UPCOMING', timezone: 'Asia/Kolkata' },
        ]
      }
      setMedicines(allMeds)
      setTodaysDoses(todayData)
      setDoseHistory(histData)
      setInteractionChecks(checks)
    } catch (err) {
      console.error('Error loading medicines data:', err)
    } finally {
      setIsLoading(false)
    }
  }, [selectedMemberId, historyMedicineFilter])

  useEffect(() => {
    if (selectedMemberId) {
      const timer = setTimeout(() => {
        void loadMemberMedicines()
      }, 0)
      return () => clearTimeout(timer)
    }
  }, [selectedMemberId, historyMedicineFilter, loadMemberMedicines])

  // Filtered lists with real instant search
  const queryLower = searchQuery.toLowerCase().trim()
  const filterBySearch = (list: MedicineItem[]) => {
    if (!queryLower) return list
    return list.filter((m) =>
      m.medicine_name.toLowerCase().includes(queryLower) ||
      (m.generic_name && m.generic_name.toLowerCase().includes(queryLower)) ||
      (m.prescribing_doctor && m.prescribing_doctor.toLowerCase().includes(queryLower)) ||
      (m.instructions && m.instructions.toLowerCase().includes(queryLower))
    )
  }

  const pendingMedicines = filterBySearch(medicines.filter((m) => m.status === 'needs_confirmation'))
  const activeMedicines = filterBySearch(medicines.filter((m) => m.status === 'active'))
  const archivedMedicines = filterBySearch(medicines.filter((m) => m.status === 'completed' || m.status === 'stopped'))

  // Dose action handlers
  const handleMarkDoseTaken = async (dose: TodayDoseItem) => {
    try {
      await logDoseAction(dose.medicine_id, {
        scheduled_date: dose.scheduled_date,
        scheduled_time: dose.scheduled_time,
        action: 'taken',
        timezone: dose.timezone,
      })
      loadMemberMedicines()
    } catch (err) {
      console.error('Failed to log dose taken:', err)
    }
  }

  const handleMarkDoseSkipped = async (dose: TodayDoseItem) => {
    try {
      await logDoseAction(dose.medicine_id, {
        scheduled_date: dose.scheduled_date,
        scheduled_time: dose.scheduled_time,
        action: 'skipped',
        timezone: dose.timezone,
      })
      loadMemberMedicines()
    } catch (err) {
      console.error('Failed to log dose skipped:', err)
    }
  }

  // Toggle reminder enabled status
  const handleToggleReminderEnabled = async (medicineId: string, reminderTime: string, currentEnabled: boolean) => {
    try {
      await toggleMedicineReminder(medicineId, reminderTime, !currentEnabled)
      loadMemberMedicines()
    } catch (err) {
      console.error('Failed to toggle reminder:', err)
    }
  }

  // Open confirmation modal
  const handleOpenConfirmModal = (med: MedicineItem) => {
    setSelectedMedForConfirm(med)
    setEditFormData({
      medicine_name: med.medicine_name || '',
      dosage: med.dosage || '',
      strength: med.strength || '',
      form: med.form || 'Tablet',
      frequency: med.frequency || 'Once daily',
      instructions: med.instructions || '',
      prescribing_doctor: med.prescribing_doctor || '',
      start_date: med.start_date || new Date().toISOString().split('T')[0],
      end_date: med.end_date || '',
    })
  }

  // Confirm medicine action
  const handleConfirmSubmit = async (withEdits = false) => {
    if (!selectedMedForConfirm) return
    try {
      await confirmMedicine(selectedMedForConfirm.id, {
        medicine_name: editFormData.medicine_name,
        dosage: editFormData.dosage,
        strength: editFormData.strength,
        form: editFormData.form,
        frequency: editFormData.frequency,
        instructions: editFormData.instructions,
        prescribing_doctor: editFormData.prescribing_doctor,
        start_date: editFormData.start_date,
        end_date: editFormData.end_date,
        is_user_edited: withEdits,
      })
      setSelectedMedForConfirm(null)
      loadMemberMedicines()
    } catch (err) {
      console.error('Failed to confirm medicine:', err)
      alert('Error confirming medicine. Please try again.')
    }
  }

  // Handle Ignore
  const handleIgnore = async (medId: string) => {
    if (!confirm('Are you sure you want to ignore this extracted medicine?')) return
    try {
      await ignoreMedicine(medId)
      loadMemberMedicines()
    } catch (err) {
      console.error('Failed to ignore medicine:', err)
    }
  }

  // Handle Status Toggle
  const handleStatusChange = async (medId: string, newStatus: 'active' | 'completed' | 'stopped') => {
    try {
      await updateMedicineStatus(medId, newStatus)
      loadMemberMedicines()
    } catch (err) {
      console.error('Failed to update status:', err)
    }
  }

  // Open Reminder Schedule modal
  const handleOpenReminderModal = (med: MedicineItem) => {
    setSelectedMedForReminder(med)
    setReminderTimes(med.reminders && med.reminders.length > 0 ? med.reminders : ['08:00'])
  }

  const handleSaveReminders = async () => {
    if (!selectedMedForReminder) return
    try {
      await saveMedicineReminders(selectedMedForReminder.id, reminderTimes)
      setSelectedMedForReminder(null)
      loadMemberMedicines()
    } catch (err) {
      console.error('Failed to save reminders:', err)
    }
  }

  const handleAddReminderTime = () => {
    if (newTimeInput && !reminderTimes.includes(newTimeInput)) {
      setReminderTimes([...reminderTimes, newTimeInput].sort())
    }
  }

  const handleRemoveReminderTime = (timeStr: string) => {
    setReminderTimes(reminderTimes.filter((t) => t !== timeStr))
  }

  const handleSendWhatsAppReminderTest = async () => {
    if (!selectedMedForReminder) return
    setSendingWhatsAppTest(true)
    setWhatsAppTestStatus(null)
    try {
      const selectedMemberObj = members.find((m: FamilyMember) => m.id === selectedMemberId)
      await triggerWhatsAppReminder({
        medicine_name: selectedMedForReminder.medicine_name,
        dosage: selectedMedForReminder.dosage || undefined,
        instructions: selectedMedForReminder.instructions || undefined,
        scheduled_time: reminderTimes[0] || '08:00',
        member_name: selectedMemberObj?.name || 'Sanctuary Member',
        medicine_id: selectedMedForReminder.id,
      })
      setWhatsAppTestStatus('Reminder dispatched to your linked WhatsApp!')
      setTimeout(() => setWhatsAppTestStatus(null), 4000)
    } catch (err: unknown) {
      setWhatsAppTestStatus(err instanceof Error ? err.message : 'Could not dispatch WhatsApp reminder')
    } finally {
      setSendingWhatsAppTest(false)
    }
  }

  // Add Manual Medicine
  const handleCreateManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMemberId || !addFormData.medicine_name.trim()) return
    try {
      await createManualMedicine({
        member_id: selectedMemberId,
        ...addFormData,
      })
      setIsAddModalOpen(false)
      setAddFormData({
        medicine_name: '',
        dosage: '',
        strength: '',
        form: 'Tablet',
        frequency: 'Once daily',
        instructions: '',
        prescribing_doctor: '',
        start_date: new Date().toISOString().split('T')[0],
        end_date: '',
      })
      loadMemberMedicines()
    } catch (err) {
      console.error('Failed to create medicine:', err)
      alert('Error saving medicine.')
    }
  }

  const selectedMemberName = members.find((m) => m.id === selectedMemberId)?.name || 'Family Member'

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1C1A] text-[#263633] dark:text-[#EEF4EF] flex flex-col font-sans">
      <DashboardHeader userEmail={userEmail} />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 pb-28 sm:p-6 md:p-8 space-y-6">
        {/* Top Banner Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 shadow-card">
          <div className="space-y-1">
            <div className="flex items-center space-x-2.5">
              <div className="p-2.5 bg-[#DDF2E8] dark:bg-[#193833] rounded-2xl text-[#237C70] dark:text-[#38A394]">
                <Pill className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-extrabold text-[#123F3A] dark:text-[#EEF4EF] tracking-tight">
                {t('navMedicines', 'Medicines')} &amp; {t('reminders', 'Reminders')}
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-[#697873] dark:text-[#8FA69F]">
              Real daily dosage schedule, dose logging, document-detected prescription review, and reminder history.
            </p>
          </div>

        {/* Member Dropdown & Action */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#697873]" />
            <select
              value={selectedMemberId}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              className="pl-9 pr-8 py-2 bg-[#EEF4EF] dark:bg-[#193833] text-[#123F3A] dark:text-[#EEF4EF] text-xs sm:text-sm font-semibold rounded-full border border-[#E3EAE5] dark:border-white/10 focus:ring-2 focus:ring-[#237C70] outline-none cursor-pointer"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.relationship})
                </option>
              ))}
            </select>
          </div>

          <Link
            href={selectedMemberId ? `/dashboard/medicines/scanner?memberId=${selectedMemberId}` : '/dashboard/medicines/scanner'}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#006241] hover:bg-[#004e34] text-white font-semibold text-xs sm:text-sm rounded-full transition-all active:scale-95 shadow-sm"
          >
            <Camera className="w-4 h-4" />
            <span>Scan Medicine</span>
          </Link>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#123F3A] hover:bg-[#0c2e2a] text-white font-semibold text-xs sm:text-sm rounded-full transition-all active:scale-95 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Medicine</span>
          </button>
        </div>
      </div>

      {/* Safety Assurance Banner */}
      <div className="bg-[#E3FAF2] dark:bg-[#193833]/40 border border-[#006241]/20 rounded-2xl p-4 flex items-start space-x-3 shadow-card">
        <ShieldCheck className="w-5 h-5 text-[#006241] dark:text-[#38A394] shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-[#123F3A] dark:text-[#E3FAF2]">
          <strong className="font-semibold">Safety Assurance:</strong> Document-extracted medicines never automatically start or change your dose. Explicit user confirmation is required before any detected medication becomes active.
        </div>
      </div>

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => setActiveTab('today')}
          className={`cursor-pointer bg-white dark:bg-[#16332E] p-5 rounded-2xl border transition-all duration-200 shadow-card hover:shadow-card-hover ${
            activeTab === 'today'
              ? 'border-[#006241] ring-2 ring-[#006241]/20'
              : 'border-[#E1DCD3] dark:border-white/10'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64666A] dark:text-[#8FA69F] uppercase tracking-wider">{t('reminders.todaysDoses', "Today's Medication")}</span>
            <div className="p-2 bg-[#E3FAF2] dark:bg-[#193833] rounded-xl text-[#006241] dark:text-[#38A394]">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-3xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#EEF4EF]">{todaysDoses.length}</span>
            <span className="text-xs text-[#006241] dark:text-[#38A394] font-medium">Scheduled doses</span>
          </div>
        </div>

        <div
          onClick={() => setActiveTab('pending')}
          className={`cursor-pointer bg-white dark:bg-[#16332E] p-5 rounded-2xl border transition-all duration-200 shadow-card hover:shadow-card-hover ${
            activeTab === 'pending'
              ? 'border-amber-500 ring-2 ring-amber-500/20'
              : 'border-[#E1DCD3] dark:border-white/10'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64666A] dark:text-[#8FA69F] uppercase tracking-wider">Needs Confirmation</span>
            <div className="p-2 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-3xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#EEF4EF]">{pendingMedicines.length}</span>
            <span className="text-xs text-amber-600 font-medium">From documents</span>
          </div>
        </div>

        <div
          onClick={() => setActiveTab('active')}
          className={`cursor-pointer bg-white dark:bg-[#16332E] p-5 rounded-2xl border transition-all duration-200 shadow-card hover:shadow-card-hover ${
            activeTab === 'active'
              ? 'border-[#006241] ring-2 ring-[#006241]/20'
              : 'border-[#E1DCD3] dark:border-white/10'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64666A] dark:text-[#8FA69F] uppercase tracking-wider">Active Medicines</span>
            <div className="p-2 bg-[#EEF4EF] dark:bg-[#193833] rounded-xl text-[#006241] dark:text-[#38A394]">
              <Pill className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-3xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#EEF4EF]">{activeMedicines.length}</span>
            <span className="text-xs text-[#64666A] dark:text-[#8FA69F]">Currently active</span>
          </div>
        </div>

        <div
          onClick={() => setActiveTab('history')}
          className={`cursor-pointer bg-white dark:bg-[#16332E] p-5 rounded-2xl border transition-all duration-200 shadow-card hover:shadow-card-hover ${
            activeTab === 'history'
              ? 'border-[#006241] ring-2 ring-[#006241]/20'
              : 'border-[#E1DCD3] dark:border-white/10'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64666A] dark:text-[#8FA69F] uppercase tracking-wider">{t('reminders.doseHistory', 'Dose Action History')}</span>
            <div className="p-2 bg-[#E3FAF2] dark:bg-[#193833] rounded-xl text-[#006241] dark:text-[#38A394]">
              <HistoryIcon className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-3xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#EEF4EF]">{doseHistory.length}</span>
            <span className="text-xs text-[#64666A] dark:text-[#8FA69F]">Recorded logs</span>
          </div>
        </div>
      </div>

      {/* Real Instant Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-[#64666A]" />
          <input
            type="text"
            placeholder="Search medicine name, generic composition, doctor..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-full border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] pl-10 pr-4 py-2 text-xs text-[#1D1D1F] dark:text-[#EEF4EF] placeholder:text-[#64666A] focus:border-[#006241] focus:outline-none shadow-sm"
          />
        </div>
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="text-xs text-[#006241] dark:text-[#38A394] font-semibold hover:underline self-start sm:self-center"
          >
            Clear Search
          </button>
        )}
      </div>

      {/* Navigation Tabs Bar */}
      <div className="flex items-center justify-between border-b border-[#E1DCD3] dark:border-white/10 pb-2 overflow-x-auto">
        <div className="flex items-center space-x-2 sm:space-x-3 min-w-max">
          {/* TAB 1: Today's Medication */}
          <button
            onClick={() => setActiveTab('today')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all active:scale-95 ${
              activeTab === 'today'
                ? 'bg-[#006241] text-white shadow-sm'
                : 'text-[#64666A] dark:text-[#8FA69F] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] hover:text-[#1D1D1F]'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>{t('reminders.todaysDoses', "Today's Medication")} ({todaysDoses.length})</span>
          </button>

          {/* TAB 2: Needs Confirmation */}
          <button
            onClick={() => setActiveTab('pending')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all active:scale-95 ${
              activeTab === 'pending'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-[#64666A] dark:text-[#8FA69F] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] hover:text-[#1D1D1F]'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Needs Confirmation</span>
            {pendingMedicines.length > 0 && (
              <span className="ml-1.5 px-2 py-0.5 text-xs bg-white text-amber-700 font-bold rounded-full">
                {pendingMedicines.length}
              </span>
            )}
          </button>

          {/* TAB 3: Active Medicines */}
          <button
            onClick={() => setActiveTab('active')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all active:scale-95 ${
              activeTab === 'active'
                ? 'bg-[#006241] text-white shadow-sm'
                : 'text-[#64666A] dark:text-[#8FA69F] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] hover:text-[#1D1D1F]'
            }`}
          >
            <Pill className="w-4 h-4" />
            <span>Active Medicines ({activeMedicines.length})</span>
          </button>

          {/* TAB 4: Dose History */}
          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all active:scale-95 ${
              activeTab === 'history'
                ? 'bg-[#006241] text-white shadow-sm'
                : 'text-[#64666A] dark:text-[#8FA69F] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] hover:text-[#1D1D1F]'
            }`}
          >
            <HistoryIcon className="w-4 h-4" />
            <span>{t('reminders.doseHistory', 'Dose History')}</span>
          </button>

          {/* TAB 5: History & Archive */}
          <button
            onClick={() => setActiveTab('completed')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] ${
              activeTab === 'completed'
                ? 'bg-[#123F3A] text-white shadow-sm'
                : 'text-[#697873] dark:text-[#8FA69F] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] hover:text-[#123F3A]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Completed &amp; Stopped ({archivedMedicines.length})</span>
          </button>

          {/* TAB 6: Prescription Traceability */}
          <button
            onClick={() => setActiveTab('traceability')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] ${
              activeTab === 'traceability'
                ? 'bg-[#237C70] text-white shadow-sm'
                : 'text-[#697873] dark:text-[#8FA69F] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] hover:text-[#123F3A]'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Prescription Traceability</span>
          </button>
        </div>

        <button
          onClick={loadMemberMedicines}
          className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition"
          title="Refresh"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="py-16 text-center text-slate-500 dark:text-slate-400 animate-pulse">
          Loading medication schedules &amp; reminder records for {selectedMemberName}...
        </div>
      ) : (
        <>
          {/* TAB 1: TODAY'S MEDICATION VIEW */}
          {activeTab === 'today' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {t('reminders.todaysDoses', "Today's Scheduled Medication")} ({todaysDoses.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    {t('reminders.todaysSubtitle', 'Scheduled dosage schedule, real-time status tracking, and dose recording.')}
                  </p>
                </div>

                <div className="inline-flex items-center space-x-2 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <Clock className="w-4 h-4 text-blue-500" />
                  <span>Timezone: {todaysDoses[0]?.timezone || 'UTC'}</span>
                </div>
              </div>

              {todaysDoses.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3 shadow-sm">
                  <Calendar className="w-10 h-10 text-slate-400 mx-auto" />
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {t('reminders.noDosesToday', 'No Scheduled Doses Today')}
                  </h3>
                  <p className="text-sm text-slate-500 max-w-md mx-auto">
                    {t('reminders.noDosesSubtitle', 'Select active medicines and configure daily reminder times to see your schedule.')}
                  </p>
                  <button
                    onClick={() => setActiveTab('active')}
                    className="inline-flex items-center space-x-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-sm"
                  >
                    <Pill className="w-4 h-4" />
                    <span>View Active Medicines &amp; Set Times</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {todaysDoses.map((dose) => (
                    <div
                      key={dose.id}
                      className={`bg-white dark:bg-slate-900 border-2 rounded-2xl p-5 space-y-4 shadow-sm relative transition ${
                        dose.status === 'TAKEN'
                          ? 'border-emerald-200 dark:border-emerald-950/80 bg-emerald-50/20'
                          : dose.status === 'SKIPPED'
                          ? 'border-slate-200 dark:border-slate-800 opacity-70'
                          : dose.status === 'MISSED'
                          ? 'border-rose-300 dark:border-rose-900/80 bg-rose-50/20'
                          : dose.status === 'DUE'
                          ? 'border-amber-400 ring-2 ring-amber-400/20'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          {/* STATUS BADGE */}
                          {dose.status === 'TAKEN' && (
                            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{t('reminders.taken', 'TAKEN')}</span>
                            </span>
                          )}
                          {dose.status === 'SKIPPED' && (
                            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              <X className="w-3.5 h-3.5" />
                              <span>{t('reminders.skipped', 'SKIPPED')}</span>
                            </span>
                          )}
                          {dose.status === 'MISSED' && (
                            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>{t('reminders.missed', 'MISSED')}</span>
                            </span>
                          )}
                          {dose.status === 'DUE' && (
                            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 animate-pulse">
                              <Bell className="w-3.5 h-3.5" />
                              <span>{t('reminders.due', 'DUE NOW')}</span>
                            </span>
                          )}
                          {dose.status === 'UPCOMING' && (
                            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300">
                              <Clock className="w-3.5 h-3.5" />
                              <span>{t('reminders.upcoming', 'UPCOMING')}</span>
                            </span>
                          )}

                          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-2">
                            {dose.medicine_name}
                          </h3>
                          {dose.strength && (
                            <p className="text-xs text-slate-500 font-medium">Strength: {dose.strength}</p>
                          )}
                        </div>

                        <div className="text-right">
                          <div className="text-base font-extrabold text-blue-600 dark:text-blue-400">
                            {dose.scheduled_time}
                          </div>
                          <div className="text-[10px] text-slate-400">{dose.timezone}</div>
                        </div>
                      </div>

                      {/* Details Box */}
                      <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl space-y-1">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Dosage:</span>
                          <span className="font-semibold">{dose.dosage}</span>
                        </div>
                        {dose.instructions && (
                          <div className="flex justify-between">
                            <span className="text-slate-400">Instructions:</span>
                            <span className="font-semibold">{dose.instructions}</span>
                          </div>
                        )}
                        {dose.actual_action_time && (
                          <div className="flex justify-between text-[11px] text-emerald-600 font-medium pt-1 border-t border-slate-200/40">
                            <span>Recorded Time:</span>
                            <span>{new Date(dose.actual_action_time).toLocaleTimeString()}</span>
                          </div>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="pt-2 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800">
                        {dose.source_report_id ? (
                          <Link
                            href={`/dashboard/documents?id=${dose.source_report_id}`}
                            className="inline-flex items-center space-x-1 text-xs font-semibold text-emerald-600 hover:underline"
                          >
                            <FileText className="w-3 h-3" />
                            <span>Page {dose.source_page_number || 1}</span>
                          </Link>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">User Added</span>
                        )}

                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleMarkDoseSkipped(dose)}
                            disabled={dose.status === 'SKIPPED'}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition ${
                              dose.status === 'SKIPPED'
                                ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                                : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {t('reminders.markSkipped', 'Mark Skipped')}
                          </button>

                          <button
                            onClick={() => handleMarkDoseTaken(dose)}
                            disabled={dose.status === 'TAKEN'}
                            className={`flex items-center space-x-1 px-4 py-1.5 text-xs font-semibold text-white rounded-xl transition shadow-sm ${
                              dose.status === 'TAKEN'
                                ? 'bg-emerald-400 cursor-not-allowed'
                                : 'bg-emerald-600 hover:bg-emerald-700'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{t('reminders.markTaken', 'Mark Taken')}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: NEEDS CONFIRMATION */}
          {activeTab === 'pending' && (
            <div className="space-y-4">
              {pendingMedicines.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-3">
                  <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/60 rounded-full flex items-center justify-center text-emerald-600 dark:text-emerald-400 mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    No Pending Medicines Awaiting Review
                  </h3>
                  <p className="text-sm text-slate-500 max-w-md mx-auto">
                    When you upload medical reports or prescriptions, extracted medicines will appear here for your explicit review and confirmation.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {pendingMedicines.map((med) => (
                    <div
                      key={med.id}
                      className="bg-white dark:bg-slate-900 border-2 border-amber-200 dark:border-amber-900/60 rounded-2xl p-5 space-y-4 shadow-sm relative overflow-hidden"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
                            <AlertTriangle className="w-3 h-3" />
                            <span>Needs User Confirmation</span>
                          </div>
                          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-2">
                            {med.medicine_name}
                          </h3>
                          {med.strength && (
                            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                              Strength: {med.strength}
                            </p>
                          )}
                        </div>

                        {med.source_report_id && (
                          <Link
                            href={`/dashboard/documents?id=${med.source_report_id}`}
                            className="inline-flex items-center space-x-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-lg"
                          >
                            <span>Page {med.source_page_number || 1}</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
                        <div>
                          <span className="text-slate-400 block">Dosage</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {med.dosage || 'Not specified'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Frequency</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {med.frequency || 'Not specified'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Instructions</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {med.instructions || 'Not specified'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Prescribing Doctor</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {med.prescribing_doctor || 'Unknown Doctor'}
                          </span>
                        </div>
                      </div>

                      {med.source_text && (
                        <div className="text-xs text-slate-500 bg-slate-100 dark:bg-slate-800 p-2.5 rounded-lg font-mono truncate">
                          Source Text: &ldquo;{med.source_text}&rdquo;
                        </div>
                      )}

                      <div className="pt-2 flex items-center justify-between gap-2">
                        <button
                          onClick={() => handleIgnore(med.id)}
                          className="px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition"
                        >
                          Ignore
                        </button>

                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleOpenConfirmModal(med)}
                            className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs rounded-xl transition"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit Details</span>
                          </button>

                          <button
                            onClick={() => {
                              setSelectedMedForConfirm(med)
                              handleConfirmSubmit(false)
                            }}
                            className="flex items-center space-x-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl transition shadow-sm"
                          >
                            <Check className="w-4 h-4" />
                            <span>Confirm &amp; Activate</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ACTIVE MEDICINES VIEW */}
          {activeTab === 'active' && (
            <div className="space-y-6">
              {/* Drug Safety & Interaction Inspector */}
              <DrugSafetyInspector
                memberId={selectedMemberId}
                activeMedicinesCount={activeMedicines.length}
                checks={interactionChecks}
                onRefresh={loadMemberMedicines}
              />

              {activeMedicines.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-3">
                  <Pill className="w-8 h-8 text-slate-400 mx-auto" />
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    No Active Medicines Configured
                  </h3>
                  <p className="text-sm text-slate-500 max-w-md mx-auto">
                    Click &ldquo;Add Medicine&rdquo; above or confirm document-extracted medicines to manage your active dosage schedules.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {activeMedicines.map((med) => (
                    <div
                      key={med.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm relative hover:border-emerald-300 dark:hover:border-emerald-800 transition"
                    >
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            <span>Active Medication</span>
                          </div>
                          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {med.medicine_name}
                          </h3>
                          {med.strength && (
                            <p className="text-xs text-slate-500 font-medium">Strength: {med.strength}</p>
                          )}
                        </div>

                        <button
                          onClick={() => handleOpenReminderModal(med)}
                          className="p-2 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 text-blue-600 dark:text-blue-400 rounded-xl transition"
                          title="Schedule Reminders"
                        >
                          <Bell className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Dose &amp; Frequency:</span>
                          <span className="font-semibold">
                            {med.dosage || '1 dose'} ({med.frequency || 'Daily'})
                          </span>
                        </div>
                        {med.instructions && (
                          <div className="flex justify-between">
                            <span className="text-slate-400">Instructions:</span>
                            <span className="font-semibold">{med.instructions}</span>
                          </div>
                        )}
                        {med.prescribing_doctor && (
                          <div className="flex justify-between">
                            <span className="text-slate-400">Doctor:</span>
                            <span className="font-semibold">{med.prescribing_doctor}</span>
                          </div>
                        )}
                      </div>

                      {/* Enable/Disable Reminder Toggles */}
                      <div className="space-y-2">
                        <span className="text-xs font-semibold text-slate-400 block">Configured Reminders (Enable/Disable):</span>
                        {med.reminders_config && med.reminders_config.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {med.reminders_config.map((cfg) => (
                              <button
                                key={cfg.time}
                                onClick={() => handleToggleReminderEnabled(med.id, cfg.time, cfg.enabled)}
                                className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl text-xs font-semibold border transition ${
                                  cfg.enabled
                                    ? 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950 dark:border-blue-900 dark:text-blue-300'
                                    : 'bg-slate-100 border-slate-200 text-slate-400 dark:bg-slate-800 dark:border-slate-700 line-through'
                                }`}
                              >
                                {cfg.enabled ? (
                                  <ToggleRight className="w-4 h-4 text-emerald-500" />
                                ) : (
                                  <ToggleLeft className="w-4 h-4 text-slate-400" />
                                )}
                                <span>{cfg.time}</span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <button
                            onClick={() => handleOpenReminderModal(med)}
                            className="text-xs font-semibold text-blue-600 hover:underline flex items-center space-x-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Set Daily Reminder Times</span>
                          </button>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                        {med.source_report_id ? (
                          <Link
                            href={`/dashboard/documents?id=${med.source_report_id}`}
                            className="text-slate-500 hover:text-emerald-600 flex items-center space-x-1 font-medium"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Page {med.source_page_number || 1}</span>
                          </Link>
                        ) : (
                          <span className="text-slate-400 italic">User Added</span>
                        )}

                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleStatusChange(med.id, 'completed')}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-lg transition"
                          >
                            Mark Completed
                          </button>
                          <button
                            onClick={() => handleStatusChange(med.id, 'stopped')}
                            className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-950/40 dark:hover:bg-red-900/60 font-semibold rounded-lg transition"
                          >
                            Stop
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: DOSE ACTION HISTORY VIEW */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {t('reminders.doseHistory', 'Database-Backed Dose Action History')} ({doseHistory.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    {t('reminders.historySubtitle', 'Database-backed log of scheduled doses, actions, and timestamps.')}
                  </p>
                </div>

                {/* Filter by Medicine */}
                <div className="flex items-center space-x-2">
                  <Filter className="w-4 h-4 text-slate-400" />
                  <select
                    value={historyMedicineFilter}
                    onChange={(e) => setHistoryMedicineFilter(e.target.value)}
                    className="bg-slate-100 dark:bg-slate-800 text-xs font-semibold px-3 py-1.5 rounded-xl border-none text-slate-800 dark:text-slate-200 outline-none"
                  >
                    <option value="ALL">{t('reminders.allMedicines', 'All Active Medicines')}</option>
                    {medicines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.medicine_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {doseHistory.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3 shadow-sm">
                  <HistoryIcon className="w-10 h-10 text-slate-400 mx-auto" />
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {t('reminders.noHistoryTitle', 'No Dose History Recorded')}
                  </h3>
                  <p className="text-sm text-slate-500 max-w-md mx-auto">
                    {t('reminders.noHistorySubtitle', 'Logged actions (Taken / Skipped) will appear here chronologically.')}
                  </p>
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="p-3.5">Scheduled Date</th>
                          <th className="p-3.5">Scheduled Time</th>
                          <th className="p-3.5">Medicine</th>
                          <th className="p-3.5">Dosage</th>
                          <th className="p-3.5">Action Status</th>
                          <th className="p-3.5">Actual Action Time</th>
                          <th className="p-3.5">Timezone</th>
                          <th className="p-3.5">Source Doc</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {doseHistory.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                            <td className="p-3.5 font-bold text-slate-900 dark:text-slate-100">
                              {item.scheduled_date}
                            </td>
                            <td className="p-3.5 font-extrabold text-blue-600 dark:text-blue-400">
                              {item.scheduled_time}
                            </td>
                            <td className="p-3.5 font-semibold text-slate-800 dark:text-slate-200">
                              {item.medicine_name}
                            </td>
                            <td className="p-3.5 text-slate-500">
                              {item.dosage}
                            </td>
                            <td className="p-3.5">
                              {item.status === 'TAKEN' && (
                                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>TAKEN</span>
                                </span>
                              )}
                              {item.status === 'SKIPPED' && (
                                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                  <X className="w-3 h-3" />
                                  <span>SKIPPED</span>
                                </span>
                              )}
                              {item.status === 'MISSED' && (
                                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300">
                                  <AlertTriangle className="w-3 h-3" />
                                  <span>MISSED</span>
                                </span>
                              )}
                            </td>
                            <td className="p-3.5 text-slate-500">
                              {item.actual_action_time ? new Date(item.actual_action_time).toLocaleString() : 'N/A'}
                            </td>
                            <td className="p-3.5 text-slate-400 text-[11px]">
                              {item.timezone}
                            </td>
                            <td className="p-3.5">
                              {item.source_report_id ? (
                                <Link
                                  href={`/dashboard/documents?id=${item.source_report_id}`}
                                  className="inline-flex items-center space-x-1 text-emerald-600 font-bold hover:underline"
                                >
                                  <span>Page {item.source_page_number || 1}</span>
                                  <ExternalLink className="w-3 h-3" />
                                </Link>
                              ) : (
                                <span className="text-slate-400 italic">User Added</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: COMPLETED & STOPPED MEDICINES */}
          {activeTab === 'completed' && (
            <div className="space-y-4">
              {archivedMedicines.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-slate-400 mx-auto" />
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">No Archived Medicines</h3>
                  <p className="text-sm text-slate-500">
                    Completed or discontinued medicine courses will be stored here with full clinical history.
                  </p>
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
                  {archivedMedicines.map((med) => (
                    <div key={med.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span
                            className={`px-2 py-0.5 text-xs font-bold rounded-full ${
                              med.status === 'completed'
                                ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                                : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {med.status === 'completed' ? 'Completed Course' : 'Stopped'}
                          </span>
                          <h4 className="font-bold text-slate-900 dark:text-slate-100">{med.medicine_name}</h4>
                          {med.strength && <span className="text-xs text-slate-400">({med.strength})</span>}
                        </div>
                        <p className="text-xs text-slate-500">
                          Dose: {med.dosage || 'Standard'} &bull; Prescribed by:{' '}
                          {med.prescribing_doctor || 'Unspecified'}
                        </p>
                      </div>

                      <div className="flex items-center space-x-3 text-xs">
                        {med.source_report_id && (
                          <Link
                            href={`/dashboard/documents?id=${med.source_report_id}`}
                            className="inline-flex items-center space-x-1 text-emerald-600 font-semibold hover:underline"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Source Doc (Page {med.source_page_number || 1})</span>
                          </Link>
                        )}
                        <button
                          onClick={() => handleStatusChange(med.id, 'active')}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold rounded-xl"
                        >
                          Re-Activate
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: PRESCRIPTION TRACEABILITY */}
          {activeTab === 'traceability' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    Source Document &amp; Prescription Traceability
                  </h3>
                  <p className="text-xs text-slate-500">
                    All extracted medicines retain links to the exact source document ID, page number, confidence rating, and raw text snippet.
                  </p>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {medicines.map((med) => (
                    <div key={med.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                            {med.medicine_name}
                          </h4>
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {med.status.replace('_', ' ')}
                          </span>
                        </div>
                        {med.source_text && (
                          <p className="text-xs font-mono text-slate-500 bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg">
                            Snippet: &ldquo;{med.source_text}&rdquo;
                          </p>
                        )}
                      </div>

                      <div className="flex items-center space-x-3 text-xs shrink-0">
                        {med.extraction_confidence && (
                          <span className="text-slate-400">
                            Confidence: {Math.round(med.extraction_confidence * 100)}%
                          </span>
                        )}

                        {med.source_report_id ? (
                          <Link
                            href={`/dashboard/documents?id=${med.source_report_id}`}
                            className="inline-flex items-center space-x-1 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold rounded-xl hover:bg-emerald-100"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Page {med.source_page_number || 1}</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        ) : (
                          <span className="text-slate-400 italic">User Created</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* CONFIRMATION / EDIT MODAL */}
      {selectedMedForConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Confirm &amp; Activate Medicine
              </h3>
              <button
                onClick={() => setSelectedMedForConfirm(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Medicine Name
                </label>
                <input
                  type="text"
                  value={editFormData.medicine_name}
                  onChange={(e) => setEditFormData({ ...editFormData, medicine_name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl border-none outline-none font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Dosage
                  </label>
                  <input
                    type="text"
                    value={editFormData.dosage}
                    onChange={(e) => setEditFormData({ ...editFormData, dosage: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl border-none outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Strength
                  </label>
                  <input
                    type="text"
                    value={editFormData.strength}
                    onChange={(e) => setEditFormData({ ...editFormData, strength: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl border-none outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Frequency
                  </label>
                  <input
                    type="text"
                    value={editFormData.frequency}
                    onChange={(e) => setEditFormData({ ...editFormData, frequency: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl border-none outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Prescribing Doctor
                  </label>
                  <input
                    type="text"
                    value={editFormData.prescribing_doctor}
                    onChange={(e) => setEditFormData({ ...editFormData, prescribing_doctor: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl border-none outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Instructions
                </label>
                <input
                  type="text"
                  value={editFormData.instructions}
                  onChange={(e) => setEditFormData({ ...editFormData, instructions: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl border-none outline-none"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
              <button
                onClick={() => setSelectedMedForConfirm(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={() => handleConfirmSubmit(true)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-sm"
              >
                Confirm &amp; Activate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SCHEDULE REMINDERS MODAL */}
      {selectedMedForReminder && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <Bell className="w-5 h-5 text-blue-600" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Schedule Daily Reminders
                </h3>
              </div>
              <button
                onClick={() => setSelectedMedForReminder(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Set explicit daily dose times for <strong className="text-slate-800 dark:text-slate-200">{selectedMedForReminder.medicine_name}</strong>.
            </p>

            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <input
                  type="time"
                  value={newTimeInput}
                  onChange={(e) => setNewTimeInput(e.target.value)}
                  className="px-3 py-2 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-xl text-sm font-bold border-none outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddReminderTime}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl transition"
                >
                  Add Time
                </button>
              </div>

              <div className="space-y-1.5 pt-2">
                <span className="text-xs font-semibold text-slate-400 block">Configured Times:</span>
                <div className="flex flex-wrap gap-2">
                  {reminderTimes.map((tStr) => (
                    <span
                      key={tStr}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold text-xs rounded-xl"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{tStr}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveReminderTime(tStr)}
                        className="text-blue-500 hover:text-rose-600 ml-1"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {whatsAppTestStatus && (
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs font-medium">
                {whatsAppTestStatus}
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={handleSendWhatsAppReminderTest}
                disabled={sendingWhatsAppTest}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-sm transition disabled:opacity-50"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>{sendingWhatsAppTest ? 'Dispatching...' : 'Send WhatsApp Test'}</span>
              </button>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setSelectedMedForReminder(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveReminders}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-sm"
                >
                  Save Schedule
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADD MANUAL MEDICINE MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateManualSubmit}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <Pill className="w-5 h-5 text-emerald-600" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Add Active Medication
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Medicine Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Amoxicillin"
                  value={addFormData.medicine_name}
                  onChange={(e) => setAddFormData({ ...addFormData, medicine_name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl border-none outline-none font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Dosage
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., 1 tablet"
                    value={addFormData.dosage}
                    onChange={(e) => setAddFormData({ ...addFormData, dosage: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl border-none outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Strength
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., 500mg"
                    value={addFormData.strength}
                    onChange={(e) => setAddFormData({ ...addFormData, strength: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl border-none outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Form
                  </label>
                  <select
                    value={addFormData.form}
                    onChange={(e) => setAddFormData({ ...addFormData, form: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl border-none outline-none"
                  >
                    <option value="Tablet">Tablet</option>
                    <option value="Capsule">Capsule</option>
                    <option value="Syrup">Syrup</option>
                    <option value="Injection">Injection</option>
                    <option value="Ointment">Ointment</option>
                    <option value="Drops">Drops</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Frequency
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Twice daily"
                    value={addFormData.frequency}
                    onChange={(e) => setAddFormData({ ...addFormData, frequency: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl border-none outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Prescribing Doctor
                </label>
                <input
                  type="text"
                  placeholder="e.g., Dr. Anita Roy"
                  value={addFormData.prescribing_doctor}
                  onChange={(e) => setAddFormData({ ...addFormData, prescribing_doctor: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl border-none outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Instructions
                </label>
                <input
                  type="text"
                  placeholder="e.g., Take after food with warm water"
                  value={addFormData.instructions}
                  onChange={(e) => setAddFormData({ ...addFormData, instructions: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl border-none outline-none"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-sm"
              >
                Save Medicine
              </button>
            </div>
          </form>
        </div>
      )}
      </main>
    </div>
  )
}
