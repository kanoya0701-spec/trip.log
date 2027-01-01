import React, { useEffect, useState } from 'react';
import { Camera, Loader2, MapPin, Search, Star, Trash2, X } from 'lucide-react';
import {
  normalizeMunicipalityName,
  PREFECTURES,
  PREFECTURE_BY_CODE,
  SPOT_CATEGORIES,
} from '../data/prefectures';
import { Spot, SpotCategory, Trip } from '../types';
import { GeocodingResult, searchPlaces } from '../utils/geo';
import { compressImageToDataUrl } from '../utils/image';

export interface SpotDraftSeed {
  name?: string;
  lat: number;
  lng: number;
  country?: string;
  countryCode?: string;
  prefectureCode?: number;
  municipality?: string;
  address?: string;
  tripId?: string;
}

interface SpotModalProps {
  initialSpot?: Spot | null;
  draftSeed?: SpotDraftSeed | null;
  trips: Trip[];
  existingSpots: Spot[];
  defaultTripId?: string | null;
  onSave: (data: Omit<Spot, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  onDelete?: (spotId: string) => Promise<void>;
  onClose: () => void;
}

export const SpotModal: React.FC<SpotModalProps> = ({
  initialSpot,
  draftSeed,
  trips,
  existingSpots,
  defaultTripId,
  onSave,
  onDelete,
  onClose,
}) => {
  const [name, setName] = useState('');
  const [lat, setLat] = useState<string>('35.6812');
  const [lng, setLng] = useState<string>('139.7671');
  const [country, setCountry] = useState('日本');
  const [countryCode, setCountryCode] = useState('JP');
  const [prefectureCode, setPrefectureCode] = useState<number>(0);
  const [municipality, setMunicipality] = useState<string>('');
  const [address, setAddress] = useState('');
  const [visitedDate, setVisitedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [tripId, setTripId] = useState<string>('');
  const [category, setCategory] = useState<SpotCategory>('sightseeing');
  const [rating, setRating] = useState<number>(5);
  const [memo, setMemo] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');

  const [placeQuery, setPlaceQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeocodingResult[]>([]);
  const [searching, setSearching] = useState(false);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialSpot) {
      setName(initialSpot.name);
      setLat(String(initialSpot.lat));
      setLng(String(initialSpot.lng));
      setCountry(initialSpot.country || '');
      setCountryCode(initialSpot.countryCode || '');
      const pCode = initialSpot.prefectureCode || 0;
      setPrefectureCode(pCode);
      setMunicipality(
        initialSpot.municipality ||
          (pCode >= 1 ? normalizeMunicipalityName(initialSpot.address, pCode) : '')
      );
      setAddress(initialSpot.address || '');
      setVisitedDate(initialSpot.visitedDate || '');
      setTripId(initialSpot.tripId || '');
      setCategory(initialSpot.category || 'sightseeing');
      setRating(initialSpot.rating ?? 5);
      setMemo(initialSpot.memo || '');
      setPhotoDataUrl(initialSpot.photoDataUrl || '');
    } else if (draftSeed) {
      setName(draftSeed.name || '');
      setLat(String(Number(draftSeed.lat.toFixed(6))));
      setLng(String(Number(draftSeed.lng.toFixed(6))));
      setCountry(draftSeed.country ?? (draftSeed.prefectureCode ? '日本' : ''));
      setCountryCode(draftSeed.countryCode ?? (draftSeed.prefectureCode ? 'JP' : ''));
      const pCode = draftSeed.prefectureCode || 0;
      setPrefectureCode(pCode);
      setMunicipality(
        draftSeed.municipality ||
          (pCode >= 1 ? normalizeMunicipalityName(draftSeed.address, pCode) : '')
      );
      setAddress(draftSeed.address || '');
      const targetTripId =
        draftSeed.tripId ||
        (defaultTripId && defaultTripId !== 'unassigned' ? defaultTripId : '');
      setTripId(targetTripId);
      const matchedTrip = trips.find((t) => t.id === targetTripId);
      if (matchedTrip?.startDate) {
        setVisitedDate(matchedTrip.startDate);
      }
    } else if (defaultTripId && defaultTripId !== 'unassigned') {
      setTripId(defaultTripId);
      const matchedTrip = trips.find((t) => t.id === defaultTripId);
      if (matchedTrip?.startDate) {
        setVisitedDate(matchedTrip.startDate);
      }
    }
  }, [initialSpot, draftSeed, defaultTripId, trips]);

