'use client'

import React, { useState } from 'react'
import {
  MapPin,
  Navigation,
  Compass,
  ExternalLink,
  Search,
  AlertCircle,
  Building2,
  Ambulance,
  Baby,
  Droplet,
  Pill,
  RefreshCw,
  Sparkles,
} from 'lucide-react'

interface NearbyHospitalsCardProps {
  className?: string
}

interface Coords {
  lat: number
  lng: number
}

const CATEGORIES = [
  {
    id: 'trauma',
    label: '24x7 Trauma & Casualty',
    query: '24x7 emergency trauma hospital casualty near me',
    icon: Ambulance,
    color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-900',
  },
  {
    id: 'multispecialty',
    label: 'Multi-Specialty',
    query: 'multispecialty hospital near me',
    icon: Building2,
    color: 'text-teal-700 bg-teal-50 dark:bg-teal-950/50 border-teal-200 dark:border-teal-900',
  },
  {
    id: 'pediatric',
    label: 'Pediatric / Child Care',
    query: 'pediatric children hospital clinic near me',
    icon: Baby,
    color: 'text-blue-700 bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800',
  },
  {
    id: 'blood_bank',
    label: 'Blood Banks & Labs',
    query: 'blood bank diagnostic pathology center near me',
    icon: Droplet,
    color: 'text-purple-700 bg-purple-50 dark:bg-purple-950/50 border-purple-200 dark:border-purple-800',
  },
  {
    id: 'pharmacy',
    label: '24/7 Medical Pharmacy',
    query: '24 hour chemist pharmacy medical store near me',
    icon: Pill,
    color: 'text-amber-700 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-900',
  },
]

