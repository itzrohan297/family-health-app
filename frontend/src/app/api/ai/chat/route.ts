import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { searchIndianMedicines } from '@/lib/services/indian-medicines-db'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || ''
const REMOTE_OLLAMA_URL = process.env.REMOTE_OLLAMA_URL || ''
const LOCAL_OLLAMA_URL = process.env.LOCAL_AI_BASE_URL || 'http://127.0.0.1:11434'
const isCloudOrVercel = process.env.VERCEL === '1' || Boolean(process.env.AWS_REGION)

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ detail: 'Missing or invalid Authorization header' }, { status: 401 })
    }

    const token = authHeader.split(' ')[1]
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    })

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ detail: 'Invalid authentication session' }, { status: 401 })
    }

    const body = await req.json()
    const { family_member_id, message, language = 'en', enable_search_grounding = false } = body

    if (!family_member_id || !message) {
      return NextResponse.json({ detail: 'family_member_id and message are required' }, { status: 400 })
    }

    // 1. Fetch family member details and verify ownership via RLS
    const { data: member, error: mError } = await supabase
      .from('family_members')
      .select('id, name, relation, blood_group, allergies')
      .eq('id', family_member_id)
      .single()

    if (mError || !member) {
      return NextResponse.json({ detail: 'Family member not found or access restricted' }, { status: 403 })
    }

    // 2. Fetch member's active medicines and recent health reports
    const [medsRes, reportsRes] = await Promise.all([
      supabase.from('current_medicines').select('medicine_name, dosage, frequency, is_active').eq('member_id', family_member_id),
      supabase.from('health_reports').select('id, file_name, report_type, report_date, ai_summary').eq('member_id', family_member_id).limit(5),
    ])

    const activeMeds = (medsRes.data || []).filter((m) => m.is_active)
    const reports = reportsRes.data || []

    // Build grounded clinical context string
    const contextLines = [
      `Patient Name: ${member.name} (${member.relation})`,
      `Blood Group: ${member.blood_group || 'Not recorded'}`,
      `Known Allergies: ${member.allergies || 'None reported'}`,
      `Active Medicines (${activeMeds.length}): ${activeMeds.map((m) => `${m.medicine_name} (${m.dosage || 'dose unstated'} - ${m.frequency || 'as directed'})`).join('; ') || 'None'}`,
    ]

    const sourcesUsed: Array<{ report_id?: string; label?: string; source_text?: string }> = []
    reports.forEach((r) => {
      sourcesUsed.push({
        report_id: r.id,
        label: `${r.file_name || 'Medical Document'} (${r.report_type || 'General'})`,
      })
    })

    const startTime = Date.now()

    // 3. ATTEMPT 1: Google Gemini with optional Google Search Grounding
    if (GEMINI_API_KEY) {
      try {
        const langMap: Record<string, string> = {
          hi: 'Hindi',
          gu: 'Gujarati',
          ta: 'Tamil',
          te: 'Telugu',
          ml: 'Malayalam',
          kn: 'Kannada',
          en: 'English',
        }
        const targetLang = langMap[language] || 'English'

        const systemPrompt = `You are the Family Health AI Clinical Assistant. You provide calm, accurate, and responsible health guidance for ${member.name}.
Clinical Grounding Context:
${contextLines.join('\n')}

Guidelines:
1. Ground answers strictly in the patient's verified health records above whenever applicable.
2. If discussing medications, explain indication, general mechanism, and common precautions.
3. NEVER prescribe new prescription drugs or instruct a patient to discontinue physician-prescribed treatments.
4. If web search grounding is enabled, provide factual citations from verified medical sources.
5. Answer clearly in ${targetLang}.`

        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`
        
        const payload: Record<string, unknown> = {
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemPrompt}\n\nPatient Query: ${message}` }],
            },
          ],
          generationConfig: {
            maxOutputTokens: 900,
            temperature: 0.2,
          },
        }

        // Add Google Search Grounding tool if requested
        if (enable_search_grounding) {
          payload.tools = [{ googleSearch: {} }]
        }

        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 8000)

        const geminiRes = await fetch(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller.signal,
        })
        clearTimeout(timeout)

        if (geminiRes.ok) {
          const gData = await geminiRes.json()
          const candidate = gData?.candidates?.[0]
          const text = candidate?.content?.parts?.[0]?.text

          if (text) {
            // Extract authentic grounding sources from Google Search metadata
            const groundingSources: Array<{ title: string; url: string }> = []
            if (candidate.groundingMetadata?.groundingChunks) {
              for (const chunk of candidate.groundingMetadata.groundingChunks) {
                if (chunk.web?.uri) {
                  groundingSources.push({
                    title: chunk.web.title || chunk.web.uri,
                    url: chunk.web.uri,
                  })
                }
              }
            }

            const actuallyGrounded = groundingSources.length > 0

            return NextResponse.json({
              response_text: text,
              sources_used: sourcesUsed,
              grounding_sources: groundingSources,
              uncertain_information: [],
              provider_used: actuallyGrounded ? 'Google Gemini 1.5 Flash (Google Search Grounded)' : 'Google Gemini 1.5 Flash',
              is_fallback: false,
              grounded_search_used: actuallyGrounded,
              language,
              latency_ms: Date.now() - startTime,
              disclaimer: 'Generated by AI clinical assistant with vault grounding. Always verify with your personal physician.',
              generated_at: new Date().toISOString(),
            })
          }
        }
      } catch (geminiErr) {
        console.warn('Gemini chat attempt failed or timed out:', geminiErr)
      }
    }

    // 4. ATTEMPT 2: Ollama (Remote GPU or Local Host)
    // Avoid attempting local 127.0.0.1 on Vercel/serverless cloud environments
    let ollamaEndpoint: string | null = null
    let isRemoteOllama = false

    if (REMOTE_OLLAMA_URL) {
      ollamaEndpoint = REMOTE_OLLAMA_URL
      isRemoteOllama = true
    } else if (!isCloudOrVercel && process.env.NODE_ENV !== 'production') {
      ollamaEndpoint = LOCAL_OLLAMA_URL
      isRemoteOllama = false
    }

    if (ollamaEndpoint) {
      try {
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 3500)

        const ollamaRes = await fetch(`${ollamaEndpoint}/api/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'qwen2.5:0.5b',
            prompt: `Patient: ${member.name}. Known context: ${contextLines.join('. ')}. User asks: ${message}. Answer concisely in 2-3 sentences.`,
            stream: false,
          }),
          signal: controller.signal,
        })
        clearTimeout(timeout)

        if (ollamaRes.ok) {
          const oData = await ollamaRes.json()
          if (oData.response) {
            return NextResponse.json({
              response_text: oData.response.trim(),
              sources_used: sourcesUsed,
              grounding_sources: [],
              uncertain_information: [],
              provider_used: isRemoteOllama ? 'Remote Ollama Cluster (qwen2.5:0.5b)' : 'Local Host Ollama (qwen2.5:0.5b)',
              is_fallback: false,
              grounded_search_used: false,
              language,
              latency_ms: Date.now() - startTime,
              disclaimer: 'Processed via offline/private LLM engine. Does not constitute medical diagnosis.',
              generated_at: new Date().toISOString(),
            })
          }
        }
      } catch {
        // Ollama offline or timed out, gracefully fallback to deterministic engine
      }
    }

    // 5. ATTEMPT 3: Deterministic Clinical Knowledge Engine (₹0-budget, zero hallucination)
    const lowerMsg = message.toLowerCase()
    let responseText = ''

    // Check if query is about medicines
    const medMatch = searchIndianMedicines(message)
    if (medMatch.match) {
      const d = medMatch.match
      const ind = d.indications[language] || d.indications.en
      const warn = d.warningAlerts[language] || d.warningAlerts.en
      responseText = `**${d.brandName} (${d.genericName})** is classified under ${d.therapeuticClass}.\n\n` +
        `• **Common Indications:** ${ind.join(', ')}\n` +
        `• **Dosage Timing:** Take ${d.foodTiming.replace('_', ' ')}\n` +
        `• **Safety Advisory:** ${warn}\n\n` +
        `*Member Context:* ${member.name} has ${activeMeds.length} active medicine(s) recorded in the vault.`
    } else if (lowerMsg.includes('medicine') || lowerMsg.includes('medication') || lowerMsg.includes('dose')) {
      if (activeMeds.length === 0) {
        responseText = `There are currently no active medications listed in ${member.name}'s schedule. You can scan medicine strips or add doses in the Medicines tab.`
      } else {
        responseText = `Here are the active medications currently scheduled for **${member.name}**:\n` +
          activeMeds.map((m, i) => `${i + 1}. **${m.medicine_name}** — ${m.dosage || 'Dose unstated'} (${m.frequency || 'Daily'})`).join('\n') +
          `\n\nAlways adhere strictly to your prescribing physician's schedule.`
      }
    } else if (lowerMsg.includes('report') || lowerMsg.includes('test') || lowerMsg.includes('result') || lowerMsg.includes('blood')) {
      if (reports.length === 0) {
        responseText = `No medical reports or lab results are currently saved for ${member.name}. You can upload a PDF or photo report in the Medical Records section for automated analysis.`
      } else {
        responseText = `Found ${reports.length} medical document(s) on file for **${member.name}**:\n` +
          reports.map((r, i) => `${i + 1}. **${r.file_name}** (${r.report_type || 'General Document'})`).join('\n') +
          `\n\nAll documents are securely encrypted in your family health sanctuary.`
      }
    } else {
      responseText = `Based on **${member.name}**'s records:\n` +
        `• Active Prescriptions: ${activeMeds.length}\n` +
        `• Stored Medical Documents: ${reports.length}\n` +
        `• Allergies: ${member.allergies || 'None recorded'}\n\n` +
        `How else can I assist with ${member.name}'s healthcare schedule or document interpretations?`
    }

    return NextResponse.json({
      response_text: responseText,
      sources_used: sourcesUsed,
      grounding_sources: [],
      uncertain_information: [],
      provider_used: 'Sanctuary Clinical Engine (Deterministic)',
      is_fallback: true,
      grounded_search_used: false,
      language,
      latency_ms: Date.now() - startTime,
      disclaimer: 'Educational healthcare assistant. Never change medication doses without physician advice.',
      generated_at: new Date().toISOString(),
    })
  } catch (err: unknown) {
    console.error('Fatal in AI chat route:', err)
    return NextResponse.json({ detail: 'Internal server error processing health inquiry' }, { status: 500 })
  }
}
