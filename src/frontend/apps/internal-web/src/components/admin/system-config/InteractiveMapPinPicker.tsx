'use client';

import React, { useEffect, useRef, useState } from 'react';

interface InteractiveMapPinPickerProps {
  latitude: number | null | undefined;
  longitude: number | null | undefined;
  onChange: (lat: number, lng: number) => void;
}

interface LeafletMarker {
  setLatLng: (coords: [number, number]) => void;
  getLatLng: () => { lat: number; lng: number };
  on: (event: string, cb: () => void) => void;
  addTo: (map: LeafletMap) => LeafletMarker;
}

interface LeafletMap {
  setView: (coords: [number, number], zoom: number) => LeafletMap;
  on: (event: string, cb: (e: { latlng: { lat: number; lng: number } }) => void) => void;
  remove: () => void;
  removeLayer: (layer: LeafletMarker) => void;
  getZoom: () => number;
}

interface LeafletLib {
  map: (el: HTMLElement, opts?: Record<string, unknown>) => LeafletMap;
  tileLayer: (url: string, opts?: Record<string, unknown>) => { addTo: (map: LeafletMap) => void };
  divIcon: (opts: Record<string, unknown>) => unknown;
  marker: (coords: [number, number], opts?: Record<string, unknown>) => LeafletMarker;
}

declare global {
  interface Window {
    L?: LeafletLib;
  }
}

const DEFAULT_CENTER: [number, number] = [10.841128, 106.809883];

function loadLeaflet(): Promise<LeafletLib> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.L) return Promise.resolve(window.L);

  if (!document.getElementById('leaflet-css-cdn')) {
    const link = document.createElement('link');
    link.id = 'leaflet-css-cdn';
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);
  }

  return new Promise((resolve, reject) => {
    const existing = document.getElementById('leaflet-js-cdn') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => {
        if (window.L) resolve(window.L);
        else reject(new Error('Leaflet failed to initialize'));
      });
      existing.addEventListener('error', reject);
      return;
    }
    const script = document.createElement('script');
    script.id = 'leaflet-js-cdn';
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.onload = () => {
      if (window.L) resolve(window.L);
      else reject(new Error('Leaflet failed to initialize'));
    };
    script.onerror = () => reject(new Error('Không thể tải bản đồ tương tác.'));
    document.body.appendChild(script);
  });
}

export default function InteractiveMapPinPicker({
  latitude,
  longitude,
  onChange,
}: InteractiveMapPinPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<LeafletMarker | null>(null);
  const onChangeRef = useRef(onChange);
  const [loadError, setLoadError] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    let cancelled = false;
    const hasCoords =
      typeof latitude === 'number' &&
      Number.isFinite(latitude) &&
      typeof longitude === 'number' &&
      Number.isFinite(longitude);
    const initialCenter: [number, number] = hasCoords
      ? [latitude as number, longitude as number]
      : DEFAULT_CENTER;

    loadLeaflet()
      .then((L) => {
        if (cancelled || !containerRef.current || mapRef.current) return;

        const map = L.map(containerRef.current, {
          center: initialCenter,
          zoom: hasCoords ? 16 : 13,
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap',
          maxZoom: 19,
        }).addTo(map);

        const pinIcon = L.divIcon({
          className: 'autocare-map-pin',
          html: `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;">
            <svg width="32" height="38" viewBox="0 0 24 28" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 0C5.373 0 0 5.373 0 12c0 8.5 12 16 12 16s12-7.5 12-16C24 5.373 18.627 0 12 0z" fill="#e11d48"/>
              <circle cx="12" cy="11.5" r="4.5" fill="#ffffff"/>
            </svg>
          </div>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });

        const placeMarker = (lat: number, lng: number) => {
          const roundedLat = Number(lat.toFixed(6));
          const roundedLng = Number(lng.toFixed(6));
          if (!markerRef.current) {
            const marker = L.marker([roundedLat, roundedLng], {
              icon: pinIcon,
              draggable: true,
            }).addTo(map);
            marker.on('dragend', () => {
              const pos = marker.getLatLng();
              onChangeRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
            });
            markerRef.current = marker;
          } else {
            markerRef.current.setLatLng([roundedLat, roundedLng]);
          }
          onChangeRef.current(roundedLat, roundedLng);
        };

        const initialMarker = L.marker(initialCenter, {
          icon: pinIcon,
          draggable: true,
        }).addTo(map);
        initialMarker.on('dragend', () => {
          const pos = initialMarker.getLatLng();
          onChangeRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
        });
        markerRef.current = initialMarker;

        map.on('click', (e) => {
          placeMarker(e.latlng.lat, e.latlng.lng);
        });

        mapRef.current = map;
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const L = window.L;
    if (!ready || !map || !L) return;

    const hasCoords =
      typeof latitude === 'number' &&
      Number.isFinite(latitude) &&
      typeof longitude === 'number' &&
      Number.isFinite(longitude);

    if (!hasCoords) {
      if (markerRef.current) {
        map.removeLayer(markerRef.current);
        markerRef.current = null;
      }
      return;
    }

    const target: [number, number] = [latitude as number, longitude as number];
    if (markerRef.current) {
      const current = markerRef.current.getLatLng();
      if (
        Math.abs(current.lat - target[0]) > 0.000001 ||
        Math.abs(current.lng - target[1]) > 0.000001
      ) {
        markerRef.current.setLatLng(target);
        map.setView(target, Math.max(map.getZoom(), 16));
      }
    } else {
      const pinIcon = L.divIcon({
        className: 'autocare-map-pin',
        html: `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;">
          <svg width="32" height="38" viewBox="0 0 24 28" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 0C5.373 0 0 5.373 0 12c0 8.5 12 16 12 16s12-7.5 12-16C24 5.373 18.627 0 12 0z" fill="#e11d48"/>
            <circle cx="12" cy="11.5" r="4.5" fill="#ffffff"/>
          </svg>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      const marker = L.marker(target, { icon: pinIcon, draggable: true }).addTo(map);
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onChangeRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      });
      markerRef.current = marker;
      map.setView(target, 16);
    }
  }, [latitude, longitude, ready]);

  if (loadError) {
    return (
      <div className="w-full h-56 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-xs text-slate-500 p-4 text-center">
        Không thể tải bản đồ tương tác. Vui lòng kiểm tra kết nối mạng.
      </div>
    );
  }

  return (
    <div className="relative w-full h-64 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
      <div ref={containerRef} className="w-full h-full z-0 cursor-crosshair" />
      <div className="pointer-events-none absolute top-2.5 right-2.5 z-[400] px-2.5 py-1 rounded-lg bg-white/90 backdrop-blur-xs border border-slate-200 text-[11px] font-semibold text-slate-700 shadow-xs">
        Nhấp trực tiếp lên bản đồ hoặc kéo ghim để chọn vị trí
      </div>
    </div>
  );
}
