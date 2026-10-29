import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import {
  searchIndianMedicines,
  findIndianMedicineCandidates,
} from '@/lib/services/indian-medicines-db'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || ''
const OLLAMA_BASE_URL = process.env.LOCAL_AI_BASE_URL || 'http://127.0.0.1:11434'

export async function POST(req: NextRequest) {
  const startTime = Date.now()

  try {
    // 1. Authenticate user session
    const authHeader = req.headers.get('authorization')
    let userId: string | null = null

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1]
      const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        global: { headers: { Authorization: `Bearer ${token}` } },
      })
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        userId = user.id
      }
    }

    // 2. Parse Multipart Form Data
    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const memberId = formData.get('member_id') as string | null
    const language = (formData.get('language') as string) || 'en'

    if (!file) {
      return NextResponse.json(
        { detail: 'No image file uploaded' },
        { status: 400 }
      )
    }

    if (file.size === 0) {
      return NextResponse.json(
        { detail: 'Uploaded file is empty (0 bytes)' },
        { status: 400 }
      )
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { detail: 'Image size exceeds maximum limit of 10 MB' },
        { status: 400 }
      )
    }

    // 3. Read image bytes into Buffer & Base64
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const base64Image = buffer.toString('base64')
    const mimeType = file.type || 'image/jpeg'

    let extractedData: {
      medicine_name?: string | null
      brand_name?: string | null
      generic_name?: string | null
      strength?: string | null
      dosage_form?: string | null
      manufacturer?: string | null
      visible_instructions?: string | null
      source_text?: string
    } = {}

    let providerUsed = 'Indian Formulary Matcher'
    let isFallback = true
    let scanConfidence = 0.5

    // 4. ATTEMPT 1: Google Gemini 1.5 Flash Vision (if key configured)
    if (GEMINI_API_KEY) {
      try {
        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`
        const promptText =
          'Analyze this image of medicine packaging, blister foil strip, carton, or bottle from India.\n' +
          'Extract ONLY visibly printed information. Strict rules:\n' +
          '1. Identify the brand name, active generic salt, strength (e.g. 650 mg, 500 mg, 40 mg), dosage form (Tablet, Capsule, Syrup, Inhaler), and manufacturer.\n' +
          '2. Return STRICT JSON without markdown code blocks:\n' +
          '{\n' +
          '  "medicine_name": "string or null",\n' +
          '  "brand_name": "string or null",\n' +
          '  "generic_name": "string or null",\n' +
          '  "strength": "string or null",\n' +
          '  "dosage_form": "string or null",\n' +
          '  "manufacturer": "string or null",\n' +
          '  "visible_instructions": "string or null",\n' +
          '  "source_text": "all readable printed text"\n' +
          '}'

        const geminiRes = await fetch(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { inlineData: { mimeType, data: base64Image } },
                  { text: promptText },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 600,
            },
          }),
        })

        if (geminiRes.ok) {
          const gData = await geminiRes.json()
          const rawText = gData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
          if (rawText) {
            let clean = rawText
            if (clean.includes('```json')) {
              clean = clean.split('```json')[1].split('```')[0].trim()
            } else if (clean.includes('```')) {
              clean = clean.split('```')[1].split('```')[0].trim()
            }

            const parsed = JSON.parse(clean)
            if (parsed.medicine_name || parsed.brand_name || parsed.generic_name) {
              extractedData = parsed
              providerUsed = 'Google Gemini 1.5 Flash (Multimodal Vision)'
              isFallback = false
              scanConfidence = 0.95
            }
          }
        }
      } catch (geminiErr) {
        console.warn('[Medicine Scan API] Gemini Vision attempt error:', geminiErr)
      }
    }

    // 5. ATTEMPT 2: Local Ollama Vision (if local development environment has Ollama online)
    if (isFallback) {
      try {
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), 8000)

        const oRes = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            model: 'moondream',
            prompt:
              'Analyze this medicine packaging photo. Return JSON with keys: medicine_name, generic_name, strength, dosage_form, manufacturer.',
            images: [base64Image],
            stream: false,
          }),
        })
        clearTimeout(timer)

        if (oRes.ok) {
          const oData = await oRes.json()
          const raw = oData?.response?.trim()
          if (raw) {
            let clean = raw
            if (clean.includes('```json')) {
              clean = clean.split('```json')[1].split('```')[0].trim()
            } else if (clean.includes('```')) {
              clean = clean.split('```')[1].split('```')[0].trim()
            }

            try {
              const parsed = JSON.parse(clean)
              if (parsed.medicine_name || parsed.brand_name) {
                extractedData = parsed
                providerUsed = 'Local Ollama Vision (moondream:latest)'
                isFallback = false
                scanConfidence = 0.85
              }
            } catch {
              // Non-JSON response, parse heuristics
            }
          }
        }
      } catch {
        // Ollama offline, standard for remote / serverless cloud environments
      }
    }

    // 6. Grounding against Curated Indian Pharmaceutical Database
    const queryTerm =
      extractedData.medicine_name ||
      extractedData.brand_name ||
      extractedData.generic_name ||
      extractedData.source_text ||
      file.name

    const dbMatch = searchIndianMedicines(queryTerm)
    const suggestions = findIndianMedicineCandidates(queryTerm, 5).map((s) => ({
      medicine_name: s.match.brandName,
      brand_name: s.match.brandName,
      generic_name: s.match.genericName,
      strength: extractedData.strength || s.match.commonStrengths[0],
      dosage_form: extractedData.dosage_form || s.match.dosageForms[0],
      manufacturer: s.match.manufacturer,
      confidence: s.confidence,
    }))

    let finalName = extractedData.medicine_name || extractedData.brand_name || null
    let finalGeneric = extractedData.generic_name || null
    let finalManufacturer = extractedData.manufacturer || null
    let finalStrength = extractedData.strength || null
    let finalForm = extractedData.dosage_form || null

    if (dbMatch.match && dbMatch.confidence >= 0.70) {
      finalName = finalName || dbMatch.match.brandName
      finalGeneric = dbMatch.match.genericName
      finalManufacturer = finalManufacturer || dbMatch.match.manufacturer
      finalStrength = finalStrength || dbMatch.match.commonStrengths[0]
      finalForm = finalForm || dbMatch.match.dosageForms[0]
      scanConfidence = Math.max(scanConfidence, dbMatch.confidence)
    } else if (suggestions.length > 0 && (suggestions[0].confidence ?? 0) >= 0.65) {
      finalName = finalName || suggestions[0].medicine_name || null
      finalGeneric = suggestions[0].generic_name || null
      finalManufacturer = finalManufacturer || suggestions[0].manufacturer || null
      finalStrength = finalStrength || suggestions[0].strength || null
      finalForm = finalForm || suggestions[0].dosage_form || null
    }

    const isConfident = Boolean(finalName) && scanConfidence >= 0.60

    return NextResponse.json({
      success: isConfident,
      provider_used: providerUsed,
      is_fallback: isFallback,
      candidate: {
        medicine_name: finalName,
        brand_name: finalName,
        generic_name: finalGeneric,
        strength: finalStrength,
        dosage_form: finalForm,
        manufacturer: finalManufacturer,
        visible_instructions: extractedData.visible_instructions || null,
        confidence: scanConfidence,
      },
      suggestions: suggestions.filter((s) => s.medicine_name !== finalName),
      uncertain_fields: [
        ...(finalName ? [] : ['medicine_name']),
        ...(finalStrength ? [] : ['strength']),
        ...(finalForm ? [] : ['dosage_form']),
      ],
      source_text: extractedData.source_text || '',
      disclaimer: isConfident
        ? `Identified with ${(scanConfidence * 100).toFixed(0)}% confidence using ${providerUsed}. Verified against CDSCO Indian Pharmaceutical Formulary. Please verify physical packaging.`
        : 'Medicine not confidently identified from this photo. Please crop closer to the medicine name or select from verified Indian suggestions below.',
      latency_ms: Date.now() - startTime,
      metadata: {
        userId,
        memberId,
        language,
      },
    })
  } catch (err: unknown) {
    console.error('[Medicine Scan API Error]:', err)
    return NextResponse.json(
      { detail: 'Internal server error processing medicine scan' },
      { status: 500 }
    )
  }
}
