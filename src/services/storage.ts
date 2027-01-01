import {
  collection,
  deleteDoc,
  doc,
  Firestore,
  onSnapshot,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { MunicipalityRecord, PrefectureRecord, Spot, Trip } from '../types';
import { makeMunicipalityId, normalizeMunicipalityName } from '../data/prefectures';

const LOCAL_TRIPS_KEY = 'tabilog_guest_trips_v1';
const LOCAL_SPOTS_KEY = 'tabilog_guest_spots_v1';
const LOCAL_PREFS_KEY = 'tabilog_guest_prefs_v1';
const LOCAL_MUNIS_KEY = 'tabilog_guest_munis_v1';
const LOCAL_INITIALIZED_KEY = 'tabilog_guest_initialized_v1';

const memoryFallbackStore: Record<string, string> = {};

function safeGetItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return memoryFallbackStore[key] ?? null;
  }
}

function safeSetItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    memoryFallbackStore[key] = value;
  }
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

// ==========================================
// Guest (localStorage) Persistence
// ==========================================

export function isGuestInitialized(): boolean {
  return safeGetItem(LOCAL_INITIALIZED_KEY) === '1';
}

export function markGuestInitialized(): void {
  safeSetItem(LOCAL_INITIALIZED_KEY, '1');
}

export function loadGuestData(): {
  trips: Trip[];
  spots: Spot[];
  prefectures: Record<number, PrefectureRecord>;
  municipalities: Record<string, MunicipalityRecord>;
} {
  try {
    const trips = JSON.parse(safeGetItem(LOCAL_TRIPS_KEY) || '[]') as Trip[];
    const spots = JSON.parse(safeGetItem(LOCAL_SPOTS_KEY) || '[]') as Spot[];
    const prefectures = JSON.parse(safeGetItem(LOCAL_PREFS_KEY) || '{}') as Record<
      number,
      PrefectureRecord
    >;
    const municipalities = JSON.parse(safeGetItem(LOCAL_MUNIS_KEY) || '{}') as Record<
      string,
      MunicipalityRecord
    >;
    return { trips, spots, prefectures, municipalities };
  } catch {
    return { trips: [], spots: [], prefectures: {}, municipalities: {} };
  }
}

export function saveGuestTrips(trips: Trip[]): void {
  safeSetItem(LOCAL_TRIPS_KEY, JSON.stringify(trips));
}

export function saveGuestSpots(spots: Spot[]): void {
  safeSetItem(LOCAL_SPOTS_KEY, JSON.stringify(spots));
}

export function saveGuestPrefectures(prefs: Record<number, PrefectureRecord>): void {
  safeSetItem(LOCAL_PREFS_KEY, JSON.stringify(prefs));
}

export function saveGuestMunicipalities(munis: Record<string, MunicipalityRecord>): void {
  safeSetItem(LOCAL_MUNIS_KEY, JSON.stringify(munis));
}

// ==========================================
// Strict Schema Sanitizers matching firestore.rules
// ==========================================

export function sanitizeTripForFirestore(trip: Trip): Record<string, unknown> {
  return {
    title: String(trip.title || '無題の旅').slice(0, 120),
    description: trip.description ? String(trip.description).slice(0, 2000) : '',
    startDate: trip.startDate ? String(trip.startDate).slice(0, 20) : '',
    endDate: trip.endDate ? String(trip.endDate).slice(0, 20) : '',
    color: String(trip.color || '#2563eb').slice(0, 30),
    coverEmoji: trip.coverEmoji ? String(trip.coverEmoji).slice(0, 20) : '✈️',
    transport: trip.transport ? String(trip.transport).slice(0, 30) : 'train',
    createdAt: Math.floor(Number(trip.createdAt) || Date.now()),
    updatedAt: Math.floor(Number(trip.updatedAt) || Date.now()),
  };
}

