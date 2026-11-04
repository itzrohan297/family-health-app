/**
 * Free External Drug Database Connectors (RxNorm REST API & openFDA Drug Label API)
 * Operates at ₹0 budget: No API keys, no subscriptions, no credit card required.
 * Provides public, official pharmaceutical grounding for recognized active substances.
 */

export interface ExternalDrugGroundingResult {
  source: 'RxNorm (NLM)' | 'openFDA (FDA)' | 'Indian Formulary'
  brandName?: string
  genericName?: string
  activeIngredients?: string[]
  dosageForm?: string
  clinicalPurpose?: string
  warningSummary?: string
  storageAdvice?: string
  externalId?: string
  verified: boolean
}

/**
 * Query RxNav approximateTerm API (National Library of Medicine, US NIH)
 * Free public endpoint, no authentication required.
 */
export async function queryRxNorm(
  drugTerm: string,
  timeoutMs = 2500
): Promise<ExternalDrugGroundingResult | null> {
  if (!drugTerm || drugTerm.trim().length < 2) return null
  const cleanTerm = drugTerm.trim().replace(/[^a-zA-Z0-9\s]/g, ' ')

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    const url = `https://rxnav.nlm.nih.gov/REST/approximateTerm.json?term=${encodeURIComponent(cleanTerm)}&maxEntries=3`
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    clearTimeout(timer)

    if (!res.ok) return null

    const data = await res.json()
    const candidates = data?.approximateGroup?.candidate
    if (!candidates || !Array.isArray(candidates) || candidates.length === 0) {
      return null
    }

    const topCandidate = candidates[0]
    const rxcui = topCandidate.rxcui

    // If RXCUI found, fetch standard clinical properties
    let genericName: string | undefined
    if (rxcui) {
      try {
        const propController = new AbortController()
        const propTimer = setTimeout(() => propController.abort(), 1500)
        const propRes = await fetch(
          `https://rxnav.nlm.nih.gov/REST/rxcui/${rxcui}/properties.json`,
          { headers: { Accept: 'application/json' }, signal: propController.signal }
        )
        clearTimeout(propTimer)
        if (propRes.ok) {
          const propData = await propRes.json()
          genericName = propData?.properties?.name
        }
      } catch {
        // Ignore secondary property lookup error
      }
    }

    return {
      source: 'RxNorm (NLM)',
      brandName: drugTerm,
      genericName: genericName || drugTerm,
      externalId: rxcui ? `RxCUI:${rxcui}` : undefined,
      verified: true,
    }
  } catch {
    // Network timeout or network unavailable (e.g. offline sandbox or serverless latency)
    return null
  }
}

/**
 * Query openFDA drug label endpoint (US Food and Drug Administration)
 * Free public endpoint, 240 requests/minute without API key.
 */
export async function queryOpenFDA(
  drugTerm: string,
  timeoutMs = 2500
): Promise<ExternalDrugGroundingResult | null> {
  if (!drugTerm || drugTerm.trim().length < 2) return null
  const cleanTerm = drugTerm.trim().replace(/[^a-zA-Z0-9]/g, ' ').trim()

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    // Search brand_name OR generic_name OR substance_name
    const url = `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"${encodeURIComponent(cleanTerm)}"+openfda.brand_name:"${encodeURIComponent(cleanTerm)}"&limit=1`
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    clearTimeout(timer)

    if (!res.ok) return null

    const data = await res.json()
    const result = data?.results?.[0]
    if (!result) return null

    const openfda = result.openfda || {}
    const brandName = openfda.brand_name?.[0] || drugTerm
    const genericName = openfda.generic_name?.[0] || drugTerm
    const activeIngredients = openfda.substance_name || []
    const dosageForm = openfda.dosage_form?.[0] || undefined

    const purpose = Array.isArray(result.purpose) ? result.purpose[0] : undefined
    const warnings = Array.isArray(result.warnings) ? result.warnings[0]?.slice(0, 300) : undefined
    const storageAdvice = Array.isArray(result.storage_and_handling)
      ? result.storage_and_handling[0]?.slice(0, 200)
      : undefined

    return {
      source: 'openFDA (FDA)',
      brandName,
      genericName,
      activeIngredients,
      dosageForm,
      clinicalPurpose: purpose,
      warningSummary: warnings,
      storageAdvice,
      externalId: openfda.spl_id?.[0] || openfda.product_ndc?.[0],
      verified: true,
    }
  } catch {
    return null
  }
}

/**
 * Combined free external verification runner:
 * Tries openFDA and RxNorm in parallel with short timeout, returning best match.
 */
export async function verifyDrugExternally(
  term: string
): Promise<ExternalDrugGroundingResult | null> {
  if (!term || term.trim().length < 2) return null

  try {
    const [fdaResult, rxnormResult] = await Promise.allSettled([
      queryOpenFDA(term),
      queryRxNorm(term),
    ])

    if (fdaResult.status === 'fulfilled' && fdaResult.value) {
      return fdaResult.value
    }
    if (rxnormResult.status === 'fulfilled' && rxnormResult.value) {
      return rxnormResult.value
    }
    return null
  } catch {
    return null
  }
}
