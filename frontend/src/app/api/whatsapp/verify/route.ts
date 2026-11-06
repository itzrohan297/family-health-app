// frontend/src/app/api/whatsapp/verify/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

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

    const body = await req.json().catch(() => ({}))
    const code = String(body.code || '').trim()

    const meta = user.user_metadata || {}
    const pendingCode = meta.pending_whatsapp_code
    const pendingPhone = meta.pending_whatsapp_phone
    const expiresAt = meta.pending_whatsapp_expires_at

    if (!pendingCode || !pendingPhone) {
      return NextResponse.json(
        { detail: 'No pending WhatsApp verification request found. Please request a new code.' },
        { status: 400 }
      )
    }

    if (new Date(expiresAt).getTime() < Date.now()) {
      return NextResponse.json(
        { detail: 'Verification code has expired. Please request a fresh 6-digit code.' },
        { status: 400 }
      )
    }

    if (pendingCode !== code) {
      return NextResponse.json(
        { detail: 'Incorrect verification code. Please check your WhatsApp and try again.' },
        { status: 400 }
      )
    }

    // Code verified: save linked phone and clear pending state
    await supabase.auth.updateUser({
      data: {
        whatsapp_phone: pendingPhone,
        whatsapp_linked: true,
        whatsapp_linked_at: new Date().toISOString(),
        pending_whatsapp_code: null,
        pending_whatsapp_phone: null,
        pending_whatsapp_expires_at: null,
      },
    })

    // Upsert into whatsapp_preferences
    try {
      await supabase.from('whatsapp_preferences').upsert({
        user_id: user.id,
        phone_number: pendingPhone,
        is_verified: true,
        medication_reminders_enabled: true,
        emergency_alerts_enabled: true,
        consent_given_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
    } catch {
      // Non-fatal if table not migrated yet
    }

    return NextResponse.json({
      success: true,
      phone_number: pendingPhone,
      message: 'WhatsApp successfully linked to your Family Health Sanctuary.',
    })
  } catch (err: unknown) {
    console.error('Error in WhatsApp verify API:', err)
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Internal server error verifying code' },
      { status: 500 }
    )
  }
}
