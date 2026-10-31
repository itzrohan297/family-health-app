import { supabase } from '@/lib/supabase'
import { FamilyMember } from '@/lib/mock-data'
import { ensureUserProfileExists } from '@/lib/services/user-profile'

export interface DbFamilyMember {
  id: string
  user_id: string
  name: string
  relation: string
  date_of_birth: string | null
  blood_group: string | null
  allergies: string | string[] | null
  username?: string | null
  avatar_url?: string | null
  created_at?: string
}

export function calculateAgeFromDob(dobString?: string | null): number {
  if (!dobString) return 0
  const dob = new Date(dobString)
  if (isNaN(dob.getTime())) return 0
  const diffMs = Date.now() - dob.getTime()
  const ageDate = new Date(diffMs)
  return Math.abs(ageDate.getUTCFullYear() - 1970)
}

export function mapDbMemberToUi(db: DbFamilyMember): FamilyMember {
  const age = calculateAgeFromDob(db.date_of_birth)
  const allergiesText = Array.isArray(db.allergies)
    ? db.allergies.join(', ')
    : typeof db.allergies === 'string'
    ? db.allergies
    : ''

  const allergiesArray = allergiesText && allergiesText.trim() ? [allergiesText.trim()] : []

  return {
    id: db.id,
    name: db.name,
    username: db.username || undefined,
    relationship: (db.relation as FamilyMember['relationship']) || 'Other',
    age: age || 30,
    gender: 'Other',
    bloodGroup: (db.blood_group as FamilyMember['bloodGroup']) || 'O+',
    dateOfBirth: db.date_of_birth || undefined,
    avatarUrl: db.avatar_url || undefined,
    allergies: allergiesArray,
    conditions: [],
    emergencyContact: '',
    lastCheckupDate: 'N/A',
  }
}

export async function fetchFamilyMembers(): Promise<FamilyMember[]> {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    if (typeof window !== 'undefined' && process.env.NEXT_PUBLIC_SCREENSHOT_MODE === '1') {
      const { INITIAL_FAMILY_MEMBERS } = await import('@/lib/mock-data')
      return INITIAL_FAMILY_MEMBERS
    }
    throw new Error('User not authenticated')
  }

  await ensureUserProfileExists()

  const { data, error } = await supabase
    .from('family_members')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching family members:', error)
    throw new Error(error.message)
  }

  return (data as DbFamilyMember[]).map(mapDbMemberToUi)
}

export async function fetchFamilyMemberById(id: string): Promise<FamilyMember | null> {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    throw new Error('User not authenticated')
  }

  await ensureUserProfileExists()

  const { data, error } = await supabase
    .from('family_members')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle()

  if (error) {
    console.error('Error fetching member by ID:', error)
    throw new Error(error.message)
  }

  if (!data) return null
  return mapDbMemberToUi(data as DbFamilyMember)
}

export function validateUsernameFormat(username?: string | null): { valid: boolean; error?: string } {
  if (!username) return { valid: true }
  const clean = username.trim().toLowerCase()
  if (clean.length < 3 || clean.length > 30) {
    return { valid: false, error: 'Username must be between 3 and 30 characters long.' }
  }
  if (!/^[a-z0-9_]+$/.test(clean)) {
    return { valid: false, error: 'Username can only contain letters, numbers, and underscores.' }
  }
  return { valid: true }
}

export async function createFamilyMember(payload: {
  name: string
  relation: string
  dateOfBirth?: string
  bloodGroup?: FamilyMember['bloodGroup']
  allergies?: string | string[]
  username?: string
  avatarUrl?: string
}): Promise<FamilyMember> {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    throw new Error('User not authenticated')
  }

  await ensureUserProfileExists()

  const rawAllergies = typeof payload.allergies === 'string'
    ? payload.allergies.trim()
    : Array.isArray(payload.allergies) && payload.allergies.length > 0
    ? payload.allergies.join(', ').trim()
    : ''

  // Wrap free-form text inside a single-element array for PostgreSQL text[] column compatibility
  const allergiesValue = rawAllergies.length > 0 ? [rawAllergies] : null

  const cleanUsername = payload.username ? payload.username.trim().toLowerCase() : null
  if (cleanUsername) {
    const val = validateUsernameFormat(cleanUsername)
    if (!val.valid) {
      throw new Error(val.error)
    }
  }

  const insertData: Record<string, unknown> = {
    user_id: user.id,
    name: payload.name.trim(),
    relation: payload.relation,
    date_of_birth: payload.dateOfBirth || null,
    blood_group: payload.bloodGroup || 'O+',
    allergies: allergiesValue,
    username: cleanUsername,
    avatar_url: payload.avatarUrl || null,
  }

  let { data, error } = await supabase
    .from('family_members')
    .insert([insertData])
    .select()
    .single()

  // Graceful fallback if username or avatar_url columns do not exist yet in database
  if (error && (error.message.includes('username') || error.message.includes('avatar_url'))) {
    delete insertData.username
    delete insertData.avatar_url
    const retry = await supabase.from('family_members').insert([insertData]).select().single()
    data = retry.data
    error = retry.error
  }

  if (error) {
    if (error.code === '23505' || error.message.toLowerCase().includes('unique')) {
      throw new Error(`Username "@${cleanUsername}" is already taken by another profile. Please pick another unique handle.`)
    }
    console.error('Error creating family member:', error)
    throw new Error(error.message)
  }

  return mapDbMemberToUi(data as DbFamilyMember)
}

