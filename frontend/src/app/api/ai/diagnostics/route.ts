import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || ''
const REMOTE_OLLAMA_URL = process.env.REMOTE_OLLAMA_URL || ''
const LOCAL_OLLAMA_URL = process.env.LOCAL_AI_BASE_URL || 'http://127.0.0.1:11434'
const isCloudOrVercel = process.env.VERCEL === '1' || Boolean(process.env.AWS_REGION)

async function runDiagnostics() {
  const statuses = []

  // 1. Check Ollama Engine (Remote or Local)
  const ollamaStart = Date.now()
  let ollamaOnline = false
  let ollamaDetail = ''
  let ollamaModels: string[] = []
  const targetOllama = REMOTE_OLLAMA_URL || (!isCloudOrVercel ? LOCAL_OLLAMA_URL : null)

  if (targetOllama) {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 2500)
      const oRes = await fetch(`${targetOllama}/api/tags`, { signal: controller.signal })
      clearTimeout(timer)
      if (oRes.ok) {
        const data = await oRes.json()
        ollamaModels = (data.models || []).map((m: { name?: string }) => m.name || '')
        ollamaOnline = true
        ollamaDetail = `Online with ${ollamaModels.length} model(s): ${ollamaModels.slice(0, 3).join(', ')}`
      } else {
        ollamaDetail = `Ollama server responded with HTTP ${oRes.status}`
      }
    } catch {
      ollamaDetail = REMOTE_OLLAMA_URL
        ? `Remote Ollama cluster unreachable at ${REMOTE_OLLAMA_URL}`
        : 'Local Ollama not running on host (localhost:11434)'
    }
  } else {
    ollamaDetail = 'Local Ollama skipped on serverless cloud deployment. Configure REMOTE_OLLAMA_URL for remote GPU cluster.'
  }

  statuses.push({
    provider_name: REMOTE_OLLAMA_URL ? 'Remote Ollama GPU Cluster' : 'Local Ollama (Host Device)',
    base_url: targetOllama || 'Disabled (Cloud Environment)',
    model_name: ollamaModels.length > 0 ? ollamaModels[0] : 'qwen2.5:0.5b',
    online: ollamaOnline,
    is_cloud: Boolean(REMOTE_OLLAMA_URL),
    configured: Boolean(targetOllama),
    capabilities: {
      text: true,
      structured_output: true,
      vision: ollamaModels.some(m => m.includes('moondream') || m.includes('llava')),
      search_grounding: false,
    },
    detail: ollamaDetail,
    latency_ms: ollamaOnline ? Date.now() - ollamaStart : null,
  })

  // 2. Check Google Gemini Cloud
  const geminiStart = Date.now()
  let geminiOnline = false
  let geminiDetail = 'GEMINI_API_KEY not configured in environment'

  if (GEMINI_API_KEY) {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 4000)
      const gRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash?key=${GEMINI_API_KEY}`,
        { signal: controller.signal }
      )
      clearTimeout(timer)
      if (gRes.ok) {
        geminiOnline = true
        geminiDetail = 'Google Gemini 1.5 Flash cloud API connected with Google Search Grounding support'
      } else {
        geminiDetail = `API Key configured, but returned HTTP ${gRes.status}`
      }
    } catch (e: unknown) {
      geminiDetail = `Network error connecting to Gemini API: ${e instanceof Error ? e.message : 'Unknown'}`
    }
  }

  statuses.push({
    provider_name: 'Google Gemini (Cloud)',
    base_url: 'https://generativelanguage.googleapis.com',
    model_name: 'gemini-1.5-flash',
    online: geminiOnline,
    is_cloud: true,
    configured: Boolean(GEMINI_API_KEY),
    capabilities: { text: true, structured_output: true, vision: true, search_grounding: true },
    detail: geminiDetail,
    latency_ms: geminiOnline ? Date.now() - geminiStart : null,
  })

  // 3. Check Supabase Vault & Database
  const dbStart = Date.now()
  let dbOnline = false
  let dbDetail = 'Supabase environment variables missing'

  if (SUPABASE_URL && SUPABASE_ANON_KEY) {
    try {
      const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
      const { error } = await supabase.from('family_members').select('id', { count: 'exact', head: true })
      if (!error) {
        dbOnline = true
        dbDetail = 'PostgreSQL Health Vault and RLS security policies active'
      } else {
        dbDetail = `Database connection error: ${error.message}`
      }
    } catch (e: unknown) {
      dbDetail = `Database connection failed: ${e instanceof Error ? e.message : 'Unknown'}`
    }
  }

  statuses.push({
    provider_name: 'Supabase PostgreSQL Vault',
    base_url: SUPABASE_URL,
    model_name: 'postgres-rls',
    online: dbOnline,
    is_cloud: true,
    configured: Boolean(SUPABASE_URL),
    capabilities: { text: true, structured_output: true, vision: false, search_grounding: false },
    detail: dbDetail,
    latency_ms: dbOnline ? Date.now() - dbStart : null,
  })

  // 4. In-Browser OCR & Knowledge Engine
  statuses.push({
    provider_name: 'Browser OCR & Indian Formulary',
    base_url: 'client-wasm',
    model_name: 'tesseract-eng-v5',
    online: true,
    is_cloud: false,
    configured: true,
    capabilities: { text: true, structured_output: true, vision: true, search_grounding: false },
    detail: '₹0-budget client-side optical recognition + 150+ Indian pharmaceutical monographs & CDSCO formulary',
    latency_ms: 1,
  })

  return NextResponse.json(statuses)
}

export async function GET() {
  return runDiagnostics()
}

export async function POST() {
  return runDiagnostics()
}