export function NearbyHospitalsCard({ className = '' }: NearbyHospitalsCardProps) {
  const [coords, setCoords] = useState<Coords | null>(null)
  const [isLocating, setIsLocating] = useState(false)
  const [locationError, setLocationError] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string>('trauma')
  const [customLocality, setCustomLocality] = useState<string>('')

  // Optional Maps Embed Key (if set by user)
  const mapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || ''

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser. Please enter your locality manually.')
      return
    }

    setIsLocating(true)
    setLocationError(null)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        })
        setIsLocating(false)
      },
      (err) => {
        setIsLocating(false)
        switch (err.code) {
          case err.PERMISSION_DENIED:
            setLocationError('Location access was denied. Enter your city or pincode below to search.')
            break
          case err.POSITION_UNAVAILABLE:
            setLocationError('Location information is currently unavailable. Please enter your city/pincode.')
            break
          case err.TIMEOUT:
            setLocationError('Location request timed out. Please try again or search by pincode/area.')
            break
          default:
            setLocationError('Unable to retrieve location. Please search manually below.')
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    )
  }

  // Active search query based on selected category & custom locality
  const currentCategory = CATEGORIES.find((c) => c.id === selectedCategory) || CATEGORIES[0]

  const getEffectiveQuery = () => {
    if (customLocality.trim()) {
      return `${currentCategory.query} in ${customLocality.trim()}`
    }
    return currentCategory.query
  }

  // Official zero-key Google Maps links
  const getGoogleMapsSearchUrl = () => {
    const q = encodeURIComponent(getEffectiveQuery())
    if (coords) {
      return `https://www.google.com/maps/search/${q}/@${coords.lat},${coords.lng},14z`
    }
    return `https://www.google.com/maps/search/${q}`
  }

  const getGoogleMapsDirectionsUrl = () => {
    const dest = encodeURIComponent(getEffectiveQuery())
    if (coords) {
      return `https://www.google.com/maps/dir/?api=1&destination=${dest}&origin=${coords.lat},${coords.lng}`
    }
    return `https://www.google.com/maps/dir/?api=1&destination=${dest}`
  }

  return (
    <div
      className={`rounded-3xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 sm:p-7 shadow-sm space-y-6 ${className}`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394] shadow-sm">
            <Compass className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-bold text-[#123F3A] dark:text-[#EEF4EF]">
                Nearby Hospitals &amp; Emergency Centers
              </h3>
              <span className="text-[10px] font-bold text-[#237C70] bg-[#DDF2E8] dark:bg-[#193833] px-2 py-0.5 rounded-full">
                Zero-Key Official Maps
              </span>
            </div>
            <p className="text-xs text-[#697873] dark:text-[#8FA69F] mt-0.5">
              Live turn-by-turn navigation to verified casualty, pediatric, and trauma facilities.
            </p>
          </div>
        </div>

        {/* GPS Trigger Button */}
        <button
          type="button"
          onClick={handleGetLocation}
          disabled={isLocating}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#123F3A] to-[#237C70] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md shadow-[#123F3A]/15 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 shrink-0"
        >
          {isLocating ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin text-[#DDF2E8]" />
              <span>Detecting GPS Location...</span>
            </>
          ) : coords ? (
            <>
              <MapPin className="h-4 w-4 text-emerald-300" />
              <span>GPS Pinned ({coords.lat.toFixed(3)}, {coords.lng.toFixed(3)})</span>
            </>
          ) : (
            <>
              <Navigation className="h-4 w-4 text-[#DDF2E8]" />
              <span>Detect Current GPS Location</span>
            </>
          )}
        </button>
      </div>

      {/* Location Error Notice */}
      {locationError && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
          <span>{locationError}</span>
        </div>
      )}

      {/* Category Pills */}
      <div className="space-y-2">
        <label className="text-[11px] font-bold uppercase tracking-wider text-[#697873] dark:text-[#8FA69F] block">
          Healthcare Facility Category
        </label>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon
            const isSelected = selectedCategory === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 border ${
                  isSelected
                    ? 'bg-[#123F3A] text-white dark:bg-[#237C70] border-transparent shadow-sm'
                    : 'bg-[#FAF9F6] dark:bg-[#0D1C1A] text-[#263633] dark:text-[#EEF4EF] border-[#E3EAE5] dark:border-white/10 hover:bg-[#EEF4EF]'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isSelected ? 'text-white' : ''}`} />
                <span>{cat.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Manual Locality / Pincode Fallback Input */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
        <div className="sm:col-span-8 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#697873]" />
          <input
            type="text"
            placeholder="Search by area, landmark or pincode (e.g. Connaught Place, Mumbai 400050)"
            value={customLocality}
            onChange={(e) => setCustomLocality(e.target.value)}
            className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] pl-10 pr-4 py-2.5 text-xs text-[#263633] dark:text-[#EEF4EF] placeholder:text-[#697873] focus:border-[#237C70] focus:outline-none"
          />
        </div>

        {/* Clear manual search if filled */}
        <div className="sm:col-span-4 flex items-center gap-2">
          {customLocality && (
            <button
              type="button"
              onClick={() => setCustomLocality('')}
              className="text-xs font-semibold text-[#697873] hover:text-[#123F3A] underline"
            >
              Use GPS Only
            </button>
          )}
        </div>
      </div>

      {/* Map Action Banner / Embedded Map */}
      {mapsApiKey ? (
        <div className="rounded-2xl overflow-hidden border border-[#E3EAE5] dark:border-white/10 aspect-[16/7] bg-[#EEF4EF] shadow-inner">
          <iframe
            title="Google Maps Nearby Hospitals"
            width="100%"
            height="100%"
            style={{ border: 0 }}
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
            src={`https://www.google.com/maps/embed/v1/search?key=${mapsApiKey}&q=${encodeURIComponent(getEffectiveQuery())}`}
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-gradient-to-tr from-[#FAF9F6] to-[#EEF4EF] dark:from-[#0D1C1A] dark:to-[#16332E] p-5 sm:p-6 flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="space-y-1 text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#237C70] dark:text-[#38A394]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Official Google Maps Real-Time Navigation</span>
            </div>
            <h4 className="text-sm sm:text-base font-bold text-[#123F3A] dark:text-[#EEF4EF]">
              {currentCategory.label} in {customLocality.trim() || (coords ? 'Your Current GPS Radius' : 'Your Area')}
            </h4>
            <p className="text-xs text-[#697873] dark:text-[#8FA69F] max-w-lg">
              Opens verified Google Maps with real-time live traffic, hospital emergency status, bed availability contacts, and turn-by-turn driving or walking directions.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            {/* View on Google Maps Search */}
            <a
              href={getGoogleMapsSearchUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] px-4 py-2.5 text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] hover:bg-[#DDF2E8] hover:text-[#237C70] transition-colors shadow-sm"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#237C70]" />
              <span>View On Maps</span>
            </a>

            {/* Direct Turn-by-Turn Directions */}
            <a
              href={getGoogleMapsDirectionsUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#237C70] hover:bg-[#123F3A] text-white px-4 py-2.5 text-xs font-bold shadow-md shadow-[#237C70]/20 transition-all hover:scale-105"
            >
              <Navigation className="h-4 w-4" />
              <span>Start Navigation</span>
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
