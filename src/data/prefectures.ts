import {
  MunicipalityRecord,
  PrefectureRecord,
  PrefectureStatus,
  Spot,
  SpotCategory,
  TransportType,
} from '../types';

export interface PrefectureMeta {
  code: number;
  name: string;
  shortName: string;
  region: string;
  lat: number;
  lng: number;
  // Official JIS municipality count (全国合計 1,741 市区町村)
  totalMunicipalities: number;
  // Grid coordinates (col: 0..14, row: 0..12) for the visual Japan tile map
  col: number;
  row: number;
}

export const TOTAL_JAPAN_MUNICIPALITIES = 1741;

export const REGIONS = [
  '北海道・東北',
  '関東',
  '中部',
  '近畿',
  '中国',
  '四国',
  '九州・沖縄',
] as const;

export const PREFECTURES: PrefectureMeta[] = [
  // 北海道・東北 (406)
  { code: 1, name: '北海道', shortName: '北海道', region: '北海道・東北', lat: 43.0642, lng: 141.3469, totalMunicipalities: 179, col: 13, row: 0 },
  { code: 2, name: '青森県', shortName: '青森', region: '北海道・東北', lat: 40.8244, lng: 140.74, totalMunicipalities: 40, col: 13, row: 2 },
  { code: 3, name: '岩手県', shortName: '岩手', region: '北海道・東北', lat: 39.7036, lng: 141.1527, totalMunicipalities: 33, col: 14, row: 3 },
  { code: 4, name: '宮城県', shortName: '宮城', region: '北海道・東北', lat: 38.2688, lng: 140.8721, totalMunicipalities: 35, col: 14, row: 4 },
  { code: 5, name: '秋田県', shortName: '秋田', region: '北海道・東北', lat: 39.7186, lng: 140.1024, totalMunicipalities: 25, col: 13, row: 3 },
  { code: 6, name: '山形県', shortName: '山形', region: '北海道・東北', lat: 38.2404, lng: 140.3633, totalMunicipalities: 35, col: 13, row: 4 },
  { code: 7, name: '福島県', shortName: '福島', region: '北海道・東北', lat: 37.7503, lng: 140.4676, totalMunicipalities: 59, col: 13, row: 5 },

  // 関東 (316)
  { code: 8, name: '茨城県', shortName: '茨城', region: '関東', lat: 36.3418, lng: 140.4468, totalMunicipalities: 44, col: 14, row: 6 },
  { code: 9, name: '栃木県', shortName: '栃木', region: '関東', lat: 36.5657, lng: 139.8836, totalMunicipalities: 25, col: 13, row: 6 },
  { code: 10, name: '群馬県', shortName: '群馬', region: '関東', lat: 36.3907, lng: 139.0604, totalMunicipalities: 35, col: 12, row: 6 },
  { code: 11, name: '埼玉県', shortName: '埼玉', region: '関東', lat: 35.8569, lng: 139.6489, totalMunicipalities: 63, col: 13, row: 7 },
  { code: 12, name: '千葉県', shortName: '千葉', region: '関東', lat: 35.6051, lng: 140.1233, totalMunicipalities: 54, col: 14, row: 7 },
  { code: 13, name: '東京都', shortName: '東京', region: '関東', lat: 35.6895, lng: 139.6917, totalMunicipalities: 62, col: 13, row: 8 },
  { code: 14, name: '神奈川県', shortName: '神奈川', region: '関東', lat: 35.4475, lng: 139.6423, totalMunicipalities: 33, col: 13, row: 9 },

  // 中部 (316)
  { code: 15, name: '新潟県', shortName: '新潟', region: '中部', lat: 37.9026, lng: 139.0231, totalMunicipalities: 30, col: 12, row: 5 },
  { code: 16, name: '富山県', shortName: '富山', region: '中部', lat: 36.6953, lng: 137.2113, totalMunicipalities: 15, col: 10, row: 5 },
  { code: 17, name: '石川県', shortName: '石川', region: '中部', lat: 36.5947, lng: 136.6256, totalMunicipalities: 19, col: 9, row: 5 },
  { code: 18, name: '福井県', shortName: '福井', region: '中部', lat: 36.0652, lng: 136.2216, totalMunicipalities: 17, col: 9, row: 6 },
  { code: 19, name: '山梨県', shortName: '山梨', region: '中部', lat: 35.6642, lng: 138.5684, totalMunicipalities: 27, col: 12, row: 8 },
  { code: 20, name: '長野県', shortName: '長野', region: '中部', lat: 36.6513, lng: 138.181, totalMunicipalities: 77, col: 11, row: 6 },
  { code: 21, name: '岐阜県', shortName: '岐阜', region: '中部', lat: 35.3912, lng: 136.7223, totalMunicipalities: 42, col: 10, row: 7 },
  { code: 22, name: '静岡県', shortName: '静岡', region: '中部', lat: 34.9769, lng: 138.3831, totalMunicipalities: 35, col: 12, row: 9 },
  { code: 23, name: '愛知県', shortName: '愛知', region: '中部', lat: 35.1802, lng: 136.9066, totalMunicipalities: 54, col: 10, row: 8 },

  // 近畿 (227)
  { code: 24, name: '三重県', shortName: '三重', region: '近畿', lat: 34.7303, lng: 136.5086, totalMunicipalities: 29, col: 9, row: 9 },
  { code: 25, name: '滋賀県', shortName: '滋賀', region: '近畿', lat: 35.0045, lng: 135.8686, totalMunicipalities: 19, col: 9, row: 7 },
  { code: 26, name: '京都府', shortName: '京都', region: '近畿', lat: 35.0212, lng: 135.7556, totalMunicipalities: 26, col: 8, row: 7 },
  { code: 27, name: '大阪府', shortName: '大阪', region: '近畿', lat: 34.6863, lng: 135.52, totalMunicipalities: 43, col: 8, row: 8 },
  { code: 28, name: '兵庫県', shortName: '兵庫', region: '近畿', lat: 34.6913, lng: 135.183, totalMunicipalities: 41, col: 7, row: 7 },
  { code: 29, name: '奈良県', shortName: '奈良', region: '近畿', lat: 34.6851, lng: 135.8327, totalMunicipalities: 39, col: 9, row: 8 },
  { code: 30, name: '和歌山県', shortName: '和歌山', region: '近畿', lat: 34.226, lng: 135.1675, totalMunicipalities: 30, col: 8, row: 9 },

  // 中国 (107)
  { code: 31, name: '鳥取県', shortName: '鳥取', region: '中国', lat: 35.5039, lng: 134.2377, totalMunicipalities: 19, col: 6, row: 7 },
  { code: 32, name: '島根県', shortName: '島根', region: '中国', lat: 35.4723, lng: 133.0505, totalMunicipalities: 19, col: 5, row: 7 },
  { code: 33, name: '岡山県', shortName: '岡山', region: '中国', lat: 34.6618, lng: 133.9344, totalMunicipalities: 27, col: 6, row: 8 },
  { code: 34, name: '広島県', shortName: '広島', region: '中国', lat: 34.3966, lng: 132.4596, totalMunicipalities: 23, col: 5, row: 8 },
  { code: 35, name: '山口県', shortName: '山口', region: '中国', lat: 34.1859, lng: 131.4706, totalMunicipalities: 19, col: 4, row: 8 },

  // 四国 (95)
  { code: 36, name: '徳島県', shortName: '徳島', region: '四国', lat: 34.0658, lng: 134.5593, totalMunicipalities: 24, col: 6, row: 10 },
  { code: 37, name: '香川県', shortName: '香川', region: '四国', lat: 34.3401, lng: 134.0434, totalMunicipalities: 17, col: 6, row: 9 },
  { code: 38, name: '愛媛県', shortName: '愛媛', region: '四国', lat: 33.8416, lng: 132.7657, totalMunicipalities: 20, col: 5, row: 9 },
  { code: 39, name: '高知県', shortName: '高知', region: '四国', lat: 33.5597, lng: 133.5311, totalMunicipalities: 34, col: 5, row: 10 },

  // 九州・沖縄 (274)
  { code: 40, name: '福岡県', shortName: '福岡', region: '九州・沖縄', lat: 33.6064, lng: 130.4183, totalMunicipalities: 60, col: 2, row: 8 },
  { code: 41, name: '佐賀県', shortName: '佐賀', region: '九州・沖縄', lat: 33.2494, lng: 130.2988, totalMunicipalities: 20, col: 1, row: 8 },
  { code: 42, name: '長崎県', shortName: '長崎', region: '九州・沖縄', lat: 32.7448, lng: 129.8737, totalMunicipalities: 21, col: 0, row: 9 },
  { code: 43, name: '熊本県', shortName: '熊本', region: '九州・沖縄', lat: 32.7898, lng: 130.7417, totalMunicipalities: 45, col: 2, row: 9 },
  { code: 44, name: '大分県', shortName: '大分', region: '九州・沖縄', lat: 33.2382, lng: 131.6126, totalMunicipalities: 18, col: 3, row: 8 },
  { code: 45, name: '宮崎県', shortName: '宮崎', region: '九州・沖縄', lat: 31.9111, lng: 131.4239, totalMunicipalities: 26, col: 3, row: 9 },
  { code: 46, name: '鹿児島県', shortName: '鹿児島', region: '九州・沖縄', lat: 31.5602, lng: 130.5581, totalMunicipalities: 43, col: 2, row: 10 },
  { code: 47, name: '沖縄県', shortName: '沖縄', region: '九州・沖縄', lat: 26.2124, lng: 127.6809, totalMunicipalities: 41, col: 0, row: 11 },
];