export async function updateFamilyMember(
  id: string,
  payload: {
    name?: string
    relation?: string
    dateOfBirth?: string
    bloodGroup?: string
    allergies?: string | string[]
    username?: string | null
    avatarUrl?: string | null
  }
): Promise<FamilyMember> {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    throw new Error('User not authenticated')
  }

  await ensureUserProfileExists()

  const updateData: Partial<DbFamilyMember> = {}
  if (payload.name !== undefined) updateData.name = payload.name.trim()
  if (payload.relation !== undefined) updateData.relation = payload.relation
  if (payload.dateOfBirth !== undefined) updateData.date_of_birth = payload.dateOfBirth || null
  if (payload.bloodGroup !== undefined) updateData.blood_group = payload.bloodGroup
  if (payload.avatarUrl !== undefined) updateData.avatar_url = payload.avatarUrl

  if (payload.username !== undefined) {
    const cleanUsername = payload.username ? payload.username.trim().toLowerCase() : null
    if (cleanUsername) {
      const val = validateUsernameFormat(cleanUsername)
      if (!val.valid) {
        throw new Error(val.error)
      }
    }
    updateData.username = cleanUsername
  }

  if (payload.allergies !== undefined) {
    const rawAllergies = typeof payload.allergies === 'string'
      ? payload.allergies.trim()
      : Array.isArray(payload.allergies) && payload.allergies.length > 0
      ? payload.allergies.join(', ').trim()
      : ''
    updateData.allergies = rawAllergies.length > 0 ? [rawAllergies] : null
  }

  let { data, error } = await supabase
    .from('family_members')
    .update(updateData)
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  // Graceful fallback if username or avatar_url columns do not exist yet in database
  if (error && (error.message.includes('username') || error.message.includes('avatar_url'))) {
    delete updateData.username
    delete updateData.avatar_url
    const retry = await supabase
      .from('family_members')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single()
    data = retry.data
    error = retry.error
  }

  if (error) {
    if (error.code === '23505' || error.message.toLowerCase().includes('unique')) {
      throw new Error(`Username is already taken by another profile. Please pick another unique handle.`)
    }
    console.error('Error updating family member:', error)
    throw new Error(error.message)
  }

  return mapDbMemberToUi(data as DbFamilyMember)
}

/**
 * Uploads a profile avatar photo to Supabase private storage 'family-health-files'
 * under dedicated path 'avatars/{userId}/{memberId}/...'.
 * Returns the secure signed URL and updates the family_members avatar_url column.
 */
export async function uploadMemberAvatar(memberId: string, file: File): Promise<string> {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    throw new Error('User not authenticated')
  }

  if (!file) {
    throw new Error('No image file selected')
  }

  // Validate max 2MB
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Profile avatar must be smaller than 2 MB')
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
    throw new Error('Unsupported image format. Allowed formats: JPG, PNG, WEBP')
  }

  const timestamp = Date.now()
  const storageKey = `avatars/${user.id}/${memberId}/${timestamp}_avatar.${ext}`

  const { error: uploadError } = await supabase.storage
    .from('family-health-files')
    .upload(storageKey, file, {
      contentType: file.type || 'image/jpeg',
      upsert: true,
    })

  if (uploadError) {
    throw new Error(`Avatar upload failed: ${uploadError.message}`)
  }

  // Generate 1-year signed URL for secure display without exposing bucket publicly
  const { data: urlData } = await supabase.storage
    .from('family-health-files')
    .createSignedUrl(storageKey, 31536000)

  const finalUrl = urlData?.signedUrl || storageKey

  // Update avatar_url in database
  await updateFamilyMember(memberId, { avatarUrl: finalUrl })

  return finalUrl
}

export async function deleteFamilyMember(id: string): Promise<void> {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    throw new Error('User not authenticated')
  }

  await ensureUserProfileExists()

  const { error } = await supabase
    .from('family_members')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    console.error('Error deleting family member:', error)
    throw new Error(error.message)
  }
}
