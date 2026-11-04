import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN || process.env.META_WA_ACCESS_TOKEN || ''
const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID || process.env.META_WA_PHONE_NUMBER_ID || ''
const WHATSAPP_BUSINESS_ACCOUNT_ID = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || ''
const WHATSAPP_VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || ''

export async function GET(req: NextRequest) {
  try {
    // 1. Authenticate user session
    const authHeader = req.headers.get('authorization')
    let userLinkedPhone: string | null = null
    let isLinked = false

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1]
      const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        global: { headers: { Authorization: `Bearer ${token}` } },
      })
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        userLinkedPhone = user.user_metadata?.whatsapp_phone || null
        isLinked = Boolean(user.user_metadata?.whatsapp_linked && userLinkedPhone)
      }
    }

    const isConfigured = Boolean(WHATSAPP_ACCESS_TOKEN && WHATSAPP_PHONE_NUMBER_ID)

    if (!isConfigured) {
      return NextResponse.json({
        configured: false,
        connected: false,
        user_linked: isLinked,
        user_phone: userLinkedPhone,
        meta_phone_number_id: null,
        meta_display_phone_number: null,
        status: 'Not Configured',
        message: 'Meta WhatsApp Cloud API credentials (WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID) are not configured on the server.',
        webhook_verify_token_configured: Boolean(WHATSAPP_VERIFY_TOKEN),
      })
    }

    // 2. Query Meta Graph API to verify business account health
    try {
      const metaRes = await fetch(
        `https://graph.facebook.com/v21.0/${WHATSAPP_PHONE_NUMBER_ID}?fields=display_phone_number,verified_name,code_verification_status,quality_rating`,
        {
          headers: {
            Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
          },
        }
      )

      if (metaRes.ok) {
        const metaData = await metaRes.json()
        return NextResponse.json({
          configured: true,
          connected: true,
          user_linked: isLinked,
          user_phone: userLinkedPhone,
          meta_phone_number_id: WHATSAPP_PHONE_NUMBER_ID,
          meta_display_phone_number: metaData.display_phone_number || null,
          verified_name: metaData.verified_name || null,
          quality_rating: metaData.quality_rating || 'UNKNOWN',
          status: 'Active',
          webhook_verify_token_configured: Boolean(WHATSAPP_VERIFY_TOKEN),
        })
      } else {
        const errJson = await metaRes.json().catch(() => ({}))
        return NextResponse.json({
          configured: true,
          connected: false,
          user_linked: isLinked,
          user_phone: userLinkedPhone,
          meta_phone_number_id: WHATSAPP_PHONE_NUMBER_ID,
          status: 'Credential Error',
          error: errJson?.error?.message || `Meta API returned HTTP ${metaRes.status}`,
          webhook_verify_token_configured: Boolean(WHATSAPP_VERIFY_TOKEN),
        })
      }
    } catch (networkErr: unknown) {
      return NextResponse.json({
        configured: true,
        connected: false,
        user_linked: isLinked,
        user_phone: userLinkedPhone,
        status: 'Network Error',
        error: networkErr instanceof Error ? networkErr.message : 'Could not reach Meta Graph API',
        webhook_verify_token_configured: Boolean(WHATSAPP_VERIFY_TOKEN),
      })
    }
  } catch (err: unknown) {
    console.error('Error in WhatsApp status route:', err)
    return NextResponse.json(
      { detail: 'Internal server error checking WhatsApp status' },
      { status: 500 }
    )
  }
}
