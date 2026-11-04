import { supabase } from '@/lib/supabase'

export interface CheckupReminder {
  id: string
  memberId: string
  memberName: string
  title: string
  type: 'bp' | 'glucose' | 'appointment' | 'medicine'
  dueDate: string
  frequency: 'daily' | 'weekly' | 'monthly' | 'custom'
  status: 'PENDING' | 'COMPLETED' | 'SNOOZED' | 'SKIPPED'
  snoozedUntil?: string
  completedAt?: string
  notes?: string
}

const STORAGE_KEY_PREFIX = 'sanctuary_checkup_reminders_'

export async function getCheckupReminders(userId: string): Promise<CheckupReminder[]> {
  // 1. Attempt to fetch from Supabase user metadata for cross-device synchronization
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (user?.user_metadata?.checkup_reminders && Array.isArray(user.user_metadata.checkup_reminders)) {
      const cloudReminders = user.user_metadata.checkup_reminders as CheckupReminder[]
      // Update local storage mirror
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(`${STORAGE_KEY_PREFIX}${userId}`, JSON.stringify(cloudReminders))
        } catch {
          // ignore local quota error
        }
      }
      return cloudReminders
    }
  } catch (err) {
    console.warn('Silent fallback to local cache for reminders:', err)
  }

  // 2. Fallback to localStorage for offline cache
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${userId}`)
    if (raw) {
      return JSON.parse(raw)
    }
  } catch (err) {
    console.warn('Error reading checkup reminders from storage:', err)
  }
  return []
}

export async function saveCheckupReminders(userId: string, reminders: CheckupReminder[]): Promise<void> {
  // 1. Always update local cache immediately for zero-latency UI
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}${userId}`, JSON.stringify(reminders))
    } catch (err) {
      console.warn('Error saving checkup reminders to storage:', err)
    }
  }

  // 2. Synchronize to Supabase user metadata for cross-device consistency (Phone <-> Laptop)
  try {
    await supabase.auth.updateUser({
      data: {
        checkup_reminders: reminders,
      },
    })
  } catch (err) {
    console.warn('Could not sync reminders to cloud user metadata:', err)
  }
}

export function syncCheckupReminders(
  existing: CheckupReminder[],
  members: { id: string; name: string }[]
): CheckupReminder[] {
  const existingMap = new Map(existing.map((r) => [r.id, r]))
  const today = new Date().toISOString().split('T')[0]
  const currentMonthKey = today.slice(0, 7)

  members.forEach((m) => {
    const bpId = `bp-${m.id}-${currentMonthKey}`
    if (!existingMap.has(bpId)) {
      existingMap.set(bpId, {
        id: bpId,
        memberId: m.id,
        memberName: m.name,
        title: `Monthly Blood Pressure Check for ${m.name}`,
        type: 'bp',
        dueDate: today,
        frequency: 'monthly',
        status: 'PENDING',
        notes: 'AHA guidelines recommend monthly BP monitoring for adult wellness.',
      })
    }

    const gluId = `glu-${m.id}-${currentMonthKey}`
    if (!existingMap.has(gluId)) {
      existingMap.set(gluId, {
        id: gluId,
        memberId: m.id,
        memberName: m.name,
        title: `Monthly Fasting Blood Glucose for ${m.name}`,
        type: 'glucose',
        dueDate: today,
        frequency: 'monthly',
        status: 'PENDING',
        notes: 'ADA routine glycemic checkup before morning meal.',
      })
    }
  })

  return Array.from(existingMap.values())
}

export function generateDefaultCheckups(userId: string, members: { id: string; name: string }[]): CheckupReminder[] {
  return syncCheckupReminders([], members)
}

export async function completeReminder(userId: string, reminderId: string): Promise<CheckupReminder[]> {
  const list = await getCheckupReminders(userId)
  const updated = list.map((r) =>
    r.id === reminderId
      ? {
          ...r,
          status: 'COMPLETED' as const,
          completedAt: new Date().toISOString(),
        }
      : r
  )
  await saveCheckupReminders(userId, updated)
  return updated
}

export async function snoozeReminder(
  userId: string,
  reminderId: string,
  daysToSnooze: number
): Promise<CheckupReminder[]> {
  const list = await getCheckupReminders(userId)
  const targetDate = new Date()
  targetDate.setDate(targetDate.getDate() + daysToSnooze)
  const snoozedStr = targetDate.toISOString().split('T')[0]

  const updated = list.map((r) =>
    r.id === reminderId
      ? {
          ...r,
          status: 'SNOOZED' as const,
          snoozedUntil: snoozedStr,
        }
      : r
  )
  await saveCheckupReminders(userId, updated)
  return updated
}

export async function skipReminder(userId: string, reminderId: string): Promise<CheckupReminder[]> {
  const list = await getCheckupReminders(userId)
  const updated = list.map((r) =>
    r.id === reminderId
      ? {
          ...r,
          status: 'SKIPPED' as const,
        }
      : r
  )
  await saveCheckupReminders(userId, updated)
  return updated
}

export async function addCustomReminder(
  userId: string,
  reminder: Omit<CheckupReminder, 'id' | 'status'>
): Promise<CheckupReminder[]> {
  const list = await getCheckupReminders(userId)
  const newReminder: CheckupReminder = {
    ...reminder,
    id: `custom-${Date.now()}`,
    status: 'PENDING',
  }
  const updated = [newReminder, ...list]
  await saveCheckupReminders(userId, updated)
  return updated
}
