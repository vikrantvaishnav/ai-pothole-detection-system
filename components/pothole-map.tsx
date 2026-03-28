'use client'

import { useEffect, useRef, useState } from 'react'
import type { PotholeRecord } from '@/lib/potholes'

interface LeafletMapWindow extends Window {
  L?: {
    map: (
      element: HTMLElement,
      options?: Record<string, unknown>,
    ) => any
    tileLayer: (url: string, options: Record<string, unknown>) => any
    divIcon: (options: Record<string, unknown>) => any
    marker: (coords: [number, number], options?: Record<string, unknown>) => any
    circleMarker: (
      coords: [number, number],
      options?: Record<string, unknown>,
    ) => any
    latLngBounds: (coords: Array<[number, number]>) => any
    heatLayer?: (
      points: Array<[number, number, number]>,
      options?: Record<string, unknown>,
    ) => any
  }
}

interface PotholeMapProps {
  potholes: PotholeRecord[]
  onPotholeSelect?: (pothole: PotholeRecord) => void
  selectedPotholeId?: string | null
  className?: string
  mapMode?: 'markers' | 'heat'
}

const HYDERABAD_CENTER: [number, number] = [17.385, 78.4867]

let leafletAssetPromise: Promise<void> | null = null

function ensureStylesheet(id: string, href: string) {
  if (document.getElementById(id)) {
    return
  }

  const link = document.createElement('link')
  link.id = id
  link.rel = 'stylesheet'
  link.href = href
  document.head.appendChild(link)
}

function ensureScript(id: string, src: string) {
  const existingScript = document.getElementById(id)
  if (existingScript) {
    if (existingScript.getAttribute('data-loaded') === 'true') {
      return Promise.resolve()
    }

    return new Promise<void>((resolve, reject) => {
      existingScript.addEventListener('load', () => resolve(), {
        once: true,
      })
      existingScript.addEventListener(
        'error',
        () => reject(new Error(`Failed to load script: ${src}`)),
        { once: true },
      )
    })
  }

  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.id = id
    script.src = src
    script.async = true
    script.onload = () => {
      script.setAttribute('data-loaded', 'true')
      resolve()
    }
    script.onerror = () =>
      reject(new Error(`Failed to load script: ${src}`))
    document.body.appendChild(script)
  })
}

function loadLeafletAssets() {
  if (!leafletAssetPromise) {
    leafletAssetPromise = (async () => {
      ensureStylesheet(
        'leaflet-stylesheet',
        'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
      )
      await ensureScript(
        'leaflet-script',
        'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
      )
      await ensureScript(
        'leaflet-heat-script',
        'https://unpkg.com/leaflet.heat@0.2.0/dist/leaflet-heat.js',
      )
    })()
  }

  return leafletAssetPromise
}

function isResolved(status: PotholeRecord['status']) {
  return status === 'resolved'
}

function getSeverityColor(pothole: PotholeRecord) {
  if (isResolved(pothole.status)) {
    return '#16a34a'
  }

  switch (pothole.severity) {
    case 'critical':
      return '#dc2626'
    case 'high':
      return '#ea580c'
    case 'medium':
      return '#d97706'
    default:
      return '#2563eb'
  }
}

function getHeatWeight(pothole: PotholeRecord) {
  if (isResolved(pothole.status)) {
    return 0.15
  }

  switch (pothole.severity) {
    case 'critical':
      return 1
    case 'high':
      return 0.75
    case 'medium':
      return 0.45
    default:
      return 0.25
  }
}

function buildPopupContent(pothole: PotholeRecord) {
  const trackingId = pothole.ticket_id || pothole.complaint_id || pothole.id

  return `
    <div style="min-width: 180px; font-family: Segoe UI, system-ui, sans-serif;">
      <div style="font-size: 11px; color: #64748b; margin-bottom: 6px;">${trackingId}</div>
      <div style="font-weight: 700; color: #0f172a; margin-bottom: 4px;">${pothole.title}</div>
      <div style="font-size: 12px; color: #475569; margin-bottom: 8px;">${pothole.description}</div>
      <div style="display: flex; gap: 6px; flex-wrap: wrap;">
        <span style="background: #eff6ff; color: #1d4ed8; border-radius: 999px; padding: 2px 8px; font-size: 11px;">${pothole.status_label}</span>
        <span style="background: #fff7ed; color: ${getSeverityColor(
          pothole,
        )}; border-radius: 999px; padding: 2px 8px; font-size: 11px;">${pothole.severity_label}</span>
      </div>
    </div>
  `
}

