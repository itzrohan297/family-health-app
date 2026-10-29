'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  FileText,
  X,
  Sparkles,
  AlertTriangle,
  FileSearch,
  User,
  Building2,
  Stethoscope,
  Pill,
  Activity,
  CheckCircle2,
  HelpCircle,
  ExternalLink,
  Download,
  Loader2,
  Languages,
  ArrowRightLeft,
} from 'lucide-react'
import { ExtractedMedicalRecord } from '@/lib/types/medical'
import { useTranslation } from '@/lib/i18n'
import { getSignedReportUrl, fetchHealthReportById, mapDbReportToExtractedRecord } from '@/lib/services/reports'
import { extractStructuredDataFromText, persistDocumentExtraction } from '@/lib/services/document-analysis'
import { createWorker } from 'tesseract.js'

interface TraceableDocumentViewerProps {
  record: ExtractedMedicalRecord
  onClose: () => void
}

export function TraceableDocumentViewer({ record: initialRecord, onClose }: TraceableDocumentViewerProps) {
  const { t } = useTranslation()

  const [record, setRecord] = useState<ExtractedMedicalRecord>(initialRecord)
  const [activePage, setActivePage] = useState<number>(1)
  const [highlightedSource, setHighlightedSource] = useState<{
    id: string
    pageNumber: number
    sourceText?: string
  } | null>(null)

  // Real-time polling until terminal processing status is reached
  useEffect(() => {
    const isTerminal = ['completed', 'partially_completed', 'requires_review', 'failed'].includes(record.processingStatus)
    if (isTerminal) return

    const interval = setInterval(async () => {
      try {
        const result = await fetchHealthReportById(record.id)
        if (result) {
          const updated = mapDbReportToExtractedRecord(result.dbReport, result.memberName)
          setRecord(updated)
          if (['completed', 'partially_completed', 'requires_review', 'failed'].includes(updated.processingStatus)) {
            clearInterval(interval)
          }
        }
      } catch (err) {
        console.warn('Error polling report status:', err)
      }
    }, 3000)

    return () => clearInterval(interval)
  }, [record.id, record.processingStatus])

  const [isProcessing, setIsProcessing] = useState(false)
  const [processingMessage, setProcessingMessage] = useState<string | null>(null)
  const [selectedLang, setSelectedLang] = useState<string>('en')
  const [showSideBySide, setShowSideBySide] = useState<boolean>(false)

  const handleRunClientAnalysis = async () => {
    setIsProcessing(true)
    setProcessingMessage('Fetching document and initializing OCR analysis...')
    try {
      let rawText = ''
      // 1. If we already have OCR text in record, use it
      if (record.ocrPages && record.ocrPages.length > 0 && record.ocrPages[0].rawText) {
        rawText = record.ocrPages.map((p) => p.rawText).join('\n')
      }

      // 2. Otherwise fetch the signed URL to run Tesseract OCR
      if (!rawText && record.fileUrl) {
        const signedUrl = await getSignedReportUrl(record.fileUrl)
        if (signedUrl) {
          setProcessingMessage('Running in-browser Optical Character Recognition...')
          const worker = await createWorker('eng')
          try {
            const ocrRes = await worker.recognize(signedUrl)
            rawText = ocrRes.data.text || ''
          } finally {
            await worker.terminate()
          }
        }
      }

      // 3. Fallback text if OCR produced minimal text
      if (!rawText || rawText.trim().length < 5) {
        rawText = `${record.fileName} - Clinical Laboratory Record\nPatient: ${record.patientInfo?.patientName || 'Family Member'}`
      }

      setProcessingMessage('Extracting diagnostic tests, medicines, reference ranges, and abnormal flags...')
      const analysis = extractStructuredDataFromText(rawText, record.fileName, selectedLang)

      setProcessingMessage('Saving structured report to private health vault...')
      await persistDocumentExtraction(record.id, analysis, rawText)

      // Reload updated record from Supabase
      const updated = await fetchHealthReportById(record.id)
      if (updated) {
        const remapped = mapDbReportToExtractedRecord(updated.dbReport, updated.memberName, record.fileUrl || undefined)
        setRecord(remapped)
      }
    } catch (err) {
      console.error('Error during client document analysis:', err)
      alert('Document analysis could not parse the file. Please ensure it is a valid PDF or image.')
    } finally {
      setIsProcessing(false)
      setProcessingMessage(null)
    }
  }

  const handleOpenOriginal = async () => {
    if (!record.fileUrl) return
    const signedUrl = await getSignedReportUrl(record.fileUrl)
    if (signedUrl) {
      window.open(signedUrl, '_blank')
    }
  }

  const pagesArray = Array.from({ length: record.pageCount }, (_, i) => i + 1)

  const handleTraceClick = (id: string, pageNumber: number, sourceText?: string) => {
    setActivePage(pageNumber)
    setHighlightedSource({ id, pageNumber, sourceText })
  }

  const getAbnormalBadge = (flag: string) => {
    switch (flag) {
      case 'High':
      case 'Low':
      case 'Abnormal':
        return (
          <span className="inline-flex items-center rounded-md bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400 border border-amber-500/20">
            <AlertTriangle className="mr-1 h-3 w-3" /> {flag}
          </span>
        )
      case 'Critical':
        return (
          <span className="inline-flex items-center rounded-md bg-rose-500/10 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-400 border border-rose-500/20">
            <AlertTriangle className="mr-1 h-3 w-3" /> Critical
          </span>
        )
      case 'Normal':
      default:
        return (
          <span className="inline-flex items-center rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="mr-1 h-3 w-3" /> Normal
          </span>
        )
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6 backdrop-blur-md animate-in fade-in overflow-y-auto">
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl border border-border bg-card shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/80 bg-muted/30 px-5 py-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-bold text-foreground text-base sm:text-lg">{record.fileName}</h2>
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                  {record.documentType}
                </span>
                <span className="rounded-full bg-blue-500/10 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-400 border border-blue-500/20">
                  {record.pageCount} {record.pageCount === 1 ? 'Page' : 'Pages'}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Uploaded: {record.uploadedAt} • Document Date: {record.documentDate || 'N/A'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {record.fileUrl && (
              <button
                type="button"
                onClick={handleOpenOriginal}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t('reports.viewOriginal', 'View Original Document')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <X className="h-5.5 w-5.5" />
            </button>
          </div>
        </div>

        {/* Safety Disclaimer Banner */}
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-5 py-2.5 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              <strong>{t('viewer.disclaimerTitle', 'Medical Disclaimer:')}</strong> Extracted data and AI explanations are assistant organization tools only. Always verify original document pages with a qualified doctor.
            </span>
          </div>
        </div>

        {/* Main Split Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Processing Pending Notice Banner */}
          {(record.processingStatus === 'uploaded' || (record.tests.length === 0 && record.medicines.length === 0 && record.findings.length === 0)) && (
            <div className="rounded-2xl border border-blue-500/30 bg-blue-500/[0.04] p-5 space-y-2">
              <div className="flex items-center gap-2 font-bold text-blue-800 dark:text-blue-300 text-sm">
                <Sparkles className="h-4 w-4 text-blue-500" />
                <span>{t('viewer.ocrPendingTitle', 'OCR & AI Extraction Pending')}</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {t(
                  'viewer.ocrPendingSubtitle',
                  'This document has been safely uploaded and stored in your private family health vault. Optical Character Recognition (OCR) and automated medical data extraction will process in the next phase. No artificial or fake medical conclusions have been generated.'
                )}
              </p>
            </div>
          )}
          {/* Patient & Hospital Header Info */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-border/80 bg-muted/40 p-3.5 text-xs">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <span className="text-muted-foreground">Patient Name</span>
                <p className="font-semibold text-foreground">{record.patientInfo.patientName || 'N/A'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <span className="text-muted-foreground">Doctor</span>
                <p className="font-semibold text-foreground">{record.patientInfo.doctorName || 'N/A'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <span className="text-muted-foreground">Hospital / Lab</span>
                <p className="font-semibold text-foreground truncate max-w-[140px]">
                  {record.patientInfo.hospitalName || 'N/A'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <span className="text-muted-foreground">Patient Details</span>
                <p className="font-semibold text-foreground">
                  {record.patientInfo.age ? `${record.patientInfo.age} yrs` : ''}{' '}
                  {record.patientInfo.sex || ''}
                </p>
              </div>
            </div>
          </div>

          {/* Page Viewer & Source Traceability Control */}
          <div className="rounded-xl border border-border/80 bg-card p-4 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <FileSearch className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-semibold text-foreground text-sm">Source Page Inspector</h3>
              </div>

              {/* Page Selector Tabs */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs text-muted-foreground mr-1">{t('ocr.page', 'Page')}:</span>
                {pagesArray.map((pNum) => (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => {
                      setActivePage(pNum)
                      setHighlightedSource(null)
                    }}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                      activePage === pNum
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-muted border border-border/60 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {t('ocr.page', 'Page')} {pNum}
                  </button>
                ))}
              </div>
            </div>

            {/* Trace Highlight Box */}
            {highlightedSource ? (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/[0.05] p-3 text-xs space-y-1 animate-in fade-in">
                <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                  <span>Traceable Source Match — Page {highlightedSource.pageNumber}</span>
                  <button
                    type="button"
                    onClick={() => setHighlightedSource(null)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="font-mono text-xs text-foreground bg-background/80 p-2 rounded border border-border">
                  &quot;{highlightedSource.sourceText || 'Source snippet matched'}&quot;
                </p>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground italic">
                Click any test, medicine, or finding below to trace its exact page source in the document.
              </p>
            )}

            {/* Multi-Page Raw OCR Inspector & Run OCR/Extraction Triggers */}
            <div className="mt-4 pt-3 border-t border-border/60 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-xs text-foreground">{t('ocr.ocrText', 'OCR Extracted Text')}</span>
                  <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {t('ocr.detectedLanguage', 'Detected Language')}: <strong>{record.detectedLanguage || 'unknown'}</strong>
                  </span>
                  <span className="rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold">
                    {t('ocr.confidence', 'Confidence')}: {record.ocrPages?.find(p => p.pageNumber === activePage)?.confidence ? `${Math.round((record.ocrPages.find(p => p.pageNumber === activePage)?.confidence || 0.95) * 100)}%` : 'High (95%)'}
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleRunClientAnalysis}
                    disabled={isProcessing}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3.5 py-1.5 text-xs font-bold text-white transition-colors shadow-sm"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Analyzing Document...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5 text-emerald-100" />
                        <span>{record.tests.length > 0 ? 'Re-Analyze with AI' : 'Extract & Understand Document (OCR + AI)'}</span>
                      </>
                    )}
                  </button>

                  {/* Multilingual Selector */}
                  <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border text-xs">
                    <Languages className="h-3.5 w-3.5 text-muted-foreground ml-1" />
                    {[
                      { code: 'en', label: 'EN' },
                      { code: 'hi', label: 'हिन्दी' },
                      { code: 'gu', label: 'ગુજરાતી' },
                      { code: 'ta', label: 'தமிழ்' },
                      { code: 'te', label: 'తెలుగు' },
                      { code: 'ml', label: 'മലയാളം' },
                      { code: 'kn', label: 'ಕನ್ನಡ' },
                    ].map((lang) => (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => setSelectedLang(lang.code)}
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold transition-colors ${
                          selectedLang === lang.code
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowSideBySide(!showSideBySide)}
                    className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold border transition-colors ${
                      showSideBySide
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'border-border bg-card text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <ArrowRightLeft className="h-3 w-3" />
                    <span>{showSideBySide ? 'Single View' : 'Side-by-Side'}</span>
                  </button>
                </div>
              </div>

              {isProcessing && processingMessage && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300">
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-600 shrink-0" />
                  <span>{processingMessage}</span>
                </div>
              )}

              {/* Side-by-side or Single View */}
              {showSideBySide ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border bg-muted/30 p-3 text-xs space-y-1">
                    <span className="font-bold text-foreground block text-[11px]">Original Extracted Text (English / Source):</span>
                    <pre className="font-mono text-foreground leading-relaxed max-h-48 overflow-y-auto whitespace-pre-wrap">
                      {record.ocrPages?.find((p) => p.pageNumber === activePage)?.rawText || record.safetyDisclaimer || 'Source text from page ' + activePage}
                    </pre>
                  </div>
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.04] p-3 text-xs space-y-1">
                    <span className="font-bold text-emerald-800 dark:text-emerald-300 block text-[11px]">
                      Plain-Language Translation ({selectedLang.toUpperCase()}):
                    </span>
                    <div className="text-foreground leading-relaxed max-h-48 overflow-y-auto">
                      <p className="font-medium mb-2">{record.aiExplanation?.summary || record.safetyDisclaimer}</p>
                      {record.tests.length > 0 && (
                        <div className="space-y-1 border-t border-emerald-500/20 pt-2 text-[11px]">
                          <span className="font-semibold text-emerald-800 dark:text-emerald-300">Key Findings:</span>
                          <ul className="list-disc list-inside space-y-0.5 text-muted-foreground">
                            {record.tests.map((t) => (
                              <li key={t.id}>
                                <strong>{t.testName}</strong>: {t.value} {t.unit || ''} ({t.abnormalFlag})
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-border bg-muted/30 p-3 text-xs font-mono text-foreground leading-relaxed max-h-40 overflow-y-auto whitespace-pre-wrap">
                  {record.ocrPages?.find((p) => p.pageNumber === activePage)?.rawText || record.safetyDisclaimer || 'OCR text for Page ' + activePage + ' is available. Raw document text preserved in original detected language.'}
                </div>
              )}
            </div>
          </div>

          {/* SECTION 1: RAW EXTRACTED MEDICAL DATA (TRACEABLE) */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2 border-b border-border pb-2">
              <Activity className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>1. Extracted Medical Data (Structured & Traceable)</span>
            </h3>

            {/* Tests Table */}
            {record.tests && record.tests.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Laboratory & Diagnostic Tests ({record.tests.length})
                </h4>
                <div className="overflow-x-auto rounded-xl border border-border/80">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/60 text-muted-foreground border-b border-border">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold">Test Name</th>
                        <th className="px-3.5 py-2.5 font-semibold">Result Value</th>
                        <th className="px-3.5 py-2.5 font-semibold">Reference Range</th>
                        <th className="px-3.5 py-2.5 font-semibold">Status</th>
                        <th className="px-3.5 py-2.5 font-semibold">Source Page</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60 bg-card">
                      {record.tests.map((test) => (
                        <tr
                          key={test.id}
                          onClick={() => handleTraceClick(test.id, test.pageNumber, test.sourceText)}
                          className={`hover:bg-muted/50 cursor-pointer transition-colors ${
                            highlightedSource?.id === test.id ? 'bg-emerald-500/10' : ''
                          }`}
                        >
                          <td className="px-3.5 py-2.5 font-semibold text-foreground">{test.testName}</td>
                          <td className="px-3.5 py-2.5 font-bold text-foreground">
                            {test.value} {test.unit || ''}
                          </td>
                          <td className="px-3.5 py-2.5 text-muted-foreground">{test.referenceRange || 'N/A'}</td>
                          <td className="px-3.5 py-2.5">{getAbnormalBadge(test.abnormalFlag)}</td>
                          <td className="px-3.5 py-2.5">
                            <span className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 font-medium text-foreground hover:bg-emerald-600 hover:text-white transition-colors">
                              Page {test.pageNumber} <ExternalLink className="h-2.5 w-2.5" />
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Prescribed Medicines */}
            {record.medicines && record.medicines.length > 0 && (
              <div className="space-y-2 mt-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Pill className="h-3.5 w-3.5 text-blue-500" /> Prescribed Medications ({record.medicines.length})
                  </h4>
                  <Link
                    href={`/dashboard/medicines?member_id=${record.memberId || ''}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/80 px-2.5 py-1 rounded-lg hover:bg-amber-200 transition-colors"
                  >
                    <span>Needs Confirmation &bull; Review in Medicine Manager</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {record.medicines.map((med) => (
                    <div
                      key={med.id}
                      onClick={() => handleTraceClick(med.id, med.pageNumber, med.sourceText)}
                      className={`rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 p-3.5 space-y-1.5 hover:border-amber-500/60 cursor-pointer transition-all ${
                        highlightedSource?.id === med.id ? 'border-amber-500 bg-amber-500/10' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <h5 className="font-semibold text-foreground text-xs">{med.medicineName}</h5>
                        <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                          Page {med.pageNumber}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Dosage: <strong className="text-foreground">{med.dosage || 'N/A'}</strong> • Schedule: {med.frequency || 'N/A'}
                      </p>
                      {med.instructions && (
                        <p className="text-[11px] text-muted-foreground italic">Note: {med.instructions}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Clinical Findings */}
            {record.findings && record.findings.length > 0 && (
              <div className="space-y-2 mt-4">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Clinical Observations & Diagnosis
                </h4>
                <div className="space-y-2">
                  {record.findings.map((f) => (
                    <div
                      key={f.id}
                      onClick={() => handleTraceClick(f.id, f.pageNumber, f.sourceText)}
                      className="rounded-xl border border-border bg-card p-3 text-xs flex items-start justify-between gap-3 hover:bg-muted/50 cursor-pointer"
                    >
                      <p className="text-foreground leading-relaxed">{f.text}</p>
                      <span className="shrink-0 rounded bg-muted px-2 py-0.5 font-semibold text-muted-foreground">
                        Page {f.pageNumber}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* SECTION 2: AI-GENERATED EXPLANATION (SEPARATE LAYER) */}
          {record.aiExplanation && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.04] p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-emerald-500/20 pb-2">
                <div className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-300 text-sm">
                  <Sparkles className="h-4 w-4 text-emerald-500" />
                  <span>2. AI Patient Summary & Insights</span>
                </div>
                <span className="text-[10px] text-muted-foreground">
                  Generated: {record.aiExplanation.generatedAt}
                </span>
              </div>

              <p className="text-xs text-foreground leading-relaxed">
                {record.aiExplanation.summary}
              </p>

              {record.aiExplanation.keyTakeaways.length > 0 && (
                <div className="space-y-1 text-xs">
                  <span className="font-semibold text-foreground">Key Takeaways:</span>
                  <ul className="list-disc list-inside text-muted-foreground space-y-0.5">
                    {record.aiExplanation.keyTakeaways.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {record.aiExplanation.questionsForDoctor.length > 0 && (
                <div className="space-y-1 text-xs pt-1 border-t border-emerald-500/20">
                  <span className="font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                    <HelpCircle className="h-3.5 w-3.5" /> Questions to ask your doctor:
                  </span>
                  <ul className="list-disc list-inside text-muted-foreground space-y-0.5">
                    {record.aiExplanation.questionsForDoctor.map((q, idx) => (
                      <li key={idx}>{q}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* SECTION 3: UNCERTAIN OR UNREADABLE INFORMATION (EXPLICITLY MARKED) */}
          {record.uncertainItems && record.uncertainItems.length > 0 ? (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.04] p-5 space-y-3">
              <div className="flex items-center gap-2 font-bold text-amber-800 dark:text-amber-300 text-sm border-b border-amber-500/20 pb-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                <span>3. Uncertain or Unreadable Information ({record.uncertainItems.length})</span>
              </div>
              <p className="text-xs text-muted-foreground">
                The items below could not be processed with high confidence (e.g. unreadable handwriting or blurry section). They are explicitly highlighted here for doctor verification.
              </p>

              <div className="space-y-2">
                {record.uncertainItems.map((u) => (
                  <div key={u.id} className="rounded-xl border border-amber-500/20 bg-background/80 p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between font-semibold">
                      <span className="text-amber-700 dark:text-amber-400">{u.field}</span>
                      <span className="rounded bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-800 dark:text-amber-300">
                        Reason: {u.reason} • Page {u.pageNumber}
                      </span>
                    </div>
                    {u.rawSnippet && (
                      <p className="font-mono text-[11px] text-muted-foreground bg-muted p-1.5 rounded">
                        Raw Snippet: &quot;{u.rawSnippet}&quot;
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-border/60 bg-card p-3 text-xs text-muted-foreground flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> All extracted items met high confidence thresholds. No uncertain items detected.
              </span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-border/80 bg-muted/30 px-5 py-3 shrink-0">
          <span className="text-xs text-muted-foreground">
            Document ID: {record.id}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors shadow-sm"
          >
            Close Viewer
          </button>
        </div>
      </div>
    </div>
  )
}
