import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import {
  searchIndianMedicines,
  findIndianMedicineCandidates,
} from '@/lib/services/indian-medicines-db'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || ''
const REMOTE_OLLAMA_URL = process.env.REMOTE_OLLAMA_URL || ''
const LOCAL_OLLAMA_URL = process.env.LOCAL_AI_BASE_URL || 'http://127.0.0.1:11434'
const isCloudOrVercel = process.env.VERCEL === '1' || Boolean(process.env.AWS_REGION)

/**
 * Dynamically calculate confidence score based on extracted fields,
 * token match overlap, and Indian Formulary validation.
 */
function calculateDynamicConfidence(
  extracted: {
    medicine_name?: string | null
    brand_name?: string | null
    generic_name?: string | null
    strength?: string | null
    dosage_form?: string | null
    manufacturer?: string | null
    source_text?: string
  },
  formularyMatchConfidence: number,
  isFormularyMatched: boolean
): number {
  let score = 0.35 // base recognition score

  // 1. Name presence
  if (extracted.brand_name || extracted.medicine_name) {
    score += 0.20
  }

  // 2. Generic salt presence
  if (extracted.generic_name) {
    score += 0.15
  }

  // 3. Clinical strength presence (e.g. 650 mg, 500 mg, 40 mg)
  if (extracted.strength && /\d+\s*(mg|mcg|g|ml|iu|%)/i.test(extracted.strength)) {
    score += 0.15
  }

  // 4. Dosage form (Tablet, Capsule, Syrup, Drops, Inhaler)
  if (extracted.dosage_form) {
    score += 0.05
  }

  // 5. Manufacturer identified
  if (extracted.manufacturer) {
    score += 0.05
  }

  // 6. Formulary Grounding Adjustment
  if (isFormularyMatched) {
    if (formularyMatchConfidence >= 0.90) {
      score += 0.10
    } else if (formularyMatchConfidence >= 0.70) {
      score += 0.05
    }
  } else {
    // Penalty if not recognized in Indian pharmaceutical formulary
    score -= 0.10
  }

  // Bound between 0.45 and 0.98
  return Math.max(0.45, Math.min(0.98, Number(score.toFixed(2))))
}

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
    const packagingType = (formData.get('packaging_type') as string) || 'auto'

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
      packaging_detected?: string | null
      source_text?: string
    } = {}

    let providerUsed = 'Indian Formulary Matcher'
    let isFallback = true

    // 4. ATTEMPT 1: Google Gemini 1.5 Flash Vision (if key configured)
    if (GEMINI_API_KEY) {
      try {
        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`
        const promptText =
          `Analyze this image of Indian medicine packaging (${packagingType !== 'auto' ? packagingType : 'blister strip, bottle, carton box, tube, or prescription'}).\n` +
          'Extract ONLY visibly printed information. Strict rules:\n' +
          '1. Identify the brand name, active generic salt, strength (e.g. 650 mg, 500 mg, 40 mg), dosage form (Tablet, Capsule, Syrup, Inhaler, Gel), packaging type, and manufacturer.\n' +
          '2. Return STRICT JSON without markdown code blocks:\n' +
          '{\n' +
          '  "medicine_name": "string or null",\n' +
          '  "brand_name": "string or null",\n' +
          '  "generic_name": "string or null",\n' +
          '  "strength": "string or null",\n' +
          '  "dosage_form": "string or null",\n' +
          '  "manufacturer": "string or null",\n' +
          '  "visible_instructions": "string or null",\n' +
          '  "packaging_detected": "string or null",\n' +
          '  "source_text": "all readable printed text"\n' +
          '}'

        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 9000)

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
          signal: controller.signal,
        })
        clearTimeout(timeout)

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
            }
          }
        }
      } catch (geminiErr) {
        console.warn('[Medicine Scan API] Gemini Vision attempt error:', geminiErr)
      }
    }

    // 5. ATTEMPT 2: Ollama Vision (Remote GPU or Local Host)
    if (isFallback) {
      let targetOllama: string | null = null
      if (REMOTE_OLLAMA_URL) {
        targetOllama = REMOTE_OLLAMA_URL
      } else if (!isCloudOrVercel && process.env.NODE_ENV !== 'production') {
        targetOllama = LOCAL_OLLAMA_URL
      }

      if (targetOllama) {
        try {
          const controller = new AbortController()
          const timer = setTimeout(() => controller.abort(), 6000)

          const oRes = await fetch(`${targetOllama}/api/generate`, {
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
                  providerUsed = REMOTE_OLLAMA_URL
                    ? 'Remote Ollama Vision (moondream)'
                    : 'Local Ollama Vision (moondream)'
                  isFallback = false
                }
              } catch {
                // Non-JSON response, ignore
              }
            }
          }
        } catch {
          // Ollama unavailable, standard for remote / serverless cloud environments
        }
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
    }

    // Dynamic confidence calculation: honest, non-hardcoded score
    const scanConfidence = calculateDynamicConfidence(
      {
        medicine_name: finalName,
        brand_name: extractedData.brand_name,
        generic_name: finalGeneric,
        strength: finalStrength,
        dosage_form: finalForm,
        manufacturer: finalManufacturer,
        source_text: extractedData.source_text,
      },
      dbMatch.confidence,
      Boolean(dbMatch.match)
    )

    const finalResponse = {
      success: Boolean(finalName),
      medicine_name: finalName,
      brand_name: extractedData.brand_name || finalName,
      generic_name: finalGeneric,
      strength: finalStrength,
      dosage_form: finalForm,
      manufacturer: finalManufacturer,
      visible_instructions: extractedData.visible_instructions || null,
      packaging_detected: extractedData.packaging_detected || packagingType,
      confidence: scanConfidence,
      provider_used: providerUsed,
      is_fallback: isFallback,
      candidates: suggestions,
      matched_formulary: dbMatch.match
        ? {
            brand_name: dbMatch.match.brandName,
            generic_name: dbMatch.match.genericName,
            therapeutic_class: dbMatch.match.therapeuticClass,
            schedule: dbMatch.match.schedule,
            food_timing: dbMatch.match.foodTiming,
            indications: dbMatch.match.indications[language] || dbMatch.match.indications.en,
            warning_alerts: dbMatch.match.warningAlerts[language] || dbMatch.match.warningAlerts.en,
          }
        : null,
      latency_ms: Date.now() - startTime,
      processed_at: new Date().toISOString(),
    }

    return NextResponse.json(finalResponse)
  } catch (err: unknown) {
    console.error('Fatal in Medicine Scan API:', err)
    return NextResponse.json(
      {
        detail: err instanceof Error ? err.message : 'Internal error processing medicine label',
        latency_ms: Date.now() - startTime,
      },
      { status: 500 }
    )
  }
}
