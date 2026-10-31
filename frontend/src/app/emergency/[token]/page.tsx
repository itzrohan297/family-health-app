'use client'

import { useState, useEffect, use } from 'react'
import {
  ShieldAlert,
  HeartPulse,
  Phone,
  AlertTriangle,
  Pill,
  FileText,
  Loader2,
  CheckCircle2,
  UserCheck,
} from 'lucide-react'

import { fetchPublicEmergencyCard, PublicEmergencyCard } from '@/lib/services/emergency'

interface PageProps {
  params: Promise<{ token: string }>
}

export default function PublicEmergencyCardPage({ params }: PageProps) {
  const resolvedParams = use(params)
  const token = resolvedParams.token

  const [card, setCard] = useState<PublicEmergencyCard | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorText, setErrorText] = useState<string | null>(null)

  useEffect(() => {
    async function loadPublicCard() {
      try {
        const data = await fetchPublicEmergencyCard(token)
        setCard(data)
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Emergency card unavailable'
        setErrorText(msg)
      } finally {
        setIsLoading(false)
      }
    }
    loadPublicCard()
  }, [token])

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-center p-4 sm:p-6 font-sans">
      <div className="max-w-xl w-full bg-slate-950 border border-slate-800 rounded-2xl shadow-card-elevated overflow-hidden my-auto">
        {/* Top Emergency Red Header */}
        <div className="bg-[#DC2626] p-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
              <ShieldAlert className="h-6 w-6 text-white animate-pulse" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">Emergency Health Information</h1>
              <p className="text-xs text-red-100 font-medium opacity-90">Medical Identity &amp; Crisis Summary</p>
            </div>
          </div>
          <HeartPulse className="h-6 w-6 text-red-200" />
        </div>

        {/* Card Body */}
        <div className="p-6 space-y-6">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
              <Loader2 className="h-8 w-8 text-rose-500 animate-spin" />
              <p className="text-xs text-slate-400 font-medium">Resolving secure emergency identity...</p>
            </div>
          ) : errorText || !card ? (
            <div className="py-10 text-center space-y-4">
              <div className="h-16 w-16 rounded-full bg-red-950/60 border border-red-800 text-red-400 flex items-center justify-center mx-auto">
                <AlertTriangle className="h-8 w-8" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-200">Emergency Card Unavailable</h2>
                <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 leading-relaxed">
                  This emergency card is disabled, revoked, or invalid. Please contact the individual directly or call local emergency services if immediate medical assistance is required.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Medical Notice Banner */}
              <div className="bg-rose-950/40 border border-rose-800/60 p-3.5 rounded-2xl flex items-start gap-2.5 text-xs text-rose-200">
                <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed opacity-90">{card.disclaimer}</p>
              </div>

              {/* Profile Header Block */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                    Patient Name
                  </span>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <UserCheck className="h-5 w-5 text-rose-500" />
                    {card.display_name}
                  </h2>
                </div>
                {card.last_updated && (
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Last Updated
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      {new Date(card.last_updated).toLocaleDateString([], {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                )}
              </div>

              {/* Emergency Contact Block */}
              {(card.emergency_contact_name || card.emergency_contact_phone) && (
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-2">
                  <span className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" /> Emergency Contact
                  </span>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                    <span className="text-sm font-bold text-slate-200">{card.emergency_contact_name}</span>
                    {card.emergency_contact_phone && card.emergency_contact_phone !== 'Not provided' && (
                      <a
                        href={`tel:${card.emergency_contact_phone}`}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#DC2626] hover:bg-red-700 text-white font-bold text-xs transition-colors self-start sm:self-auto active:scale-[0.98] shadow-card"
                      >
                        <Phone className="h-3.5 w-3.5" /> Call {card.emergency_contact_phone}
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Blood Group & Allergy Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Blood Group */}
                {card.blood_group && (
                  <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                      Blood Group
                    </span>
                    <span className="inline-block text-lg font-extrabold px-4 py-1 rounded-full bg-rose-950 text-rose-400 border border-rose-800">
                      {card.blood_group}
                    </span>
                  </div>
                )}

                {/* Emergency Conditions */}
                {card.emergency_conditions && (
                  <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                      Emergency Conditions
                    </span>
                    <p className="text-xs font-medium text-slate-200 leading-relaxed">
                      {card.emergency_conditions}
                    </p>
                  </div>
                )}
              </div>

              {/* Known Allergies */}
              {card.allergies && (
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-1">
                  <span className="text-xs font-bold text-amber-400 uppercase tracking-wider block">
                    Known Allergies
                  </span>
                  <p className="text-xs font-medium text-slate-200 leading-relaxed">
                    {card.allergies}
                  </p>
                </div>
              )}

              {/* Current Active Medicines */}
              {card.current_medicines && card.current_medicines.length > 0 && (
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-3">
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Pill className="h-3.5 w-3.5" /> Current Confirmed Active Medicines
                  </span>
                  <div className="space-y-2">
                    {card.current_medicines.map((med, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 text-xs"
                      >
                        <span className="font-bold text-slate-100 flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                          {med.name}
                        </span>
                        <span className="text-slate-400 font-medium">
                          {med.dosage || 'As prescribed'} {med.frequency ? `(${med.frequency})` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Important Medical Notes */}
              {card.important_notes && (
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-1">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-slate-400" /> Important Medical Notes
                  </span>
                  <p className="text-xs font-medium text-slate-300 leading-relaxed">
                    {card.important_notes}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-900/60 border-t border-slate-800/80 px-6 py-3 text-center text-[10px] text-slate-500 font-medium">
          Family Health Vault Emergency Identity System
        </div>
      </div>
    </div>
  )
}
