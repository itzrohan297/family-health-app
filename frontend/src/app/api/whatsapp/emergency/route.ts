// frontend/src/app/api/whatsapp/emergency/route.ts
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
        { detail: 'WhatsApp is not linked for this account.' },
        { status: 400 }
      )
    }

    // Check preferences / consent
    const { data: prefData } = await supabase
      .from('whatsapp_preferences')
      .select('emergency_alerts_enabled')
      .eq('user_id', user.id)
      .maybeSingle()

    if (prefData && prefData.emergency_alerts_enabled === false) {
      return NextResponse.json(
        { detail: 'Emergency alerts via WhatsApp are disabled in your preferences.' },
        { status: 403 }
      )
    }

    const body = await req.json().catch(() => ({}))
    const {
      member_name,
      blood_group,
      allergies,
      emergency_contact,
      current_location_note,
    } = body

    const config = getWhatsAppEnvConfig()
    if (!config.isConfigured) {
      return NextResponse.json(
        {
          detail: 'Meta WhatsApp Cloud API is not configured on server.',
          missing_env_vars: config.missingVars,
        },
        { status: 503 }
      )
    }

    const nowStr = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
    const memberName = member_name || 'Family Member'

    const emergencyBody =
      `🚨 *CRITICAL HEALTH ALERT: Family Health Sanctuary*\n\n` +
      `An urgent emergency alert has been broadcast for:\n` +
      `• *Member:* ${memberName}\n` +
      (blood_group ? `• *Blood Group:* ${blood_group}\n` : '') +
      (allergies ? `• *Known Allergies:* ${allergies}\n` : '') +
      (emergency_contact ? `• *Emergency Contact:* ${emergency_contact}\n` : '') +
      (current_location_note ? `• *Note:* ${current_location_note}\n` : '') +
      `• *Timestamp:* ${nowStr} IST\n\n` +
      `⚠️ *IMMEDIATE ACTION PROTOCOL:*\n` +
      `If this is an acute life-threatening emergency, immediately call:\n` +
      `🚑 *108* (Ambulance / Emergency Medical)\n` +
      `🚨 *112* (All-in-One National Emergency)`

    const idempotencyKey = `emergency-${user.id}-${Date.now()}`

    const sendResult = await sendMetaWhatsAppMessage({
      userId: user.id,
      recipientPhone: linkedPhone,
      text: emergencyBody,
      messageType: 'emergency_alert',
      idempotencyKey,
      metadata: {
        member_name: memberName,
        blood_group,
        allergies,
        alert_timestamp: new Date().toISOString(),
      },
    })

    if (!sendResult.success) {
      return NextResponse.json(
        {
          detail: sendResult.error || 'Failed to dispatch emergency alert via Meta.',
          status: 'failed',
        },
        { status: 502 }
      )
    }

    return NextResponse.json({
      success: true,
      message_id: sendResult.message_id,
      recipient: linkedPhone,
      status: sendResult.status,
      timestamp: new Date().toISOString(),
      note: 'Emergency alert dispatched to WhatsApp.',
    })
  } catch (err: unknown) {
    console.error('Error in WhatsApp emergency alert API:', err)
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Internal server error sending emergency alert' },
      { status: 500 }
    )
  }
}