export const PREFECTURE_BY_CODE: Record<number, PrefectureMeta> = Object.fromEntries(
  PREFECTURES.map((p) => [p.code, p])
);

const ENGLISH_TO_PREF_CODE: Record<string, number> = {
  hokkaido: 1, aomori: 2, iwate: 3, miyagi: 4, akita: 5, yamagata: 6, fukushima: 7,
  ibaraki: 8, tochigi: 9, gunma: 10, saitama: 11, chiba: 12, tokyo: 13, kanagawa: 14,
  niigata: 15, toyama: 16, ishikawa: 17, fukui: 18, yamanashi: 19, nagano: 20, gifu: 21,
  shizuoka: 22, aichi: 23, mie: 24, shiga: 25, kyoto: 26, osaka: 27, hyogo: 28,
  nara: 29, wakayama: 30, tottori: 31, shimane: 32, okayama: 33, hiroshima: 34, yamaguchi: 35,
  tokushima: 36, kagawa: 37, ehime: 38, kochi: 39, fukuoka: 40, saga: 41, nagasaki: 42,
  kumamoto: 43, oita: 44, miyazaki: 45, kagoshima: 46, okinawa: 47,
};

/**
 * 政令指定都市（全国20市）— 行政区（例: 京都市伏見区、札幌市中央区）は全国1,741市区町村基準に合わせて「市」単位へ統合
 */
