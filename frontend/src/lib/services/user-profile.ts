import { supabase } from '@/lib/supabase'

export interface UserProfile {
  id: string
  email?: string
  displayName: string
  fullName?: string
  avatarUrl?: string | null
  avatarStoragePath?: string | null
  avatarChoice?: string | null
  preferredLanguage?: string | null
  isProfileSetup: boolean
}

export interface BuiltInAvatar {
  id: string
  label: string
  bgGradient: string
  iconColor: string
  symbol: string
}

export const BUILT_IN_AVATARS: BuiltInAvatar[] = [
  {
    id: 'sage_healer',
    label: 'Sage Healer',
    bgGradient: 'from-[#123F3A] to-[#237C70]',
    iconColor: '#DDF2E8',
    symbol: '🌿',
  },
  {
    id: 'calm_botanist',
    label: 'Calm Botanist',
    bgGradient: 'from-[#237C70] to-[#52B7A8]',
    iconColor: '#FFFFFF',
    symbol: '🌱',
  },
  {
    id: 'gentle_guardian',
    label: 'Gentle Guardian',
    bgGradient: 'from-[#1B4D47] to-[#2C6E65]',
    iconColor: '#EAF6F1',
    symbol: '🛡️',
  },
  {
    id: 'sanctuary_guide',
    label: 'Sanctuary Guide',
    bgGradient: 'from-[#16332E] to-[#205048]',
    iconColor: '#DDF2E8',
    symbol: '🩺',
  },
  {
    id: 'warm_sunlight',
    label: 'Warm Sunlight',
    bgGradient: 'from-[#8B7355] to-[#C9A96E]',
    iconColor: '#FFFDF7',
    symbol: '☀️',
  },
  {
    id: 'peaceful_lotus',
    label: 'Peaceful Lotus',
    bgGradient: 'from-[#2A5C55] to-[#78A89F]',
    iconColor: '#FAF9F6',
    symbol: '🪷',
  },
]

export const PROFILE_UPDATED_EVENT = 'sanctuary:profile_updated'

/**
 * Ensures user profile metadata is safely initialized upon authenticated operations.
 */
export async function ensureUserProfileExists(): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    if (!user.user_metadata || !user.user_metadata.display_name) {
      const fallbackName = user.email ? user.email.split('@')[0] : 'User'
      await supabase.auth.updateUser({
        data: {
          display_name: fallbackName,
        },
      })
    }
  } catch (err) {
    console.warn('Silent fallback in ensureUserProfileExists:', err)
  }
}

/**
 * Retrieves the authenticated user's profile from Supabase Auth metadata.
 * Dynamically resolves persistent storage keys to secure fresh signed URLs.
 */
export async function fetchUserProfile(): Promise<UserProfile | null> {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) {
    return null
  }

  const meta = user.user_metadata || {}
  const savedDisplayName = (meta.display_name || meta.full_name || meta.name || '').trim()

  // 1. Check persistent storage key in Supabase private bucket
  let resolvedAvatarUrl: string | null = null
  const storagePath = meta.avatar_storage_path as string | undefined

  if (storagePath) {
    try {
      const { data: signedData } = await supabase.storage
        .from('family-health-files')
        .createSignedUrl(storagePath, 3600 * 24 * 7) // 7 days fresh signed URL
      resolvedAvatarUrl = signedData?.signedUrl || null
    } catch (err) {
      console.warn('Could not generate signed URL for avatar_storage_path:', err)
    }
  }

  // 2. Fallback to direct external photo (Google OAuth avatar or legacy URL)
  if (!resolvedAvatarUrl && (meta.avatar_url || meta.picture)) {
    resolvedAvatarUrl = (meta.avatar_url || meta.picture) as string
  }

  return {
    id: user.id,
    email: user.email,
    displayName: savedDisplayName,
    fullName: meta.full_name || undefined,
    avatarUrl: resolvedAvatarUrl,
    avatarStoragePath: storagePath || null,
    avatarChoice: meta.avatar_choice || null,
    preferredLanguage: meta.preferred_language || null,
    isProfileSetup: Boolean(savedDisplayName),
  }
}

/**
 * Updates user profile details in Supabase user_metadata and notifies active components.
 */
