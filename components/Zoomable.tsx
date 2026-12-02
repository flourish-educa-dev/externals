'use client'

import { ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '../utils/fe'

export interface typeZoomableProps {
  children: ReactNode
  contentWidth?: number
  contentHeight?: number
  minZoom?: number
  maxZoom?: number
  initialZoom?: number | 'fit'
  resetKey?: string | number
  className?: string
}

export default function Zoomable({
  children,
  contentWidth,
  contentHeight,
  minZoom = 0.25,
  maxZoom = 3,
  initialZoom = 'fit',
  resetKey,
  className,
}: typeZoomableProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const pinchRef = useRef<{ dist: number; zoom: number } | null>(null)

  const [size, setSize] = useState({ width: contentWidth || 0, height: contentHeight || 0 })
  const [zoom, setZoom] = useState(typeof initialZoom === 'number' ? initialZoom : 1)
  const zoomRef = useRef(zoom)
  zoomRef.current = zoom

  const width = contentWidth ?? size.width
  const height = contentHeight ?? size.height

  const clamp = useCallback(
    (v: number) => Math.min(maxZoom, Math.max(minZoom, Number(v.toFixed(3)))),
    [minZoom, maxZoom]
  )

  const applyZoom = useCallback(
    (nextRaw: number, focalX?: number, focalY?: number) => {
      const vp = viewportRef.current
      const prev = zoomRef.current
      const next = clamp(nextRaw)
      if (next === prev) return

      zoomRef.current = next
      setZoom(next)

      if (vp) {
        const fx = focalX ?? vp.clientWidth / 2
        const fy = focalY ?? vp.clientHeight / 2
        const cx = (vp.scrollLeft + fx) / prev
        const cy = (vp.scrollTop + fy) / prev
        requestAnimationFrame(() => {
          vp.scrollLeft = Math.max(0, cx * next - fx)
          vp.scrollTop = Math.max(0, cy * next - fy)
        })
      }
    },
    [clamp]
  )

  useEffect(() => {
    if (contentWidth !== undefined && contentHeight !== undefined) return
    const el = contentRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const measure = () => setSize({ width: el.scrollWidth, height: el.scrollHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [contentWidth, contentHeight, resetKey])

  useEffect(() => {
    const vp = viewportRef.current
    const targetW = contentWidth ?? contentRef.current?.scrollWidth ?? size.width
    const next =
      initialZoom === 'fit' && vp && targetW
        ? clamp(Math.min(1, Math.max(100, vp.clientWidth - 32) / targetW))
        : clamp(typeof initialZoom === 'number' ? initialZoom : 1)

    zoomRef.current = next
    setZoom(next)
    vp?.scrollTo({ left: 0, top: 0 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, contentWidth, initialZoom])

  useEffect(() => {
    const vp = viewportRef.current
    if (!vp) return

    const touchInfo = (t: TouchList) => {
      const rect = vp.getBoundingClientRect()
      return {
        dist: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY),
        midX: (t[0].clientX + t[1].clientX) / 2 - rect.left,
        midY: (t[0].clientY + t[1].clientY) / 2 - rect.top,
      }
    }

    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const rect = vp.getBoundingClientRect()
      applyZoom(zoomRef.current * Math.exp(-e.deltaY * 0.004), e.clientX - rect.left, e.clientY - rect.top)
    }

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        pinchRef.current = { dist: touchInfo(e.touches).dist, zoom: zoomRef.current }
      }
    }

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchRef.current?.dist) {
        e.preventDefault()
        const { dist, midX, midY } = touchInfo(e.touches)
        applyZoom(pinchRef.current.zoom * (dist / pinchRef.current.dist), midX, midY)
      }
    }

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) pinchRef.current = null
    }

    vp.addEventListener('wheel', onWheel, { passive: false })
    vp.addEventListener('touchstart', onTouchStart, { passive: true })
    vp.addEventListener('touchmove', onTouchMove, { passive: false })
    vp.addEventListener('touchend', onTouchEnd)
    vp.addEventListener('touchcancel', onTouchEnd)

    return () => {
      vp.removeEventListener('wheel', onWheel)
      vp.removeEventListener('touchstart', onTouchStart)
      vp.removeEventListener('touchmove', onTouchMove)
      vp.removeEventListener('touchend', onTouchEnd)
      vp.removeEventListener('touchcancel', onTouchEnd)
    }
  }, [applyZoom])

  return (
    <div ref={viewportRef} className={cn('w-full h-full overflow-auto', className)}>
      <div
        className="mx-auto"
        style={{
          width: width > 0 ? `${width * zoom}px` : 'max-content',
          height: height > 0 ? `${height * zoom}px` : undefined,
        }}
      >
        <div
          ref={contentRef}
          style={{
            width: contentWidth ? `${contentWidth}px` : 'max-content',
            height: contentHeight ? `${contentHeight}px` : undefined,
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
