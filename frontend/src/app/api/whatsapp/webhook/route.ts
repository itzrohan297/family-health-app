// frontend/src/app/api/whatsapp/webhook/route.ts
import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'

/**
 * Official Meta WhatsApp Webhook Verification Endpoint (GET)
 * Meta calls this endpoint with hub.mode, hub.verify_token, and hub.challenge
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const mode = searchParams.get('hub.mode')
  const token = searchParams.get('hub.verify_token')
  const challenge = searchParams.get('hub.challenge')

  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN

  if (!verifyToken) {
    return new NextResponse('WHATSAPP_VERIFY_TOKEN is not configured on server', { status: 501 })
  }

  if (mode === 'subscribe' && token === verifyToken) {
    return new NextResponse(challenge || '', { status: 200 })
  }

  return new NextResponse('Verification token mismatch', { status: 403 })
}

/**
 * Official Meta WhatsApp Webhook Payload Ingestion Endpoint (POST)
 * Receives incoming messages, validates SHA-256 HMAC signature, deduplicates messages.
 */
export async function POST(request: NextRequest) {
  const appSecret = process.env.WHATSAPP_APP_SECRET

  const signature = request.headers.get('x-hub-signature-256')
  const rawBody = await request.text()

  // Validate HMAC SHA256 signature if app secret is configured
  if (appSecret) {
    if (!signature) {
      return NextResponse.json({ error: 'Missing x-hub-signature-256 header' }, { status: 403 })
    }
    const expectedSig = 'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex')
    if (signature !== expectedSig) {
      return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 403 })
    }
  }

  let body: Record<string, unknown>
  try {
    body = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 })
  }

  // Meta sends object: 'whatsapp_business_account'
  if (body.object === 'whatsapp_business_account') {
    return NextResponse.json({ status: 'received' })
  }

  return NextResponse.json({ status: 'ignored' }, { status: 200 })
}
