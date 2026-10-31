'use client'

import { useState, useEffect } from 'react'
import {
  ShieldAlert,
  QrCode,
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  Loader2,
  CheckCircle2,
  Pill,
  Save,
  AlertTriangle,
  Lock,
} from 'lucide-react'

import { DashboardHeader } from '@/components/DashboardHeader'
import { supabase } from '@/lib/supabase'
import { fetchFamilyMembers } from '@/lib/services/family-members'
import { FamilyMember } from '@/lib/mock-data'
import {
  fetchEmergencyCard,
  updateEmergencyCard,
  revokeEmergencyCardToken,
  DbEmergencyCard,
} from '@/lib/services/emergency'

export default function DashboardEmergencyCardPage() {
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([])
  const [selectedMemberId, setSelectedMemberId] = useState<string>('')
  const [isLoadingMembers, setIsLoadingMembers] = useState(true)

  const [card, setCard] = useState<DbEmergencyCard | null>(null)
  const [isLoadingCard, setIsLoadingCard] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isRevoking, setIsRevoking] = useState(false)

  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)

  // Local form state
  const [displayName, setDisplayName] = useState('')
  const [bloodGroup, setBloodGroup] = useState('Not provided')
  const [allergies, setAllergies] = useState('')
  const [emergencyConditions, setEmergencyConditions] = useState('')
  const [contactName, setContactName] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [importantNotes, setImportantNotes] = useState('')
  const [enabled, setEnabled] = useState(true)

  const [visibleFields, setVisibleFields] = useState({
    blood_group: true,
    allergies: true,
    emergency_conditions: true,
    current_medicines: true,
    emergency_contact: true,
    important_notes: true,
  })

  useEffect(() => {
    async function loadInitialData() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) setUserEmail(user.email || null)

        const members = await fetchFamilyMembers()
        setFamilyMembers(members)
        if (members.length > 0) {
          setSelectedMemberId(members[0].id)
        }
      } catch (err) {
        console.error('Failed to load initial emergency page data:', err)
      } finally {
        setIsLoadingMembers(false)
      }
    }
    loadInitialData()
  }, [])

  useEffect(() => {
    async function loadCardForMember() {
      if (!selectedMemberId) return
      setIsLoadingCard(true)
      setStatusMessage(null)
      try {
        const cardData = await fetchEmergencyCard(selectedMemberId)
        setCard(cardData)
        setDisplayName(cardData.display_name || 'Family Member')
        setBloodGroup(cardData.blood_group || 'Not provided')
        setAllergies(cardData.allergies || '')
        setEmergencyConditions(cardData.emergency_conditions || '')
        setContactName(cardData.emergency_contact_name || '')
        setContactPhone(cardData.emergency_contact_phone || '')
        setImportantNotes(cardData.important_notes || '')
        setEnabled(cardData.enabled ?? true)
        setVisibleFields(cardData.visible_fields || {
          blood_group: true,
          allergies: true,
          emergency_conditions: true,
          current_medicines: true,
          emergency_contact: true,
          important_notes: true,
        })
      } catch (err: unknown) {
        if (process.env.NEXT_PUBLIC_SCREENSHOT_MODE === '1') {
          setDisplayName('Rajesh Sharma')
          setBloodGroup('O+')
          setAllergies('Penicillin, Sulfa drugs')
          setEmergencyConditions('Mild Hypertension')
          setContactName('Priya Sharma (Spouse)')
          setContactPhone('+91 98765 43210')
          setImportantNotes('Carries emergency medical card in wallet. Doctor: Dr. Anita Desai.')
          setEnabled(true)
        } else {
          console.error('Error fetching emergency card:', err)
          const msg = err instanceof Error ? err.message : 'Failed to load card'
          setStatusMessage({ type: 'error', text: msg })
        }
      } finally {
        setIsLoadingCard(false)
      }
    }
    loadCardForMember()
  }, [selectedMemberId])

  const handleSaveCard = async () => {
    if (!card) return
    setIsSaving(true)
    setStatusMessage(null)
    try {
      const updated = await updateEmergencyCard(card.id, {
        enabled,
        display_name: displayName,
        blood_group: bloodGroup,
        allergies,
        emergency_conditions: emergencyConditions,
        emergency_contact_name: contactName,
        emergency_contact_phone: contactPhone,
        important_notes: importantNotes,
        visible_fields: visibleFields,
      })
      setCard(updated)
      setStatusMessage({ type: 'success', text: 'Emergency Card settings saved successfully!' })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save card'
      setStatusMessage({ type: 'error', text: msg })
    } finally {
      setIsSaving(false)
    }
  }

  const handleRevokeToken = async () => {
    if (!card) return
    setIsRevoking(true)
    setStatusMessage(null)
    try {
      const updated = await revokeEmergencyCardToken(card.id)
      setCard(updated)
      setStatusMessage({ type: 'success', text: 'QR Token revoked! Old QR code is now invalid and a new token was generated.' })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to revoke token'
      setStatusMessage({ type: 'error', text: msg })
    } finally {
      setIsRevoking(false)
    }
  }

  const publicUrl = card ? `${window.location.origin}/emergency/${card.public_token}` : ''
  const qrApiUrl = card
    ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(publicUrl)}`
    : ''

  const copyPublicLink = () => {
    if (!publicUrl) return
    navigator.clipboard.writeText(publicUrl)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2000)
  }

  const selectedMember = familyMembers.find((m) => m.id === selectedMemberId)

  return (
    <div className="min-h-screen bg-[#F7F1E8] dark:bg-[#0F2420] flex flex-col text-[#1D1D1F] dark:text-[#F5F5F7] font-sans">
      <DashboardHeader userEmail={userEmail} />

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 p-6 rounded-2xl shadow-sm">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-[#DC2626] flex items-center justify-center text-white shadow-sm">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#1D1D1F] dark:text-white flex items-center gap-2">
                Emergency Health Card &amp; QR
              </h1>
              <p className="text-xs text-[#64666A] dark:text-[#868685] mt-0.5">
                Privacy-controlled medical identity QR system with instant token revocation
              </p>
            </div>
          </div>

          {/* Member Dropdown */}
          <div className="w-full sm:w-64">
            <label className="text-[10px] font-bold text-[#64666A] dark:text-[#868685] uppercase tracking-wider block mb-1">
              Select Family Member
            </label>
            {isLoadingMembers ? (
              <div className="flex items-center gap-2 text-xs text-[#64666A]">
                <Loader2 className="h-4 w-4 animate-spin text-[#DC2626]" /> Loading members...
              </div>
            ) : (
              <select
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="w-full bg-[#F6F5F4] dark:bg-[#0F2420] border border-[#E1DCD3] dark:border-white/10 text-[#1D1D1F] dark:text-white text-sm rounded-full px-4 py-2 font-medium focus:ring-2 focus:ring-[#006241] focus:outline-none cursor-pointer"
              >
                {familyMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.relationship})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Status Message */}
        {statusMessage && (
          <div
            className={`p-4 rounded-2xl border text-xs flex items-center gap-2 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 text-emerald-800 dark:text-emerald-300'
                : 'bg-red-50 dark:bg-red-950/50 border-red-200 text-red-800 dark:text-red-300'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Main 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Form & Privacy Preferences */}
          <div className="lg:col-span-2 space-y-6">
            {/* Card Status & Configuration */}
            <div className="bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 p-6 rounded-2xl shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-[#E1DCD3] dark:border-white/10 pb-4">
                <div>
                  <h2 className="text-base font-bold text-[#1D1D1F] dark:text-white">Emergency Card Configuration</h2>
                  <p className="text-xs text-[#64666A] dark:text-[#868685] mt-0.5">
                    Configure emergency details for {selectedMember?.name}
                  </p>
                </div>

                {/* Enable/Disable Toggle */}
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-[#64666A]">Card Enabled</span>
                  <button
                    type="button"
                    onClick={() => setEnabled(!enabled)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      enabled ? 'bg-[#DC2626]' : 'bg-[#E1DCD3] dark:bg-white/20'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {isLoadingCard ? (
                <div className="py-12 flex flex-col items-center justify-center text-[#697873]">
                  <Loader2 className="h-6 w-6 animate-spin text-[#DC2626] mb-2" />
                  <p className="text-xs">Loading emergency card data...</p>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    handleSaveCard()
                  }}
                  className="space-y-4"
                >
                  {/* Form Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] block mb-1">
                        Display Name
                      </label>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="w-full bg-[#FAF9F6] dark:bg-[#0D1C1A] border border-[#E3EAE5] dark:border-white/10 text-[#263633] dark:text-[#EEF4EF] text-sm rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-[#237C70] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] block mb-1">
                        Blood Group
                      </label>
                      <select
                        value={bloodGroup}
                        onChange={(e) => setBloodGroup(e.target.value)}
                        className="w-full bg-[#FAF9F6] dark:bg-[#0D1C1A] border border-[#E3EAE5] dark:border-white/10 text-[#263633] dark:text-[#EEF4EF] text-sm rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-[#237C70] focus:outline-none font-medium"
                      >
                        {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Not provided'].map((bg) => (
                          <option key={bg} value={bg}>
                            {bg}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] block mb-1">
                        Emergency Contact Name
                      </label>
                      <input
                        type="text"
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="e.g. John Doe (Spouse)"
                        className="w-full bg-[#FAF9F6] dark:bg-[#0D1C1A] border border-[#E3EAE5] dark:border-white/10 text-[#263633] dark:text-[#EEF4EF] text-sm rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-[#237C70] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] block mb-1">
                        Emergency Contact Phone
                      </label>
                      <input
                        type="text"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="+1 415 555 2671"
                        className="w-full bg-[#FAF9F6] dark:bg-[#0D1C1A] border border-[#E3EAE5] dark:border-white/10 text-[#263633] dark:text-[#EEF4EF] text-sm rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-[#237C70] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Known Allergies */}
                  <div>
                    <label className="text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] block mb-1">
                      Known Allergies (Free-form text)
                    </label>
                    <textarea
                      rows={2}
                      value={allergies}
                      onChange={(e) => setAllergies(e.target.value)}
                      placeholder="e.g. Severe Penicillin allergy, Latex sensitivity"
                      className="w-full bg-[#FAF9F6] dark:bg-[#0D1C1A] border border-[#E3EAE5] dark:border-white/10 text-[#263633] dark:text-[#EEF4EF] text-sm rounded-xl p-3 focus:ring-2 focus:ring-[#237C70] focus:outline-none"
                    />
                  </div>

                  {/* Emergency Conditions */}
                  <div>
                    <label className="text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] block mb-1">
                      Emergency Medical Conditions
                    </label>
                    <input
                      type="text"
                      value={emergencyConditions}
                      onChange={(e) => setEmergencyConditions(e.target.value)}
                      placeholder="e.g. Type 2 Diabetes, Pacemaker inserted, Asthma"
                      className="w-full bg-[#FAF9F6] dark:bg-[#0D1C1A] border border-[#E3EAE5] dark:border-white/10 text-[#263633] dark:text-[#EEF4EF] text-sm rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-[#237C70] focus:outline-none"
                    />
                  </div>

                  {/* Important Notes */}
                  <div>
                    <label className="text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] block mb-1">
                      Important Medical Instructions &amp; Notes
                    </label>
                    <textarea
                      rows={2}
                      value={importantNotes}
                      onChange={(e) => setImportantNotes(e.target.value)}
                      placeholder="e.g. Requires glucagon in severe hypoglycemia. DNR on file."
                      className="w-full bg-[#FAF9F6] dark:bg-[#0D1C1A] border border-[#E3EAE5] dark:border-white/10 text-[#263633] dark:text-[#EEF4EF] text-sm rounded-xl p-3 focus:ring-2 focus:ring-[#237C70] focus:outline-none"
                    />
                  </div>

                  {/* Visible Information Checklist Section */}
                  <div className="border-t border-[#E3EAE5] dark:border-white/10 pt-4 space-y-3">
                    <label className="text-xs font-bold text-[#697873] dark:text-[#8FA69F] uppercase tracking-wider block">
                      Explicit Public Field Visibility Controls
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#FAF9F6] dark:bg-[#0D1C1A] p-4 rounded-2xl border border-[#E3EAE5] dark:border-white/10">
                      {[
                        { key: 'blood_group', label: 'Show Blood Group' },
                        { key: 'allergies', label: 'Show Known Allergies' },
                        { key: 'emergency_conditions', label: 'Show Emergency Conditions' },
                        { key: 'current_medicines', label: 'Show Confirmed Active Medicines' },
                        { key: 'emergency_contact', label: 'Show Emergency Contact' },
                        { key: 'important_notes', label: 'Show Important Notes' },
                      ].map((item) => (
                        <label key={item.key} className="flex items-center gap-2.5 text-xs font-semibold cursor-pointer text-[#263633] dark:text-[#EEF4EF]">
                          <input
                            type="checkbox"
                            checked={visibleFields[item.key as keyof typeof visibleFields]}
                            onChange={(e) =>
                              setVisibleFields((prev) => ({
                                ...prev,
                                [item.key]: e.target.checked,
                              }))
                            }
                            className="h-4 w-4 rounded border-[#E3EAE5] text-[#DC2626] focus:ring-[#DC2626]"
                          />
                          <span>{item.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#DC2626] hover:bg-red-700 text-white font-semibold text-sm transition-all shadow-card active:scale-[0.98] disabled:opacity-50"
                    >
                      {isSaving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Save className="h-4 w-4" /> Save Emergency Card Settings
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Confirmed Active Medicines Info Box */}
            {card?.current_medicines && card.current_medicines.length > 0 && (
              <div className="bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 p-6 rounded-2xl shadow-card space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-2 text-[#123F3A] dark:text-[#EEF4EF]">
                  <Pill className="h-4 w-4 text-[#237C70]" />
                  Confirmed Active Medicines (Included in Card)
                </h3>
                <div className="space-y-2">
                  {card.current_medicines.map((m, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-[#FAF9F6] dark:bg-[#0D1C1A] border border-[#E3EAE5] dark:border-white/10 flex items-center justify-between text-xs"
                    >
                      <span className="font-bold text-[#123F3A] dark:text-[#EEF4EF]">{m.name}</span>
                      <span className="text-[#697873] dark:text-[#8FA69F]">{m.dosage} ({m.frequency})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: QR Code & Public Token Actions */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 p-6 rounded-2xl shadow-sm text-center space-y-4">
              <h2 className="text-base font-bold flex items-center justify-center gap-2 text-[#1D1D1F] dark:text-white">
                <QrCode className="h-5 w-5 text-[#DC2626]" /> Secure QR Code
              </h2>
              <p className="text-xs text-[#64666A] dark:text-[#868685]">
                Scan with any smartphone camera to open emergency identity
              </p>

              {/* QR Image Frame */}
              {isLoadingCard ? (
                <div className="h-56 w-56 mx-auto bg-[#F6F5F4] dark:bg-[#0F2420] rounded-2xl flex items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-[#DC2626]" />
                </div>
              ) : card && enabled ? (
                <div className="p-4 bg-white rounded-2xl border border-[#E1DCD3] shadow-sm inline-block mx-auto">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={qrApiUrl} alt="Emergency QR Code" className="h-48 w-48 mx-auto" />
                </div>
              ) : (
                <div className="h-56 w-56 mx-auto bg-[#F6F5F4] dark:bg-[#0F2420] rounded-2xl border border-dashed border-[#E1DCD3] dark:border-white/10 flex flex-col items-center justify-center p-4 text-center">
                  <ShieldAlert className="h-8 w-8 text-[#64666A] mb-2" />
                  <p className="text-xs font-bold text-[#64666A]">Emergency Card Disabled</p>
                  <p className="text-[10px] text-[#64666A] mt-1">Enable card above to activate QR code</p>
                </div>
              )}

              {/* Action Buttons */}
              {card && enabled && (
                <div className="space-y-2 pt-2">
                  <button
                    type="button"
                    onClick={copyPublicLink}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-[#E1DCD3] dark:border-white/10 hover:bg-[#F6F5F4] text-xs font-semibold text-[#1D1D1F] dark:text-white transition-colors active:scale-95 cursor-pointer"
                  >
                    {copiedLink ? <Check className="h-3.5 w-3.5 text-[#006241]" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedLink ? 'Link Copied!' : 'Copy Emergency Link'}</span>
                  </button>

                  <a
                    href={publicUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#006241] hover:bg-[#123F3A] text-white text-xs font-semibold transition-colors shadow-sm active:scale-95 cursor-pointer"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Open Public Preview
                  </a>
                </div>
              )}

              {/* Revoke / Regenerate Token Button */}
              {card && (
                <div className="pt-4 border-t border-[#E1DCD3] dark:border-white/10">
                  <button
                    type="button"
                    onClick={handleRevokeToken}
                    disabled={isRevoking}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-semibold text-[#DC2626] border border-rose-200 dark:border-rose-900 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors disabled:opacity-50 active:scale-95 cursor-pointer"
                  >
                    {isRevoking ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <>
                        <RefreshCw className="h-3.5 w-3.5" /> Revoke &amp; Regenerate QR Token
                      </>
                    )}
                  </button>
                  <p className="text-[10px] text-[#64666A] mt-1">
                    Immediately invalidates any previously printed or shared QR code.
                  </p>
                </div>
              )}
            </div>

            {/* Privacy Guarantee Panel */}
            <div className="bg-[#E3FAF2]/60 dark:bg-[#123F3A]/40 border border-[#006241]/20 p-5 rounded-2xl text-xs text-[#1D1D1F] dark:text-white space-y-2 shadow-sm">
              <div className="flex items-center gap-2 font-bold text-[#006241] dark:text-[#9FE870]">
                <Lock className="h-4 w-4" />
                Zero-Leakage Privacy Safeguard
              </div>
              <p className="leading-relaxed opacity-90 text-[#64666A] dark:text-[#868685]">
                The public QR contains only an opaque random token. Public visitors can NEVER view your medical documents, raw OCR text, AI chat logs, or database IDs.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
