// frontend/src/app/api/notifications/push/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase-server'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
    const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY

    // Check VAPID configuration
    if (!vapidPublicKey || !vapidPrivateKey) {
      return NextResponse.json(
        {
          configured: false,
          error:
            'Web Push background delivery requires VAPID key pair configuration in environment variables (NEXT_PUBLIC_VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY).',
          hint: 'Generate free VAPID keys using "npx web-push generate-vapid-keys" and add them to your production environment settings.',
        },
        { status: 501 }
      )
    }

    const body = await request.json()
    const { title, message } = body

    if (!title || !message) {
      return NextResponse.json({ error: 'Title and message are required' }, { status: 400 })
    }

    return NextResponse.json({
      configured: true,
      delivered: false,
      message:
        'VAPID keys detected. Background push delivery requires active web-push package and client push subscriptions.',
    })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
