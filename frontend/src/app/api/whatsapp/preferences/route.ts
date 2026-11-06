// frontend/src/app/api/whatsapp/preferences/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

export async function GET(req: NextRequest) {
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

    const { data: prefData } = await supabase
      .from('whatsapp_preferences')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()

    return NextResponse.json({
      medication_reminders_enabled: prefData?.medication_reminders_enabled ?? true,
      emergency_alerts_enabled: prefData?.emergency_alerts_enabled ?? true,
      checkup_reminders_enabled: prefData?.checkup_reminders_enabled ?? true,
      phone_number: prefData?.phone_number || user.user_metadata?.whatsapp_phone || null,
      is_verified: prefData?.is_verified ?? Boolean(user.user_metadata?.whatsapp_linked),
    })
  } catch (err: unknown) {
    console.error('Error fetching WhatsApp preferences:', err)
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    )
  }
}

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

    const body = await req.json().catch(() => ({}))
    const { medication_reminders_enabled, emergency_alerts_enabled, checkup_reminders_enabled } = body

    const userPhone = user.user_metadata?.whatsapp_phone || ''

    const updates = {
      user_id: user.id,
      phone_number: userPhone,
      medication_reminders_enabled: medication_reminders_enabled !== undefined ? Boolean(medication_reminders_enabled) : true,
      emergency_alerts_enabled: emergency_alerts_enabled !== undefined ? Boolean(emergency_alerts_enabled) : true,
      checkup_reminders_enabled: checkup_reminders_enabled !== undefined ? Boolean(checkup_reminders_enabled) : true,
      updated_at: new Date().toISOString(),
    }

    const { error: upsertErr } = await supabase
      .from('whatsapp_preferences')
      .upsert(updates)

    if (upsertErr) {
      console.warn('Could not upsert into whatsapp_preferences:', upsertErr)
    }

    // Also update user metadata for redundancy
    await supabase.auth.updateUser({
      data: {
        whatsapp_medication_reminders: updates.medication_reminders_enabled,
        whatsapp_emergency_alerts: updates.emergency_alerts_enabled,
      },
    })

    return NextResponse.json({
      success: true,
      preferences: updates,
    })
  } catch (err: unknown) {
    console.error('Error updating WhatsApp preferences:', err)
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    )
  }
}
