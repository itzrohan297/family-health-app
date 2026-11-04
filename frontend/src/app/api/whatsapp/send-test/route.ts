import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN || process.env.META_WA_ACCESS_TOKEN || ''
const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID || process.env.META_WA_PHONE_NUMBER_ID || ''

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

    const linkedPhone = user.user_metadata?.whatsapp_phone
    const isLinked = user.user_metadata?.whatsapp_linked

    if (!linkedPhone || !isLinked) {
      return NextResponse.json(
        { detail: 'No verified WhatsApp phone number linked to this account.' },
        { status: 400 }
      )
    }

    if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
      return NextResponse.json(
        { detail: 'Meta WhatsApp Cloud API credentials are not configured on the server.' },
        { status: 503 }
      )
    }

    const body = await req.json().catch(() => ({}))
    const customMessage = body.message ||
      `🌿 *Family Health Sanctuary Test Alert*\n\nYour WhatsApp connection is active and operational!\n\nYou will receive timely reminders for medication doses, blood pressure logs, and critical lab results.`

    const metaMessageUrl = `https://graph.facebook.com/v21.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`
    const metaPayload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: String(linkedPhone).replace('+', ''),
      type: 'text',
      text: {
        body: customMessage,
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
      console.error('[WhatsApp Test Message] Meta error:', errJson)
      return NextResponse.json(
        {
          detail: `Meta API delivery failed: ${errJson?.error?.message || `HTTP ${metaRes.status}`}`,
          meta_error: errJson?.error || null,
        },
        { status: 502 }
      )
    }

    const metaResult = await metaRes.json()
    const messageId = metaResult?.messages?.[0]?.id || null

    return NextResponse.json({
      success: true,
      message_id: messageId,
      recipient: linkedPhone,
      timestamp: new Date().toISOString(),
      status: 'dispatched_to_meta',
    })
  } catch (err: unknown) {
    console.error('Error in WhatsApp send-test API:', err)
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Internal server error sending WhatsApp test alert' },
      { status: 500 }
    )
  }
}
