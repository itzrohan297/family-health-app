'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import {
  Bot,
  User as UserIcon,
  Send,
  Sparkles,
  ShieldAlert,
  Trash2,
  FileText,
  AlertTriangle,
  Cpu,
  Loader2,
  ChevronRight,
  Globe,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Layers,
  Lock,
  ShieldCheck,
} from 'lucide-react'

import { DashboardHeader } from '@/components/DashboardHeader'
import { supabase } from '@/lib/supabase'
import { fetchFamilyMembers } from '@/lib/services/family-members'
import { FamilyMember } from '@/lib/mock-data'
import {
  sendAiChatMessage,
  fetchAiHealth,
  fetchAllAiProviders,
  testAiProviderConnections,
  ChatMessageItem,
  AIChatResponse,
  AIHealthStatus,
  GroundingSource,
} from '@/lib/services/ai'
import { useTranslation } from '@/lib/i18n'

interface DisplayMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  sourcesUsed?: Array<{
    report_id?: string
    page_number?: number
    source_text?: string
    label?: string
  }>
  groundingSources?: GroundingSource[]
  groundedSearchUsed?: boolean
  uncertainInformation?: string[]
  providerUsed?: string
  isFallback?: boolean
  latencyMs?: number | null
  timestamp: string
}

export default function AIAssistantPage() {
  const { language } = useTranslation()
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([])
  const [selectedMemberId, setSelectedMemberId] = useState<string>('')
  const [isLoadingMembers, setIsLoadingMembers] = useState(true)

  const [aiHealth, setAiHealth] = useState<AIHealthStatus | null>(null)
  const [providers, setProviders] = useState<AIHealthStatus[]>([])
  const [isTestingProviders, setIsTestingProviders] = useState(false)
  const [showProviderDrawer, setShowProviderDrawer] = useState(false)
  const [enableSearchGrounding, setEnableSearchGrounding] = useState(false)

  const [inputMessage, setInputMessage] = useState('')
  const [messages, setMessages] = useState<DisplayMessage[]>([])
  const [isSending, setIsSending] = useState(false)
  const [errorText, setErrorText] = useState<string | null>(null)

  const chatContainerRef = useRef<HTMLDivElement>(null)

  // Preset prompt suggestions
  const presetPrompts = [
    'Summarize recent medical reports',
    'What abnormal test results were found?',
    'List all active medicines & dosages',
    'Explain my latest blood test in simple terms',
  ]

  useEffect(() => {
    async function loadInitialData() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          setUserEmail(user.email || null)
        }

        const members = await fetchFamilyMembers()
        setFamilyMembers(members)
        if (members.length > 0) {
          setSelectedMemberId(members[0].id)
        }

        const [health, providerList] = await Promise.all([
          fetchAiHealth(),
          fetchAllAiProviders(),
        ])
        setAiHealth(health)
        setProviders(providerList)
      } catch (err) {
        console.error('Failed to load initial assistant data:', err)
      } finally {
        setIsLoadingMembers(false)
      }
    }

    loadInitialData()
  }, [])

  useEffect(() => {
    // Scroll to bottom when messages update
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight
    }
  }, [messages, isSending])

  const handleMemberChange = (memberId: string) => {
    setSelectedMemberId(memberId)
    setMessages([]) // Clear thread when changing family member for privacy/context bounds
    setErrorText(null)
  }

  const handleClearChat = () => {
    setMessages([])
    setErrorText(null)
  }

  const handleTestConnections = async () => {
    setIsTestingProviders(true)
    setErrorText(null)
    try {
      const results = await testAiProviderConnections()
      setProviders(results)
      const active = results.find((p) => p.online && !p.provider_name.includes('Safe')) || results[0]
      if (active) {
        setAiHealth(active)
      }
    } catch (err: unknown) {
      console.error('Failed to test provider connections:', err)
      setErrorText('Connection test failed: could not reach AI routing endpoint')
    } finally {
      setIsTestingProviders(false)
    }
  }

  const handleSendMessage = async (customText?: string) => {
    const textToSend = (customText || inputMessage).trim()
    if (!textToSend || !selectedMemberId || isSending) return

    setErrorText(null)
    const userMsgId = `user-${crypto.randomUUID()}`
    const newDisplayMessage: DisplayMessage = {
      id: userMsgId,
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }

    const updatedMessages = [...messages, newDisplayMessage]
    setMessages(updatedMessages)
    if (!customText) setInputMessage('')
    setIsSending(true)

    try {
      // Build API history payload from current messages
      const historyPayload: ChatMessageItem[] = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }))

      const response: AIChatResponse = await sendAiChatMessage({
        family_member_id: selectedMemberId,
        message: textToSend,
        language: language || 'en',
        history: historyPayload,
        enable_search_grounding: enableSearchGrounding,
      })

      const assistantMsg: DisplayMessage = {
        id: `assistant-${crypto.randomUUID()}`,
        role: 'assistant',
        content: response.response_text,
        sourcesUsed: response.sources_used,
        groundingSources: response.grounding_sources,
        groundedSearchUsed: response.grounded_search_used,
        uncertainInformation: response.uncertain_information,
        providerUsed: response.provider_used,
        isFallback: response.is_fallback,
        latencyMs: response.latency_ms,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }

      setMessages((prev) => [...prev, assistantMsg])
    } catch (err: unknown) {
      console.error('Error in AI Assistant chat:', err)
      const errMsg = err instanceof Error ? err.message : 'Failed to get response from AI Assistant'
      setErrorText(errMsg)
    } finally {
      setIsSending(false)
    }
  }

  const selectedMember = familyMembers.find((m) => m.id === selectedMemberId)
  const onlineCount = providers.filter((p) => p.online).length

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1C1A] flex flex-col text-[#263633] dark:text-[#EEF4EF] font-sans">
      <DashboardHeader userEmail={userEmail} />

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-6">
        {/* Page Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 p-6 rounded-2xl shadow-card">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-[#123F3A] text-white flex items-center justify-center shadow-card">
              <Bot className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#123F3A] dark:text-[#EEF4EF] flex items-center gap-2">
                AI Health Assistant
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394] border border-[#237C70]/30">
                  <Sparkles className="h-3 w-3 inline mr-1 text-[#237C70]" /> {aiHealth?.provider_name || 'Multi-LLM Router'}
                </span>
              </h1>
              <p className="text-xs text-[#697873] dark:text-[#8FA69F] mt-0.5">
                Privacy-first medical assistant with automatic failover and optional search grounding
              </p>
            </div>
          </div>

          {/* Provider Transparency & Action Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Provider Matrix Toggle Button */}
            <button
              type="button"
              onClick={() => setShowProviderDrawer((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-full border border-[#E3EAE5] dark:border-white/10 bg-[#EEF4EF] dark:bg-[#1A3833] text-[#123F3A] dark:text-[#EEF4EF] hover:bg-[#DDF2E8] dark:hover:bg-[#193833] transition-colors active:scale-[0.98]"
              title="Click to view full provider routing matrix"
            >
              <Layers className="h-3.5 w-3.5 text-[#237C70]" />
              <span>
                Providers: {onlineCount > 0 ? `${onlineCount} Online` : 'Offline Mode'}
              </span>
              {showProviderDrawer ? (
                <ChevronUp className="h-3.5 w-3.5 text-[#697873]" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-[#697873]" />
              )}
            </button>

            {/* Live Connection Test Button */}
            <button
              type="button"
              onClick={handleTestConnections}
              disabled={isTestingProviders}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full border border-[#E3EAE5] dark:border-white/10 bg-[#EEF4EF] dark:bg-[#1A3833] text-[#123F3A] dark:text-[#EEF4EF] hover:bg-[#DDF2E8] dark:hover:bg-[#193833] transition-colors disabled:opacity-50 active:scale-[0.98]"
              title="Execute live ping tests to measure latency across all AI providers"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#237C70] ${isTestingProviders ? 'animate-spin' : ''}`} />
              <span>{isTestingProviders ? 'Pinging...' : 'Test Connections'}</span>
            </button>

            {/* Clear Chat Button */}
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearChat}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#697873] hover:text-[#DC2626] border border-[#E3EAE5] dark:border-white/10 rounded-full hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors active:scale-[0.98]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Expandable AI Provider Routing Matrix */}
        {showProviderDrawer && (
          <div className="bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 p-5 rounded-2xl shadow-card transition-all duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-4 border-b border-[#E3EAE5] dark:border-white/10">
              <div>
                <h3 className="text-sm font-bold flex items-center gap-2 text-[#123F3A] dark:text-[#EEF4EF]">
                  <Cpu className="h-4 w-4 text-[#237C70]" />
                  Provider Routing &amp; Verification Matrix
                </h3>
                <p className="text-xs text-[#697873] dark:text-[#8FA69F] mt-0.5">
                  Ordered routing chain: Ollama (Local) &rarr; Gemini (Cloud) &rarr; OpenAI &rarr; Anthropic &rarr; LocalSafe
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-[#237C70] dark:text-[#38A394] flex items-center gap-1">
                  <Lock className="h-3 w-3" /> Zero-Leakage Privacy Guard Active
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {providers.map((p, idx) => {
                const isOnline = p.online
                const isCloud = p.is_cloud ?? false
                const isConfigured = p.configured ?? true

                return (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-xl border transition-all ${
                      isOnline
                        ? 'bg-[#EEF4EF]/50 dark:bg-[#16332E]/40 border-[#237C70]/30'
                        : isConfigured
                        ? 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/60'
                        : 'bg-[#FAF9F6] dark:bg-[#0D1C1A] border-[#E3EAE5] dark:border-white/10 opacity-75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-[#123F3A] dark:text-[#EEF4EF]">
                        <span>{p.provider_name}</span>
                        {isCloud ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#DDF2E8] text-[#123F3A]">
                            Cloud
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#DDF2E8] text-[#237C70]">
                            Local / Private
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        {isOnline ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#237C70] dark:text-[#38A394]">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Online
                          </span>
                        ) : isConfigured ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                            <AlertCircle className="h-3.5 w-3.5" /> Offline
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#697873]">
                            <XCircle className="h-3.5 w-3.5" /> No Key
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-[11px] text-[#697873] dark:text-[#8FA69F] space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="opacity-75">Model:</span>
                        <span className="font-mono text-[10px] font-medium truncate max-w-[140px] text-[#123F3A] dark:text-[#EEF4EF]">
                          {p.model_name || 'N/A'}
                        </span>
                      </div>
                      {p.latency_ms !== null && p.latency_ms !== undefined && (
                        <div className="flex items-center justify-between">
                          <span className="opacity-75">Ping Latency:</span>
                          <span className="font-semibold text-[#237C70] dark:text-[#38A394]">
                            {p.latency_ms} ms
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="opacity-75">Search Grounding:</span>
                        <span className="font-medium text-[#123F3A] dark:text-[#EEF4EF]">
                          {p.capabilities?.search_grounding ? 'Supported' : 'No'}
                        </span>
                      </div>
                    </div>

                    <p className="mt-2 text-[10px] text-[#697873] dark:text-[#8FA69F] italic line-clamp-2">
                      {p.detail}
                    </p>
                  </div>
                )
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-[#E3EAE5] dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#697873] dark:text-[#8FA69F]">
              <span className="flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-[#237C70]" />
                Sensitive medical reports are kept strictly on-device via Local Ollama unless explicit cloud consent is given.
              </span>
              <span className="font-medium">Automatic failover triggers on transient 429/timeout errors.</span>
            </div>
          </div>
        )}

        {/* Member Selector & Grounding Options Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Member Selection Box */}
          <div className="bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 p-4 rounded-2xl shadow-card flex flex-col justify-center">
            <label className="text-xs font-bold text-[#697873] dark:text-[#8FA69F] uppercase tracking-wider mb-2 block">
              Select Family Member
            </label>
            {isLoadingMembers ? (
              <div className="flex items-center gap-2 text-xs text-[#697873]">
                <Loader2 className="h-4 w-4 animate-spin text-[#237C70]" /> Loading members...
              </div>
            ) : familyMembers.length === 0 ? (
              <p className="text-xs text-amber-600">No family members found. Please add a member first.</p>
            ) : (
              <select
                value={selectedMemberId}
                onChange={(e) => handleMemberChange(e.target.value)}
                className="w-full bg-[#FAF9F6] dark:bg-[#0D1C1A] border border-[#E3EAE5] dark:border-white/10 text-[#123F3A] dark:text-[#EEF4EF] text-sm rounded-full px-4 py-2 font-medium focus:ring-2 focus:ring-[#237C70] focus:outline-none"
              >
                {familyMembers.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} ({member.relationship})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Search Grounding & Safety Disclaimer Banner */}
          <div className="md:col-span-2 bg-[#EEF4EF]/70 dark:bg-[#16332E]/40 border border-[#237C70]/30 p-4 rounded-2xl shadow-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#123F3A] dark:text-[#EEF4EF]">
            <div className="flex items-start gap-3 flex-1">
              <ShieldAlert className="h-5 w-5 text-[#237C70] dark:text-[#38A394] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold mb-0.5">Medical Safety &amp; Grounding Notice</p>
                <p className="leading-relaxed opacity-90 text-[11px] text-[#697873] dark:text-[#8FA69F]">
                  Answers are derived strictly from <strong className="underline text-[#123F3A] dark:text-[#EEF4EF]">{selectedMember?.name || 'the selected family member'}</strong>&apos;s verified records. You can toggle Google Search Grounding to verify terms with live authoritative medical literature.
                </p>
              </div>
            </div>

            {/* Google Search Grounding Toggle */}
            <label className="flex items-center gap-2.5 bg-white dark:bg-[#122825] px-3.5 py-2 rounded-full border border-[#E3EAE5] dark:border-white/10 shadow-card cursor-pointer select-none shrink-0 hover:bg-[#FAF9F6] transition-colors">
              <input
                type="checkbox"
                checked={enableSearchGrounding}
                onChange={(e) => setEnableSearchGrounding(e.target.checked)}
                className="rounded border-[#E3EAE5] text-[#237C70] focus:ring-[#237C70] h-4 w-4"
              />
              <div className="text-left">
                <span className="font-bold text-xs flex items-center gap-1 text-[#123F3A] dark:text-[#EEF4EF]">
                  <Globe className="h-3.5 w-3.5 text-[#237C70]" />
                  Google Search Grounding
                </span>
                <span className="text-[10px] text-[#697873] dark:text-[#8FA69F] block">
                  {enableSearchGrounding ? 'Active (Live web citations)' : 'Disabled (Records only)'}
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Chat Interface Main Card */}
        <div className="bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 rounded-2xl shadow-card flex flex-col h-[600px] overflow-hidden">
          {/* Preset Suggestions Bar */}
          <div className="border-b border-[#E3EAE5] dark:border-white/10 p-3 bg-[#FAF9F6] dark:bg-[#0D1C1A] flex items-center gap-2 overflow-x-auto scrollbar-none">
            <span className="text-[11px] font-bold text-[#697873] dark:text-[#8FA69F] uppercase tracking-wider shrink-0 px-1">
              Suggestions:
            </span>
            {presetPrompts.map((prompt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendMessage(prompt)}
                disabled={isSending || !selectedMemberId}
                className="shrink-0 text-xs font-semibold px-3.5 py-1.5 rounded-full bg-white dark:bg-[#122825] hover:bg-[#DDF2E8] hover:text-[#123F3A] dark:hover:bg-[#193833] dark:hover:text-[#38A394] border border-[#E3EAE5] dark:border-white/10 transition-colors disabled:opacity-50 active:scale-[0.98]"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Conversation Scroll Container */}
          <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[#697873]">
                <div className="h-16 w-16 rounded-2xl bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394] flex items-center justify-center mb-4 shadow-card">
                  <Bot className="h-8 w-8" />
                </div>
                <h3 className="text-base font-bold text-[#123F3A] dark:text-[#EEF4EF]">
                  Ask AI Health Assistant for {selectedMember?.name || 'Selected Member'}
                </h3>
                <p className="text-xs text-[#697873] dark:text-[#8FA69F] max-w-md mt-1">
                  Type a question below or pick a suggestion above. The assistant answers based strictly on stored medical records and medicines.
                </p>
                {enableSearchGrounding && (
                  <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#237C70] dark:text-[#38A394] bg-[#DDF2E8] dark:bg-[#193833] px-3 py-1 rounded-full border border-[#237C70]/30">
                    <Globe className="h-3 w-3" /> Search Grounding Enabled: Answers cite verified web medical sources.
                  </span>
                )}
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 max-w-3xl ${
                    msg.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'
                  }`}
                >
                  {/* Avatar */}
                  <div
                    className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                      msg.role === 'user'
                        ? 'bg-[#123F3A] text-white shadow-card'
                        : 'bg-[#EEF4EF] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394] border border-[#E3EAE5] dark:border-white/10'
                    }`}
                  >
                    {msg.role === 'user' ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                  </div>

                  {/* Message Box */}
                  <div
                    className={`space-y-3 rounded-2xl p-4 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#237C70] text-white rounded-tr-none shadow-card'
                        : 'bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 text-[#263633] dark:text-[#EEF4EF] rounded-tl-none shadow-card'
                    }`}
                  >
                    {/* Role Header, Badges & Timestamp */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] opacity-80 font-semibold border-b border-[#E3EAE5] dark:border-white/10 pb-1.5">
                      <div className="flex items-center gap-2">
                        <span>{msg.role === 'user' ? 'You' : 'AI Health Assistant'}</span>
                        {msg.providerUsed && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#DDF2E8] dark:bg-[#193833] text-[#123F3A] dark:text-[#38A394]">
                            {msg.providerUsed}
                          </span>
                        )}
                        {msg.isFallback && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-800">
                            Fallback Active
                          </span>
                        )}
                        {msg.groundedSearchUsed && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394] border border-[#237C70]/30">
                            <Globe className="h-3 w-3" /> Grounded Search
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] opacity-75">
                        {msg.latencyMs && <span>{msg.latencyMs}ms</span>}
                        <span>{msg.timestamp}</span>
                      </div>
                    </div>

                    {/* Text Body */}
                    <div className="whitespace-pre-wrap">{msg.content}</div>

                    {/* Google Search Grounding Citations */}
                    {msg.groundingSources && msg.groundingSources.length > 0 && (
                      <div className="mt-3 p-3 rounded-xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-blue-800 dark:text-blue-300 mb-2">
                          <Globe className="h-3.5 w-3.5 text-blue-600" />
                          <span>Web Verified Medical Citations (Google Search Grounding):</span>
                        </div>
                        <div className="space-y-1.5">
                          {msg.groundingSources.map((source, idx) => (
                            <a
                              key={idx}
                              href={source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group flex items-center justify-between gap-2 p-2 rounded-lg bg-white/70 dark:bg-slate-900/70 border border-blue-100 dark:border-blue-900/40 hover:bg-blue-100/50 dark:hover:bg-blue-900/40 transition-colors"
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <ExternalLink className="h-3 w-3 text-blue-600 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                                <span className="text-[11px] font-semibold text-blue-900 dark:text-blue-200 truncate">
                                  {source.title || source.url}
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-400 font-mono shrink-0">
                                {source.url ? new URL(source.url).hostname : 'source'}
                              </span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Assistant Metadata: Uncertain Info Warning */}
                    {msg.uncertainInformation && msg.uncertainInformation.length > 0 && (
                      <div className="mt-3 p-2.5 rounded-xl bg-amber-100/80 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs">
                        <div className="flex items-center gap-1.5 font-bold mb-1">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                          <span>Uncertain Information Flagged:</span>
                        </div>
                        <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                          {msg.uncertainInformation.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Assistant Metadata: Sources Used Traceability Pills */}
                    {msg.sourcesUsed && msg.sourcesUsed.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-[#E3EAE5] dark:border-white/10">
                        <div className="flex items-center gap-1 text-[11px] font-bold text-[#697873] dark:text-[#8FA69F] mb-2">
                          <FileText className="h-3.5 w-3.5 text-[#237C70]" />
                          <span>Local Medical Records Referenced:</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {msg.sourcesUsed.map((src, idx) => (
                            <Link
                              key={idx}
                              href="/dashboard/documents"
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DDF2E8] dark:bg-[#193833] hover:bg-[#cbe8dc] dark:hover:bg-[#132c28] border border-[#237C70]/30 text-[11px] font-semibold text-[#123F3A] dark:text-[#38A394] transition-all active:scale-[0.98]"
                              title={src.source_text ? `Snippet: ${src.source_text}` : 'View source report'}
                            >
                              <span>{src.label || 'Medical Report'}</span>
                              {src.page_number && <span>(Page {src.page_number})</span>}
                              <ChevronRight className="h-3 w-3" />
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}

            {/* Sending Loading Bubble */}
            {isSending && (
              <div className="flex gap-3 max-w-2xl mr-auto">
                <div className="h-8 w-8 rounded-full bg-[#EEF4EF] text-[#237C70] border border-[#E3EAE5] dark:border-white/10 flex items-center justify-center shrink-0 text-xs font-bold">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 rounded-2xl rounded-tl-none p-4 text-xs text-[#697873] dark:text-[#8FA69F] flex items-center gap-2 shadow-card">
                  <Loader2 className="h-4 w-4 animate-spin text-[#237C70]" />
                  <span>
                    {enableSearchGrounding
                      ? 'Analyzing medical context & retrieving authoritative web literature...'
                      : 'Analyzing authorized medical context & generating safe response...'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Error Alert Footer */}
          {errorText && (
            <div className="px-4 py-2.5 bg-rose-50 dark:bg-rose-950/50 border-t border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-[#DC2626] shrink-0" />
                {errorText}
              </span>
              <button
                type="button"
                onClick={() => setErrorText(null)}
                className="underline text-[11px] font-bold hover:text-rose-900"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Input Box Footer */}
          <div className="p-3 sm:p-4 border-t border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A]">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSendMessage()
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder={
                  selectedMemberId
                    ? `Ask about ${selectedMember?.name}'s lab results, medicines, or health trends...`
                    : 'Select a family member above to start chatting'
                }
                disabled={isSending || !selectedMemberId}
                className="flex-1 bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 text-[#263633] dark:text-[#EEF4EF] text-sm rounded-full px-4 py-2.5 focus:ring-2 focus:ring-[#237C70] focus:outline-none disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={isSending || !inputMessage.trim() || !selectedMemberId}
                className="h-10 px-6 rounded-full bg-[#237C70] hover:bg-[#123F3A] text-white font-semibold text-sm flex items-center gap-1.5 transition-all shadow-card active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <span>Send</span>
                    <Send className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  )
}
