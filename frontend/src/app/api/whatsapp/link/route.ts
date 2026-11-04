import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN || process.env.META_WA_ACCESS_TOKEN || ''
const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID || process.env.META_WA_PHONE_NUMBER_ID || ''

// E.164 standard phone regex: + followed by 7 to 15 digits
const E164_REGEX = /^\+[1-9]\d{6,14}$/

export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate user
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

    const body = await req.json().catch(() => ({}))
    let phoneNumber = String(body.phone_number || '').trim()

    // Normalize phone number (strip spaces, dashes, parentheses)
    phoneNumber = phoneNumber.replace(/[\s\-\(\)]/g, '')
    if (!phoneNumber.startsWith('+')) {
      // Default to India (+91) if 10 digits provided
      if (/^\d{10}$/.test(phoneNumber)) {
        phoneNumber = `+91${phoneNumber}`
      } else {
        phoneNumber = `+${phoneNumber}`
      }
    }

    // Validate E.164 phone format
    if (!E164_REGEX.test(phoneNumber)) {
      return NextResponse.json(
        { detail: 'Invalid phone number. Must follow international E.164 standard (e.g. +919876543210).' },
        { status: 400 }
      )
    }

    // Check if Meta Cloud API is configured on server
    if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
      return NextResponse.json(
        {
          detail: 'Meta WhatsApp Cloud API is not configured on the server. Please add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID to your environment variables to send real WhatsApp messages.',
          configured: false,
        },
        { status: 503 }
      )
    }

    // Generate secure 6-digit verification code with 10-minute expiry
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString()
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString()

    // 2. Send real WhatsApp message via official Meta Graph API
    const metaMessageUrl = `https://graph.facebook.com/v21.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`
    const metaPayload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: phoneNumber.replace('+', ''), // Meta requires country code without leading +
      type: 'text',
      text: {
        body: `🔐 Family Health Sanctuary Verification\n\nYour 6-digit account linking code is: *${verificationCode}*\n\nThis code will expire in 10 minutes. Do not share this code with anyone.`,
      },
    }

    const metaRes = await fetch(metaMessageUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(metaPayload),
    })

    if (!metaRes.ok) {
      const errJson = await metaRes.json().catch(() => ({}))
      const metaErrorMsg = errJson?.error?.message || `Meta API HTTP ${metaRes.status}`
      console.error('[WhatsApp Link API] Meta dispatch error:', errJson)
      return NextResponse.json(
        {
          detail: `Meta WhatsApp API error: ${metaErrorMsg}. Note that for Meta test numbers, the recipient must be added to your Meta Developer Allowed Phone Numbers list.`,
          meta_error: errJson?.error || null,
        },
        { status: 502 }
      )
    }

    const metaResult = await metaRes.json()
    const metaMessageId = metaResult?.messages?.[0]?.id || null

    // 3. Store pending verification in user metadata
    await supabase.auth.updateUser({
      data: {
        pending_whatsapp_phone: phoneNumber,
        pending_whatsapp_code: verificationCode,
        pending_whatsapp_expires_at: expiresAt,
      },
    })

    return NextResponse.json({
      success: true,
      phone_number: phoneNumber,
      expires_at: expiresAt,
      message_id: metaMessageId,
      instructions: 'A 6-digit verification code has been dispatched to your WhatsApp number.',
    })
  } catch (err: unknown) {
    console.error('Fatal in WhatsApp link API:', err)
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Internal server error requesting WhatsApp link' },
      { status: 500 }
    )
  }
}