export const DESIGNATED_CITIES = [
  '札幌市',
  '仙台市',
  'さいたま市',
  '千葉市',
  '横浜市',
  '川崎市',
  '相模原市',
  '新潟市',
  '静岡市',
  '浜松市',
  '名古屋市',
  '京都市',
  '大阪市',
  '堺市',
  '神戸市',
  '岡山市',
  '広島市',
  '北九州市',
  '福岡市',
  '熊本市',
] as const;

/**
 * 東京都特別区（東京23区）— 全国1,741市区町村基準ではそれぞれ独立した1自治体として集計
 */
export const TOKYO_23_WARDS = [
  '千代田区',
  '中央区',
  '港区',
  '新宿区',
  '文京区',
  '台東区',
  '墨田区',
  '江東区',
  '品川区',
  '目黒区',
  '大田区',
  '世田谷区',
  '渋谷区',
  '中野区',
  '杉並区',
  '豊島区',
  '北区',
  '荒川区',
  '板橋区',
  '練馬区',
  '足立区',
  '葛飾区',
  '江戸川区',
] as const;

/**
 * 自治体名内部に「市」「町」「村」を含むため最短マッチで誤分割しやすい市町村の保護リスト
 */
const COMPOUND_MUNICIPALITIES = [
  '四日市市',
  '廿日市市',
  '野々市市',
  '八日市市',
  '十日町市',
  '大町市',
  '町田市',
  '市川市',
  '市原市',
  'いちき串木野市',
  '東村山市',
  '武蔵村山市',
  '羽村市',
  '田村市',
  '大村市',
  '村上市',
  '村山市',
  '市川三郷町',
  '市貝町',
  '余市町',
  '下市町',
  '上市町',
  '大町町',
  '村田町',
  '玉村町',
  '大村',
];

