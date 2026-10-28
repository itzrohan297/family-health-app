import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase-server'

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10MB
const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp']
const ALLOWED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png', 'webp']

export async function POST(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient()

    // 1. Authenticate user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized. Please sign in to upload documents.' }, { status: 401 })
    }

    // 2. Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const memberId = (formData.get('member_id') as string | null) || (formData.get('memberId') as string | null)
    const reportTitle = (formData.get('report_title') as string | null) || (formData.get('reportTitle') as string | null) || ''
    const category = (formData.get('category') as string | null) || 'General'
    const reportDate = (formData.get('report_date') as string | null) || null

    if (!file) {
      return NextResponse.json({ error: 'No file provided in upload request.' }, { status: 400 })
    }

    if (!memberId) {
      return NextResponse.json({ error: 'Missing required parameter: member_id.' }, { status: 400 })
    }

    // 3. Validate file size
    if (file.size === 0) {
      return NextResponse.json({ error: 'The uploaded file is empty.' }, { status: 400 })
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json({ error: 'File size exceeds maximum allowed limit of 10MB.' }, { status: 400 })
    }

    // 4. Validate file type
    const ext = file.name.split('.').pop()?.toLowerCase() || ''
    const mimeType = file.type?.toLowerCase() || ''

    if (!ALLOWED_EXTENSIONS.includes(ext) && !ALLOWED_MIME_TYPES.includes(mimeType)) {
      return NextResponse.json(
        { error: 'Unsupported file format. Only PDF, JPG, PNG, and WebP files are supported.' },
        { status: 400 }
      )
    }

    // 5. Verify family member ownership (Strict RLS authorization check)
    const { data: member, error: memberError } = await supabase
      .from('family_members')
      .select('id, name')
      .eq('id', memberId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (memberError || !member) {
      return NextResponse.json(
        { error: 'Family member not found or you do not have permission to upload for this member.' },
        { status: 403 }
      )
    }

    // 6. Generate secure user-scoped storage key
    const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14)
    const randomHex = Math.random().toString(36).substring(2, 10)
    const storageKey = `reports/${user.id}/${memberId}/${timestamp}_${randomHex}.${ext || 'pdf'}`

    // 7. Upload to Supabase Storage private bucket
    const fileBuffer = await file.arrayBuffer()
    const { error: storageError } = await supabase.storage
      .from('family-health-files')
      .upload(storageKey, fileBuffer, {
        contentType: mimeType || 'application/octet-stream',
        upsert: false,
      })

    if (storageError) {
      console.error('Storage upload error in /api/upload:', storageError)
      return NextResponse.json(
        { error: `File storage upload failed: ${storageError.message}` },
        { status: 500 }
      )
    }

    // 8. Record document metadata in health_reports
    const insertPayload: Record<string, unknown> = {
      member_id: memberId,
      file_url: storageKey,
      file_name: reportTitle.trim() || file.name,
      report_title: reportTitle.trim() || file.name,
      report_type: category,
      report_date: reportDate,
      processing_status: 'uploaded',
      ocr_status: 'pending',
    }

    const { data: insertedReport, error: dbError } = await supabase
      .from('health_reports')
      .insert([insertPayload])
      .select()
      .single()

    if (dbError || !insertedReport) {
      console.error('Database report insert error in /api/upload:', dbError)
      // Clean up orphaned storage object
      await supabase.storage.from('family-health-files').remove([storageKey])
      return NextResponse.json(
        { error: `Failed to create medical document record: ${dbError?.message || 'Database error'}` },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      report: insertedReport,
      message: 'Medical report uploaded successfully.',
    })
  } catch (err: unknown) {
    console.error('Unhandled error in /api/upload route:', err)
    const msg = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
