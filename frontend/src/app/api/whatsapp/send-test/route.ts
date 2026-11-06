// frontend/src/app/api/whatsapp/send-test/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import {
  getWhatsAppEnvConfig,
  sendMetaWhatsAppMessage,
} from '@/lib/services/whatsapp-server'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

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
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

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

    const config = getWhatsAppEnvConfig()
    if (!config.isConfigured) {
      return NextResponse.json(
        {
          detail: `Meta WhatsApp Cloud API credentials not configured on server. Missing: ${config.missingVars.join(', ')}`,
          missing_env_vars: config.missingVars,
        },
        { status: 503 }
      )
    }

    const body = await req.json().catch(() => ({}))
    const customMessage =
      body.message ||
      `🌿 *Family Health Sanctuary Test Alert*\n\n` +
      `Your WhatsApp connection is active and operational!\n\n` +
      `• *Recipient:* ${linkedPhone}\n` +
      `• *Environment:* Production Meta Cloud API\n` +
      `• *Security:* End-to-End TLS Encryption\n\n` +
      `You will receive timely reminders for medication doses, blood pressure logs, and critical lab results.`

    const idempotencyKey = `test-${user.id}-${Date.now()}`

    const result = await sendMetaWhatsAppMessage({
      userId: user.id,
      recipientPhone: linkedPhone,
      text: customMessage,
      messageType: 'test',
      idempotencyKey,
    })

    if (!result.success) {
      return NextResponse.json(
        {
          detail: result.error || 'Failed to dispatch WhatsApp test message to Meta.',
          status: 'failed',
          recipient: result.recipient,
        },
        { status: 502 }
      )
    }

    return NextResponse.json({
      success: true,
      message_id: result.message_id,
      recipient: linkedPhone,
      timestamp: new Date().toISOString(),
      status: 'dispatched_to_meta',
      note: 'Message accepted by Meta Cloud API. Delivery receipt will be confirmed via incoming webhook.',
    })
  } catch (err: unknown) {
    console.error('Error in WhatsApp send-test API:', err)
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Internal server error sending WhatsApp test alert' },
      { status: 500 }
    )
  }
}
