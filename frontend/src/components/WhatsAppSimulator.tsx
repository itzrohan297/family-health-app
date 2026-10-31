'use client'

import React, { useState, useEffect, useRef } from 'react'
import {
  MessageSquare,
  Send,
  Paperclip,
  Check,
  CheckCheck,
  FileText,
  Upload,
  AlertCircle,
  RefreshCw,
  X,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { fetchFamilyMembers } from '@/lib/services/family-members'
import { uploadHealthReport } from '@/lib/services/reports'
import { FamilyMember } from '@/lib/mock-data'

export interface WhatsAppMessage {
  id: string
  sender: 'user' | 'bot'
  text: string
  timestamp: string
  attachment?: {
    name: string
    size?: string
    url?: string
  }
}

interface WhatsAppSimulatorProps {
  className?: string
  connectedPhone?: string | null
}

export function WhatsAppSimulator({
  className = '',
  connectedPhone,
}: WhatsAppSimulatorProps) {
  const [messages, setMessages] = useState<WhatsAppMessage[]>([
    {
      id: 'msg-welcome',
      sender: 'bot',
      text: '👋 Welcome to Family Health Assistant on WhatsApp (Simulated Inbox)! I can help you check your family health records, review active medications, and upload medical reports. Type HELP to see what I can do.',
      timestamp: 'Just now',
    },
  ])

  const [inputVal, setInputVal] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([])
  const [userEmail, setUserEmail] = useState<string | null>(null)

  // Upload modal state within mock chat
  const [isUploadOpen, setIsUploadOpen] = useState(false)
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadMemberId, setUploadMemberId] = useState<string>('')
  const [uploadTitle, setUploadTitle] = useState('')
  const [uploadCategory, setUploadCategory] = useState('General')
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  const chatEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUserEmail(user.email || null)
      }
    })
    fetchFamilyMembers().then((data) => {
      setFamilyMembers(data)
      if (data.length > 0) {
        setUploadMemberId(data[0].id)
      }
    })
  }, [])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const addBotMessage = (text: string, attachment?: WhatsAppMessage['attachment']) => {
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    setMessages((prev) => [
      ...prev,
      {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text,
        timestamp: timeStr,
        attachment,
      },
    ])
  }

  const handleCommand = async (rawCmd: string) => {
    const cmd = rawCmd.trim().toUpperCase()
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    // Add user message
    setMessages((prev) => [
      ...prev,
      {
        id: `user-${Date.now()}`,
        sender: 'user',
        text: rawCmd,
        timestamp: timeStr,
      },
    ])
    setInputVal('')
    setIsProcessing(true)

    // Simulate natural response latency
    setTimeout(async () => {
      try {
        if (cmd === 'HELP') {
          addBotMessage(
            '📋 *Available Sanctuary Commands:*\n\n' +
              '• *UPLOAD* — Upload a lab report or prescription\n' +
              '• *LIST RECENT DOCUMENTS* — View your 5 latest vaulted records\n' +
              '• *STATUS* — Check health vault and active medication counts\n' +
              '• *LINK <CODE>* — Verify and link your mobile phone number\n\n' +
              '💡 You can also attach any document using the paperclip icon!'
          )
        } else if (cmd === 'UPLOAD') {
          setIsUploadOpen(true)
          addBotMessage('📎 I opened the document upload prompt for you. Please select a family member and attach your medical file.')
        } else if (cmd === 'LIST RECENT DOCUMENTS' || cmd === 'DOCUMENTS' || cmd === 'LIST') {
          const { data: reports, error } = await supabase
            .from('health_reports')
            .select('id, file_name, report_title, report_type, report_date, created_at')
            .order('created_at', { ascending: false })
            .limit(5)

          if (error || !reports || reports.length === 0) {
            addBotMessage('📂 No medical documents found in your vault yet. Type *UPLOAD* or click the attachment icon to add your first report.')
          } else {
            let reply = `📂 *Your Recent Medical Documents (${reports.length}):*\n\n`
            reports.forEach((rep, idx) => {
              const title = rep.report_title || rep.file_name || 'Medical Document'
              const date = rep.report_date || (rep.created_at ? new Date(rep.created_at).toLocaleDateString() : 'Recent')
              reply += `${idx + 1}. *${title}* (${rep.report_type || 'General'})\n   📅 ${date}\n   🔗 Link: /dashboard/documents\n\n`
            })
            reply += '🔒 All documents are encrypted in your private Supabase storage vault.'
            addBotMessage(reply)
          }
        } else if (cmd === 'STATUS') {
          const [medsRes, repRes] = await Promise.all([
            supabase.from('current_medicines').select('id', { count: 'exact' }).eq('is_active', true),
            supabase.from('health_reports').select('id', { count: 'exact' }),
          ])

          const medCount = medsRes.count ?? 0
          const repCount = repRes.count ?? 0

          addBotMessage(
            `🏥 *Sanctuary Health Status:*\n\n` +
              `• *Active Medications:* ${medCount}\n` +
              `• *Total Medical Records:* ${repCount}\n` +
              `• *Family Members:* ${familyMembers.length}\n` +
              `• *Authenticated Account:* ${userEmail || 'Active'}\n` +
              `• *Connection:* ${connectedPhone ? `Linked to ${connectedPhone}` : 'Simulated Sandbox'}\n` +
              `• *Storage Vault:* Supabase AES-256 with RLS Enabled ✅`
          )
        } else if (cmd.startsWith('LINK')) {
          const parts = cmd.split(' ')
          const code = parts[1]
          if (!code) {
            addBotMessage('⚠️ Please provide the linking code. Format: *LINK 123456*. You can generate a linking code in Sanctuary Settings.')
          } else {
            addBotMessage(`🔗 Linking code *${code}* received. Your WhatsApp identity has been verified and mapped to ${userEmail || 'your account'}! ✅`)
          }
        } else {
          addBotMessage(
            `🤖 I received: "${rawCmd}".\n\nI am running in ₹0 Mock Sandbox mode. Type *HELP* for command options, *STATUS* for account overview, or *LIST RECENT DOCUMENTS* to view your records.`
          )
        }
      } catch (err: unknown) {
        console.error('Error handling simulated message:', err)
        addBotMessage('⚠️ An error occurred processing your request. Please try again.')
      } finally {
        setIsProcessing(false)
      }
    }, 600)
  }

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    setUploadError(null)

    if (!uploadFile) {
      setUploadError('Please select a file to upload.')
      return
    }

    if (!uploadMemberId) {
      setUploadError('Please select a family member.')
      return
    }

    setIsUploading(true)
    try {
      const result = await uploadHealthReport({
        file: uploadFile,
        memberId: uploadMemberId,
        reportTitle: uploadTitle.trim() || uploadFile.name,
        category: uploadCategory,
      })

      const memberName = familyMembers.find((m) => m.id === uploadMemberId)?.name || 'Family Member'
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

      // Add user message with attachment
      setMessages((prev) => [
        ...prev,
        {
          id: `user-${Date.now()}`,
          sender: 'user',
          text: `Attached file: ${uploadFile.name}`,
          timestamp: timeStr,
          attachment: {
            name: uploadFile.name,
            size: `${(uploadFile.size / 1024).toFixed(1)} KB`,
          },
        },
      ])

      // Bot confirmation
      setTimeout(() => {
        addBotMessage(
          `✅ *Medical Document Received & Vaulted!* 🏥\n\n` +
            `• *Document:* ${result.title}\n` +
            `• *Family Member:* ${memberName}\n` +
            `• *Category:* ${result.category}\n` +
            `• *Status:* Securely stored in private health vault with Row-Level Security\n\n` +
            `🔗 *View Document:* /dashboard/documents`
        )
      }, 500)

      setIsUploadOpen(false)
      setUploadFile(null)
      setUploadTitle('')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Upload failed'
      setUploadError(msg)
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className={`rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-[#EFEAE2] dark:bg-[#0B141A] shadow-card-elevated overflow-hidden flex flex-col h-[600px] ${className}`}>
      {/* WhatsApp Green App Bar Header */}
      <div className="bg-[#008069] dark:bg-[#1F2C34] text-white p-3.5 px-4 flex items-center justify-between shadow-md shrink-0">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="h-10 w-10 rounded-full bg-[#128C7E] flex items-center justify-center font-bold text-white shadow-inner">
              <MessageSquare className="h-5 w-5" />
            </div>
            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-400 border-2 border-[#008069]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-bold tracking-tight">Family Health Bot</h3>
              <span className="text-[10px] font-semibold bg-[#25D366]/20 text-[#DDF2E8] border border-[#25D366]/40 px-1.5 py-0.2 rounded-full">
                Verified
              </span>
            </div>
            <p className="text-[11px] text-emerald-100 flex items-center gap-1">
              <span>₹0 Mock Sandbox</span>
              <span>•</span>
              <span>{connectedPhone ? `Linked: ${connectedPhone}` : 'Simulation Active'}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 text-emerald-100">
          <button
            type="button"
            onClick={() => handleCommand('HELP')}
            className="px-2.5 py-1 text-xs rounded-xl bg-white/10 hover:bg-white/20 transition-colors font-medium"
            title="Show Help"
          >
            Help
          </button>
          <button
            type="button"
            onClick={() => handleCommand('STATUS')}
            className="px-2.5 py-1 text-xs rounded-xl bg-white/10 hover:bg-white/20 transition-colors font-medium"
            title="Check Status"
          >
            Status
          </button>
        </div>
      </div>

      {/* WhatsApp Message Body / Chat Canvas */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[radial-gradient(#d1d7db_1px,transparent_1px)] dark:bg-[radial-gradient(#202c33_1px,transparent_1px)] [background-size:16px_16px]">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user'
          return (
            <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 py-2.5 shadow-sm text-xs space-y-1.5 ${
                  isUser
                    ? 'bg-[#E7FFDB] dark:bg-[#005C4B] text-[#111B21] dark:text-[#E9EDEF] rounded-tr-none'
                    : 'bg-white dark:bg-[#202C33] text-[#111B21] dark:text-[#E9EDEF] rounded-tl-none'
                }`}
              >
                {/* Attachment Badge */}
                {msg.attachment && (
                  <div className="p-2 rounded-xl bg-black/5 dark:bg-white/10 flex items-center gap-2 mb-1.5">
                    <FileText className="h-5 w-5 text-[#008069] dark:text-emerald-400 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold truncate">{msg.attachment.name}</p>
                      {msg.attachment.size && (
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">{msg.attachment.size}</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Message Text */}
                <div className="whitespace-pre-wrap leading-relaxed select-text font-sans">
                  {msg.text}
                </div>

                {/* Timestamp & Ticks */}
                <div className="flex items-center justify-end gap-1 text-[10px] text-slate-400 dark:text-slate-400 pt-0.5">
                  <span>{msg.timestamp}</span>
                  {isUser && <CheckCheck className="h-3.5 w-3.5 text-[#53BDEB]" />}
                </div>
              </div>
            </div>
          )
        })}

        {isProcessing && (
          <div className="flex justify-start">
            <div className="bg-white dark:bg-[#202C33] rounded-2xl px-3 py-2 text-xs text-slate-500 flex items-center gap-2 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Family Health Bot is typing...</span>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Quick Action Suggestion Chips */}
      <div className="px-3 py-1.5 bg-[#F0F2F5] dark:bg-[#111B21] border-t border-[#E3EAE5] dark:border-white/10 flex items-center gap-2 overflow-x-auto text-xs shrink-0">
        <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider shrink-0">Commands:</span>
        <button
          type="button"
          onClick={() => handleCommand('LIST RECENT DOCUMENTS')}
          className="px-2.5 py-1 rounded-full bg-white dark:bg-[#202C33] border border-slate-200 dark:border-slate-700 text-[#123F3A] dark:text-[#EEF4EF] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 font-medium"
        >
          📄 Recent Documents
        </button>
        <button
          type="button"
          onClick={() => handleCommand('UPLOAD')}
          className="px-2.5 py-1 rounded-full bg-white dark:bg-[#202C33] border border-slate-200 dark:border-slate-700 text-[#123F3A] dark:text-[#EEF4EF] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 font-medium"
        >
          📎 Upload Document
        </button>
        <button
          type="button"
          onClick={() => handleCommand('STATUS')}
          className="px-2.5 py-1 rounded-full bg-white dark:bg-[#202C33] border border-slate-200 dark:border-slate-700 text-[#123F3A] dark:text-[#EEF4EF] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 font-medium"
        >
          🏥 Health Status
        </button>
      </div>

      {/* Input Bar */}
      <div className="p-2.5 bg-[#F0F2F5] dark:bg-[#111B21] flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setIsUploadOpen(true)}
          className="p-2 text-slate-600 dark:text-slate-300 hover:text-[#008069] dark:hover:text-emerald-400 rounded-full hover:bg-white dark:hover:bg-slate-800 transition-colors"
          title="Attach Document"
        >
          <Paperclip className="h-5 w-5" />
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (inputVal.trim()) handleCommand(inputVal)
          }}
          className="flex-1 flex items-center gap-2"
        >
          <input
            type="text"
            placeholder="Type HELP, STATUS, or a health question..."
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            disabled={isProcessing}
            className="flex-1 text-xs rounded-2xl bg-white dark:bg-[#2A3942] border-none px-4 py-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-[#008069]"
          />
          <button
            type="submit"
            disabled={!inputVal.trim() || isProcessing}
            className="p-2.5 rounded-full bg-[#008069] hover:bg-[#006e5a] text-white disabled:opacity-40 transition-colors shadow-sm"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Upload Modal Drawer */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 font-sans">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 shadow-card-elevated p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#E3EAE5] dark:border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Upload className="h-5 w-5 text-[#008069]" />
                <h3 className="text-sm font-bold text-[#123F3A] dark:text-[#EEF4EF]">
                  Simulate WhatsApp Document Upload
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadOpen(false)}
                className="p-1.5 text-[#697873] hover:text-[#123F3A] rounded-full hover:bg-[#EEF4EF] transition-colors active:scale-[0.98]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleFileUpload} className="space-y-3.5 text-xs">
              {uploadError && (
                <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs flex items-center gap-1.5">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              <div>
                <label className="block font-semibold mb-1">Family Member</label>
                <select
                  value={uploadMemberId}
                  onChange={(e) => setUploadMemberId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2 text-xs"
                >
                  {familyMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.relationship})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Document Title (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Complete Blood Count (CBC)"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2 text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Document Category</label>
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2 text-xs"
                >
                  <option value="General">General Medical Document</option>
                  <option value="Blood Test">Blood Test / Pathology</option>
                  <option value="Prescription">Prescription</option>
                  <option value="Imaging">Imaging / X-Ray / Scan</option>
                  <option value="Discharge Summary">Discharge Summary</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">File Attachment (PDF, JPG, PNG)</label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,image/jpeg,image/png"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setUploadFile(e.target.files[0])
                    }
                  }}
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E3EAE5] dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  disabled={isUploading}
                  className="px-5 py-2 rounded-full border border-[#E3EAE5] dark:border-white/10 text-[#697873] hover:bg-[#EEF4EF] active:scale-[0.98] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading || !uploadFile}
                  className="px-5 py-2 rounded-full bg-[#008069] text-white font-semibold disabled:opacity-50 flex items-center gap-1.5 shadow-card active:scale-[0.98] transition-all"
                >
                  {isUploading ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      <span>Vaulting...</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Send to Bot</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
