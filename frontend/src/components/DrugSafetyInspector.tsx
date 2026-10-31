'use client'

import React, { useState } from 'react'
import {
  ShieldAlert,
  AlertTriangle,
  HelpCircle,
  ExternalLink,
  RefreshCw,
  Stethoscope,
  Info,
  CheckCircle2,
} from 'lucide-react'
import {
  DrugInteractionCheckItem,
  triggerMemberInteractionCheck,
} from '@/lib/services/drug-interactions'

interface DrugSafetyInspectorProps {
  memberId: string
  activeMedicinesCount: number
  checks: DrugInteractionCheckItem[]
  onRefresh: () => void
}

export const DrugSafetyInspector: React.FC<DrugSafetyInspectorProps> = ({
  memberId,
  activeMedicinesCount,
  checks,
  onRefresh,
}) => {
  const [isChecking, setIsChecking] = useState<boolean>(false)

  const handleRunCheck = async () => {
    if (!memberId || activeMedicinesCount < 2) return
    setIsChecking(true)
    try {
      await triggerMemberInteractionCheck(memberId)
      onRefresh()
    } catch (err) {
      console.error('Failed to run interaction check:', err)
      alert('Error running drug interaction check. Please try again.')
    } finally {
      setIsChecking(false)
    }
  }

  const documentedInteractions = checks.filter((c) => c.status === 'documented_interaction')
  const uncertainChecks = checks.filter(
    (c) => c.status === 'normalization_uncertain' || c.status === 'unable_to_verify'
  )
  const noInteractionFound = checks.filter((c) => c.status === 'no_documented_interaction_found')

  return (
    <div className="bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 rounded-2xl p-6 space-y-6 shadow-card font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E3EAE5] dark:border-white/10 pb-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600 dark:text-amber-400">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-[#123F3A] dark:text-[#EEF4EF]">
              Medication Safety &amp; Interaction Inspector
            </h3>
          </div>
          <p className="text-xs text-[#697873] dark:text-[#8FA69F] max-w-xl">
            Checks documented interaction evidence between active medicines using FDA Drug Label sources. Always consult your doctor or pharmacist.
          </p>
        </div>

        <button
          onClick={handleRunCheck}
          disabled={isChecking || activeMedicinesCount < 2}
          className={`flex items-center space-x-2 px-5 py-2.5 rounded-full font-semibold text-xs transition shadow-card active:scale-[0.98] ${
            activeMedicinesCount >= 2
              ? 'bg-amber-600 hover:bg-amber-700 text-white cursor-pointer'
              : 'bg-[#FAF9F6] text-[#697873] cursor-not-allowed dark:bg-[#0D1C1A]'
          }`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
          <span>{isChecking ? 'Checking FDA Sources...' : 'Check Active Combinations'}</span>
        </button>
      </div>

      {activeMedicinesCount < 2 ? (
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-5 text-center space-y-2">
          <Info className="w-6 h-6 text-slate-400 mx-auto" />
          <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Minimum 2 Active Medicines Required
          </h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Interaction checks run when a family member has 2 or more confirmed active medicines. You currently have {activeMedicinesCount} active medicine(s).
          </p>
        </div>
      ) : checks.length === 0 ? (
        <div className="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 rounded-xl p-5 text-center space-y-2">
          <HelpCircle className="w-6 h-6 text-amber-600 dark:text-amber-400 mx-auto" />
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Safety Check Not Run Yet
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Click &ldquo;Check Active Combinations&rdquo; above to verify your active medicines against official FDA drug labeling interaction database.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* SECTION A: DOCUMENTED INTERACTIONS */}
          {documentedInteractions.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center space-x-2 text-red-600 dark:text-red-400 font-bold text-xs uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4" />
                <span>Documented Interactions ({documentedInteractions.length})</span>
              </div>

              {documentedInteractions.map((item) => (
                <div
                  key={item.id}
                  className="bg-red-50/60 dark:bg-red-950/30 border-2 border-red-200 dark:border-red-900/60 rounded-xl p-4 space-y-3 shadow-sm"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs font-bold text-red-800 dark:text-red-300 bg-red-100 dark:bg-red-950 px-2 py-0.5 rounded-md">
                        DOCUMENTED INTERACTION
                      </span>
                      <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-1.5">
                        {item.medicine_a_name} + {item.medicine_b_name}
                      </h4>
                      {item.normalized_drug_a && item.normalized_drug_b && (
                        <p className="text-xs text-slate-500 font-mono">
                          Ingredients: {item.normalized_drug_a} &amp; {item.normalized_drug_b}
                        </p>
                      )}
                    </div>

                    {item.source_url && (
                      <a
                        href={item.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center space-x-1 text-xs font-semibold text-red-700 dark:text-red-400 hover:underline"
                      >
                        <span>View FDA Label</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {/* Evidence Text */}
                  <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-red-200/60 dark:border-red-900/40 text-xs text-slate-800 dark:text-slate-200 space-y-1">
                    <span className="font-semibold text-red-700 dark:text-red-400 block">Documented Evidence:</span>
                    <p className="italic leading-relaxed">&ldquo;{item.evidence}&rdquo;</p>
                    <div className="pt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-500 border-t border-slate-100 dark:border-slate-800">
                      <span>Source: {item.source}</span>
                      {item.source_section && <span>Section: {item.source_section}</span>}
                    </div>
                  </div>

                  {/* Mandatory Safety Directive */}
                  <div className="flex items-center space-x-2 text-xs font-bold text-red-800 dark:text-red-300">
                    <Stethoscope className="w-4 h-4 text-red-600 shrink-0" />
                    <span>Discuss this interaction with your doctor or pharmacist. Do NOT alter your dose on your own.</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SECTION B: UNCERTAIN / UNABLE TO VERIFY */}
          {uncertainChecks.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center space-x-2 text-amber-600 dark:text-amber-400 font-bold text-xs uppercase tracking-wider">
                <HelpCircle className="w-4 h-4" />
                <span>Unable to Verify / Normalization Uncertain ({uncertainChecks.length})</span>
              </div>

              {uncertainChecks.map((item) => (
                <div
                  key={item.id}
                  className="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 rounded-xl p-4 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between font-bold text-slate-900 dark:text-slate-100">
                    <span>{item.medicine_a_name} + {item.medicine_b_name}</span>
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
                      UNCERTAIN / UNABLE TO VERIFY
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400">{item.evidence}</p>
                  <div className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold italic">
                    Note: Interaction information could not be verified. This does not mean the combination is safe.
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SECTION C: NO DOCUMENTED INTERACTION FOUND */}
          {noInteractionFound.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center space-x-2 text-blue-600 dark:text-blue-400 font-bold text-xs uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4" />
                <span>No Documented Interaction Found ({noInteractionFound.length})</span>
              </div>

              {noInteractionFound.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between font-semibold text-slate-800 dark:text-slate-200">
                    <span>{item.medicine_a_name} + {item.medicine_b_name}</span>
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                      NO DOCUMENTED INTERACTION FOUND
                    </span>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400">{item.evidence}</p>
                  <div className="text-[11px] text-slate-400 italic">
                    Source: {item.source} ({item.source_section}) &bull; Always report unexpected symptoms to your healthcare provider.
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
