// frontend/src/app/api/whatsapp/webhook/route.ts
import { NextRequest, NextResponse } from 'next/server'
import {
  getWhatsAppEnvConfig,
  verifyMetaWebhookSignature,
  processMetaWebhookPayload,
} from '@/lib/services/whatsapp-server'

/**
 * Official Meta WhatsApp Webhook Verification Endpoint (GET)
 * Meta calls this endpoint with hub.mode, hub.verify_token, and hub.challenge
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const mode = searchParams.get('hub.mode')
  const token = searchParams.get('hub.verify_token')
  const challenge = searchParams.get('hub.challenge')

  const { verifyToken } = getWhatsAppEnvConfig()

  if (!verifyToken) {
    return new NextResponse('WHATSAPP_VERIFY_TOKEN is not configured on server', {
      status: 501,
      headers: { 'Content-Type': 'text/plain' },
    })
  }

  if (mode === 'subscribe' && token === verifyToken) {
    return new NextResponse(challenge || '', {
      status: 200,
      headers: { 'Content-Type': 'text/plain' },
    })
  }

  return new NextResponse('Verification token mismatch', {
    status: 403,
    headers: { 'Content-Type': 'text/plain' },
  })
}

/**
 * Official Meta WhatsApp Webhook Payload Ingestion Endpoint (POST)
 * Receives delivery receipts ('sent', 'delivered', 'read', 'failed') and incoming messages.
 * Validates HMAC SHA-256 signature using META_APP_SECRET.
 */
export async function POST(request: NextRequest) {
  const signature = request.headers.get('x-hub-signature-256')
  const rawBody = await request.text()

  // Validate HMAC SHA256 signature
  const isSignatureValid = verifyMetaWebhookSignature(rawBody, signature)
  if (!isSignatureValid) {
    return NextResponse.json(
      { error: 'Invalid HMAC SHA256 webhook signature' },
      { status: 403 }
    )
  }

  let body: any
  try {
    body = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 })
  }

  // Meta specifies object: 'whatsapp_business_account'
  if (body?.object === 'whatsapp_business_account') {
    try {
      const result = await processMetaWebhookPayload(body)
      return NextResponse.json(result, { status: 200 })
    } catch (err: unknown) {
      console.error('[WhatsApp Webhook POST] Error ingesting payload:', err)
      // Meta requires a 200 response to avoid endless webhook retries
      return NextResponse.json({ status: 'error_logged' }, { status: 200 })
    }
  }

  return NextResponse.json({ status: 'ignored' }, { status: 200 })
}
