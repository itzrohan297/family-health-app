'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  Camera,
  Upload,
  RotateCw,
  X,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  FileText,
  Activity,
  Droplet,
  Pill,
  Sparkles,
  SwitchCamera,
} from 'lucide-react'

export type IngestionMode = 'medicine' | 'prescription' | 'report' | 'bp_meter' | 'glucometer' | 'general'

export interface UnifiedMediaCaptureProps {
  mode?: IngestionMode
  title?: string
  description?: string
  onCapture: (file: File, previewUrl: string) => void
  onCancel?: () => void
  allowedTypes?: string[]
  maxSizeMB?: number
  className?: string
}

const MODE_CONFIGS: Record<
  IngestionMode,
  { label: string; guideText: string; icon: React.ElementType; overlayShape: 'strip' | 'document' | 'lcd' | 'box' }
> = {
  medicine: {
    label: 'Medicine Packaging / Strip',
    guideText: 'Align the medicine strip or box clearly inside the guide frame',
    icon: Pill,
    overlayShape: 'strip',
  },
  prescription: {
    label: 'Doctor Prescription',
    guideText: 'Ensure the entire prescription page and doctor notes are well lit',
    icon: FileText,
    overlayShape: 'document',
  },
  report: {
    label: 'Lab & Diagnostic Report',
    guideText: 'Align lab report pages flat with test names and reference values visible',
    icon: FileText,
    overlayShape: 'document',
  },
  bp_meter: {
    label: 'Blood Pressure Monitor Display',
    guideText: 'Position the digital BP monitor screen inside the box so numbers are crisp',
    icon: Activity,
    overlayShape: 'lcd',
  },
  glucometer: {
    label: 'Blood Glucose Meter Display',
    guideText: 'Position the glucose meter screen inside the box so reading is crisp',
    icon: Droplet,
    overlayShape: 'lcd',
  },
  general: {
    label: 'Medical Document / Display',
    guideText: 'Position the subject in focus with good lighting',
    icon: Camera,
    overlayShape: 'box',
  },
}

