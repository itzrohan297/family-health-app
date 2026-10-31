'use client'

import { useState } from 'react'
import Link from 'next/link'
import { FamilyMember } from '@/lib/mock-data'
import { Droplet, ChevronRight, Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'

interface FamilyMemberCardProps {
  member: FamilyMember
  onSelect?: (member: FamilyMember) => void
  onEdit?: (member: FamilyMember) => void
  onDelete?: (member: FamilyMember) => void
}

export function FamilyMemberCard({ member, onEdit, onDelete }: FamilyMemberCardProps) {
  const { t } = useTranslation()
  const [imageError, setImageError] = useState(false)

  const getRelationshipBadgeStyle = (rel: FamilyMember['relationship']) => {
    switch (rel) {
      case 'Self':
        return 'bg-[#DDF2E8] text-[#123F3A] border-[#237C70]/30 font-bold'
      case 'Spouse':
        return 'bg-[#EEF4EF] text-[#237C70] border-[#237C70]/20'
      case 'Child':
        return 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
      case 'Parent':
      case 'Grandparent':
        return 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800'
      default:
        return 'bg-[#EEF4EF] text-[#697873] border-[#E3EAE5]'
    }
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase()
  }

  const translatedRelationship = t(
    `relationships.${member.relationship.toLowerCase()}`,
    member.relationship
  )

  const hasAvatar = Boolean(member.avatarUrl) && !imageError

  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-5 shadow-card hover:shadow-card-hover transition-all duration-200">
      <div>
        {/* Member Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            {/* Avatar Photo or Healthcare Initials Fallback */}
            <div className="h-12 w-12 shrink-0 rounded-2xl overflow-hidden bg-gradient-to-tr from-[#123F3A] to-[#237C70] text-[#DDF2E8] font-bold text-sm shadow-sm group-hover:scale-105 transition-transform flex items-center justify-center">
              {hasAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={member.avatarUrl}
                  alt={member.name}
                  onError={() => setImageError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{getInitials(member.name)}</span>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <Link
                  href={`/dashboard/${member.id}`}
                  className="font-bold text-[#123F3A] dark:text-[#EEF4EF] text-sm sm:text-base group-hover:text-[#237C70] dark:group-hover:text-[#38A394] transition-colors hover:underline truncate"
                >
                  {member.name}
                </Link>
                {member.username && (
                  <span className="text-[11px] font-medium text-[#237C70] dark:text-[#38A394] bg-[#DDF2E8]/60 dark:bg-[#193833]/60 px-1.5 py-0.5 rounded-full shrink-0">
                    @{member.username}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getRelationshipBadgeStyle(member.relationship)}`}>
                  {translatedRelationship}
                </span>
                <span className="text-xs text-[#697873] dark:text-[#8FA69F]">
                  {member.age > 0 ? `${member.age} yrs` : 'Age N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Right Action Icons (Edit / Delete / Blood Group) */}
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            {member.bloodGroup && (
              <div className="flex shrink-0 items-center gap-1 rounded-full bg-rose-50 dark:bg-rose-950/50 px-2.5 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                <Droplet className="h-3 w-3 fill-rose-600/30 text-rose-600" />
                <span>{member.bloodGroup}</span>
              </div>
            )}

            <div className="flex items-center gap-1">
              {onEdit && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation()
                    onEdit(member)
                  }}
                  className="rounded-lg p-1.5 text-[#697873] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] hover:text-[#123F3A] dark:hover:text-[#EEF4EF] transition-colors"
                  title={t('modal.editMemberTitle', 'Edit Member')}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation()
                    onDelete(member)
                  }}
                  className="rounded-lg p-1.5 text-[#697873] hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 transition-colors"
                  title={t('modal.deleteMemberTitle', 'Delete Member')}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Member Details & Allergies */}
        <div className="mt-4 pt-3 border-t border-[#E3EAE5]/80 dark:border-white/5 space-y-2 text-xs">
          {member.allergies && (Array.isArray(member.allergies) ? member.allergies.length > 0 : Boolean(member.allergies)) ? (
            <div className="flex items-start gap-1.5">
              <span className="font-semibold text-[11px] text-[#697873] dark:text-[#8FA69F]">Allergies:</span>
              <span
                className="inline-flex items-center rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900 px-2 py-0.5 text-[10px] font-medium truncate max-w-[170px]"
                title={Array.isArray(member.allergies) ? member.allergies.join(', ') : String(member.allergies)}
              >
                {Array.isArray(member.allergies) ? member.allergies.join(', ') : String(member.allergies)}
              </span>
            </div>
          ) : (
            <div className="text-[11px] text-[#697873] dark:text-[#8FA69F] italic">
              No active medical allergies reported
            </div>
          )}
        </div>
      </div>

      {/* Card Footer: View Profile link */}
      <div className="mt-4 pt-3 border-t border-[#E3EAE5]/80 dark:border-white/5 flex items-center justify-between">
        <span className="text-[11px] font-semibold text-[#697873] dark:text-[#8FA69F]">
          {member.recordsCount || 0} Reports
        </span>
        <Link
          href={`/dashboard/${member.id}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#237C70] dark:text-[#38A394] hover:text-[#123F3A] transition-all active:scale-[0.98]"
        >
          <span>View Profile</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  )
}
