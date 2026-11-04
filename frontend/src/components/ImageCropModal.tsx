'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  Crop,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Check,
  X,
  Maximize2,
  Sliders,
  Sparkles,
} from 'lucide-react'

export interface ImageCropModalProps {
  imageFile: File
  onCropConfirmed: (croppedFile: File, croppedPreviewUrl: string) => void
  onCancel: () => void
}

type AspectPreset = 'free' | 'strip' | 'box' | 'bottle'

export function ImageCropModal({
  imageFile,
  onCropConfirmed,
  onCancel,
}: ImageCropModalProps) {
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null)
  const [rotation, setRotation] = useState<number>(0)
  const [zoom, setZoom] = useState<number>(1)
  const [preset, setPreset] = useState<AspectPreset>('strip')
  const [enhanceContrast, setEnhanceContrast] = useState<boolean>(true)

  // Crop box rectangle (relative 0.0 - 1.0 within image container)
  const [cropBox, setCropBox] = useState<{ x: number; y: number; width: number; height: number }>({
    x: 0.1,
    y: 0.25,
    width: 0.8,
    height: 0.5,
  })

  // Drag interaction state
  const [draggingMode, setDraggingMode] = useState<
    'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w' | null
  >(null)
  const dragStartRef = useRef<{ clientX: number; clientY: number; box: typeof cropBox } | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Load image file into HTMLImageElement
  useEffect(() => {
    const url = URL.createObjectURL(imageFile)
    const img = new Image()
    img.onload = () => {
      setSourceImage(img)
      // Adjust default preset box based on aspect
      const imgAspect = img.width / img.height
      if (imgAspect > 1.4) {
        // Wide image, default to strip
        setCropBox({ x: 0.08, y: 0.2, width: 0.84, height: 0.6 })
      } else {
        setCropBox({ x: 0.1, y: 0.25, width: 0.8, height: 0.4 })
      }
    }
    img.onerror = (err) => {
      console.warn('[ImageCropModal] Image failed to render in crop canvas, using original file directly:', err)
      onCropConfirmed(imageFile, url)
    }
    img.src = url

    return () => {
      URL.revokeObjectURL(url)
    }
  }, [imageFile, onCropConfirmed])

  // Handle Preset Changes
  const applyPreset = useCallback((p: AspectPreset) => {
    setPreset(p)
    if (p === 'strip') {
      // 3:1 ratio
      setCropBox({ x: 0.05, y: 0.3, width: 0.9, height: 0.35 })
    } else if (p === 'box') {
      // 1:1 square
      setCropBox({ x: 0.2, y: 0.2, width: 0.6, height: 0.6 })
    } else if (p === 'bottle') {
      // 4:3 portrait
      setCropBox({ x: 0.2, y: 0.15, width: 0.6, height: 0.7 })
    } else {
      // Free
      setCropBox({ x: 0.1, y: 0.15, width: 0.8, height: 0.7 })
    }
  }, [])

  // Rotate 90 deg clockwise
  function handleRotate() {
    setRotation((prev) => (prev + 90) % 360)
  }

  // Pointer / Touch Handlers for Dragging
  function handlePointerDown(
    e: React.PointerEvent<HTMLDivElement>,
    mode: 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w'
  ) {
    e.preventDefault()
    e.stopPropagation()
    setDraggingMode(mode)
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      box: { ...cropBox },
    }
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!draggingMode || !dragStartRef.current || !containerRef.current) return
    e.preventDefault()

    const rect = containerRef.current.getBoundingClientRect()
    const dx = (e.clientX - dragStartRef.current.clientX) / rect.width
    const dy = (e.clientY - dragStartRef.current.clientY) / rect.height
    const init = dragStartRef.current.box

    const next = { ...init }

    if (draggingMode === 'move') {
      next.x = Math.max(0, Math.min(1 - init.width, init.x + dx))
      next.y = Math.max(0, Math.min(1 - init.height, init.y + dy))
    } else {
      if (draggingMode.includes('e')) {
        next.width = Math.max(0.15, Math.min(1 - init.x, init.width + dx))
      }
      if (draggingMode.includes('s')) {
        next.height = Math.max(0.12, Math.min(1 - init.y, init.height + dy))
      }
      if (draggingMode.includes('w')) {
        const newWidth = Math.max(0.15, init.width - dx)
        const newX = init.x + (init.width - newWidth)
        if (newX >= 0) {
          next.x = newX
          next.width = newWidth
        }
      }
      if (draggingMode.includes('n')) {
        const newHeight = Math.max(0.12, init.height - dy)
        const newY = init.y + (init.height - newHeight)
        if (newY >= 0) {
          next.y = newY
          next.height = newHeight
        }
      }
    }

    setCropBox(next)
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    setDraggingMode(null)
    dragStartRef.current = null
    try {
      ;(e.target as HTMLElement).releasePointerCapture(e.pointerId)
    } catch {
      // ignore
    }
  }

  // Generate Cropped Image on Canvas
  function handleConfirmCrop() {
    if (!sourceImage) return

    // Create rendering canvas
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return

    const isRotated90or270 = rotation === 90 || rotation === 270

    // Virtual rotated dimensions
    const vWidth = isRotated90or270 ? sourceImage.naturalHeight : sourceImage.naturalWidth
    const vHeight = isRotated90or270 ? sourceImage.naturalWidth : sourceImage.naturalHeight

    // Pixel coordinates of crop box in rotated space
    const cropX = Math.round(cropBox.x * vWidth)
    const cropY = Math.round(cropBox.y * vHeight)
    const cropW = Math.round(cropBox.width * vWidth)
    const cropH = Math.round(cropBox.height * vHeight)

    // Set canvas to cropped dimensions (max 1600px width/height for optimal OCR performance)
    const maxDim = 1600
    const scale = Math.min(1, maxDim / Math.max(cropW, cropH))
    const outWidth = Math.round(cropW * scale)
    const outHeight = Math.round(cropH * scale)

    canvas.width = Math.max(64, outWidth)
    canvas.height = Math.max(64, outHeight)

    // Render rotated and cropped image
    ctx.save()
    ctx.scale(scale, scale)
    ctx.translate(-cropX, -cropY)

    if (rotation === 90) {
      ctx.translate(vWidth, 0)
      ctx.rotate((90 * Math.PI) / 180)
    } else if (rotation === 180) {
      ctx.translate(vWidth, vHeight)
      ctx.rotate((180 * Math.PI) / 180)
    } else if (rotation === 270) {
      ctx.translate(0, vHeight)
      ctx.rotate((270 * Math.PI) / 180)
    }

    ctx.drawImage(sourceImage, 0, 0)
    ctx.restore()

    // Optional OCR Contrast Enhancement (Sharpens embossed foil and print on blister packs)
    if (enhanceContrast) {
      try {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const d = imgData.data
        const factor = (259 * (35 + 255)) / (255 * (259 - 35)) // mild contrast boost

        for (let i = 0; i < d.length; i += 4) {
          d[i] = factor * (d[i] - 128) + 128
          d[i + 1] = factor * (d[i + 1] - 128) + 128
          d[i + 2] = factor * (d[i + 2] - 128) + 128
        }
        ctx.putImageData(imgData, 0, 0)
      } catch (err) {
        console.warn('Contrast enhancement skipped:', err)
      }
    }

    // Export to File and URL
    canvas.toBlob(
      (blob) => {
        if (!blob) return
        const croppedFile = new File([blob], `cropped_${imageFile.name}`, { type: 'image/jpeg' })
        const previewUrl = URL.createObjectURL(blob)
        onCropConfirmed(croppedFile, previewUrl)
      },
      'image/jpeg',
      0.95
    )
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex flex-col justify-between p-3 sm:p-5 select-none animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex items-center justify-between text-white max-w-3xl mx-auto w-full pt-1 pb-2">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center">
            <Crop className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
              Focus &amp; Crop Medicine Label
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-teal-500/30 text-teal-300">
                Step 2 of 3
              </span>
            </h3>
            <p className="text-[11px] text-white/60">
              Drag handles to frame the medicine name, strength &amp; composition
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          title="Cancel"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Main Interactive Crop Workspace */}
      <div className="flex-1 flex items-center justify-center p-2 min-h-0 relative">
        <div
          ref={containerRef}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="relative max-w-2xl max-h-[60vh] sm:max-h-[65vh] w-full h-full flex items-center justify-center overflow-hidden rounded-2xl bg-black/50 border border-white/10 touch-none shadow-2xl"
        >
          {sourceImage ? (
            <div
              className="relative transition-transform duration-150 inline-block"
              style={{
                transform: `rotate(${rotation}deg) scale(${zoom})`,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sourceImage.src}
                alt="Source preview"
                className="max-h-[58vh] sm:max-h-[63vh] max-w-full object-contain pointer-events-none block"
              />

              {/* Viewfinder Bounding Box Overlay */}
              <div
                className="absolute border-2 border-teal-400 bg-teal-400/10 shadow-[0_0_0_9999px_rgba(0,0,0,0.65)] cursor-move touch-none"
                style={{
                  left: `${cropBox.x * 100}%`,
                  top: `${cropBox.y * 100}%`,
                  width: `${cropBox.width * 100}%`,
                  height: `${cropBox.height * 100}%`,
                }}
                onPointerDown={(e) => handlePointerDown(e, 'move')}
              >
                {/* Rule of Thirds Grid Lines */}
                <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 border border-teal-300/30 divide-x divide-y divide-teal-300/20" />

                {/* Corner Resizing Handles */}
                <div
                  onPointerDown={(e) => handlePointerDown(e, 'nw')}
                  className="absolute -top-2.5 -left-2.5 h-5 w-5 bg-teal-400 border-2 border-white rounded-full cursor-nwse-resize shadow-md touch-none"
                />
                <div
                  onPointerDown={(e) => handlePointerDown(e, 'ne')}
                  className="absolute -top-2.5 -right-2.5 h-5 w-5 bg-teal-400 border-2 border-white rounded-full cursor-nesw-resize shadow-md touch-none"
                />
                <div
                  onPointerDown={(e) => handlePointerDown(e, 'sw')}
                  className="absolute -bottom-2.5 -left-2.5 h-5 w-5 bg-teal-400 border-2 border-white rounded-full cursor-nesw-resize shadow-md touch-none"
                />
                <div
                  onPointerDown={(e) => handlePointerDown(e, 'se')}
                  className="absolute -bottom-2.5 -right-2.5 h-5 w-5 bg-teal-400 border-2 border-white rounded-full cursor-nwse-resize shadow-md touch-none"
                />

                {/* Center Badge with Hint */}
                <div className="absolute inset-x-0 bottom-1 flex justify-center pointer-events-none">
                  <span className="text-[10px] font-semibold bg-black/70 text-teal-300 px-2 py-0.5 rounded-full border border-teal-500/30 shadow">
                    Crop Area
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-white/60 text-xs flex items-center gap-2">
              <span>Loading image...</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls Bar */}
      <div className="max-w-3xl mx-auto w-full space-y-3 pt-2 pb-1">
        {/* Preset & Adjustment Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-white/10 dark:bg-white/5 backdrop-blur-md rounded-2xl border border-white/10 text-white text-xs">
          {/* Preset Buttons */}
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-white/60 uppercase tracking-wider font-semibold mr-1">
              Shape:
            </span>
            <button
              type="button"
              onClick={() => applyPreset('strip')}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all active:scale-[0.98] ${
                preset === 'strip'
                  ? 'bg-[#237C70] text-white shadow-sm'
                  : 'bg-white/10 text-white/80 hover:bg-white/20'
              }`}
            >
              Foil Strip (Wide)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('box')}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all active:scale-[0.98] ${
                preset === 'box'
                  ? 'bg-[#237C70] text-white shadow-sm'
                  : 'bg-white/10 text-white/80 hover:bg-white/20'
              }`}
            >
              Box / Carton (1:1)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('free')}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all active:scale-[0.98] ${
                preset === 'free'
                  ? 'bg-[#237C70] text-white shadow-sm'
                  : 'bg-white/10 text-white/80 hover:bg-white/20'
              }`}
            >
              Free
            </button>
          </div>

          {/* Rotation & Contrast Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRotate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors active:scale-[0.98]"
              title="Rotate 90 degrees clockwise"
            >
              <RotateCw className="h-3.5 w-3.5 text-teal-300" />
              <span>Rotate 90°</span>
            </button>

            <button
              type="button"
              onClick={() => setEnhanceContrast((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors active:scale-[0.98] ${
                enhanceContrast
                  ? 'bg-[#237C70]/40 text-[#DDF2E8] border border-[#237C70]/60'
                  : 'bg-white/10 text-white/60'
              }`}
              title="Enhance contrast for shiny foil medicine strips"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#DDF2E8]" />
              <span>Contrast Boost</span>
            </button>
          </div>
        </div>

        {/* Action Buttons: Cancel vs Confirm */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 sm:flex-none px-5 py-2.5 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 text-white font-semibold text-xs transition-colors active:scale-[0.98]"
          >
            Retake / Change Photo
          </button>

          <button
            type="button"
            onClick={handleConfirmCrop}
            className="flex-1 sm:flex-none px-6 py-2.5 rounded-full bg-[#237C70] hover:bg-[#123F3A] text-white font-bold text-xs shadow-card active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            <Check className="h-4 w-4" />
            <span>Confirm Crop &amp; Identify Medicine</span>
          </button>
        </div>
      </div>
    </div>
  )
}
