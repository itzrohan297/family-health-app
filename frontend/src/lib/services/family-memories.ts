import { supabase } from '@/lib/supabase'

export interface PhotoFrame {
  id: string
  name: string
  description: string
  containerClasses: string
  imageClasses: string
  captionClasses: string
  badgeLabel: string
}

export const PHOTO_FRAMES: PhotoFrame[] = [
  {
    id: 'sage_minimal',
    name: 'Sage Minimal',
    description: 'Delicate sage green border with refined rounded geometry',
    containerClasses:
      'border-2 border-[#237C70]/40 bg-[#FAF9F6] dark:bg-[#0D1C1A] p-2.5 rounded-2xl shadow-sm',
    imageClasses: 'rounded-xl object-cover',
    captionClasses: 'text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF] mt-2 text-center',
    badgeLabel: 'Clean Minimalist',
  },
  {
    id: 'polaroid_memories',
    name: 'Polaroid Memories',
    description: 'Instant photo styling with authentic photo paper white matting',
    containerClasses:
      'bg-white text-slate-800 p-3 pb-7 shadow-xl rounded-lg border border-slate-200/80 transform hover:rotate-0 transition-transform duration-300',
    imageClasses: 'rounded-sm object-cover aspect-[4/3] shadow-inner',
    captionClasses: 'text-xs font-medium font-serif text-slate-800 mt-3 text-center tracking-wide italic',
    badgeLabel: 'Instant Camera',
  },
  {
    id: 'soft_film',
    name: 'Soft Film',
    description: 'Cinematic warm dark film strip framing with subtle sprocket feel',
    containerClasses:
      'bg-[#122825] border-4 border-[#16332E] p-3 rounded-2xl shadow-xl ring-1 ring-white/10 text-white',
    imageClasses: 'rounded-lg object-cover contrast-[1.03]',
    captionClasses: 'text-xs font-mono text-emerald-200 mt-2 text-center tracking-wider uppercase',
    badgeLabel: '35mm Film',
  },
  {
    id: 'pastel_pop',
    name: 'Pastel Pop',
    description: 'Modern playful corners with gentle pastel green & blush undertones',
    containerClasses:
      'bg-gradient-to-tr from-[#DDF2E8] via-[#FAF9F6] to-[#FCEADE] dark:from-[#193833] dark:to-[#2A1E1E] p-3 rounded-3xl shadow-md border border-[#237C70]/20',
    imageClasses: 'rounded-2xl object-cover',
    captionClasses: 'text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mt-2 text-center',
    badgeLabel: 'Gen Z Aesthetic',
  },
  {
    id: 'editorial_portrait',
    name: 'Editorial Portrait',
    description: 'Gallery quality matting with generous clean white space',
    containerClasses:
      'bg-white dark:bg-[#122825] p-5 border border-[#E3EAE5] dark:border-white/10 shadow-lg rounded-xl',
    imageClasses: 'rounded-md object-cover shadow-sm',
    captionClasses: 'text-xs font-serif font-light text-[#697873] dark:text-[#8FA69F] mt-3 text-center tracking-widest uppercase',
    badgeLabel: 'Editorial Art',
  },
  {
    id: 'botanical_calm',
    name: 'Botanical Calm',
    description: 'Herbal sanctuary motif with leaf-tone accents and organic border',
    containerClasses:
      'border-2 border-emerald-500/30 bg-[#EEF4EF] dark:bg-[#193833]/60 p-3 rounded-2xl shadow-sm',
    imageClasses: 'rounded-xl object-cover ring-1 ring-emerald-500/20',
    captionClasses: 'text-xs font-semibold text-[#123F3A] dark:text-[#DDF2E8] mt-2 text-center flex items-center justify-center gap-1',
    badgeLabel: 'Botanical Leaf',
  },
  {
    id: 'memory_scrapbook',
    name: 'Memory Scrapbook',
    description: 'Nostalgic washi tape corners and dashed family scrapbook styling',
    containerClasses:
      'relative p-3.5 bg-[#FAF9F6] dark:bg-[#122825] border-2 border-dashed border-[#237C70]/40 rounded-2xl shadow-md',
    imageClasses: 'rounded-xl object-cover',
    captionClasses: 'text-xs font-medium text-[#123F3A] dark:text-[#EEF4EF] mt-2 text-center font-sans',
    badgeLabel: 'Family Journal',
  },
  {
    id: 'classic_family',
    name: 'Classic Family',
    description: 'Timeless warm ivory and soft bronze border for heirloom memories',
    containerClasses:
      'p-3.5 bg-gradient-to-b from-[#FFFDF7] to-[#FAF9F6] dark:from-[#122825] dark:to-[#0D1C1A] border-2 border-[#8B7355]/40 rounded-2xl shadow-md',
    imageClasses: 'rounded-xl object-cover',
    captionClasses: 'text-xs font-medium text-[#8B7355] dark:text-[#C9A96E] mt-2 text-center tracking-wide',
    badgeLabel: 'Timeless Classic',
  },
]

