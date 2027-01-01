import {
  matchPrefectureFromText,
  normalizeMunicipalityName,
  PREFECTURES,
  PrefectureMeta,
} from '../data/prefectures';

export interface GeocodingResult {
  displayName: string;
  shortName: string;
  lat: number;
  lng: number;
  country?: string;
  countryCode?: string;
  prefecture?: PrefectureMeta | null;
  municipality?: string;
  address?: string;
}

/**
 * Fallback coordinate-based Japan prefecture estimation when offline or API rate-limited.
 */
export function estimateJapanPrefectureByCoords(lat: number, lng: number): PrefectureMeta | null {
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
  if (minDist > 4.2) return null;
  return best;
}

/**
 * Extracts a normalized 1,741-standard Japanese municipality name from Nominatim address object.
 */
function extractJapanMunicipality(
  addr: Record<string, string>,
  prefCode?: number,
  displayName?: string
): string {
  const candidates = [
    addr.city,
    addr.town,
    addr.village,
    addr.municipality,
    addr.city_district,
    addr.suburb,
    addr.borough,
    addr.county && (addr.town || addr.village) ? `${addr.county}${addr.town || addr.village}` : '',
    formatCleanAddress(addr),
    displayName,
  ].filter(Boolean) as string[];

  for (const c of candidates) {
    const norm = normalizeMunicipalityName(c, prefCode);
    if (norm) return norm;
  }
  return '';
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
    let municipality = '';
    if (countryCode === 'JP' || country === '日本') {
      prefecture =
        matchPrefectureFromText(
          addr.province || addr.state || addr.region || addr.county || item.display_name
        ) || estimateJapanPrefectureByCoords(lat, lng);
      municipality = extractJapanMunicipality(addr, prefecture?.code, item.display_name);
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
      municipality,
      address: formatCleanAddress(addr, item.display_name),
    };
  });
}

/**
 * Searches municipalities within a specific Japanese prefecture via Nominatim.
 */
export async function searchMunicipalitiesInPrefecture(
  prefectureName: string,
  prefectureCode: number,
  keyword: string
): Promise<string[]> {
  const q = keyword.trim();
  if (!q) return [];
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=jp&limit=8&accept-language=ja&q=${encodeURIComponent(
    `${prefectureName} ${q}`
  )}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) return [];
  const data = await res.json();
  const seen = new Set<string>();
  for (const item of data || []) {
    const addr = item.address || {};
    const matchedPref = matchPrefectureFromText(
      addr.province || addr.state || item.display_name
    );
    if (matchedPref && matchedPref.code !== prefectureCode) continue;
    const muni =
      extractJapanMunicipality(addr, prefectureCode, item.display_name) ||
      normalizeMunicipalityName(item.name, prefectureCode);
    if (muni) seen.add(muni);
  }
  return Array.from(seen);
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
    let municipality = '';
    if (countryCode === 'JP' || country === '日本') {
      prefecture =
        matchPrefectureFromText(
          addr.province || addr.state || addr.region || addr.county || item.display_name
        ) || estimateJapanPrefectureByCoords(lat, lng);
      municipality = extractJapanMunicipality(addr, prefecture?.code, item.display_name);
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
      municipality,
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
      municipality: '',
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