export async function updateUserProfile(payload: {
  displayName: string
  fullName?: string
  avatarUrl?: string | null
  avatarStoragePath?: string | null
  avatarChoice?: string | null
  preferredLanguage?: string | null
}): Promise<UserProfile> {
  const cleanDisplayName = payload.displayName.trim()
  if (!cleanDisplayName) {
    throw new Error('Please enter a valid display name.')
  }

  const updateData: Record<string, unknown> = {
    display_name: cleanDisplayName,
  }

  if (payload.fullName !== undefined) {
    updateData.full_name = payload.fullName.trim()
  }
  if (payload.avatarUrl !== undefined) {
    updateData.avatar_url = payload.avatarUrl
  }
  if (payload.avatarStoragePath !== undefined) {
    updateData.avatar_storage_path = payload.avatarStoragePath
  }
  if (payload.avatarChoice !== undefined) {
    updateData.avatar_choice = payload.avatarChoice
  }
  if (payload.preferredLanguage !== undefined) {
    updateData.preferred_language = payload.preferredLanguage
  }

  const { data, error } = await supabase.auth.updateUser({
    data: updateData,
  })

  if (error || !data.user) {
    throw new Error(error?.message || 'Failed to update profile')
  }

  // Mirror to public.user_profiles table for relational consistency
  try {
    await supabase.from('user_profiles').upsert({
      id: data.user.id,
      display_name: cleanDisplayName,
      full_name: payload.fullName?.trim() || null,
      avatar_url: payload.avatarUrl || null,
      avatar_choice: payload.avatarChoice || null,
      avatar_storage_path: payload.avatarStoragePath || null,
      preferred_language: payload.preferredLanguage || null,
      updated_at: new Date().toISOString(),
    })
  } catch {
    // Silent fail if table not yet migrated
  }

  const updatedProfile: UserProfile = {
    id: data.user.id,
    email: data.user.email,
    displayName: cleanDisplayName,
    fullName: (updateData.full_name as string) || undefined,
    avatarUrl: (updateData.avatar_url as string) || null,
    avatarStoragePath: (updateData.avatar_storage_path as string) || null,
    avatarChoice: (updateData.avatar_choice as string) || null,
    preferredLanguage: (updateData.preferred_language as string) || null,
    isProfileSetup: true,
  }

  // Broadcast event across active browser tabs & components for instant UI update
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(PROFILE_UPDATED_EVENT, { detail: updatedProfile })
    )
  }

  return updatedProfile
}

/**
 * Uploads user profile photo to Supabase private storage and updates user profile.
 * Stores persistent storage path rather than ephemeral signed URL.
 */
export async function uploadUserAvatar(file: File): Promise<string> {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    throw new Error('User not authenticated')
  }

  if (!file) {
    throw new Error('No image file selected')
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Profile avatar must be smaller than 5 MB')
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
    throw new Error('Unsupported image format. Allowed formats: JPG, PNG, WEBP')
  }

  const timestamp = Date.now()
  const storageKey = `avatars/user_${user.id}/${timestamp}_avatar.${ext}`

  const { error: uploadError } = await supabase.storage
    .from('family-health-files')
    .upload(storageKey, file, {
      contentType: file.type || 'image/jpeg',
      upsert: true,
    })

  if (uploadError) {
    throw new Error(`Avatar upload failed: ${uploadError.message}`)
  }

  // Generate 7-day signed URL for initial client-side display
  const { data: urlData } = await supabase.storage
    .from('family-health-files')
    .createSignedUrl(storageKey, 3600 * 24 * 7)

  const finalUrl = urlData?.signedUrl || storageKey

  // Update profile with PERSISTENT storage path and clear built-in avatar choice
  const meta = user.user_metadata || {}
  const currentName = meta.display_name || meta.full_name || meta.name || ''

  await updateUserProfile({
    displayName: currentName || 'User',
    avatarUrl: finalUrl,
    avatarStoragePath: storageKey,
    avatarChoice: null,
  })

  return finalUrl
}

/**
 * Removes user profile photo and reverts to fallback avatar.
 */
export async function removeUserAvatar(): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const meta = user.user_metadata || {}
  const currentName = meta.display_name || meta.full_name || meta.name || ''

  await updateUserProfile({
    displayName: currentName || 'User',
    avatarUrl: null,
    avatarStoragePath: null,
    avatarChoice: null,
  })
}

/**
 * Records an immutable security audit event into public.audit_logs.
 */
export async function logAuditEvent(
  action: string,
  entityType: string,
  entityId?: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase.from('audit_logs').insert({
      user_id: user.id,
      action,
      entity_type: entityType,
      entity_id: entityId || null,
      metadata: metadata || {},
    })
  } catch {
    // Silent fail if audit table not present
  }
}
