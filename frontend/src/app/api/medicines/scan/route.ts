import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import {
  searchIndianMedicines,
  findIndianMedicineCandidates,
  INDIAN_MEDICINE_DATABASE,
  normalizeText,
} from '@/lib/services/indian-medicines-db'
import { verifyDrugExternally } from '@/lib/services/external-drug-apis'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || ''
const REMOTE_OLLAMA_URL = process.env.REMOTE_OLLAMA_URL || ''
const LOCAL_OLLAMA_URL = process.env.LOCAL_AI_BASE_URL || 'http://127.0.0.1:11434'
const isCloudOrVercel = process.env.VERCEL === '1' || Boolean(process.env.AWS_REGION)

export interface ExtractedMedicinePayload {
  medicine_name?: string | null
  brand_name?: string | null
  generic_name?: string | null
  product_type?: 'tablet' | 'capsule' | 'cream' | 'ointment' | 'gel' | 'syrup' | 'drops' | 'inhaler' | 'lotion' | string | null
  active_ingredients?: Array<{ name: string; concentration?: string }>
  strength?: string | null
  dosage_form?: string | null
  manufacturer?: string | null
  batch_number?: string | null
  manufacturing_date?: string | null
  expiry_date?: string | null
  mrp?: string | null
  visible_instructions?: string | null
  packaging_detected?: string | null
  source_text?: string
  uncertainties?: string[]
}

/**
 * Dynamically calculate confidence score based on extracted fields,
 * token match overlap, and Indian Formulary / FDA validation.
 */