export function sanitizeSpotForFirestore(spot: Spot): Record<string, unknown> {
  const prefCode = Math.max(0, Math.min(47, Math.round(Number(spot.prefectureCode) || 0)));
  const normalizedMuni =
    prefCode >= 1
      ? normalizeMunicipalityName(spot.municipality, prefCode) ||
        (spot.municipality ? String(spot.municipality).trim() : '') ||
        normalizeMunicipalityName(spot.address, prefCode)
      : '';

  return {
    name: String(spot.name || 'スポット').slice(0, 150),
    lat: Math.max(-90, Math.min(90, Number(spot.lat) || 0)),
    lng: Math.max(-180, Math.min(180, Number(spot.lng) || 0)),
    country: spot.country ? String(spot.country).slice(0, 100) : '',
    countryCode: spot.countryCode ? String(spot.countryCode).slice(0, 10) : '',
    prefectureCode: prefCode,
    prefectureName: spot.prefectureName ? String(spot.prefectureName).slice(0, 30) : '',
    municipality: normalizedMuni.slice(0, 80),
    address: spot.address ? String(spot.address).slice(0, 300) : '',
    visitedDate: spot.visitedDate ? String(spot.visitedDate).slice(0, 20) : '',
    tripId: spot.tripId ? String(spot.tripId).slice(0, 100) : '',
    orderInTrip: Math.max(0, Math.min(100000, Number(spot.orderInTrip) || 0)),
    category: spot.category ? String(spot.category).slice(0, 40) : 'sightseeing',
    rating: Math.max(0, Math.min(5, Number(spot.rating) || 0)),
    memo: spot.memo ? String(spot.memo).slice(0, 3000) : '',
    photoDataUrl: spot.photoDataUrl ? String(spot.photoDataUrl).slice(0, 395000) : '',
    createdAt: Math.floor(Number(spot.createdAt) || Date.now()),
    updatedAt: Math.floor(Number(spot.updatedAt) || Date.now()),
  };
}

export function sanitizePrefectureForFirestore(rec: PrefectureRecord): Record<string, unknown> {
  return {
    code: Math.max(1, Math.min(47, Math.round(Number(rec.code)))),
    status: ['none', 'passed', 'visited', 'stayed'].includes(rec.status) ? rec.status : 'none',
    memo: rec.memo ? String(rec.memo).slice(0, 1000) : '',
    updatedAt: Math.floor(Number(rec.updatedAt) || Date.now()),
  };
}

export function sanitizeMunicipalityForFirestore(rec: MunicipalityRecord): Record<string, unknown> {
  const prefCode = Math.max(1, Math.min(47, Math.round(Number(rec.prefectureCode))));
  const cleanName = (normalizeMunicipalityName(rec.name, prefCode) || rec.name.trim()).slice(0, 60);
  return {
    prefectureCode: prefCode,
    name: cleanName,
    status: ['none', 'passed', 'visited', 'stayed'].includes(rec.status) ? rec.status : 'none',
    memo: rec.memo ? String(rec.memo).slice(0, 1000) : '',
    updatedAt: Math.floor(Number(rec.updatedAt) || Date.now()),
  };
}

// ==========================================
// Cloud Firestore Realtime Operations
// ==========================================

export function subscribeUserTravelData(
  db: Firestore,
  uid: string,
  callbacks: {
    onTrips: (trips: Trip[]) => void;
    onSpots: (spots: Spot[]) => void;
    onPrefectures: (prefs: Record<number, PrefectureRecord>) => void;
    onMunicipalities: (munis: Record<string, MunicipalityRecord>) => void;
    onError?: (err: Error) => void;
  }
): () => void {
  const tripsRef = collection(db, 'users', uid, 'trips');
  const spotsRef = collection(db, 'users', uid, 'spots');
  const prefsRef = collection(db, 'users', uid, 'prefectures');
  const munisRef = collection(db, 'users', uid, 'municipalities');

  const unsubTrips = onSnapshot(
    tripsRef,
    (snap) => {
      const list: Trip[] = [];
      snap.forEach((d) => {
        list.push({ ...(d.data() as Omit<Trip, 'id'>), id: d.id });
      });
      list.sort(
        (a, b) => (b.startDate || '').localeCompare(a.startDate || '') || b.createdAt - a.createdAt
      );
      callbacks.onTrips(list);
    },
    (err) => callbacks.onError?.(err)
  );

  const unsubSpots = onSnapshot(
    spotsRef,
    (snap) => {
      const list: Spot[] = [];
      snap.forEach((d) => {
        list.push({ ...(d.data() as Omit<Spot, 'id'>), id: d.id });
      });
      list.sort((a, b) => b.createdAt - a.createdAt);
      callbacks.onSpots(list);
    },
    (err) => callbacks.onError?.(err)
  );

  const unsubPrefs = onSnapshot(
    prefsRef,
    (snap) => {
      const map: Record<number, PrefectureRecord> = {};
      snap.forEach((d) => {
        const rec = d.data() as PrefectureRecord;
        if (rec.code >= 1 && rec.code <= 47) {
          map[rec.code] = rec;
        }
      });
      callbacks.onPrefectures(map);
    },
    (err) => callbacks.onError?.(err)
  );

  const unsubMunis = onSnapshot(
    munisRef,
    (snap) => {
      const map: Record<string, MunicipalityRecord> = {};
      snap.forEach((d) => {
        const data = d.data() as Omit<MunicipalityRecord, 'id'>;
        if (data.prefectureCode >= 1 && data.prefectureCode <= 47 && data.name) {
          const id = makeMunicipalityId(data.prefectureCode, data.name);
          map[id] = { ...data, id: d.id };
        }
      });
      callbacks.onMunicipalities(map);
    },
    (err) => callbacks.onError?.(err)
  );

  return () => {
    unsubTrips();
    unsubSpots();
    unsubPrefs();
    unsubMunis();
  };
}