  const handlePlaceSearch = async () => {
    if (!placeQuery.trim()) return;
    setSearching(true);
    setError('');
    try {
      const results = await searchPlaces(placeQuery);
      setSearchResults(results);
      if (results.length === 0) {
        setError('該当する場所が見つかりませんでした。別のキーワードをお試しください。');
      }
    } catch {
      setError('場所の検索に失敗しました。地図クリックでも場所を指定できます。');
    } finally {
      setSearching(false);
    }
  };

  const applySearchResult = (r: GeocodingResult) => {
    setName(r.shortName);
    setLat(String(Number(r.lat.toFixed(6))));
    setLng(String(Number(r.lng.toFixed(6))));
    setCountry(r.country || '');
    setCountryCode(r.countryCode || '');
    const pCode = r.prefecture?.code || 0;
    setPrefectureCode(pCode);
    setMunicipality(
      r.municipality || (pCode >= 1 ? normalizeMunicipalityName(r.address, pCode) : '')
    );
    setAddress(r.address || r.displayName);
    setSearchResults([]);
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError('');
    try {
      const compressed = await compressImageToDataUrl(file);
      setPhotoDataUrl(compressed);
    } catch (err: any) {
      setError(err?.message || '画像の処理に失敗しました');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLat = parseFloat(lat);
    const parsedLng = parseFloat(lng);
    if (!name.trim()) {
      setError('スポット名を入力してください');
      return;
    }
    if (Number.isNaN(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      setError('緯度が正しくありません (-90〜90)');
      return;
    }
    if (Number.isNaN(parsedLng) || parsedLng < -180 || parsedLng > 180) {
      setError('経度が正しくありません (-180〜180)');
      return;
    }

    let orderInTrip = initialSpot?.orderInTrip ?? 0;
    if (tripId) {
      if (!initialSpot || initialSpot.tripId !== tripId) {
        const siblings = existingSpots.filter((s) => s.tripId === tripId);
        const maxOrder = siblings.reduce((acc, s) => Math.max(acc, s.orderInTrip ?? 0), 0);
        orderInTrip = maxOrder + 1;
      }
    } else {
      orderInTrip = 0;
    }

    const prefObj = prefectureCode >= 1 ? PREFECTURE_BY_CODE[prefectureCode] : undefined;
    const cleanMuni = prefObj
      ? normalizeMunicipalityName(municipality, prefObj.code) ||
        municipality.trim() ||
        normalizeMunicipalityName(address, prefObj.code)
      : '';

    setSaving(true);
    setError('');
    try {
      await onSave(
        {
          name: name.trim(),
          lat: parsedLat,
          lng: parsedLng,
          country: prefObj ? '日本' : country.trim(),
          countryCode: prefObj ? 'JP' : countryCode.trim().toUpperCase(),
          prefectureCode: prefObj ? prefObj.code : 0,
          prefectureName: prefObj ? prefObj.name : '',
          municipality: cleanMuni.slice(0, 80),
          address: address.trim().slice(0, 300),
          visitedDate,
          tripId,
          orderInTrip,
          category,
          rating,
          memo: memo.trim(),
          photoDataUrl,
        },
        initialSpot?.id
      );
      onClose();
    } catch (err: any) {
      setError(err?.message || 'スポットの保存に失敗しました');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initialSpot || !onDelete) return;
    if (!window.confirm(`「${initialSpot.name}」を削除しますか？`)) return;
    setSaving(true);
    try {
      await onDelete(initialSpot.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{initialSpot ? '訪問スポットを編集' : '訪問スポットを記録'}</h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          {error && <div className="error-banner">{error}</div>}

          {!initialSpot && (
            <div className="place-lookup-box">
              <label className="field-label">
                場所を検索して座標・都道府県・市区町村を自動入力（日本・海外対応）
              </label>
              <div className="search-inline-row">
                <input
                  type="text"
                  value={placeQuery}
                  onChange={(e) => setPlaceQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handlePlaceSearch();
                    }
                  }}
                  placeholder="例: 清水寺 / 函館山 / 台北101 / エッフェル塔"
                />
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={searching}
                  onClick={handlePlaceSearch}
                >
                  {searching ? <Loader2 size={16} className="spin" /> : <Search size={16} />}
                  検索
                </button>
              </div>
              {searchResults.length > 0 && (
                <ul className="lookup-results-list">
                  {searchResults.map((r, i) => (
                    <li key={`${r.lat}-${r.lng}-${i}`}>
                      <button type="button" onClick={() => applySearchResult(r)}>
                        <MapPin size={14} />
                        <div>
                          <strong>
                            {r.shortName}
                            {r.prefecture && (
                              <span style={{ fontWeight: 500, color: '#2563eb', marginLeft: 6 }}>
                                [{r.prefecture.name}
                                {r.municipality ? ` ${r.municipality}` : ''}]
                              </span>
                            )}
                          </strong>
                          <small>{r.displayName}</small>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="form-row-2">
            <div className="form-group">
              <label className="field-label">スポット名 *</label>
              <input
                type="text"
                required
                maxLength={150}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例: 金閣寺 / 美ら海水族館 / 九份"
              />
            </div>

            <div className="form-group">
              <label className="field-label">訪問日</label>
              <input
                type="date"
                value={visitedDate}
                onChange={(e) => setVisitedDate(e.target.value)}
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="field-label">都道府県（日本国内の場合）</label>
              <select
                value={prefectureCode}
                onChange={(e) => {
                  const code = Number(e.target.value);
                  setPrefectureCode(code);
                  if (code >= 1) {
                    setCountry('日本');
                    setCountryCode('JP');
                  } else {
                    setMunicipality('');
                  }
                }}
              >
                <option value={0}>海外・または都道府県なし</option>
                {PREFECTURES.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name}（{p.region}）
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="field-label">
                市区町村（全国1,741市区町村・政令市は市単位）
              </label>
              <input
                type="text"
                maxLength={60}
                disabled={prefectureCode === 0}
                value={municipality}
                onChange={(e) => setMunicipality(e.target.value)}
                onBlur={() => {
                  if (prefectureCode >= 1 && municipality.trim()) {
                    const norm = normalizeMunicipalityName(municipality, prefectureCode);
                    if (norm) setMunicipality(norm);
                  }
                }}
                placeholder={
                  prefectureCode >= 1
                    ? '例: 京都市 / 渋谷区 / 中富良野町'
                    : '都道府県を選択すると入力できます'
                }
              />
            </div>
          </div>

          <div className="form-group">
            <label className="field-label">所属する旅行ルート（トリップ）</label>
            <select value={tripId} onChange={(e) => setTripId(e.target.value)}>
              <option value="">単独スポット（トリップなし）</option>
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.coverEmoji || '✈️'} {t.title}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="field-label">カテゴリ</label>
            <div className="chip-select-row">
              {SPOT_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`choice-chip ${category === cat.id ? 'selected' : ''}`}
                  onClick={() => setCategory(cat.id)}
                >
                  <span>{cat.emoji}</span> {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="field-label">お気に入り度</label>
              <div className="star-rating-input">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className={`star-btn ${n <= rating ? 'filled' : ''}`}
                  >
                    <Star size={22} fill={n <= rating ? '#f59e0b' : 'none'} />
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="field-label">思い出の写真（自動軽量圧縮でクラウド同期対応）</label>
              <div className="photo-upload-row">
                <label className="btn-outline-sm file-upload-btn">
                  <Camera size={15} />
                  {uploadingPhoto ? '圧縮中...' : photoDataUrl ? '写真を変更' : '写真を選択'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    hidden
                  />
                </label>
                {photoDataUrl && (
                  <button
                    type="button"
                    className="btn-text-sm"
                    onClick={() => setPhotoDataUrl('')}
                  >
                    写真を削除
                  </button>
                )}
              </div>
            </div>
          </div>

          {photoDataUrl && (
            <div className="photo-preview-box">
              <img src={photoDataUrl} alt="プレビュー" />
            </div>
          )}

          <div className="form-group">
            <label className="field-label">感想・思い出メモ</label>
            <textarea
              rows={3}
              maxLength={3000}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="食べたもの、景色、旅のエピソードなどを記録しましょう"
            />
          </div>

          <details className="coords-details">
            <summary>詳細な位置情報（住所・国名・緯度・経度）を確認・調整</summary>
            <div className="coords-grid">
              <div className="form-group">
                <label className="field-label">国・地域名</label>
                <input
                  type="text"
                  maxLength={100}
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="例: 日本 / 台湾 / イタリア"
                />
              </div>
              <div className="form-group">
                <label className="field-label">住所・エリア</label>
                <input
                  type="text"
                  maxLength={300}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="field-label">緯度 (Latitude)</label>
                <input
                  type="number"
                  step="any"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="field-label">経度 (Longitude)</label>
                <input
                  type="number"
                  step="any"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                />
              </div>
            </div>
          </details>

          <div className="modal-footer">
            {initialSpot && onDelete ? (
              <button
                type="button"
                className="btn-danger-ghost"
                disabled={saving}
                onClick={handleDelete}
              >
                <Trash2 size={16} /> 削除
              </button>
            ) : (
              <div />
            )}
            <div className="modal-footer-right">
              <button type="button" className="btn-secondary" onClick={onClose}>
                キャンセル
              </button>
              <button type="submit" className="btn-primary" disabled={saving || uploadingPhoto}>
                {saving ? '保存中...' : initialSpot ? '更新する' : '地図に記録する (+1pt)'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
