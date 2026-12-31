import { matchPrefectureFromText, PREFECTURES, PrefectureMeta } from '../data/prefectures';

export interface GeocodingResult {
  displayName: string;
  shortName: string;
  lat: number;
  lng: number;
  country?: string;
  countryCode?: string;
  prefecture?: PrefectureMeta | null;
  address?: string;
}

/**
 * Fallback coordinate-based Japan prefecture estimation when offline or API rate-limited.
 */
export function estimateJapanPrefectureByCoords(lat: number, lng: number): PrefectureMeta | null {
  // Rough Japan bounding box (Okinawa to Hokkaido)
  if (lat < 24.0 || lat > 45.7 || lng < 122.9 || lng > 146.0) {
    return null;
  }
  let best: PrefectureMeta | null = null;
  let minDist = Infinity;
  for (const p of PREFECTURES) {
    const dLat = lat - p.lat;
    const dLng = (lng - p.lng) * Math.cos((lat * Math.PI) / 180);
    const dist = Math.sqrt(dLat * dLat + dLng * dLng);
    if (dist < minDist) {
      minDist = dist;
      best = p;
    }
  }
  // If too far out in the ocean (> ~3.5 degrees away from any capital, except Hokkaido/Okinawa islands)
  if (minDist > 4.2) return null;
  return best;
}

/**
 * Forward geocoding search (Japanese preferred) using OpenStreetMap Nominatim.
 */
export async function searchPlaces(query: string): Promise<GeocodingResult[]> {
  const q = query.trim();
  if (!q) return [];
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=7&accept-language=ja&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
    },
  });
  if (!res.ok) throw new Error('場所検索に失敗しました');
  const data = await res.json();

  return (data || []).map((item: any) => {
    const lat = parseFloat(item.lat);
    const lng = parseFloat(item.lon);
    const addr = item.address || {};
    const countryCode = (addr.country_code || '').toUpperCase();
    const country = addr.country || (countryCode === 'JP' ? '日本' : '');
    let prefecture: PrefectureMeta | null = null;
    if (countryCode === 'JP' || country === '日本') {
      prefecture =
        matchPrefectureFromText(addr.province || addr.state || addr.region || addr.county || item.display_name) ||
        estimateJapanPrefectureByCoords(lat, lng);
    }
    const shortName =
      item.name ||
      addr.tourism ||
      addr.amenity ||
      addr.railway ||
      addr.building ||
      addr.city ||
      addr.town ||
      addr.village ||
      (item.display_name ? item.display_name.split(',')[0] : q);

    return {
      displayName: item.display_name || shortName,
      shortName,
      lat,
      lng,
      country,
      countryCode,
      prefecture,
      address: formatCleanAddress(addr, item.display_name),
    };
  });
}

/**
 * Reverse geocoding from clicked map coordinates.
 */
export async function reverseGeocode(lat: number, lng: number): Promise<GeocodingResult> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=16&accept-language=ja&lat=${lat}&lon=${lng}`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
      },
    });
    if (!res.ok) throw new Error('Reverse geocode error');
    const item = await res.json();
    const addr = item.address || {};
    const countryCode = (addr.country_code || '').toUpperCase();
    const country = addr.country || (countryCode === 'JP' ? '日本' : '');
    let prefecture: PrefectureMeta | null = null;
    if (countryCode === 'JP' || country === '日本') {
      prefecture =
        matchPrefectureFromText(addr.province || addr.state || addr.region || addr.county || item.display_name) ||
        estimateJapanPrefectureByCoords(lat, lng);
    }
    const shortName =
      item.name ||
      addr.tourism ||
      addr.historic ||
      addr.amenity ||
      addr.leisure ||
      addr.suburb ||
      addr.quarter ||
      addr.city ||
      addr.town ||
      addr.village ||
      prefecture?.name ||
      country ||
      `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

    return {
      displayName: item.display_name || shortName,
      shortName,
      lat,
      lng,
      country,
      countryCode,
      prefecture,
      address: formatCleanAddress(addr, item.display_name),
    };
  } catch {
    const pref = estimateJapanPrefectureByCoords(lat, lng);
    return {
      displayName: pref ? `日本 ${pref.name}` : `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      shortName: pref ? `${pref.name}のスポット` : `スポット (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
      lat,
      lng,
      country: pref ? '日本' : '',
      countryCode: pref ? 'JP' : '',
      prefecture: pref,
      address: pref ? pref.name : '',
    };
  }
}

function formatCleanAddress(addr: Record<string, string>, fallback?: string): string {
  const parts = [
    addr.country,
    addr.province || addr.state,
    addr.city || addr.county || addr.town || addr.village,
    addr.suburb || addr.quarter || addr.neighbourhood,
  ].filter(Boolean);
  // Deduplicate adjacent identical strings
  const deduped = parts.filter((p, idx) => idx === 0 || p !== parts[idx - 1]);
  if (deduped.length > 0) return deduped.join(' ');
  return fallback || '';
}

/**
 * Calculates Haversine distance in km between two coordinates.
 */
export function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Calculates total route distance in km across ordered spots.
 */
export function calculateRouteDistanceKm(spots: { lat: number; lng: number }[]): number {
  if (spots.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < spots.length; i++) {
    total += haversineDistanceKm(spots[i - 1].lat, spots[i - 1].lng, spots[i].lat, spots[i].lng);
  }
  return Math.round(total * 10) / 10;
}
