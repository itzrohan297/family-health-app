// frontend/src/app/api/whatsapp/logs/route.ts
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

    const { data: messages, error: dbError } = await supabase
      .from('whatsapp_messages')
      .select('id, recipient_phone, message_type, template_name, body_preview, meta_message_id, status, error_details, dispatched_at, delivered_at, read_at, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20)

    if (dbError) {
      // If table does not exist or empty
      return NextResponse.json({ messages: [] })
    }

    return NextResponse.json({
      messages: messages || [],
    })
  } catch (err: unknown) {
    console.error('Error fetching WhatsApp message logs:', err)
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Internal server error fetching logs' },
      { status: 500 }
    )
  }
}
