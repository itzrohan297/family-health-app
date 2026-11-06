// frontend/src/app/api/whatsapp/status/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { checkMetaConnectionHealth } from '@/lib/services/whatsapp-server'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

export async function GET(req: NextRequest) {
  try {
    // 1. Authenticate user session
    const authHeader = req.headers.get('authorization')
    let userLinkedPhone: string | null = null
    let isLinked = false
    let userId: string | null = null
    let preferences: {
      medication_reminders_enabled: boolean
      emergency_alerts_enabled: boolean
    } = {
      medication_reminders_enabled: true,
      emergency_alerts_enabled: true,
    }

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1]
      const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        global: { headers: { Authorization: `Bearer ${token}` } },
      })
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        userId = user.id
        userLinkedPhone = user.user_metadata?.whatsapp_phone || null
        isLinked = Boolean(user.user_metadata?.whatsapp_linked && userLinkedPhone)

        // Try to fetch preferences table
        try {
          const { data: prefData } = await supabase
            .from('whatsapp_preferences')
            .select('*')
            .eq('user_id', user.id)
            .maybeSingle()

          if (prefData) {
            preferences = {
              medication_reminders_enabled: prefData.medication_reminders_enabled ?? true,
              emergency_alerts_enabled: prefData.emergency_alerts_enabled ?? true,
            }
          }
        } catch {
          // Table may not exist yet or no rows
        }
      }
    }

    // 2. Query Meta Graph API Health (without exposing credentials)
    const metaHealth = await checkMetaConnectionHealth()

    return NextResponse.json({
      configured: metaHealth.configured,
      connected: metaHealth.connected,
      user_linked: isLinked,
      user_phone: userLinkedPhone,
      user_id: userId,
      meta_phone_number_id: metaHealth.meta_phone_number_id,
      meta_display_phone_number: metaHealth.meta_display_phone_number,
      verified_name: metaHealth.verified_name,
      quality_rating: metaHealth.quality_rating,
      api_version: metaHealth.api_version,
      status: metaHealth.status,
      missing_env_vars: metaHealth.missing_env_vars,
      error: metaHealth.error || null,
      preferences,
    })
  } catch (err: unknown) {
    console.error('Error in WhatsApp status route:', err)
    return NextResponse.json(
      { detail: 'Internal server error checking WhatsApp status' },
      { status: 500 }
    )
  }
}
