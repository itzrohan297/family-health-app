// frontend/src/app/api/whatsapp/disconnect/route.ts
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

    // Clear linked WhatsApp phone number from user metadata
    await supabase.auth.updateUser({
      data: {
        whatsapp_phone: null,
        whatsapp_linked: false,
        whatsapp_disconnected_at: new Date().toISOString(),
        pending_whatsapp_code: null,
        pending_whatsapp_phone: null,
        pending_whatsapp_expires_at: null,
      },
    })

    // Update whatsapp_preferences table
    try {
      await supabase
        .from('whatsapp_preferences')
        .update({
          is_verified: false,
          medication_reminders_enabled: false,
          emergency_alerts_enabled: false,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', user.id)
    } catch {
      // Non-fatal if table not migrated yet
    }

    return NextResponse.json({
      success: true,
      message: 'WhatsApp integration disconnected successfully.',
    })
  } catch (err: unknown) {
    console.error('Error in WhatsApp disconnect API:', err)
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Internal server error disconnecting WhatsApp' },
      { status: 500 }
    )
  }
}

export async function DELETE(req: NextRequest) {
  return POST(req)
}