/**
 * Matches a Japanese or English address/state string to a Japan prefecture code (1..47).
 */
export function matchPrefectureFromText(text?: string | null): PrefectureMeta | null {
  if (!text) return null;
  const trimmed = text.trim();
  for (const pref of PREFECTURES) {
    if (trimmed.includes(pref.name)) return pref;
  }
  const lower = trimmed
    .toLowerCase()
    .replace(/[\s-]*(prefecture|metropolis|fu|ken|to|do)\b/g, '')
    .trim();
  const code = ENGLISH_TO_PREF_CODE[lower];
  if (code) return PREFECTURE_BY_CODE[code];
  for (const [eng, c] of Object.entries(ENGLISH_TO_PREF_CODE)) {
    if (lower.includes(eng)) return PREFECTURE_BY_CODE[c];
  }
  return null;
}

/**
 * Normalizes an input municipality or Japanese address string to the 1,741-municipality standard:
 * - Tokyo 23 special wards -> '渋谷区', '新宿区', etc.
 * - 20 Designated cities with wards ('京都市伏見区', '札幌市中央区') -> '京都市', '札幌市'
 * - County + town/village ('空知郡中富良野町', '足柄下郡箱根町') -> '中富良野町', '箱根町'
 */
export function normalizeMunicipalityName(
  rawText?: string | null,
  prefectureCode?: number
): string {
  if (!rawText) return '';
  let s = rawText
    .trim()
    .replace(/^日本[\s,、]*/, '')
    .replace(/〒?\d{3}-?\d{4}[\s,、]*/g, '')
    .trim();

  if (!s) return '';

  // Remove leading prefecture name if present
  for (const p of PREFECTURES) {
    if (s.startsWith(p.name)) {
      if (!prefectureCode) prefectureCode = p.code;
      s = s.slice(p.name.length).trim().replace(/^[,、\s]+/, '');
      break;
    }
  }

  if (!s) return '';

  // 1. Designated Cities (政令指定都市 20市 -> 市単位に統合)
  for (const dc of DESIGNATED_CITIES) {
    if (s.startsWith(dc) || s.includes(dc)) {
      return dc;
    }
  }

  // 2. Tokyo 23 Wards (東京都特別区 -> 区単位)
  if (prefectureCode === 13 || rawText.includes('東京都')) {
    for (const ward of TOKYO_23_WARDS) {
      if (s.startsWith(ward) || s.includes(ward)) {
        return ward;
      }
    }
  }

  // 3. Compound municipality names containing 市/町/村 inside their stem
  for (const cm of COMPOUND_MUNICIPALITIES) {
    if (s.startsWith(cm)) {
      return cm;
    }
  }

  // Split by whitespace / comma to inspect leading address segment
  const firstToken = s.split(/[\s,、]+/)[0] || s;

  for (const cm of COMPOUND_MUNICIPALITIES) {
    if (firstToken.includes(cm)) {
      return cm;
    }
  }

  // 4. Strip county prefix (`〇〇郡`) ONLY when followed by a town/village (`町` or `村`),
  // preserving cities like `郡山市`, `大和郡山市`, `蒲郡市`, `小郡市`.
  const countyTownMatch = firstToken.match(/^[^市町村区]{1,10}?郡([^0-9\s,、]{1,12}?[町村])/);
  if (countyTownMatch) {
    return countyTownMatch[1];
  }

  // If Nominatim placed county in token 0 and town in token 1 (e.g. "空知郡 中富良野町")
  const tokens = s.split(/[\s,、]+/);
  if (tokens.length >= 2 && tokens[0].endsWith('郡')) {
    const second = tokens[1];
    if (second.endsWith('町') || second.endsWith('村')) {
      return second;
    }
    const m2 = second.match(/^([^0-9\s,、]{1,12}?[町村])/);
    if (m2) return m2[1];
  }

  // 5. Standard City / Town / Village extraction (at least 1 char before 市/町/村)
  if (
    firstToken.length >= 2 &&
    (firstToken.endsWith('市') || firstToken.endsWith('町') || firstToken.endsWith('村'))
  ) {
    return firstToken;
  }

  const cityMatch = firstToken.match(/^([^0-9\s,、]{1,12}?市)/);
  if (cityMatch) return cityMatch[1];

  const townVillageMatch = firstToken.match(/^([^0-9\s,、]{1,12}?[町村])/);
  if (townVillageMatch) return townVillageMatch[1];

  return '';
}