function calculateDynamicConfidence(
  extracted: ExtractedMedicinePayload,
  formularyMatchConfidence: number,
  isFormularyMatched: boolean,
  isExternalVerified: boolean
): number {
  let score = 0.35 // base recognition score

  // 1. Name presence
  if (extracted.brand_name || extracted.medicine_name) {
    score += 0.20
  }

  // 2. Generic salt or active ingredients presence
  if (
    extracted.generic_name ||
    (extracted.active_ingredients && extracted.active_ingredients.length > 0)
  ) {
    score += 0.15
  }

  // 3. Clinical strength presence (e.g. 1% w/w, 650 mg, 0.5% w/v)
  if (
    extracted.strength &&
    /\d+\s*(%|w\/w|w\/v|mg|mcg|g|ml|iu)/i.test(extracted.strength)
  ) {
    score += 0.15
  }

  // 4. Dosage form (Cream, Ointment, Gel, Tablet, Capsule, Drops, Inhaler)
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
  } else if (!isExternalVerified) {
    // Penalty if not recognized in Indian formulary and unverified externally
    score -= 0.10
  }

  // 7. External Drug Grounding
  if (isExternalVerified) {
    score += 0.05
  }

  // Bound between 0.40 and 0.98
  return Math.max(0.40, Math.min(0.98, Number(score.toFixed(2))))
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
      const {
        data: { user },
      } = await supabase.auth.getUser()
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
    const clientOcrText = (formData.get('client_ocr_text') as string) || ''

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

    let extractedData: ExtractedMedicinePayload = {}
    let providerUsed = 'Indian Formulary Grounding Engine'
    let isFallback = true

    // 4. ATTEMPT 1: Google Gemini 1.5 Flash Vision Multimodal (when key configured)
    if (GEMINI_API_KEY) {
      try {
        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`
        const promptText =
          `You are an expert pharmaceutical analyst examining Indian medicine packaging (${packagingType !== 'auto' ? packagingType : 'blister strip, carton box, ointment/cream tube, bottle, inhaler, or eye drops'}).\n` +
          `Carefully inspect all visibly printed text on this packaging. Pay special attention to creams, ointments, gels, tablets, and drops.\n` +
          `Extract strictly accurate details in JSON format without markdown code blocks:\n` +
          `{\n` +
          `  "product_type": "tablet | capsule | cream | ointment | gel | syrup | drops | inhaler",\n` +
          `  "brand_name": "exact brand name (e.g. Soframycin, Betnovate-N, Candid-B, Omnigel, Dolo 650, T-Bact) or null",\n` +
          `  "generic_name": "primary active generic salt name or combination or null",\n` +
          `  "active_ingredients": [{"name": "ingredient name", "concentration": "e.g. 1% w/w, 0.5% w/w, 650 mg"}],\n` +
          `  "strength": "overall strength or concentration (e.g. 1% w/w, 650 mg, 0.1% w/v) or null",\n` +
          `  "dosage_form": "Cream | Ointment | Gel | Tablet | Syrup | Drops | Inhaler or null",\n` +
          `  "manufacturer": "marketing company or manufacturer or null",\n` +
          `  "batch_number": "printed batch / lot number (e.g. B.No. X123) or null",\n` +
          `  "manufacturing_date": "manufacturing date if visible or null",\n` +
          `  "expiry_date": "expiry date if visible (e.g. EXP 10/26) or null",\n` +
          `  "mrp": "MRP if printed (e.g. ₹ 65.50) or null",\n` +
          `  "visible_instructions": "topical application or dosage instructions visible on pack or null",\n` +
          `  "packaging_detected": "tube | strip | bottle | box | dropper | inhaler",\n` +
          `  "source_text": "all readable printed lines from this packaging",\n` +
          `  "uncertainties": ["list any fields that were blurry or uncertain"]\n` +
          `}`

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
              maxOutputTokens: 800,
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

            try {
              const parsed = JSON.parse(clean)
              if (parsed.brand_name || parsed.generic_name || parsed.medicine_name) {
                extractedData = parsed
                providerUsed = 'Google Gemini 1.5 Flash (Multimodal Vision)'
                isFallback = false
              }
            } catch {
              // Ignore JSON parse error, move to next stage
            }
          }
        }
      } catch (geminiErr) {
        console.warn('[Medicine Scan API] Gemini Vision attempt error:', geminiErr)
      }
    }

    // 5. ATTEMPT 2: Vision-capable Ollama (Remote GPU or Local Host)
    if (isFallback) {
      let targetOllama: string | null = null
      if (REMOTE_OLLAMA_URL) {
        targetOllama = REMOTE_OLLAMA_URL
      } else if (!isCloudOrVercel && process.env.NODE_ENV !== 'production') {
        targetOllama = LOCAL_OLLAMA_URL
      }

      if (targetOllama) {
        try {
          // Check if installed models support vision (e.g. moondream, llava, llama3.2-vision)
          const tagsController = new AbortController()
          const tagsTimer = setTimeout(() => tagsController.abort(), 2000)
          const tagsRes = await fetch(`${targetOllama}/api/tags`, { signal: tagsController.signal })
          clearTimeout(tagsTimer)

          let visionModelName = 'moondream'
          if (tagsRes.ok) {
            const tagsData = await tagsRes.json()
            const models: Array<{ name: string }> = tagsData?.models || []
            const foundVision = models.find((m) =>
              /moondream|llava|vision|bakllava/i.test(m.name)
            )
            if (foundVision) {
              visionModelName = foundVision.name
            } else {
              // No vision model installed in Ollama, skip to avoid hangs
              targetOllama = null
            }
          }

          if (targetOllama) {
            const controller = new AbortController()
            const timer = setTimeout(() => controller.abort(), 7000)

            const oRes = await fetch(`${targetOllama}/api/generate`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: controller.signal,
              body: JSON.stringify({
                model: visionModelName,
                prompt:
                  'Analyze this medicine packaging photo. Return JSON with keys: brand_name, generic_name, product_type, strength, dosage_form, manufacturer, batch_number, expiry_date.',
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
                  if (parsed.brand_name || parsed.medicine_name || parsed.generic_name) {
                    extractedData = parsed
                    providerUsed = `Ollama Vision (${visionModelName})`
                    isFallback = false
                  }
                } catch {
                  // Non-JSON response, ignore
                }
              }
            }
          }
        } catch {
          // Ollama unavailable or timed out
        }
      }
    }

    // 6. ATTEMPT 3: Client OCR Text or Server Regex Heuristics
    const ocrSource = clientOcrText || extractedData.source_text || ''

    if (ocrSource) {
      // Regex extraction for batch, expiry, and strength if not yet populated
      if (!extractedData.strength) {
        const strMatch = ocrSource.match(
          /\b(\d+(?:\.\d+)?)\s*(?:%\s*w\/w|%\s*w\/v|%|mg|mcg|g|ml|iu)\b/i
        )
        if (strMatch) extractedData.strength = strMatch[0].trim()
      }

      if (!extractedData.dosage_form) {
        const formMatch = ocrSource.match(
          /\b(cream|ointment|gel|lotion|drops?|inhaler|tablets?|capsules?|syrup|suspension)\b/i
        )
        if (formMatch) {
          extractedData.dosage_form =
            formMatch[1].charAt(0).toUpperCase() + formMatch[1].slice(1).toLowerCase()
        }
      }

      if (!extractedData.expiry_date) {
        const expMatch = ocrSource.match(
          /\b(?:exp\.?\s*(?:date)?|expiry)\s*[:.]?\s*([0-9]{1,2}[\/\-][0-9]{2,4}|[A-Za-z]{3}[\/\-\s]+[0-9]{2,4})/i
        )
        if (expMatch) extractedData.expiry_date = expMatch[1].trim()
      }

      if (!extractedData.batch_number) {
        const bMatch = ocrSource.match(
          /\b(?:b\.?\s*no\.?|batch\s*(?:no\.?|#)|lot\s*(?:no\.?|#)?)\s*[:.]?\s*([A-Za-z0-9\-]+)/i
        )
        if (bMatch) extractedData.batch_number = bMatch[1].trim()
      }

      if (!extractedData.mrp) {
        const mrpMatch = ocrSource.match(
          /\b(?:m\.?r\.?p\.?|rs\.?|inr)\s*[:.]?\s*(?:rs\.?)?\s*([0-9]+(?:\.[0-9]{2})?)/i
        )
        if (mrpMatch) extractedData.mrp = `₹ ${mrpMatch[1].trim()}`
      }
    }

    // 7. Grounding against Curated Indian Pharmaceutical Database
    const queryTerm =
      extractedData.brand_name ||
      extractedData.medicine_name ||
      extractedData.generic_name ||
      (extractedData.active_ingredients && extractedData.active_ingredients[0]?.name) ||
      ocrSource ||
      file.name

    const dbMatch = searchIndianMedicines(queryTerm)
    const suggestions = findIndianMedicineCandidates(queryTerm, 5).map((s) => ({
      medicine_name: s.match.brandName,
      brand_name: s.match.brandName,
      generic_name: s.match.genericName,
      product_type: s.match.productCategory || 'tablet',
      active_ingredients: s.match.activeIngredients,
      strength: extractedData.strength || s.match.commonStrengths[0],
      dosage_form: extractedData.dosage_form || s.match.dosageForms[0],
      manufacturer: s.match.manufacturer,
      confidence: s.confidence,
    }))

    // 8. Grounding against Free External Drug APIs (RxNorm & openFDA)
    const externalGrounding = await verifyDrugExternally(
      extractedData.generic_name ||
        extractedData.brand_name ||
        (dbMatch.match ? dbMatch.match.genericName : '')
    )

    let finalName = extractedData.brand_name || extractedData.medicine_name || null
    let finalGeneric = extractedData.generic_name || null
    let finalManufacturer = extractedData.manufacturer || null
    let finalStrength = extractedData.strength || null
    let finalForm = extractedData.dosage_form || null
    let finalProductType = extractedData.product_type || packagingType

    if (dbMatch.match && dbMatch.confidence >= 0.70) {
      finalName = finalName || dbMatch.match.brandName
      finalGeneric = finalGeneric || dbMatch.match.genericName
      finalManufacturer = finalManufacturer || dbMatch.match.manufacturer
      finalStrength = finalStrength || dbMatch.match.commonStrengths[0]
      finalForm = finalForm || dbMatch.match.dosageForms[0]
      finalProductType = dbMatch.match.productCategory || finalProductType
    }

    // Dynamic confidence calculation: honest, non-hardcoded score
    const scanConfidence = calculateDynamicConfidence(
      {
        brand_name: finalName,
        generic_name: finalGeneric,
        active_ingredients: extractedData.active_ingredients,
        strength: finalStrength,
        dosage_form: finalForm,
        manufacturer: finalManufacturer,
        batch_number: extractedData.batch_number,
        expiry_date: extractedData.expiry_date,
      },
      dbMatch.confidence,
      Boolean(dbMatch.match),
      Boolean(externalGrounding?.verified)
    )

    const finalSuccess = Boolean(finalName) && scanConfidence >= 0.50

    const finalResponse = {
      success: finalSuccess,
      medicine_name: finalName,
      brand_name: finalName,
      generic_name: finalGeneric,
      product_type: finalProductType,
      active_ingredients:
        extractedData.active_ingredients ||
        (dbMatch.match?.activeIngredients ? dbMatch.match.activeIngredients : []),
      strength: finalStrength,
      dosage_form: finalForm,
      manufacturer: finalManufacturer,
      batch_number: extractedData.batch_number || null,
      manufacturing_date: extractedData.manufacturing_date || null,
      expiry_date: extractedData.expiry_date || null,
      mrp: extractedData.mrp || null,
      visible_instructions: extractedData.visible_instructions || null,
      packaging_detected: finalProductType,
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
      external_grounding: externalGrounding
        ? {
            source: externalGrounding.source,
            brand_name: externalGrounding.brandName,
            generic_name: externalGrounding.genericName,
            active_ingredients: externalGrounding.activeIngredients,
            dosage_form: externalGrounding.dosageForm,
            clinical_purpose: externalGrounding.clinicalPurpose,
            warning_summary: externalGrounding.warningSummary,
            storage_advice: externalGrounding.storageAdvice,
            external_id: externalGrounding.externalId,
            verified: externalGrounding.verified,
          }
        : null,
      uncertain_fields: extractedData.uncertainties || [],
      source_text: ocrSource,
      disclaimer: finalSuccess
        ? `Identified with ${(scanConfidence * 100).toFixed(0)}% confidence using Indian Drug Formularies & ${providerUsed}. ${extractedData.expiry_date ? `Detected Expiry: ${extractedData.expiry_date}. ` : ''}${extractedData.batch_number ? `Batch: ${extractedData.batch_number}. ` : ''}Please verify physical pack.`
        : 'Medicine packaging not confidently identified. Please verify the photo clarity or select from suggested matches below.',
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
