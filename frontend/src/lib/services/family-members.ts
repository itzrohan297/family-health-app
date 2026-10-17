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
    relationship: (db.relation as FamilyMember['relationship']) || 'Other',
    age: age || 30,
    gender: 'Other',
    bloodGroup: (db.blood_group as FamilyMember['bloodGroup']) || 'O+',
    dateOfBirth: db.date_of_birth || undefined,
    allergies: allergiesArray,
    conditions: [],
    emergencyContact: '',
    lastCheckupDate: 'N/A',
  }
}

export async function fetchFamilyMembers(): Promise<FamilyMember[]> {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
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

export async function createFamilyMember(payload: {
  name: string
  relation: string
  dateOfBirth?: string
  bloodGroup?: FamilyMember['bloodGroup']
  allergies?: string | string[]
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

  const insertData = {
    user_id: user.id,
    name: payload.name,
    relation: payload.relation,
    date_of_birth: payload.dateOfBirth || null,
    blood_group: payload.bloodGroup || 'O+',
    allergies: allergiesValue,
  }

  const { data, error } = await supabase
    .from('family_members')
    .insert([insertData])
    .select()
    .single()

  if (error) {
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
  }
): Promise<FamilyMember> {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    throw new Error('User not authenticated')
  }

  await ensureUserProfileExists()

  const updateData: Partial<DbFamilyMember> = {}
  if (payload.name !== undefined) updateData.name = payload.name
  if (payload.relation !== undefined) updateData.relation = payload.relation
  if (payload.dateOfBirth !== undefined) updateData.date_of_birth = payload.dateOfBirth || null
  if (payload.bloodGroup !== undefined) updateData.blood_group = payload.bloodGroup
  if (payload.allergies !== undefined) {
    const rawAllergies = typeof payload.allergies === 'string'
      ? payload.allergies.trim()
      : Array.isArray(payload.allergies) && payload.allergies.length > 0
      ? payload.allergies.join(', ').trim()
      : ''
    updateData.allergies = rawAllergies.length > 0 ? [rawAllergies] : null
  }

  const { data, error } = await supabase
    .from('family_members')
    .update(updateData)
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) {
    console.error('Error updating family member:', error)
    throw new Error(error.message)
  }

  return mapDbMemberToUi(data as DbFamilyMember)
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