export function makeMunicipalityId(prefectureCode: number, normalizedName: string): string {
  return `${prefectureCode}_${normalizedName}`;
}

export const SPOT_CATEGORIES: {
  id: SpotCategory;
  label: string;
  emoji: string;
  color: string;
}[] = [
  { id: 'sightseeing', label: '観光・名所', emoji: '📸', color: '#2563eb' },
  { id: 'gourmet', label: 'グルメ・カフェ', emoji: '🍜', color: '#ea580c' },
  { id: 'onsen', label: '温泉・宿泊', emoji: '♨️', color: '#dc2626' },
  { id: 'nature', label: '自然・絶景', emoji: '🏔️', color: '#16a34a' },
  { id: 'culture', label: '寺社・歴史・文化', emoji: '⛩️', color: '#9333ea' },
  { id: 'activity', label: '体験・レジャー', emoji: '🎡', color: '#0891b2' },
  { id: 'other', label: 'その他', emoji: '📍', color: '#475569' },
];

export const TRANSPORT_OPTIONS: {
  id: TransportType;
  label: string;
  emoji: string;
}[] = [
  { id: 'train', label: '鉄道・新幹線', emoji: '🚄' },
  { id: 'car', label: '車・ドライブ', emoji: '🚗' },
  { id: 'flight', label: '飛行機', emoji: '✈️' },
  { id: 'ship', label: '船・フェリー', emoji: '🚢' },
  { id: 'walk', label: '徒歩・自転車', emoji: '🚶' },
  { id: 'mixed', label: '複合（いろいろ）', emoji: '🧭' },
];

export const TRIP_COLORS = [
  '#2563eb', // Royal Blue
  '#0891b2', // Cyan
  '#059669', // Emerald
  '#d97706', // Amber
  '#e11d48', // Rose
  '#7c3aed', // Violet
  '#db2777', // Pink
  '#4f46e5', // Indigo
];

export const TRIP_EMOJIS = ['✈️', '🚄', '🚗', '⛩️', '♨️', '🏝️', '🏔️', '🍜', '🌸', '🍁', '⛄', '🎒'];

export const PREFECTURE_STATUS_META: Record<
  PrefectureStatus,
  { label: string; points: number; bg: string; border: string; text: string; mapFill: string }
> = {
  stayed: {
    label: '宿泊した',
    points: 4,
    bg: '#fff1f2',
    border: '#f43f5e',
    text: '#be123c',
    mapFill: '#f43f5e',
  },
  visited: {
    label: '訪問・観光',
    points: 3,
    bg: '#eff6ff',
    border: '#3b82f6',
    text: '#1d4ed8',
    mapFill: '#3b82f6',
  },
  passed: {
    label: '通過・乗換',
    points: 1,
    bg: '#fefce8',
    border: '#eab308',
    text: '#a16207',
    mapFill: '#facc15',
  },
  none: {
    label: '未訪問',
    points: 0,
    bg: '#f8fafc',
    border: '#cbd5e1',
    text: '#64748b',
    mapFill: '#e2e8f0',
  },
};

const STATUS_PRIORITY: Record<PrefectureStatus, number> = {
  none: 0,
  passed: 1,
  visited: 2,
  stayed: 3,
};

export interface ComputedMunicipalitySummary {
  id: string;
  prefectureCode: number;
  name: string;
  status: PrefectureStatus;
  manualStatus: PrefectureStatus;
  statusPoints: number;
  spotPoints: number;
  totalPoints: number;
  spots: Spot[];
  memo?: string;
}

export interface ComputedPrefectureSummary {
  code: number;
  status: PrefectureStatus; // Highest status reached within the prefecture
  municipalities: ComputedMunicipalitySummary[];
  conqueredMuniCount: number; // visited or stayed
  passedMuniCount: number;
  totalMunicipalities: number;
  unassignedSpots: Spot[]; // Spots in this prefecture without a municipality name
  muniStatusPoints: number;
  spotBonusPoints: number;
  fallbackPrefPoints: number; // Legacy prefecture-level manual status points when 0 municipalities recorded
  totalPoints: number; // Sum of municipality points (+ unassigned spot points / legacy fallback)
  spotsCount: number;
}

