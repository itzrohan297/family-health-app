// frontend/src/app/api/whatsapp/reminders/send/route.ts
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
        { detail: 'WhatsApp is not linked for this account. Please connect your phone first.' },
        { status: 400 }
      )
    }

    // Check user preferences / consent
    const { data: prefData } = await supabase
      .from('whatsapp_preferences')
      .select('medication_reminders_enabled')
      .eq('user_id', user.id)
      .maybeSingle()

    if (prefData && prefData.medication_reminders_enabled === false) {
      return NextResponse.json(
        { detail: 'Medication reminders via WhatsApp are disabled in your preferences.' },
        { status: 403 }
      )
    }

    const body = await req.json().catch(() => ({}))
    const {
      medicine_name,
      dosage,
      instructions,
      scheduled_time,
      member_name,
      medicine_id,
    } = body

    if (!medicine_name) {
      return NextResponse.json({ detail: 'medicine_name is required' }, { status: 400 })
    }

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

    const memberDisplayName = member_name || 'Sanctuary Member'
    const doseTime = scheduled_time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    const reminderBody =
      `💊 *Medication Reminder: Family Health Sanctuary*\n\n` +
      `Hello ${memberDisplayName}, it is time for your prescribed dose:\n\n` +
      `• *Medicine:* ${medicine_name}\n` +
      `• *Dosage:* ${dosage || 'As prescribed'}\n` +
      `• *Time:* ${doseTime}\n` +
      (instructions ? `• *Instructions:* ${instructions}\n` : '') +
      `\n` +
      `Reply *TAKEN* once you have administered this dose.`

    const todayDate = new Date().toISOString().split('T')[0]
    const idempotencyKey = `dose-${user.id}-${medicine_id || medicine_name}-${todayDate}-${doseTime}`

    const sendResult = await sendMetaWhatsAppMessage({
      userId: user.id,
      recipientPhone: linkedPhone,
      text: reminderBody,
      messageType: 'medication_reminder',
      idempotencyKey,
      metadata: {
        medicine_name,
        dosage,
        member_name: memberDisplayName,
        scheduled_time: doseTime,
      },
    })

    if (!sendResult.success) {
      return NextResponse.json(
        {
          detail: sendResult.error || 'Failed to dispatch medication reminder via Meta.',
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
      note: sendResult.note,
    })
  } catch (err: unknown) {
    console.error('Error in WhatsApp reminder send API:', err)
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Internal server error sending reminder' },
      { status: 500 }
    )
  }
}