export interface FamilyMemoryPhoto {
  id: string
  photoUrl: string
  frameId: string
  caption?: string
  updatedAt: string
}

export const MEMORY_UPDATED_EVENT = 'sanctuary:memory_updated'

const LOCAL_STORAGE_KEY = 'family_health_memory_photo'

/**
 * Loads the active family memory photo from Supabase metadata (with localStorage fallback).
 */
export async function fetchFamilyMemory(): Promise<FamilyMemoryPhoto | null> {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (user?.user_metadata?.family_memory) {
      return user.user_metadata.family_memory as FamilyMemoryPhoto
    }
  } catch (err) {
    console.warn('Failed to fetch family memory from Supabase:', err)
  }

  // Graceful fallback to browser local storage
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY)
      if (stored) {
        return JSON.parse(stored) as FamilyMemoryPhoto
      }
    } catch {
      // Ignore parse error
    }
  }

  return null
}

/**
 * Saves or updates the family memory photo & selected frame.
 */
export async function saveFamilyMemory(memory: Omit<FamilyMemoryPhoto, 'updatedAt'>): Promise<FamilyMemoryPhoto> {
  const fullMemory: FamilyMemoryPhoto = {
    ...memory,
    updatedAt: new Date().toISOString(),
  }

  // Save to Supabase Auth metadata
  try {
    await supabase.auth.updateUser({
      data: { family_memory: fullMemory },
    })
  } catch (err) {
    console.warn('Could not sync memory to Supabase user_metadata, persisting locally:', err)
  }

  // Persist locally for instant offline availability
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(fullMemory))
      window.dispatchEvent(
        new CustomEvent(MEMORY_UPDATED_EVENT, { detail: fullMemory })
      )
    } catch {
      // Ignore quota error
    }
  }

  return fullMemory
}

/**
 * Uploads family photo to private Supabase storage and generates secure 1-year signed URL.
 */
export async function uploadFamilyPhoto(file: File): Promise<string> {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    throw new Error('User not authenticated')
  }

  if (!file) {
    throw new Error('No photo file selected')
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Family photo size must be smaller than 5 MB')
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
    throw new Error('Unsupported image format. Allowed formats: JPG, PNG, WEBP')
  }

  const timestamp = Date.now()
  const storageKey = `memories/family_${user.id}/${timestamp}_memory.${ext}`

  const { error: uploadError } = await supabase.storage
    .from('family-health-files')
    .upload(storageKey, file, {
      contentType: file.type || 'image/jpeg',
      upsert: true,
    })

  if (uploadError) {
    throw new Error(`Memory photo upload failed: ${uploadError.message}`)
  }

  const { data: urlData } = await supabase.storage
    .from('family-health-files')
    .createSignedUrl(storageKey, 31536000)

  return urlData?.signedUrl || storageKey
}

/**
 * Removes family memory photo.
 */
export async function deleteFamilyMemory(): Promise<void> {
  try {
    await supabase.auth.updateUser({
      data: { family_memory: null },
    })
  } catch (err) {
    console.warn('Error clearing memory from Supabase:', err)
  }

  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(LOCAL_STORAGE_KEY)
      window.dispatchEvent(
        new CustomEvent(MEMORY_UPDATED_EVENT, { detail: null })
      )
    } catch {
      // Ignore
    }
  }
}
