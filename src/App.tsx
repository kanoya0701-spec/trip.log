import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import {
  ArrowDown,
  ArrowUp,
  Award,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  Compass,
  Download,
  Edit3,
  Globe2,
  Layers,
  Loader2,
  LocateFixed,
  LogIn,
  LogOut,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Route,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { auth, db, googleProvider, isFileProtocol, isFirebaseConfigured } from './firebase';
import {
  calculateTravelScore,
  makeMunicipalityId,
  normalizeMunicipalityName,
  PREFECTURES,
  PREFECTURE_BY_CODE,
  PrefectureMeta,
  SPOT_CATEGORIES,
  TRANSPORT_OPTIONS,
} from './data/prefectures';
import { createSampleTravelData } from './data/sampleData';
import {
  MapLayerStyle,
  MunicipalityRecord,
  PrefectureRecord,
  PrefectureStatus,
  Spot,
  Trip,
} from './types';
import {
  calculateRouteDistanceKm,
  GeocodingResult,
  reverseGeocode,
  searchPlaces,
} from './utils/geo';
import {
  batchImportToCloud,
  generateId,
  isGuestInitialized,
  loadGuestData,
  markGuestInitialized,
  removeCloudSpot,
  removeCloudTrip,
  saveGuestMunicipalities,
  saveGuestPrefectures,
  saveGuestSpots,
  saveGuestTrips,
  subscribeUserTravelData,
  upsertCloudMunicipality,
  upsertCloudPrefecture,
  upsertCloudSpot,
  upsertCloudTrip,
} from './services/storage';
import { TravelMap } from './components/TravelMap';
import { PrefectureDashboard } from './components/PrefectureDashboard';
import { TripModal } from './components/TripModal';
import { SpotDraftSeed, SpotModal } from './components/SpotModal';
import { SpotDetailSheet } from './components/SpotDetailSheet';

type MainViewTab = 'map' | 'prefectures';
type SidebarTab = 'trips' | 'spots';

export const App: React.FC = () => {
  // Auth & Sync state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [syncError, setSyncError] = useState<string>('');
  const [migratingGuest, setMigratingGuest] = useState(false);

  // Core data
  const [trips, setTrips] = useState<Trip[]>([]);
  const [spots, setSpots] = useState<Spot[]>([]);
  const [prefectureRecords, setPrefectureRecords] = useState<Record<number, PrefectureRecord>>({});
  const [municipalityRecords, setMunicipalityRecords] = useState<
    Record<string, MunicipalityRecord>
  >({});

  // UI navigation state
  const [activeView, setActiveView] = useState<MainViewTab>('map');
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('trips');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarOpenMobile, setSidebarOpenMobile] = useState(false);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null);
  const [layerStyle, setLayerStyle] = useState<MapLayerStyle>('osm');
  const [layerMenuOpen, setLayerMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  // Map interactions
  const [addPinMode, setAddPinMode] = useState(false);
  const [reverseLoading, setReverseLoading] = useState(false);
  const [flyToTarget, setFlyToTarget] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
    ts: number;
  } | null>(null);

  // Global Map Search bar
  const [mapSearchQuery, setMapSearchQuery] = useState('');
  const [mapSearchResults, setMapSearchResults] = useState<GeocodingResult[]>([]);
  const [mapSearching, setMapSearching] = useState(false);

  // Modals
  const [tripModalOpen, setTripModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [spotModalOpen, setSpotModalOpen] = useState(false);
  const [editingSpot, setEditingSpot] = useState<Spot | null>(null);
  const [spotDraftSeed, setSpotDraftSeed] = useState<SpotDraftSeed | null>(null);

  const importFileRef = useRef<HTMLInputElement | null>(null);

  // Observe Firebase Auth state
  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthReady(true);
      if (u && db) {
        try {
          await setDoc(
            doc(db, 'users', u.uid),
            {
              uid: u.uid,
              displayName: (u.displayName || '').slice(0, 100),
              email: (u.email || '').slice(0, 200),
              photoURL: (u.photoURL || '').slice(0, 1000),
              updatedAt: Date.now(),
            },
            { merge: true }
          );
        } catch {
          // Non-fatal profile touch
        }
      }
    });
    return () => unsub();
  }, []);

  // Load either Cloud Firestore data (if logged in) or Guest localStorage data
  useEffect(() => {
    if (!authReady) return;

    if (user && db) {
      setSyncError('');
      const unsub = subscribeUserTravelData(db, user.uid, {
        onTrips: setTrips,
        onSpots: setSpots,
        onPrefectures: setPrefectureRecords,
        onMunicipalities: setMunicipalityRecords,
        onError: (err) => setSyncError(err.message),
      });
      return () => unsub();
    } else {
      // Guest mode
      if (!isGuestInitialized()) {
        const sample = createSampleTravelData();
        saveGuestTrips(sample.trips);
        saveGuestSpots(sample.spots);
        markGuestInitialized();
        setTrips(sample.trips);
        setSpots(sample.spots);
        setPrefectureRecords({});
        setMunicipalityRecords({});
      } else {
        const guest = loadGuestData();
        setTrips(guest.trips);
        setSpots(guest.spots);
        setPrefectureRecords(guest.prefectures);
        setMunicipalityRecords(guest.municipalities);
      }
    }
  }, [authReady, user]);

  // Check if guest localStorage has non-sample or remaining items that can be migrated after login
  const guestHasDataToMigrate = useMemo(() => {
    if (!user) return false;
    const g = loadGuestData();
    const nonSampleSpots = g.spots.filter((s) => !s.id.startsWith('sample-'));
    const nonSampleTrips = g.trips.filter((t) => !t.id.startsWith('sample-'));
    return (
      nonSampleSpots.length > 0 ||
      nonSampleTrips.length > 0 ||
      Object.keys(g.prefectures).length > 0 ||
      Object.keys(g.municipalities).length > 0
    );
  }, [user, spots.length, trips.length]);

  // Quick summary metrics (conquered prefectures & municipality rollup travel points)
  const travelScore = useMemo(
    () => calculateTravelScore(spots, prefectureRecords, municipalityRecords),
    [spots, prefectureRecords, municipalityRecords]
  );
  const conqueredPrefCount = travelScore.conqueredCount;

  const selectedSpot = useMemo(
    () => spots.find((s) => s.id === selectedSpotId) || null,
    [spots, selectedSpotId]
  );

  const selectedTrip = useMemo(
    () => (selectedTripId && selectedTripId !== 'unassigned' ? trips.find((t) => t.id === selectedTripId) || null : null),
    [trips, selectedTripId]
  );

  // Ordered spots for active trip itinerary
  const activeTripSpots = useMemo(() => {
    if (!selectedTrip) return [];
    return spots
      .filter((s) => s.tripId === selectedTrip.id)
      .sort((a, b) => {
        const oa = a.orderInTrip ?? 999999;
        const ob = b.orderInTrip ?? 999999;
        if (oa !== ob) return oa - ob;
        const da = a.visitedDate || '';
        const db2 = b.visitedDate || '';
        if (da !== db2) return da.localeCompare(db2);
        return a.createdAt - b.createdAt;
      });
  }, [spots, selectedTrip]);

  const activeTripDistanceKm = useMemo(
    () => calculateRouteDistanceKm(activeTripSpots),
    [activeTripSpots]
  );

  // ==========================================
  // Auth Handlers
  // ==========================================
  const handleGoogleLogin = async () => {
    if (!auth) return;
    setSyncError('');
    try {
      await signInWithPopup(auth, googleProvider);
      setAccountMenuOpen(false);
    } catch (err: any) {
      if (err?.code === 'auth/unauthorized-domain') {
        setSyncError(
          `このドメイン (${window.location.hostname}) でGoogleログインを使うには、Firebaseコンソール「Authentication > 設定 > 承認済みドメイン」に ${window.location.hostname} を追加するか、https://tabilog-shunto-2026.web.app を開いてください。`
        );
      } else {
        setSyncError(err?.message || 'Googleログインに失敗しました');
      }
    }
  };

  const handleLogout = async () => {
    if (!auth) return;
    await signOut(auth);
    setAccountMenuOpen(false);
  };

  const handleMigrateGuestToCloud = async () => {
    if (!user || !db) return;
    const g = loadGuestData();
    const tripsToCopy = g.trips.filter((t) => !t.id.startsWith('sample-'));
    const spotsToCopy = g.spots.filter((s) => !s.id.startsWith('sample-'));
    setMigratingGuest(true);
    try {
      await batchImportToCloud(db, user.uid, {
        trips: tripsToCopy,
        spots: spotsToCopy,
        prefectures: g.prefectures,
        municipalities: g.municipalities,
      });
      // Clear guest user records once migrated so prompt disappears
      saveGuestTrips([]);
      saveGuestSpots([]);
      saveGuestPrefectures({});
      saveGuestMunicipalities({});
    } catch (err: any) {
      setSyncError(err?.message || 'クラウドへのデータ移行に失敗しました');
    } finally {
      setMigratingGuest(false);
    }
  };

  // ==========================================
  // CRUD Handlers (Cloud or Guest)
  // ==========================================
  const handleSaveTrip = async (
    data: Omit<Trip, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const now = Date.now();
    const existing = existingId ? trips.find((t) => t.id === existingId) : undefined;
    const tripObj: Trip = {
      ...data,
      id: existingId || generateId('trip'),
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    if (user && db) {
      await upsertCloudTrip(db, user.uid, tripObj);
    } else {
      const next = existingId
        ? trips.map((t) => (t.id === existingId ? tripObj : t))
        : [tripObj, ...trips];
      setTrips(next);
      saveGuestTrips(next);
    }
    if (!existingId) {
      setSelectedTripId(tripObj.id);
    }
  };

  const handleDeleteTrip = async (tripId: string) => {
    if (user && db) {
      await removeCloudTrip(db, user.uid, tripId, spots);
    } else {
      const nextTrips = trips.filter((t) => t.id !== tripId);
      const nextSpots = spots.map((s) =>
        s.tripId === tripId ? { ...s, tripId: '', orderInTrip: 0, updatedAt: Date.now() } : s
      );
      setTrips(nextTrips);
      setSpots(nextSpots);
      saveGuestTrips(nextTrips);
      saveGuestSpots(nextSpots);
    }
    if (selectedTripId === tripId) {
      setSelectedTripId(null);
    }
  };

  const handleSaveSpot = async (
    data: Omit<Spot, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const now = Date.now();
    const existing = existingId ? spots.find((s) => s.id === existingId) : undefined;
    const spotObj: Spot = {
      ...data,
      id: existingId || generateId('spot'),
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    if (user && db) {
      await upsertCloudSpot(db, user.uid, spotObj);
    } else {
      const next = existingId
        ? spots.map((s) => (s.id === existingId ? spotObj : s))
        : [spotObj, ...spots];
      setSpots(next);
      saveGuestSpots(next);
    }
    setSelectedSpotId(spotObj.id);
    setFlyToTarget({ lat: spotObj.lat, lng: spotObj.lng, zoom: 12, ts: Date.now() });
  };

  const handleDeleteSpot = async (spotId: string) => {
    if (user && db) {
      await removeCloudSpot(db, user.uid, spotId);
    } else {
      const next = spots.filter((s) => s.id !== spotId);
      setSpots(next);
      saveGuestSpots(next);
    }
    if (selectedSpotId === spotId) {
      setSelectedSpotId(null);
    }
  };

  const handleMoveSpotInTrip = async (spotId: string, direction: -1 | 1) => {
    const idx = activeTripSpots.findIndex((s) => s.id === spotId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= activeTripSpots.length) return;

    const reordered = [...activeTripSpots];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);

    const now = Date.now();
    const updatedList = reordered.map((sp, i) => ({
      ...sp,
      orderInTrip: i + 1,
      updatedAt: now,
    }));

    if (user && db) {
      await Promise.all(updatedList.map((sp) => upsertCloudSpot(db!, user.uid, sp)));
    } else {
      const updatedMap = new Map(updatedList.map((sp) => [sp.id, sp]));
      const nextSpots = spots.map((s) => updatedMap.get(s.id) || s);
      setSpots(nextSpots);
      saveGuestSpots(nextSpots);
    }
  };

  const handleUpdatePrefecture = async (
    code: number,
    status: PrefectureStatus,
    memo?: string
  ) => {
    const rec: PrefectureRecord = {
      code,
      status,
      memo: memo ?? prefectureRecords[code]?.memo ?? '',
      updatedAt: Date.now(),
    };

    if (user && db) {
      await upsertCloudPrefecture(db, user.uid, rec);
    } else {
      const next = { ...prefectureRecords, [code]: rec };
      setPrefectureRecords(next);
      saveGuestPrefectures(next);
    }
  };

  const handleUpdateMunicipality = async (
    prefectureCode: number,
    municipalityName: string,
    status: PrefectureStatus,
    memo?: string
  ) => {
    const cleanName =
      normalizeMunicipalityName(municipalityName, prefectureCode) || municipalityName.trim();
    if (!cleanName) return;
    const id = makeMunicipalityId(prefectureCode, cleanName);
    const rec: MunicipalityRecord = {
      id,
      prefectureCode,
      name: cleanName,
      status,
      memo: memo ?? municipalityRecords[id]?.memo ?? '',
      updatedAt: Date.now(),
    };

    if (user && db) {
      await upsertCloudMunicipality(db, user.uid, rec);
    } else {
      const next = { ...municipalityRecords };
      if (status === 'none' && !rec.memo) {
        delete next[id];
      } else {
        next[id] = rec;
      }
      setMunicipalityRecords(next);
      saveGuestMunicipalities(next);
    }
  };

  // ==========================================
  // Map Click / Search / GPS Handlers
  // ==========================================
  const handleMapClickForNewSpot = useCallback(
    async (lat: number, lng: number) => {
      setAddPinMode(false);
      setReverseLoading(true);
      try {
        const geo = await reverseGeocode(lat, lng);
        setEditingSpot(null);
        setSpotDraftSeed({
          name: geo.shortName,
          lat,
          lng,
          country: geo.country,
          countryCode: geo.countryCode,
          prefectureCode: geo.prefecture?.code || 0,
          municipality: geo.municipality || '',
          address: geo.address,
          tripId: selectedTripId && selectedTripId !== 'unassigned' ? selectedTripId : '',
        });
        setSpotModalOpen(true);
      } finally {
        setReverseLoading(false);
      }
    },
    [selectedTripId]
  );

  const handleGlobalSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapSearchQuery.trim()) return;
    setMapSearching(true);
    try {
      const results = await searchPlaces(mapSearchQuery);
      setMapSearchResults(results);
    } catch {
      setMapSearchResults([]);
    } finally {
      setMapSearching(false);
    }
  };

  const handlePickGlobalSearchResult = (r: GeocodingResult, openAddModal: boolean) => {
    setMapSearchResults([]);
    setActiveView('map');
    setFlyToTarget({ lat: r.lat, lng: r.lng, zoom: 14, ts: Date.now() });
    if (openAddModal) {
      setEditingSpot(null);
      setSpotDraftSeed({
        name: r.shortName,
        lat: r.lat,
        lng: r.lng,
        country: r.country,
        countryCode: r.countryCode,
        prefectureCode: r.prefecture?.code || 0,
        municipality: r.municipality || '',
        address: r.address || r.displayName,
        tripId: selectedTripId && selectedTripId !== 'unassigned' ? selectedTripId : '',
      });
      setSpotModalOpen(true);
    }
  };

  const handleAddCurrentGpsLocation = () => {
    if (!navigator.geolocation) {
      alert('お使いのブラウザは位置情報に対応していません');
      return;
    }
    setReverseLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setActiveView('map');
        setFlyToTarget({ lat: latitude, lng: longitude, zoom: 14, ts: Date.now() });
        await handleMapClickForNewSpot(latitude, longitude);
      },
      () => {
        setReverseLoading(false);
        alert('現在地を取得できませんでした。位置情報の許可設定をご確認ください。');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // ==========================================
  // JSON Backup Export / Import
  // ==========================================
  const handleExportJson = () => {
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      trips,
      spots,
      prefectures: prefectureRecords,
      municipalities: municipalityRecords,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tabilog-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setAccountMenuOpen(false);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const importedTrips: Trip[] = Array.isArray(parsed.trips) ? parsed.trips : [];
      const importedSpots: Spot[] = Array.isArray(parsed.spots) ? parsed.spots : [];
      const importedPrefs: Record<number, PrefectureRecord> = parsed.prefectures || {};
      const importedMunis: Record<string, MunicipalityRecord> = parsed.municipalities || {};

      if (user && db) {
        await batchImportToCloud(db, user.uid, {
          trips: importedTrips,
          spots: importedSpots,
          prefectures: importedPrefs,
          municipalities: importedMunis,
        });
      } else {
        setTrips(importedTrips);
        setSpots(importedSpots);
        setPrefectureRecords(importedPrefs);
        setMunicipalityRecords(importedMunis);
        saveGuestTrips(importedTrips);
        saveGuestSpots(importedSpots);
        saveGuestPrefectures(importedPrefs);
        saveGuestMunicipalities(importedMunis);
      }
      alert(`インポート完了: トリップ ${importedTrips.length}件 / スポット ${importedSpots.length}件`);
    } catch {
      alert('JSONファイルの読み込みに失敗しました');
    } finally {
      e.target.value = '';
      setAccountMenuOpen(false);
    }
  };

  const handleSelectSpot = useCallback((spot: Spot) => {
    setSelectedSpotId(spot.id);
    setFlyToTarget({ lat: spot.lat, lng: spot.lng, zoom: 13, ts: Date.now() });
    setSidebarOpenMobile(false);
  }, []);

  const handleToggleSidebar = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth <= 900) {
      setSidebarOpenMobile((v) => !v);
    } else {
      setSidebarCollapsed((v) => !v);
    }
  }, []);

  return (
    <div className="app-shell">
      {/* Top Navigation Header */}
      <header className="top-header">
        <div className="brand-left">
          {activeView === 'map' && (
            <button
              type="button"
              className="sidebar-header-toggle-btn"
              onClick={handleToggleSidebar}
              title={sidebarCollapsed ? '左パネルを表示' : '左パネルを非表示（地図を広く表示）'}
              aria-label={sidebarCollapsed ? '左パネルを表示' : '左パネルを非表示'}
            >
              {sidebarCollapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
            </button>
          )}
          <div className="brand-logo" onClick={() => setActiveView('map')}>
            <div className="logo-icon">
              <Compass size={20} />
            </div>
            <div>
              <h1>旅ログ</h1>
              <span className="brand-sub">TabiLog Map</span>
            </div>
          </div>
        </div>

        {/* Center View Switcher Tabs */}
        <nav className="main-nav-tabs">
          <button
            type="button"
            className={`nav-tab ${activeView === 'map' ? 'active' : ''}`}
            onClick={() => setActiveView('map')}
          >
            <Globe2 size={16} />
            <span>世界・日本マップ</span>
            <small className="tab-pill">{spots.length}</small>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeView === 'prefectures' ? 'active' : ''}`}
            onClick={() => setActiveView('prefectures')}
          >
            <Award size={16} />
            <span>都道府県制覇</span>
            <small className="tab-pill accent">{conqueredPrefCount}/47</small>
            <small className="tab-pill points">{travelScore.totalScore}pt</small>
          </button>
        </nav>

        {/* Right Account & Cloud Sync Controls */}
        <div className="header-right">
          {isFirebaseConfigured ? (
            user ? (
              <div className="account-dropdown-wrap">
                <button
                  type="button"
                  className="account-pill synced"
                  onClick={() => setAccountMenuOpen((v) => !v)}
                >
                  {user.photoURL ? (
                    <img src={user.photoURL} alt="" className="avatar-img" />
                  ) : (
                    <Cloud size={15} />
                  )}
                  <span className="hide-sm">{user.displayName || 'クラウド同期中'}</span>
                </button>
                {accountMenuOpen && (
                  <div className="dropdown-popover">
                    <div className="popover-user-info">
                      <strong>{user.displayName || 'ログインユーザー'}</strong>
                      <small>{user.email}</small>
                      <span className="sync-ok-tag">
                        <Cloud size={12} /> クラウド自動同期ON
                      </span>
                    </div>
                    <hr />
                    <button type="button" className="popover-item" onClick={handleExportJson}>
                      <Download size={15} /> JSONバックアップ保存
                    </button>
                    <button
                      type="button"
                      className="popover-item"
                      onClick={() => importFileRef.current?.click()}
                    >
                      <Upload size={15} /> JSONバックアップ復元
                    </button>
                    <hr />
                    <button type="button" className="popover-item danger" onClick={handleLogout}>
                      <LogOut size={15} /> ログアウト
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="account-dropdown-wrap">
                <button
                  type="button"
                  className="btn-google-login"
                  onClick={handleGoogleLogin}
                >
                  <LogIn size={15} />
                  <span>Googleで同期ログイン</span>
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  title="バックアップ・設定"
                  onClick={() => setAccountMenuOpen((v) => !v)}
                >
                  <Download size={17} />
                </button>
                {accountMenuOpen && (
                  <div className="dropdown-popover">
                    <div className="popover-user-info">
                      <strong>ゲストモード（この端末に保存）</strong>
                      <small>Googleログインするとスマホ・PC間でリアルタイム同期できます</small>
                    </div>
                    <hr />
                    <button type="button" className="popover-item" onClick={handleExportJson}>
                      <Download size={15} /> JSONバックアップ保存
                    </button>
                    <button
                      type="button"
                      className="popover-item"
                      onClick={() => importFileRef.current?.click()}
                    >
                      <Upload size={15} /> JSONバックアップ読込
                    </button>
                  </div>
                )}
              </div>
            )
          ) : (
            <div className="account-dropdown-wrap">
              <button
                type="button"
                className="account-pill guest"
                onClick={() => setAccountMenuOpen((v) => !v)}
              >
                <CloudOff size={15} />
                <span className="hide-sm">ローカル保存モード</span>
              </button>
              {accountMenuOpen && (
                <div className="dropdown-popover">
                  <div className="popover-user-info">
                    <strong>ローカル保存モード</strong>
                    <small>
                      {isFileProtocol
                        ? 'ファイルを直接開いているためローカル保存で動作中です。Google同期を使う場合は Web版 または npm run dev をご利用ください。'
                        : 'このブラウザに自動保存されています。'}
                    </small>
                  </div>
                  <hr />
                  <a
                    href="https://tabilog-shunto-2026.web.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="popover-item"
                    style={{ textDecoration: 'none' }}
                  >
                    <Cloud size={15} /> クラウド同期版を開く
                  </a>
                  <button type="button" className="popover-item" onClick={handleExportJson}>
                    <Download size={15} /> JSONバックアップ保存
                  </button>
                  <button
                    type="button"
                    className="popover-item"
                    onClick={() => importFileRef.current?.click()}
                  >
                    <Upload size={15} /> JSONバックアップ読込
                  </button>
                </div>
              )}
            </div>
          )}
          <input
            ref={importFileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={handleImportJson}
          />
        </div>
      </header>

      {/* Guest data -> Cloud migration prompt */}
      {guestHasDataToMigrate && (
        <div className="migration-banner">
          <span>
            <Sparkles size={15} /> ログイン前にこのブラウザで作成した旅行データがあります。クラウドアカウントへ統合しますか？
          </span>
          <button
            type="button"
            className="btn-primary-sm"
            disabled={migratingGuest}
            onClick={handleMigrateGuestToCloud}
          >
            {migratingGuest ? '移行中...' : 'クラウドへ引き継ぐ'}
          </button>
        </div>
      )}

      {syncError && (
        <div className="error-top-strip">
          <span>{syncError}</span>
          <button type="button" onClick={() => setSyncError('')}>
            <X size={15} />
          </button>
        </div>
      )}

      {/* Main Content Area */}
      {activeView === 'prefectures' ? (
        <main className="prefectures-page-container">
          <PrefectureDashboard
            spots={spots}
            prefectureRecords={prefectureRecords}
            municipalityRecords={municipalityRecords}
            onUpdatePrefecture={handleUpdatePrefecture}
            onUpdateMunicipality={handleUpdateMunicipality}
            onJumpToPrefectureOnMap={(pref: PrefectureMeta) => {
              setActiveView('map');
              setFlyToTarget({ lat: pref.lat, lng: pref.lng, zoom: 9, ts: Date.now() });
            }}
            onSelectSpotFromDashboard={(sp: Spot) => {
              setActiveView('map');
              handleSelectSpot(sp);
            }}
          />
        </main>
      ) : (
        <div className="map-workspace">
          {/* Left Sidebar: Trips & Spots */}
          <aside
            className={`left-sidebar ${sidebarCollapsed ? 'collapsed-desktop' : ''} ${
              sidebarOpenMobile ? 'open-mobile' : ''
            }`}
          >
            <div className="sidebar-top-actions">
              <button
                type="button"
                className="btn-primary full-w"
                onClick={() => {
                  setEditingSpot(null);
                  setSpotDraftSeed(null);
                  setSpotModalOpen(true);
                }}
              >
                <Plus size={17} /> スポットを追加
              </button>
              <button
                type="button"
                className="btn-secondary full-w"
                onClick={() => {
                  setEditingTrip(null);
                  setTripModalOpen(true);
                }}
              >
                <Route size={16} /> 新規トリップ
              </button>
            </div>

            <div className="sidebar-subtabs">
              <button
                type="button"
                className={sidebarTab === 'trips' ? 'active' : ''}
                onClick={() => setSidebarTab('trips')}
              >
                旅行ルート（{trips.length}）
              </button>
              <button
                type="button"
                className={sidebarTab === 'spots' ? 'active' : ''}
                onClick={() => setSidebarTab('spots')}
              >
                全スポット（{spots.length}）
              </button>
            </div>

            {sidebarTab === 'trips' ? (
              <div className="sidebar-scroll">
                {/* Filter Pill: All Trips */}
                <button
                  type="button"
                  className={`trip-list-card all-card ${selectedTripId === null ? 'selected' : ''}`}
                  onClick={() => setSelectedTripId(null)}
                >
                  <div className="trip-card-icon" style={{ background: '#0f172a' }}>
                    🌍
                  </div>
                  <div className="trip-card-info">
                    <strong>すべての旅・スポットを表示</strong>
                    <small>
                      {trips.length} トリップ / 計 {spots.length} スポット
                    </small>
                  </div>
                </button>

                {trips.map((trip) => {
                  const tSpots = spots.filter((s) => s.tripId === trip.id);
                  const isSelected = selectedTripId === trip.id;
                  const trMeta = TRANSPORT_OPTIONS.find((o) => o.id === trip.transport);

                  return (
                    <div key={trip.id} className={`trip-group-block ${isSelected ? 'expanded' : ''}`}>
                      <div
                        className={`trip-list-card ${isSelected ? 'selected' : ''}`}
                        style={{ borderLeftColor: trip.color }}
                        onClick={() => setSelectedTripId(isSelected ? null : trip.id)}
                      >
                        <div
                          className="trip-card-icon"
                          style={{ backgroundColor: `${trip.color}18`, color: trip.color }}
                        >
                          {trip.coverEmoji || '✈️'}
                        </div>
                        <div className="trip-card-info">
                          <strong>{trip.title}</strong>
                          <small>
                            {trip.startDate ? trip.startDate : '日程未設定'}
                            {trip.endDate && trip.endDate !== trip.startDate ? ` 〜 ${trip.endDate}` : ''}
                          </small>
                          <div className="trip-card-tags">
                            <span style={{ color: trip.color }}>{tSpots.length} スポット</span>
                            {trMeta && (
                              <span>
                                {trMeta.emoji} {trMeta.label}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="icon-btn-sm"
                          title="トリップを編集"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingTrip(trip);
                            setTripModalOpen(true);
                          }}
                        >
                          <Edit3 size={15} />
                        </button>
                      </div>

                      {/* Expanded Trip Route Timeline */}
                      {isSelected && (
                        <div className="trip-itinerary-box">
                          {trip.description && (
                            <p className="trip-desc-note">{trip.description}</p>
                          )}
                          <div className="itinerary-meta-bar">
                            <span>ルート総距離（直線概算）: 約 {activeTripDistanceKm} km</span>
                            <button
                              type="button"
                              className="btn-link-xs"
                              onClick={() => {
                                setEditingSpot(null);
                                setSpotDraftSeed(null);
                                setSpotModalOpen(true);
                              }}
                            >
                              + スポット追加
                            </button>
                          </div>

                          {activeTripSpots.length === 0 ? (
                            <div className="empty-mini">
                              まだこのトリップにスポットがありません。地図をクリックするか「+ スポット追加」でルートをつなぎましょう！
                            </div>
                          ) : (
                            <ol className="itinerary-steps">
                              {activeTripSpots.map((sp, index) => (
                                <li
                                  key={sp.id}
                                  className={`itinerary-step ${selectedSpotId === sp.id ? 'active' : ''}`}
                                >
                                  <div
                                    className="step-num"
                                    style={{ backgroundColor: trip.color }}
                                    onClick={() => handleSelectSpot(sp)}
                                  >
                                    {index + 1}
                                  </div>
                                  <div
                                    className="step-body"
                                    onClick={() => handleSelectSpot(sp)}
                                  >
                                    <strong>{sp.name}</strong>
                                    <small>
                                      {[
                                        sp.prefectureName
                                          ? `${sp.prefectureName}${
                                              sp.municipality ? ` ${sp.municipality}` : ''
                                            }`
                                          : sp.country,
                                        sp.visitedDate,
                                      ]
                                        .filter(Boolean)
                                        .join(' ・ ')}
                                    </small>
                                  </div>
                                  <div className="step-order-btns">
                                    <button
                                      type="button"
                                      disabled={index === 0}
                                      title="順番を前へ"
                                      onClick={() => handleMoveSpotInTrip(sp.id, -1)}
                                    >
                                      <ArrowUp size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={index === activeTripSpots.length - 1}
                                      title="順番を次へ"
                                      onClick={() => handleMoveSpotInTrip(sp.id, 1)}
                                    >
                                      <ArrowDown size={13} />
                                    </button>
                                  </div>
                                </li>
                              ))}
                            </ol>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {spots.some((s) => !s.tripId) && (
                  <button
                    type="button"
                    className={`trip-list-card ${selectedTripId === 'unassigned' ? 'selected' : ''}`}
                    onClick={() =>
                      setSelectedTripId(selectedTripId === 'unassigned' ? null : 'unassigned')
                    }
                  >
                    <div className="trip-card-icon" style={{ background: '#f1f5f9' }}>
                      📍
                    </div>
                    <div className="trip-card-info">
                      <strong>単独スポット（トリップ未設定）</strong>
                      <small>{spots.filter((s) => !s.tripId).length} スポット</small>
                    </div>
                  </button>
                )}
              </div>
            ) : (
              <div className="sidebar-scroll">
                {spots.length === 0 ? (
                  <div className="empty-mini">
                    まだ記録されたスポットがありません。地図をクリックするか「スポットを追加」から最初の旅先を記録しましょう！
                  </div>
                ) : (
                  spots.map((sp) => {
                    const cat =
                      SPOT_CATEGORIES.find((c) => c.id === sp.category) || SPOT_CATEGORIES[0];
                    const tr = sp.tripId ? trips.find((t) => t.id === sp.tripId) : undefined;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        className={`spot-row-card ${selectedSpotId === sp.id ? 'selected' : ''}`}
                        onClick={() => handleSelectSpot(sp)}
                      >
                        <span className="spot-row-emoji">{cat.emoji}</span>
                        <div className="spot-row-info">
                          <strong>{sp.name}</strong>
                          <small>
                            {[sp.prefectureName || sp.country, sp.visitedDate]
                              .filter(Boolean)
                              .join(' ・ ')}
                          </small>
                          {tr && (
                            <span className="mini-trip-tag" style={{ color: tr.color }}>
                              {tr.coverEmoji} {tr.title}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </aside>

          {/* Interactive Map Stage */}
          <section className="map-stage">
            {/* Google Maps-style Edge Handle to collapse / expand left sidebar */}
            <button
              type="button"
              className="map-edge-sidebar-handle"
              onClick={handleToggleSidebar}
              title={sidebarCollapsed ? '左パネルを表示' : '左パネルを隠して地図を全画面表示'}
              aria-label={sidebarCollapsed ? '左パネルを表示' : '左パネルを非表示'}
            >
              {sidebarCollapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
            </button>

            {/* Floating Search & Map Action Controls */}
            <div className="map-floating-topbar">
              <div className="map-search-container">
                <form onSubmit={handleGlobalSearch} className="map-search-form">
                  <Search size={16} className="search-icon" />
                  <input
                    type="text"
                    value={mapSearchQuery}
                    onChange={(e) => setMapSearchQuery(e.target.value)}
                    placeholder="世界中の都市・観光地を検索（例: 厳島神社、パリ、台北）"
                  />
                  {mapSearchQuery && (
                    <button
                      type="button"
                      className="clear-search-btn"
                      onClick={() => {
                        setMapSearchQuery('');
                        setMapSearchResults([]);
                      }}
                    >
                      <X size={15} />
                    </button>
                  )}
                  <button type="submit" className="search-submit-btn" disabled={mapSearching}>
                    {mapSearching ? <Loader2 size={15} className="spin" /> : '検索'}
                  </button>
                </form>

                {mapSearchResults.length > 0 && (
                  <ul className="floating-search-results">
                    {mapSearchResults.map((r, i) => (
                      <li key={`${r.lat}-${r.lng}-${i}`}>
                        <div
                          className="res-text"
                          onClick={() => handlePickGlobalSearchResult(r, false)}
                        >
                          <strong>{r.shortName}</strong>
                          <small>{r.displayName}</small>
                        </div>
                        <button
                          type="button"
                          className="btn-primary-xs"
                          onClick={() => handlePickGlobalSearchResult(r, true)}
                        >
                          + ここを記録
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="map-quick-tools">
                {sidebarCollapsed && (
                  <button
                    type="button"
                    className="map-tool-btn primary-float"
                    onClick={() => {
                      setEditingSpot(null);
                      setSpotDraftSeed(null);
                      setSpotModalOpen(true);
                    }}
                  >
                    <Plus size={16} />
                    <span>スポット追加</span>
                  </button>
                )}

                <button
                  type="button"
                  className={`map-tool-btn ${addPinMode ? 'active-pin-mode' : ''}`}
                  onClick={() => setAddPinMode((v) => !v)}
                >
                  <MapPin size={16} />
                  <span>{addPinMode ? '地図をクリックしてください' : '地図クリックで追加'}</span>
                </button>

                <button
                  type="button"
                  className="map-tool-btn icon-only-sm"
                  title="現在地（GPS）を記録"
                  onClick={handleAddCurrentGpsLocation}
                >
                  <LocateFixed size={16} />
                  <span className="hide-md">現在地</span>
                </button>

                <div className="layer-switcher-wrap">
                  <button
                    type="button"
                    className="map-tool-btn icon-only-sm"
                    onClick={() => setLayerMenuOpen((v) => !v)}
                    title="地図デザイン切替"
                  >
                    <Layers size={16} />
                    <span className="hide-md">地図切替</span>
                  </button>
                  {layerMenuOpen && (
                    <div className="layer-popover">
                      {(
                        [
                          { id: 'osm', label: '標準ワールド・日本地図' },
                          { id: 'gsi', label: '国土地理院（日本淡色）' },
                          { id: 'satellite', label: '航空・衛星写真' },
                          { id: 'dark', label: 'ナイト・ダーク地図' },
                        ] as { id: MapLayerStyle; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          className={layerStyle === opt.id ? 'active' : ''}
                          onClick={() => {
                            setLayerStyle(opt.id);
                            setLayerMenuOpen(false);
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {addPinMode && (
              <div className="pin-mode-toast">
                📍 地図上の記録したい場所をクリック（タップ）してください
                <button type="button" onClick={() => setAddPinMode(false)}>
                  キャンセル
                </button>
              </div>
            )}

            {reverseLoading && (
              <div className="pin-mode-toast">
                <Loader2 size={16} className="spin" /> 位置情報・都道府県を判定しています...
              </div>
            )}

            <TravelMap
              spots={spots}
              trips={trips}
              selectedTripId={selectedTripId}
              selectedSpotId={selectedSpotId}
              addPinMode={addPinMode}
              layerStyle={layerStyle}
              flyToTarget={flyToTarget}
              onMapClickForNewSpot={handleMapClickForNewSpot}
              onSelectSpot={handleSelectSpot}
            />

            {/* Floating Selected Spot Card */}
            {selectedSpot && (
              <SpotDetailSheet
                spot={selectedSpot}
                trip={
                  selectedSpot.tripId
                    ? trips.find((t) => t.id === selectedSpot.tripId)
                    : undefined
                }
                onEdit={(sp) => {
                  setEditingSpot(sp);
                  setSpotDraftSeed(null);
                  setSpotModalOpen(true);
                }}
                onSelectTrip={(tId) => {
                  setSelectedTripId(tId);
                  setSidebarTab('trips');
                  setSidebarCollapsed(false);
                }}
                onClose={() => setSelectedSpotId(null)}
              />
            )}
          </section>
        </div>
      )}

      {/* Trip Create / Edit Modal */}
      {tripModalOpen && (
        <TripModal
          initialTrip={editingTrip}
          onSave={handleSaveTrip}
          onDelete={handleDeleteTrip}
          onClose={() => {
            setTripModalOpen(false);
            setEditingTrip(null);
          }}
        />
      )}

      {/* Spot Create / Edit Modal */}
      {spotModalOpen && (
        <SpotModal
          initialSpot={editingSpot}
          draftSeed={spotDraftSeed}
          trips={trips}
          existingSpots={spots}
          defaultTripId={selectedTripId}
          onSave={handleSaveSpot}
          onDelete={handleDeleteSpot}
          onClose={() => {
            setSpotModalOpen(false);
            setEditingSpot(null);
            setSpotDraftSeed(null);
          }}
        />
      )}
    </div>
  );
};