export function UnifiedMediaCapture({
  mode = 'general',
  title,
  description,
  onCapture,
  onCancel,
  allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  maxSizeMB = 10,
  className = '',
}: UnifiedMediaCaptureProps) {
  const config = MODE_CONFIGS[mode] || MODE_CONFIGS.general
  const IconComponent = config.icon

  // View state: 'select' | 'camera' | 'preview'
  const [viewState, setViewState] = useState<'select' | 'camera' | 'preview'>('select')
  const [capturedFile, setCapturedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [rotationDegrees, setRotationDegrees] = useState<number>(0)
  const [isPdf, setIsPdf] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Camera state
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment')
  const [hasCameraSupport, setHasCameraSupport] = useState<boolean>(
    () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
  )
  const [isCameraStarting, setIsCameraStarting] = useState(false)

  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Stop camera stream on unmount or view change
  const stopStream = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop())
      setStream(null)
    }
  }, [stream])

  useEffect(() => {
    return () => {
      stopStream()
    }
  }, [stopStream])

  // Start live camera
  async function startCamera(facing: 'environment' | 'user' = cameraFacing) {
    stopStream()
    setIsCameraStarting(true)
    setErrorMessage(null)

    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints)
      setStream(mediaStream)
      setCameraFacing(facing)
      setViewState('camera')

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
        videoRef.current.play()
      }
    } catch (err: unknown) {
      console.warn('Camera access denied or unavailable:', err)
      setHasCameraSupport(false)
      setErrorMessage(
        'Camera permission was not granted or camera is unavailable. Please select a photo from your files or gallery.'
      )
      setViewState('select')
    } finally {
      setIsCameraStarting(false)
    }
  }

  // Switch camera (front/back)
  function toggleCameraFacing() {
    const nextFacing = cameraFacing === 'environment' ? 'user' : 'environment'
    startCamera(nextFacing)
  }

  // Take photo from video stream
  function handleSnapPhoto() {
    if (!videoRef.current || !canvasRef.current) return

    const video = videoRef.current
    const canvas = canvasRef.current

    canvas.width = video.videoWidth || 1280
    canvas.height = video.videoHeight || 720

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    stopStream()

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setErrorMessage('Failed to capture frame from camera')
          setViewState('select')
          return
        }

        const filename = `${mode}_capture_${Date.now()}.jpg`
        const file = new File([blob], filename, { type: 'image/jpeg' })
        const url = URL.createObjectURL(blob)

        setCapturedFile(file)
        setPreviewUrl(url)
        setIsPdf(false)
        setRotationDegrees(0)
        setViewState('preview')
      },
      'image/jpeg',
      0.92
    )
  }

  // Handle file selected from file picker / device gallery
  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    setErrorMessage(null)
    const file = e.target.files?.[0]
    if (!file) return

    // 1. Zero-byte check
    if (file.size === 0) {
      setErrorMessage('The selected file is empty (0 bytes). Please choose a valid file.')
      return
    }

    // 2. Size limit check
    if (file.size > maxSizeMB * 1024 * 1024) {
      setErrorMessage(`File size (${(file.size / (1024 * 1024)).toFixed(1)} MB) exceeds the maximum allowed limit of ${maxSizeMB} MB.`)
      return
    }

    // 3. MIME type check
    const isSupported = allowedTypes.some((t) => {
      if (t.endsWith('/*')) {
        const prefix = t.replace('/*', '')
        return file.type.startsWith(prefix)
      }
      return file.type === t
    })

    if (!isSupported && !file.name.match(/\.(jpg|jpeg|png|webp|pdf)$/i)) {
      setErrorMessage(`Unsupported format "${file.type || file.name}". Allowed formats: JPG, PNG, WEBP, PDF.`)
      return
    }

    const isPdfFile = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    setIsPdf(isPdfFile)
    setCapturedFile(file)
    setRotationDegrees(0)

    if (isPdfFile) {
      setPreviewUrl(null)
    } else {
      setPreviewUrl(URL.createObjectURL(file))
    }

    setViewState('preview')
  }

  // Rotate image by 90 degrees clockwise
  async function handleRotateImage() {
    if (!previewUrl || isPdf || !capturedFile) return

    const newDegrees = (rotationDegrees + 90) % 360
    setRotationDegrees(newDegrees)

    // Apply rotation on canvas to update the actual File object
    const img = new Image()
    img.src = previewUrl
    await new Promise((res) => (img.onload = res))

    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    if (newDegrees === 90 || newDegrees === 270) {
      canvas.width = img.height
      canvas.height = img.width
    } else {
      canvas.width = img.width
      canvas.height = img.height
    }

    ctx.translate(canvas.width / 2, canvas.height / 2)
    ctx.rotate((newDegrees * Math.PI) / 180)
    ctx.drawImage(img, -img.width / 2, -img.height / 2)

    canvas.toBlob((blob) => {
      if (blob) {
        const rotatedFile = new File([blob], capturedFile.name, { type: 'image/jpeg' })
        setCapturedFile(rotatedFile)
      }
    }, 'image/jpeg', 0.92)
  }

  // Reset to selection
  function handleRetake() {
    stopStream()
    setCapturedFile(null)
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }
    setPreviewUrl(null)
    setRotationDegrees(0)
    setErrorMessage(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
    setViewState('select')
  }

  // Final confirmation to pass up to parent
  function handleConfirm() {
    if (!capturedFile) return
    onCapture(capturedFile, previewUrl || '')
  }

  return (
    <div className={`bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 rounded-2xl p-5 shadow-sm space-y-4 ${className}`}>
      {/* Hidden processing canvas */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Hidden file input with mobile camera capture support */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        capture="environment"
        onChange={handleFileSelected}
        className="hidden"
      />

      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#E3EAE5] dark:border-white/10 pb-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
            <IconComponent className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              {title || config.label}
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300">
                ₹0 Free Ingestion
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {description || config.guideText}
            </p>
          </div>
        </div>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Cancel"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-300">
          <AlertCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{errorMessage}</p>
        </div>
      )}

      {/* VIEW 1: Selection Mode (Camera or File) */}
      {viewState === 'select' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* Live Camera Button */}
            {hasCameraSupport ? (
              <button
                type="button"
                onClick={() => startCamera('environment')}
                disabled={isCameraStarting}
                className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-teal-300 dark:border-teal-800 bg-teal-50/50 dark:bg-teal-950/20 hover:bg-teal-100/50 hover:border-teal-500 transition-all text-center gap-3 group min-h-[140px]"
              >
                <div className="h-12 w-12 rounded-2xl bg-teal-600 text-white flex items-center justify-center shadow-md shadow-teal-600/20 group-hover:scale-105 transition-transform">
                  <Camera className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                    {isCameraStarting ? 'Starting Camera...' : 'Use Camera Viewfinder'}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Capture directly from phone or webcam
                  </span>
                </div>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-teal-300 dark:border-teal-800 bg-teal-50/50 dark:bg-teal-950/20 hover:bg-teal-100/50 hover:border-teal-500 transition-all text-center gap-3 group min-h-[140px]"
              >
                <div className="h-12 w-12 rounded-2xl bg-teal-600 text-white flex items-center justify-center shadow-md shadow-teal-600/20 group-hover:scale-105 transition-transform">
                  <Camera className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                    Take Photo with Camera
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Triggers native mobile camera app
                  </span>
                </div>
              </button>
            )}

            {/* Device Gallery / PDF File Upload Button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 hover:bg-slate-100/70 hover:border-slate-400 transition-all text-center gap-3 group min-h-[140px]"
            >
              <div className="h-12 w-12 rounded-2xl bg-slate-700 dark:bg-slate-800 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                <Upload className="h-6 w-6" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                  Select Photo or PDF File
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Choose saved image or report from device
                </span>
              </div>
            </button>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-xl flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-teal-600 shrink-0" />
            <span>
              All medical documents and photos are encrypted in your private Supabase storage. Maximum file size: 10 MB.
            </span>
          </div>
        </div>
      )}

      {/* VIEW 2: Live Camera Viewfinder */}
      {viewState === 'camera' && (
        <div className="space-y-4">
          <div className="relative rounded-2xl overflow-hidden bg-black aspect-[4/3] sm:aspect-video flex items-center justify-center">
            {/* Live video */}
            <video
              ref={videoRef}
              playsInline
              autoPlay
              muted
              className="w-full h-full object-cover"
            />

            {/* Viewfinder Guide Overlay */}
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-6">
              {config.overlayShape === 'strip' && (
                <div className="w-5/6 h-28 border-2 border-teal-400/80 rounded-xl border-dashed bg-teal-400/10 flex items-center justify-center">
                  <span className="text-[11px] font-semibold text-teal-200 bg-black/50 px-2 py-0.5 rounded backdrop-blur-sm">
                    Center Medicine Strip Here
                  </span>
                </div>
              )}
              {config.overlayShape === 'lcd' && (
                <div className="w-64 h-40 border-2 border-emerald-400/90 rounded-2xl border-dashed bg-emerald-400/10 flex items-center justify-center">
                  <span className="text-[11px] font-semibold text-emerald-200 bg-black/50 px-2 py-0.5 rounded backdrop-blur-sm">
                    Frame Display Digits Clearly
                  </span>
                </div>
              )}
              {config.overlayShape === 'document' && (
                <div className="w-4/5 h-5/6 border-2 border-blue-400/80 rounded-xl border-dashed bg-blue-400/10 flex items-center justify-center">
                  <span className="text-[11px] font-semibold text-blue-200 bg-black/50 px-2 py-0.5 rounded backdrop-blur-sm">
                    Align Page Boundaries
                  </span>
                </div>
              )}
              {config.overlayShape === 'box' && (
                <div className="w-4/5 h-4/5 border-2 border-white/70 rounded-2xl border-dashed" />
              )}
            </div>

            {/* Camera controls overlay */}
            <div className="absolute top-3 right-3 flex items-center gap-2">
              <button
                type="button"
                onClick={toggleCameraFacing}
                className="h-9 w-9 rounded-full bg-black/60 text-white flex items-center justify-center backdrop-blur-md hover:bg-black/80 transition-colors"
                title="Switch Camera"
              >
                <SwitchCamera className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleRetake}
                className="h-9 w-9 rounded-full bg-black/60 text-white flex items-center justify-center backdrop-blur-md hover:bg-black/80 transition-colors"
                title="Close Camera"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Shutter Button */}
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={handleRetake}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSnapPhoto}
              className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm shadow-lg shadow-teal-600/30 transition-all hover:scale-105 active:scale-95"
            >
              <Camera className="h-5 w-5" />
              <span>Capture Photo</span>
            </button>
          </div>
        </div>
      )}

      {/* VIEW 3: Preview, Rotate & Confirm */}
      {viewState === 'preview' && (
        <div className="space-y-4">
          <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-800 min-h-[220px] max-h-[360px] flex items-center justify-center">
            {isPdf ? (
              <div className="p-8 text-center text-white space-y-3">
                <div className="h-16 w-16 rounded-2xl bg-rose-600/20 text-rose-400 flex items-center justify-center mx-auto border border-rose-500/30">
                  <FileText className="h-8 w-8" />
                </div>
                <div>
                  <p className="text-sm font-bold truncate max-w-xs">{capturedFile?.name}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    PDF Document • {((capturedFile?.size || 0) / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
              </div>
            ) : previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Captured document"
                style={{ transform: `rotate(${rotationDegrees}deg)` }}
                className="max-h-[340px] w-auto max-w-full object-contain transition-transform duration-200"
              />
            ) : null}

            {/* Quick Rotate Button for images */}
            {!isPdf && (
              <button
                type="button"
                onClick={handleRotateImage}
                className="absolute bottom-3 right-3 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/70 hover:bg-black/90 text-white text-xs font-semibold backdrop-blur-md transition-colors"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>Rotate 90°</span>
              </button>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleRetake}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retake / Choose Another</span>
            </button>

            <button
              type="button"
              onClick={handleConfirm}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs shadow-md shadow-teal-600/20 transition-all"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Confirm &amp; Analyze</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
