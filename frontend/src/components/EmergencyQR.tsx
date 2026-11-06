'use client'

import { useState } from 'react'
import { QrCode, ShieldAlert, X, Phone, Droplet, Copy, Check, Send, AlertTriangle } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { FamilyMember } from '@/lib/mock-data'
import { useTranslation } from '@/lib/i18n'
import { triggerWhatsAppEmergencyAlert } from '@/lib/services/whatsapp'

interface EmergencyQRProps {
  members: FamilyMember[]
}

export function EmergencyQR({ members }: EmergencyQRProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [selectedMemberId, setSelectedMemberId] = useState<string>(members[0]?.id || '')
  const [copied, setCopied] = useState(false)
  const [broadcasting, setBroadcasting] = useState(false)
  const [broadcastResult, setBroadcastResult] = useState<{ success: boolean; message: string } | null>(null)

  const selectedMember = members.find((m) => m.id === selectedMemberId) || members[0]

  const emergencyPayload = selectedMember
    ? JSON.stringify({
        name: selectedMember.name,
        bloodGroup: selectedMember.bloodGroup,
        allergies: selectedMember.allergies,
        conditions: selectedMember.conditions,
        emergencyContact: selectedMember.emergencyContact,
      })
    : ''

  const handleCopy = () => {
    if (selectedMember) {
      const summary = `EMERGENCY MEDICAL PASS\nName: ${selectedMember.name}\nBlood Group: ${selectedMember.bloodGroup}\nContact: ${selectedMember.emergencyContact}\nAllergies: ${selectedMember.allergies || 'None'}`
      navigator.clipboard.writeText(summary)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleWhatsAppBroadcast = async () => {
    if (!selectedMember) return
    setBroadcasting(true)
    setBroadcastResult(null)
    try {
      await triggerWhatsAppEmergencyAlert({
        member_name: selectedMember.name,
        blood_group: selectedMember.bloodGroup,
        allergies: Array.isArray(selectedMember.allergies)
          ? selectedMember.allergies.join(', ')
          : (typeof selectedMember.allergies === 'string' ? selectedMember.allergies : undefined),
        emergency_contact: selectedMember.emergencyContact,
      })
      setBroadcastResult({
        success: true,
        message: 'Emergency medical pass dispatched to your linked WhatsApp!',
      })
    } catch (err: unknown) {
      setBroadcastResult({
        success: false,
        message: err instanceof Error ? err.message : 'Could not dispatch WhatsApp alert',
      })
    } finally {
      setBroadcasting(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 rounded-full border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-5 py-2.5 text-xs sm:text-sm font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 transition-all active:scale-[0.98] shadow-sm"
      >
        <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400" />
        <span>{t('banner.emergencyPass', 'Emergency QR Pass')}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-sm rounded-2xl bg-white dark:bg-[#11231F] p-6 shadow-2xl border border-[#E3EAE5] dark:border-white/10 animate-in fade-in zoom-in-95">
            {/* Close Button */}
            <button
              onClick={() => {
                setIsOpen(false)
                setBroadcastResult(null)
              }}
              className="absolute right-4 top-4 rounded-full p-1 text-[#697873] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Header */}
            <div className="flex items-center gap-2 mb-4">
              <div className="rounded-full bg-rose-100 dark:bg-rose-950/60 p-2 text-rose-600">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-[#123F3A] dark:text-[#EEF4EF] text-sm">
                  {t('modal.emergencyTitle', 'Emergency Medical Pass')}
                </h3>
                <p className="text-[11px] text-[#697873] dark:text-[#8FA69F]">
                  {t('modal.emergencySubtitle', 'Instant access to emergency vitals')}
                </p>
              </div>
            </div>

            {/* Member Selector if multiple */}
            {members.length > 1 && (
              <div className="mb-4">
                <label className="text-xs font-semibold text-[#697873] dark:text-[#8FA69F] mb-1 block">
                  Select Family Member
                </label>
                <select
                  value={selectedMemberId}
                  onChange={(e) => {
                    setSelectedMemberId(e.target.value)
                    setBroadcastResult(null)
                  }}
                  className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAFBF9] dark:bg-[#16332E] px-3 py-1.5 text-xs text-[#123F3A] dark:text-[#EEF4EF] focus:outline-none focus:ring-2 focus:ring-[#237C70]"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.relationship})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* QR Code Container */}
            <div className="flex flex-col items-center justify-center p-4 bg-white rounded-xl border border-[#E3EAE5] mb-4 shadow-inner">
              <QRCodeSVG
                value={emergencyPayload || `Family Health App - Emergency Member ID: ${selectedMember?.id || 'unknown'}`}
                size={160}
                level="M"
                includeMargin={true}
              />
              <span className="text-[10px] text-[#697873] font-medium mt-2">
                Scan with any phone camera
              </span>
            </div>

            {/* Vitals Summary Card */}
            {selectedMember && (
              <div className="bg-[#FAFBF9] dark:bg-[#16332E] p-3 rounded-xl border border-[#E3EAE5] dark:border-white/10 text-left">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-xs text-[#123F3A] dark:text-[#EEF4EF]">
                    {selectedMember.name}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full">
                    <Droplet className="h-3 w-3" /> {selectedMember.bloodGroup}
                  </span>
                </div>

                {selectedMember.emergencyContact && (
                  <p className="mt-2 flex items-center gap-1 text-xs text-[#697873] dark:text-[#8FA69F] font-medium">
                    <Phone className="h-3 w-3 text-rose-600" />
                    <span>Contact: {selectedMember.emergencyContact}</span>
                  </p>
                )}

                {selectedMember.allergies && (
                  <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-400">
                    Allergies: {selectedMember.allergies}
                  </p>
                )}
              </div>
            )}

            {/* Broadcast result notification */}
            {broadcastResult && (
              <div
                className={`mt-3 p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                  broadcastResult.success
                    ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/20'
                    : 'bg-red-500/15 text-red-800 dark:text-red-300 border border-red-500/20'
                }`}
              >
                {broadcastResult.success ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                )}
                <span>{broadcastResult.message}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-4 flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#EEF4EF] dark:bg-[#16332E] py-2 text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] hover:bg-[#DDF2E8] transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#237C70]" />
                    <span>Copy Summary</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={broadcasting}
                onClick={handleWhatsAppBroadcast}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2 text-xs font-bold transition-all disabled:opacity-50 active:scale-95 shadow-sm"
              >
                <Send className={`h-3.5 w-3.5 ${broadcasting ? 'animate-bounce' : ''}`} />
                <span>{broadcasting ? 'Sending...' : 'Send WhatsApp'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