export function PotholeMap({
  potholes,
  onPotholeSelect,
  selectedPotholeId,
  className = '',
  mapMode = 'markers',
}: PotholeMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null)
  const [mapLoaded, setMapLoaded] = useState(false)

  useEffect(() => {
    let isCancelled = false

    void loadLeafletAssets()
      .then(() => {
        if (!isCancelled) {
          setMapLoaded(true)
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setMapLoaded(false)
        }
      })

    return () => {
      isCancelled = true
    }
  }, [])

  useEffect(() => {
    if (!mapLoaded || !mapContainer.current) {
      return
    }

    const leafletWindow = window as LeafletMapWindow
    const L = leafletWindow.L

    if (!L) {
      return
    }

    const validPotholes = potholes.filter(
      (pothole) =>
        Number.isFinite(pothole.latitude) && Number.isFinite(pothole.longitude),
    )

    const selectedPothole =
      validPotholes.find((pothole) => pothole.id === selectedPotholeId) || null

    const initialCenter = selectedPothole
      ? [selectedPothole.latitude, selectedPothole.longitude]
      : validPotholes[0]
        ? [validPotholes[0].latitude, validPotholes[0].longitude]
        : HYDERABAD_CENTER

    const map = L.map(mapContainer.current, {
      zoomControl: true,
      scrollWheelZoom: true,
    }).setView(initialCenter, validPotholes.length > 0 ? 12 : 11)

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)

    const markerRegistry = new Map<string, any>()

    if (mapMode === 'heat' && L.heatLayer) {
      const heatPoints = validPotholes.map((pothole) => [
        pothole.latitude,
        pothole.longitude,
        getHeatWeight(pothole),
      ]) as Array<[number, number, number]>

      if (heatPoints.length > 0) {
        L.heatLayer(heatPoints, {
          radius: 34,
          blur: 24,
          maxZoom: 14,
          max: 1,
          gradient: {
            0.2: '#2563eb',
            0.45: '#d97706',
            0.75: '#ea580c',
            1: '#dc2626',
          },
        }).addTo(map)
      }

      if (selectedPothole) {
        const focusMarker = L.circleMarker(
          [selectedPothole.latitude, selectedPothole.longitude],
          {
            radius: 14,
            fillColor: '#ffffff',
            color: getSeverityColor(selectedPothole),
            weight: 4,
            opacity: 1,
            fillOpacity: 0.35,
          },
        ).addTo(map)

        focusMarker.bindPopup(buildPopupContent(selectedPothole))
        focusMarker.openPopup()
        markerRegistry.set(selectedPothole.id, focusMarker)
      }
    } else {
      validPotholes.forEach((pothole) => {
        const color = getSeverityColor(pothole)
        const isSelected = pothole.id === selectedPotholeId

        const marker = L.marker([pothole.latitude, pothole.longitude], {
          icon: L.divIcon({
            className: '',
            html: `
              <div style="
                width: ${isSelected ? 18 : 14}px;
                height: ${isSelected ? 18 : 14}px;
                border-radius: 50% 50% 50% 0;
                transform: rotate(-45deg);
                background: ${color};
                border: 2px solid #ffffff;
                box-shadow: 0 6px 16px rgba(15, 23, 42, 0.24);
              "></div>
            `,
            iconSize: [isSelected ? 18 : 14, isSelected ? 18 : 14],
            iconAnchor: [isSelected ? 9 : 7, isSelected ? 18 : 14],
          }),
          keyboard: false,
        }).addTo(map)

        marker.bindPopup(buildPopupContent(pothole))
        marker.on('click', () => {
          onPotholeSelect?.(pothole)
        })

        if (isSelected) {
          marker.openPopup()
        }

        markerRegistry.set(pothole.id, marker)
      })
    }

    if (validPotholes.length > 1) {
      const bounds = L.latLngBounds(
        validPotholes.map((pothole) => [pothole.latitude, pothole.longitude]),
      )
      map.fitBounds(bounds, { padding: [36, 36] })

      if (selectedPothole) {
        map.setView([selectedPothole.latitude, selectedPothole.longitude], 14)
      }
    } else if (selectedPothole) {
      map.setView([selectedPothole.latitude, selectedPothole.longitude], 14)
    }

    const selectedMarker = selectedPothole
      ? markerRegistry.get(selectedPothole.id)
      : null

    if (selectedMarker?.openPopup) {
      selectedMarker.openPopup()
    }

    return () => {
      map.remove()
    }
  }, [mapLoaded, mapMode, onPotholeSelect, potholes, selectedPotholeId])

  return (
    <div
      ref={mapContainer}
      className={`min-h-[24rem] rounded-[1.25rem] border border-border bg-white ${className}`}
      style={{ zIndex: 1 }}
    />
  )
}
