import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapLayerStyle, Spot, Trip } from '../types';
import { SPOT_CATEGORIES } from '../data/prefectures';

interface TravelMapProps {
  spots: Spot[];
  trips: Trip[];
  selectedTripId: string | null; // null = all, 'unassigned' = no trip, or trip.id
  selectedSpotId: string | null;
  addPinMode: boolean;
  layerStyle: MapLayerStyle;
  flyToTarget: { lat: number; lng: number; zoom?: number; ts: number } | null;
  onMapClickForNewSpot: (lat: number, lng: number) => void;
  onSelectSpot: (spot: Spot) => void;
}

const IS_FILE_PROTOCOL =
  typeof window !== 'undefined' && window.location.protocol === 'file:';

const STANDARD_WORLD_TILE = IS_FILE_PROTOCOL
  ? {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri',
      maxZoom: 19,
    }
  : {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    };

const TILE_LAYERS: Record<MapLayerStyle, { url: string; attribution: string; maxZoom: number }> = {
  osm: STANDARD_WORLD_TILE,
  gsi: {
    url: 'https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png',
    attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html">国土地理院（淡色地図）</a>',
    maxZoom: 18,
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
    maxZoom: 19,
  },
  dark: STANDARD_WORLD_TILE,
};

export const TravelMap: React.FC<TravelMapProps> = ({
  spots,
  trips,
  selectedTripId,
  selectedSpotId,
  addPinMode,
  layerStyle,
  flyToTarget,
  onMapClickForNewSpot,
  onSelectSpot,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routesLayerRef = useRef<L.LayerGroup | null>(null);
  const addPinModeRef = useRef(addPinMode);
  const onMapClickRef = useRef(onMapClickForNewSpot);
  const prevTripFitRef = useRef<string | null>(null);

  addPinModeRef.current = addPinMode;
  onMapClickRef.current = onMapClickForNewSpot;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const containerEl = containerRef.current;
    const map = L.map(containerEl, {
      center: [36.2048, 138.2529], // Center of Japan
      zoom: 5,
      zoomControl: false,
      worldCopyJump: true,
      zoomSnap: 0,
      zoomDelta: 0.65,
      // Disable Leaflet's buffered 2-stage animated scrollWheelZoom in favor of
      // direct 60fps frame-synced trackpad/wheel zooming below
      scrollWheelZoom: false,
    });

    // Direct single-stage 60/120fps trackpad & mouse wheel zoom handler
    const internalMap = map as unknown as {
      _stop: () => void;
      _limitZoom: (z: number) => number;
      _moveStart: (zoomChanged: boolean, noMoveStart?: boolean) => void;
      _move: (center: L.LatLng, zoom: number, data?: { pinch?: boolean; round?: boolean }) => void;
      _moveEnd: (zoomChanged: boolean) => void;
    };

    let wheelZooming = false;
    let targetZoom = map.getZoom();
    let targetCenter = map.getCenter();
    let anchorPoint: L.Point | null = null;
    let anchorLatLng: L.LatLng | null = null;
    let rafId: number | null = null;
    let wheelEndTimer: number | null = null;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.deltaY === 0) return;

      const cursorPt = map.mouseEventToContainerPoint(e as unknown as MouseEvent);

      if (!wheelZooming) {
        internalMap._stop();
        wheelZooming = true;
        targetZoom = map.getZoom();
        targetCenter = map.getCenter();
        anchorPoint = cursorPt;
        anchorLatLng = map.containerPointToLatLng(cursorPt);
        internalMap._moveStart(true, false);
      } else if (!anchorPoint || cursorPt.distanceTo(anchorPoint) > 6) {
        // Re-anchor smoothly if user moved the pointer while scrolling
        anchorPoint = cursorPt;
        anchorLatLng = map.containerPointToLatLng(cursorPt);
      }

      // Responsive, proportional zoom step (pinch vs line-wheel vs pixel-trackpad)
      let dz = 0;
      if (e.ctrlKey) {
        // MacBook two-finger pinch gesture
        dz = -e.deltaY * 0.022;
      } else if (e.deltaMode === 1) {
        // Line-based external mouse wheel
        dz = -e.deltaY * 0.28;
      } else if (e.deltaMode === 2) {
        dz = -e.deltaY * 0.8;
      } else {
        // Pixel-based MacBook trackpad two-finger scroll
        dz = -e.deltaY * 0.0068;
      }

      const nextZoom = internalMap._limitZoom(targetZoom + dz);
      if (nextZoom !== targetZoom && anchorPoint && anchorLatLng) {
        const halfSize = map.getSize().divideBy(2);
        const offset = anchorPoint.subtract(halfSize);
        targetCenter = map.unproject(
          map.project(anchorLatLng, nextZoom).subtract(offset),
          nextZoom
        );
        targetZoom = nextZoom;

        if (rafId === null) {
          rafId = window.requestAnimationFrame(() => {
            rafId = null;
            if (wheelZooming) {
              internalMap._move(targetCenter, targetZoom, { pinch: true, round: false });
            }
          });
        }
      }

      if (wheelEndTimer !== null) {
        window.clearTimeout(wheelEndTimer);
      }
      wheelEndTimer = window.setTimeout(() => {
        wheelEndTimer = null;
        if (!wheelZooming) return;
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        wheelZooming = false;
        anchorPoint = null;
        anchorLatLng = null;
        // Finalize tile resolution at the exact current center & zoom (no 2nd-stage jump!)
        internalMap._move(targetCenter, targetZoom);
        internalMap._moveEnd(true);
      }, 140);
    };

    containerEl.addEventListener('wheel', handleWheel, { passive: false });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const tileCfg = TILE_LAYERS[layerStyle] || TILE_LAYERS.osm;
    const tl = L.tileLayer(tileCfg.url, {
      attribution: tileCfg.attribution,
      maxZoom: tileCfg.maxZoom,
    }).addTo(map);

    tileLayerRef.current = tl;
    routesLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (addPinModeRef.current) {
        onMapClickRef.current(e.latlng.lat, e.latlng.lng);
      }
    });

    mapRef.current = map;

    // Ensure Leaflet recalculates dimensions whenever container resizes (e.g. sidebar collapse/expand)
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize({ pan: false });
          })
        : null;
    resizeObserver?.observe(containerEl);

    setTimeout(() => {
      map.invalidateSize({ pan: false });
    }, 100);

    return () => {
      resizeObserver?.disconnect();
      containerEl.removeEventListener('wheel', handleWheel);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (wheelEndTimer !== null) window.clearTimeout(wheelEndTimer);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update map cursor on addPinMode change
  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.style.cursor = addPinMode ? 'crosshair' : '';
  }, [addPinMode]);

  // Switch tile layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const tileCfg = TILE_LAYERS[layerStyle] || TILE_LAYERS.osm;
    tileLayerRef.current = L.tileLayer(tileCfg.url, {
      attribution: tileCfg.attribution,
      maxZoom: tileCfg.maxZoom,
    }).addTo(map);
  }, [layerStyle]);

  // Fly to external target
  useEffect(() => {
    if (!flyToTarget || !mapRef.current) return;
    mapRef.current.flyTo([flyToTarget.lat, flyToTarget.lng], flyToTarget.zoom ?? 13, {
      duration: 0.9,
    });
  }, [flyToTarget]);

  // Render trip polylines and spot markers
  useEffect(() => {
    const map = mapRef.current;
    const markersGroup = markersLayerRef.current;
    const routesGroup = routesLayerRef.current;
    if (!map || !markersGroup || !routesGroup) return;

    markersGroup.clearLayers();
    routesGroup.clearLayers();

    const tripMap = new Map<string, Trip>(trips.map((t) => [t.id, t]));

    // Filter visible spots
    const visibleSpots = spots.filter((s) => {
      if (!selectedTripId) return true;
      if (selectedTripId === 'unassigned') return !s.tripId;
      return s.tripId === selectedTripId;
    });

    // Group spots by tripId for route polyline & numbering
    const spotsByTrip = new Map<string, Spot[]>();
    for (const s of visibleSpots) {
      if (s.tripId && tripMap.has(s.tripId)) {
        const list = spotsByTrip.get(s.tripId) || [];
        list.push(s);
        spotsByTrip.set(s.tripId, list);
      }
    }

    // Sort spots inside each trip and draw route polylines
    const spotSequenceNumber = new Map<string, number>();
    spotsByTrip.forEach((tripSpots, tId) => {
      const trip = tripMap.get(tId)!;
      tripSpots.sort((a, b) => {
        const oa = a.orderInTrip ?? 999999;
        const ob = b.orderInTrip ?? 999999;
        if (oa !== ob) return oa - ob;
        const da = a.visitedDate || '';
        const db = b.visitedDate || '';
        if (da !== db) return da.localeCompare(db);
        return a.createdAt - b.createdAt;
      });

      tripSpots.forEach((sp, idx) => {
        spotSequenceNumber.set(sp.id, idx + 1);
      });

      if (tripSpots.length >= 2) {
        const latlngs: [number, number][] = tripSpots.map((sp) => [sp.lat, sp.lng]);
        // Outer white halo line for readability over satellite/dark maps
        L.polyline(latlngs, {
          color: '#ffffff',
          weight: 6,
          opacity: 0.75,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(routesGroup);

        // Main colored dashed route line
        L.polyline(latlngs, {
          color: trip.color || '#2563eb',
          weight: 3.5,
          opacity: 0.95,
          dashArray: '8, 7',
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(routesGroup);
      }
    });

    // Draw markers
    for (const spot of visibleSpots) {
      const trip = spot.tripId ? tripMap.get(spot.tripId) : undefined;
      const cat = SPOT_CATEGORIES.find((c) => c.id === spot.category) || SPOT_CATEGORIES[0];
      const seq = spotSequenceNumber.get(spot.id);
      const pinColor = trip?.color || cat.color || '#2563eb';
      const isSelected = spot.id === selectedSpotId;

      const innerContent = seq
        ? `<span class="pin-seq">${seq}</span>`
        : `<span class="pin-emoji">${cat.emoji}</span>`;

      const html = `
        <div class="custom-map-pin ${isSelected ? 'is-selected' : ''}" style="--pin-color: ${pinColor}">
          <div class="pin-bubble">${innerContent}</div>
          <div class="pin-tip"></div>
        </div>
      `;

      const icon = L.divIcon({
        className: 'custom-div-icon',
        html,
        iconSize: [36, 44],
        iconAnchor: [18, 42],
        popupAnchor: [0, -40],
      });

      const marker = L.marker([spot.lat, spot.lng], {
        icon,
        zIndexOffset: isSelected ? 1000 : seq ? 200 + seq : 0,
      });

      marker.bindTooltip(
        `<div class="map-tooltip-inner">
          ${seq ? `<span class="tooltip-badge" style="background:${pinColor}">${seq}</span>` : ''}
          <strong>${escapeHtml(spot.name)}</strong>
          ${spot.visitedDate ? `<span class="tooltip-date">${escapeHtml(spot.visitedDate)}</span>` : ''}
        </div>`,
        {
          direction: 'top',
          offset: [0, -38],
          className: 'tabilog-tooltip',
        }
      );

      marker.on('click', () => {
        onSelectSpot(spot);
      });

      marker.addTo(markersGroup);
    }

    // Auto-fit bounds when user switches selectedTripId
    if (selectedTripId !== prevTripFitRef.current) {
      prevTripFitRef.current = selectedTripId;
      if (selectedTripId && visibleSpots.length > 0) {
        if (visibleSpots.length === 1) {
          map.flyTo([visibleSpots[0].lat, visibleSpots[0].lng], 12, { duration: 0.8 });
        } else {
          const bounds = L.latLngBounds(visibleSpots.map((s) => [s.lat, s.lng] as [number, number]));
          map.flyToBounds(bounds.pad(0.22), { duration: 0.9, maxZoom: 14 });
        }
      }
    }
  }, [spots, trips, selectedTripId, selectedSpotId, onSelectSpot]);

  return (
    <div
      ref={containerRef}
      className={`leaflet-map-canvas ${layerStyle === 'dark' ? 'map-layer-dark' : ''}`}
    />
  );
};

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