/**
 * Computes municipality-level scores (status 4/3/1/0pt + 1pt per spot) and rolls them up
 * into each of the 47 prefectures as well as nationwide totals.
 */
export function calculateTravelScore(
  spots: Spot[],
  prefectureRecords: Record<number, PrefectureRecord>,
  municipalityRecords: Record<string, MunicipalityRecord> = {}
) {
  const spotsByPref: Record<number, Spot[]> = {};
  let overseasSpotCount = 0;

  for (const s of spots) {
    if (s.prefectureCode && s.prefectureCode >= 1 && s.prefectureCode <= 47) {
      if (!spotsByPref[s.prefectureCode]) spotsByPref[s.prefectureCode] = [];
      spotsByPref[s.prefectureCode].push(s);
    } else {
      overseasSpotCount++;
    }
  }

  // Group manual municipality records by prefectureCode
  const manualMunisByPref: Record<number, Record<string, MunicipalityRecord>> = {};
  for (const rec of Object.values(municipalityRecords)) {
    if (rec.prefectureCode >= 1 && rec.prefectureCode <= 47 && rec.name) {
      const norm = normalizeMunicipalityName(rec.name, rec.prefectureCode) || rec.name.trim();
      if (!manualMunisByPref[rec.prefectureCode]) {
        manualMunisByPref[rec.prefectureCode] = {};
      }
      manualMunisByPref[rec.prefectureCode][norm] = { ...rec, name: norm };
    }
  }

  const prefectureSummaries: Record<number, ComputedPrefectureSummary> = {};
  const effectiveStatuses: Record<number, PrefectureStatus> = {};

  let stayedPrefCount = 0;
  let visitedPrefCount = 0;
  let passedPrefCount = 0;

  let conqueredMuniCount = 0;
  let passedMuniCount = 0;
  let stayedMuniCount = 0;
  let visitedMuniCount = 0;

  let totalMuniStatusScore = 0;
  let totalDomesticSpotScore = 0;
  let totalFallbackPrefScore = 0;

  for (const p of PREFECTURES) {
    const prefSpots = spotsByPref[p.code] || [];
    const manualMuniMap = manualMunisByPref[p.code] || {};

    // Group prefecture spots by normalized municipality name
    const spotsByMuniName: Record<string, Spot[]> = {};
    const unassignedSpots: Spot[] = [];

    for (const sp of prefSpots) {
      const muniName =
        normalizeMunicipalityName(sp.municipality, p.code) ||
        normalizeMunicipalityName(sp.address, p.code);
      if (muniName) {
        if (!spotsByMuniName[muniName]) spotsByMuniName[muniName] = [];
        spotsByMuniName[muniName].push(sp);
      } else {
        unassignedSpots.push(sp);
      }
    }

    const allMuniNames = new Set<string>([
      ...Object.keys(manualMuniMap),
      ...Object.keys(spotsByMuniName),
    ]);

    const muniSummaries: ComputedMunicipalitySummary[] = [];
    let prefMuniStatusPts = 0;
    let prefSpotPts = unassignedSpots.length; // +1pt even if municipality wasn't specified
    let prefConqueredMuni = 0;
    let prefPassedMuni = 0;
    let highestStatus: PrefectureStatus = 'none';

    for (const mName of allMuniNames) {
      const mSpots = spotsByMuniName[mName] || [];
      const manualRec = manualMuniMap[mName];
      const manualSt: PrefectureStatus = manualRec?.status || 'none';

      let autoSt: PrefectureStatus = 'none';
      if (mSpots.length > 0) {
        autoSt = mSpots.some((s) => s.category === 'onsen') ? 'stayed' : 'visited';
      }

      const effectiveSt: PrefectureStatus =
        STATUS_PRIORITY[manualSt] >= STATUS_PRIORITY[autoSt] ? manualSt : autoSt;

      if (effectiveSt === 'none' && mSpots.length === 0) {
        continue;
      }

      const stPts = PREFECTURE_STATUS_META[effectiveSt].points;
      const spPts = mSpots.length;
      const totPts = stPts + spPts;

      prefMuniStatusPts += stPts;
      prefSpotPts += spPts;

      if (effectiveSt === 'stayed') {
        prefConqueredMuni++;
        stayedMuniCount++;
      } else if (effectiveSt === 'visited') {
        prefConqueredMuni++;
        visitedMuniCount++;
      } else if (effectiveSt === 'passed') {
        prefPassedMuni++;
        passedMuniCount++;
      }

      if (STATUS_PRIORITY[effectiveSt] > STATUS_PRIORITY[highestStatus]) {
        highestStatus = effectiveSt;
      }

      muniSummaries.push({
        id: makeMunicipalityId(p.code, mName),
        prefectureCode: p.code,
        name: mName,
        status: effectiveSt,
        manualStatus: manualSt,
        statusPoints: stPts,
        spotPoints: spPts,
        totalPoints: totPts,
        spots: mSpots,
        memo: manualRec?.memo,
      });
    }

    // Sort municipalities by totalPoints desc, then name
    muniSummaries.sort(
      (a, b) => b.totalPoints - a.totalPoints || a.name.localeCompare(b.name, 'ja')
    );

    // Check unassigned spots or legacy prefecture-level manual status if no municipalities exist yet
    const legacyPrefManual = prefectureRecords[p.code]?.status || 'none';
    if (unassignedSpots.length > 0) {
      const unSt: PrefectureStatus = unassignedSpots.some((s) => s.category === 'onsen')
        ? 'stayed'
        : 'visited';
      if (STATUS_PRIORITY[unSt] > STATUS_PRIORITY[highestStatus]) {
        highestStatus = unSt;
      }
    }
    if (STATUS_PRIORITY[legacyPrefManual] > STATUS_PRIORITY[highestStatus]) {
      highestStatus = legacyPrefManual;
    }

    // If a prefecture has 0 named municipalities, retain legacy prefecture base points so old records don't drop to 0
    const fallbackPrefPoints =
      muniSummaries.length === 0 && highestStatus !== 'none'
        ? PREFECTURE_STATUS_META[highestStatus].points
        : 0;

    const prefTotalPoints = prefMuniStatusPts + prefSpotPts + fallbackPrefPoints;

    effectiveStatuses[p.code] = highestStatus;
    if (highestStatus === 'stayed') stayedPrefCount++;
    else if (highestStatus === 'visited') visitedPrefCount++;
    else if (highestStatus === 'passed') passedPrefCount++;

    conqueredMuniCount += prefConqueredMuni;
    totalMuniStatusScore += prefMuniStatusPts;
    totalDomesticSpotScore += prefSpotPts;
    totalFallbackPrefScore += fallbackPrefPoints;

    prefectureSummaries[p.code] = {
      code: p.code,
      status: highestStatus,
      municipalities: muniSummaries,
      conqueredMuniCount: prefConqueredMuni,
      passedMuniCount: prefPassedMuni,
      totalMunicipalities: p.totalMunicipalities,
      unassignedSpots,
      muniStatusPoints: prefMuniStatusPts,
      spotBonusPoints: prefSpotPts,
      fallbackPrefPoints,
      totalPoints: prefTotalPoints,
      spotsCount: prefSpots.length,
    };
  }

  const japanTotalScore = totalMuniStatusScore + totalDomesticSpotScore + totalFallbackPrefScore;
  const spotBonusScore = totalDomesticSpotScore + overseasSpotCount;
  const prefBaseScore = totalMuniStatusScore + totalFallbackPrefScore;
  const totalScore = japanTotalScore + overseasSpotCount;

  const conqueredCount = stayedPrefCount + visitedPrefCount;
  const touchedCount = conqueredCount + passedPrefCount;
  const percent = Math.round((conqueredCount / 47) * 100);
  const muniPercent = Math.round((conqueredMuniCount / TOTAL_JAPAN_MUNICIPALITIES) * 1000) / 10;

  return {
    spotsByPref,
    prefectureSummaries,
    effectiveStatuses,
    stayed: stayedPrefCount,
    visited: visitedPrefCount,
    passed: passedPrefCount,
    conqueredCount,
    touchedCount,
    percent,
    conqueredMuniCount,
    stayedMuniCount,
    visitedMuniCount,
    passedMuniCount,
    muniPercent,
    prefBaseScore,
    spotBonusScore,
    overseasSpotCount,
    japanTotalScore,
    totalScore,
  };
}