export async function upsertCloudTrip(db: Firestore, uid: string, trip: Trip): Promise<void> {
  await setDoc(doc(db, 'users', uid, 'trips', trip.id), sanitizeTripForFirestore(trip));
}

export async function removeCloudTrip(
  db: Firestore,
  uid: string,
  tripId: string,
  relatedSpots: Spot[]
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'users', uid, 'trips', tripId));
  for (const sp of relatedSpots) {
    if (sp.tripId === tripId) {
      batch.set(
        doc(db, 'users', uid, 'spots', sp.id),
        sanitizeSpotForFirestore({ ...sp, tripId: '', orderInTrip: 0, updatedAt: Date.now() })
      );
    }
  }
  await batch.commit();
}

export async function upsertCloudSpot(db: Firestore, uid: string, spot: Spot): Promise<void> {
  await setDoc(doc(db, 'users', uid, 'spots', spot.id), sanitizeSpotForFirestore(spot));
}

export async function removeCloudSpot(db: Firestore, uid: string, spotId: string): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, 'spots', spotId));
}

export async function upsertCloudPrefecture(
  db: Firestore,
  uid: string,
  rec: PrefectureRecord
): Promise<void> {
  await setDoc(
    doc(db, 'users', uid, 'prefectures', String(rec.code)),
    sanitizePrefectureForFirestore(rec)
  );
}

export async function upsertCloudMunicipality(
  db: Firestore,
  uid: string,
  rec: MunicipalityRecord
): Promise<void> {
  const sanitized = sanitizeMunicipalityForFirestore(rec);
  const docId = makeMunicipalityId(
    sanitized.prefectureCode as number,
    sanitized.name as string
  );
  if (rec.status === 'none' && !rec.memo) {
    await deleteDoc(doc(db, 'users', uid, 'municipalities', docId));
    return;
  }
  await setDoc(doc(db, 'users', uid, 'municipalities', docId), sanitized);
}

export async function batchImportToCloud(
  db: Firestore,
  uid: string,
  payload: {
    trips: Trip[];
    spots: Spot[];
    prefectures: Record<number, PrefectureRecord>;
    municipalities?: Record<string, MunicipalityRecord>;
  }
): Promise<void> {
  const ops: { ref: ReturnType<typeof doc>; data: Record<string, unknown> }[] = [];
  for (const t of payload.trips) {
    ops.push({
      ref: doc(db, 'users', uid, 'trips', t.id),
      data: sanitizeTripForFirestore(t),
    });
  }
  for (const s of payload.spots) {
    ops.push({
      ref: doc(db, 'users', uid, 'spots', s.id),
      data: sanitizeSpotForFirestore(s),
    });
  }
  for (const rec of Object.values(payload.prefectures)) {
    ops.push({
      ref: doc(db, 'users', uid, 'prefectures', String(rec.code)),
      data: sanitizePrefectureForFirestore(rec),
    });
  }
  for (const mRec of Object.values(payload.municipalities || {})) {
    const sanitized = sanitizeMunicipalityForFirestore(mRec);
    if ((sanitized.name as string).length > 0) {
      const docId = makeMunicipalityId(
        sanitized.prefectureCode as number,
        sanitized.name as string
      );
      ops.push({
        ref: doc(db, 'users', uid, 'municipalities', docId),
        data: sanitized,
      });
    }
  }

  for (let i = 0; i < ops.length; i += 400) {
    const batch = writeBatch(db);
    for (const item of ops.slice(i, i + 400)) {
      batch.set(item.ref, item.data);
    }
    await batch.commit();
  }
}
