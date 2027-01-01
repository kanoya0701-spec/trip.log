import { PrefectureRecord, PrefectureStatus, Spot, SpotCategory, TransportType } from '../types';

export interface PrefectureMeta {
  code: number;
  name: string;
  shortName: string;
  region: string;
  lat: number;
  lng: number;
  // Grid coordinates (col: 0..14, row: 0..12) for the visual Japan tile map
  col: number;
  row: number;
}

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
  // 北海道・東北
  { code: 1, name: '北海道', shortName: '北海道', region: '北海道・東北', lat: 43.0642, lng: 141.3469, col: 13, row: 0 },
  { code: 2, name: '青森県', shortName: '青森', region: '北海道・東北', lat: 40.8244, lng: 140.74, col: 13, row: 2 },
  { code: 3, name: '岩手県', shortName: '岩手', region: '北海道・東北', lat: 39.7036, lng: 141.1527, col: 14, row: 3 },
  { code: 4, name: '宮城県', shortName: '宮城', region: '北海道・東北', lat: 38.2688, lng: 140.8721, col: 14, row: 4 },
  { code: 5, name: '秋田県', shortName: '秋田', region: '北海道・東北', lat: 39.7186, lng: 140.1024, col: 13, row: 3 },
  { code: 6, name: '山形県', shortName: '山形', region: '北海道・東北', lat: 38.2404, lng: 140.3633, col: 13, row: 4 },
  { code: 7, name: '福島県', shortName: '福島', region: '北海道・東北', lat: 37.7503, lng: 140.4676, col: 13, row: 5 },

  // 関東
  { code: 8, name: '茨城県', shortName: '茨城', region: '関東', lat: 36.3418, lng: 140.4468, col: 14, row: 6 },
  { code: 9, name: '栃木県', shortName: '栃木', region: '関東', lat: 36.5657, lng: 139.8836, col: 13, row: 6 },
  { code: 10, name: '群馬県', shortName: '群馬', region: '関東', lat: 36.3907, lng: 139.0604, col: 12, row: 6 },
  { code: 11, name: '埼玉県', shortName: '埼玉', region: '関東', lat: 35.8569, lng: 139.6489, col: 13, row: 7 },
  { code: 12, name: '千葉県', shortName: '千葉', region: '関東', lat: 35.6051, lng: 140.1233, col: 14, row: 7 },
  { code: 13, name: '東京都', shortName: '東京', region: '関東', lat: 35.6895, lng: 139.6917, col: 13, row: 8 },
  { code: 14, name: '神奈川県', shortName: '神奈川', region: '関東', lat: 35.4475, lng: 139.6423, col: 13, row: 9 },

  // 中部
  { code: 15, name: '新潟県', shortName: '新潟', region: '中部', lat: 37.9026, lng: 139.0231, col: 12, row: 5 },
  { code: 16, name: '富山県', shortName: '富山', region: '中部', lat: 36.6953, lng: 137.2113, col: 10, row: 5 },
  { code: 17, name: '石川県', shortName: '石川', region: '中部', lat: 36.5947, lng: 136.6256, col: 9, row: 5 },
  { code: 18, name: '福井県', shortName: '福井', region: '中部', lat: 36.0652, lng: 136.2216, col: 9, row: 6 },
  { code: 19, name: '山梨県', shortName: '山梨', region: '中部', lat: 35.6642, lng: 138.5684, col: 12, row: 8 },
  { code: 20, name: '長野県', shortName: '長野', region: '中部', lat: 36.6513, lng: 138.181, col: 11, row: 6 },
  { code: 21, name: '岐阜県', shortName: '岐阜', region: '中部', lat: 35.3912, lng: 136.7223, col: 10, row: 7 },
  { code: 22, name: '静岡県', shortName: '静岡', region: '中部', lat: 34.9769, lng: 138.3831, col: 12, row: 9 },
  { code: 23, name: '愛知県', shortName: '愛知', region: '中部', lat: 35.1802, lng: 136.9066, col: 10, row: 8 },

  // 近畿
  { code: 24, name: '三重県', shortName: '三重', region: '近畿', lat: 34.7303, lng: 136.5086, col: 9, row: 9 },
  { code: 25, name: '滋賀県', shortName: '滋賀', region: '近畿', lat: 35.0045, lng: 135.8686, col: 9, row: 7 },
  { code: 26, name: '京都府', shortName: '京都', region: '近畿', lat: 35.0212, lng: 135.7556, col: 8, row: 7 },
  { code: 27, name: '大阪府', shortName: '大阪', region: '近畿', lat: 34.6863, lng: 135.52, col: 8, row: 8 },
  { code: 28, name: '兵庫県', shortName: '兵庫', region: '近畿', lat: 34.6913, lng: 135.183, col: 7, row: 7 },
  { code: 29, name: '奈良県', shortName: '奈良', region: '近畿', lat: 34.6851, lng: 135.8327, col: 9, row: 8 },
  { code: 30, name: '和歌山県', shortName: '和歌山', region: '近畿', lat: 34.226, lng: 135.1675, col: 8, row: 9 },

  // 中国
  { code: 31, name: '鳥取県', shortName: '鳥取', region: '中国', lat: 35.5039, lng: 134.2377, col: 6, row: 7 },
  { code: 32, name: '島根県', shortName: '島根', region: '中国', lat: 35.4723, lng: 133.0505, col: 5, row: 7 },
  { code: 33, name: '岡山県', shortName: '岡山', region: '中国', lat: 34.6618, lng: 133.9344, col: 6, row: 8 },
  { code: 34, name: '広島県', shortName: '広島', region: '中国', lat: 34.3966, lng: 132.4596, col: 5, row: 8 },
  { code: 35, name: '山口県', shortName: '山口', region: '中国', lat: 34.1859, lng: 131.4706, col: 4, row: 8 },

  // 四国
  { code: 36, name: '徳島県', shortName: '徳島', region: '四国', lat: 34.0658, lng: 134.5593, col: 6, row: 10 },
  { code: 37, name: '香川県', shortName: '香川', region: '四国', lat: 34.3401, lng: 134.0434, col: 6, row: 9 },
  { code: 38, name: '愛媛県', shortName: '愛媛', region: '四国', lat: 33.8416, lng: 132.7657, col: 5, row: 9 },
  { code: 39, name: '高知県', shortName: '高知', region: '四国', lat: 33.5597, lng: 133.5311, col: 5, row: 10 },

  // 九州・沖縄
  { code: 40, name: '福岡県', shortName: '福岡', region: '九州・沖縄', lat: 33.6064, lng: 130.4183, col: 2, row: 8 },
  { code: 41, name: '佐賀県', shortName: '佐賀', region: '九州・沖縄', lat: 33.2494, lng: 130.2988, col: 1, row: 8 },
  { code: 42, name: '長崎県', shortName: '長崎', region: '九州・沖縄', lat: 32.7448, lng: 129.8737, col: 0, row: 9 },
  { code: 43, name: '熊本県', shortName: '熊本', region: '九州・沖縄', lat: 32.7898, lng: 130.7417, col: 2, row: 9 },
  { code: 44, name: '大分県', shortName: '大分', region: '九州・沖縄', lat: 33.2382, lng: 131.6126, col: 3, row: 8 },
  { code: 45, name: '宮崎県', shortName: '宮崎', region: '九州・沖縄', lat: 31.9111, lng: 131.4239, col: 3, row: 9 },
  { code: 46, name: '鹿児島県', shortName: '鹿児島', region: '九州・沖縄', lat: 31.5602, lng: 130.5581, col: 2, row: 10 },
  { code: 47, name: '沖縄県', shortName: '沖縄', region: '九州・沖縄', lat: 26.2124, lng: 127.6809, col: 0, row: 11 },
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
 * Matches a Japanese or English address/state string to a Japan prefecture code (1..47).
 */
export function matchPrefectureFromText(text?: string | null): PrefectureMeta | null {
  if (!text) return null;
  const trimmed = text.trim();
  for (const pref of PREFECTURES) {
    if (trimmed.includes(pref.name)) return pref;
  }
  const lower = trimmed.toLowerCase().replace(/[\s-]*(prefecture|metropolis|fu|ken|to|do)\b/g, '').trim();
  const code = ENGLISH_TO_PREF_CODE[lower];
  if (code) return PREFECTURE_BY_CODE[code];
  for (const [eng, c] of Object.entries(ENGLISH_TO_PREF_CODE)) {
    if (lower.includes(eng)) return PREFECTURE_BY_CODE[c];
  }
  return null;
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

/**
 * Computes effective 47-prefecture statuses, prefecture base points (経県値),
 * +1pt bonus per registered sightseeing spot, and total travel score.
 */
export function calculateTravelScore(
  spots: Spot[],
  prefectureRecords: Record<number, PrefectureRecord>
) {
  const spotsByPref: Record<number, Spot[]> = {};
  for (const s of spots) {
    if (s.prefectureCode && s.prefectureCode >= 1 && s.prefectureCode <= 47) {
      if (!spotsByPref[s.prefectureCode]) spotsByPref[s.prefectureCode] = [];
      spotsByPref[s.prefectureCode].push(s);
    }
  }

  const effectiveStatuses: Record<number, PrefectureStatus> = {};
  let stayed = 0;
  let visited = 0;
  let passed = 0;
  let prefBaseScore = 0;

  for (const p of PREFECTURES) {
    const manual = prefectureRecords[p.code]?.status || 'none';
    const prefSpots = spotsByPref[p.code] || [];
    let autoStatus: PrefectureStatus = 'none';
    if (prefSpots.length > 0) {
      const hasOnsenStay = prefSpots.some((s) => s.category === 'onsen');
      autoStatus = hasOnsenStay ? 'stayed' : 'visited';
    }
    const st = STATUS_PRIORITY[manual] >= STATUS_PRIORITY[autoStatus] ? manual : autoStatus;
    effectiveStatuses[p.code] = st;
    prefBaseScore += PREFECTURE_STATUS_META[st].points;
    if (st === 'stayed') stayed++;
    else if (st === 'visited') visited++;
    else if (st === 'passed') passed++;
  }

  // +1pt for every sightseeing / travel spot entered
  const spotBonusScore = spots.length;
  const totalScore = prefBaseScore + spotBonusScore;
  const conqueredCount = stayed + visited;
  const touchedCount = stayed + visited + passed;
  const percent = Math.round((conqueredCount / 47) * 100);

  return {
    spotsByPref,
    effectiveStatuses,
    stayed,
    visited,
    passed,
    conqueredCount,
    touchedCount,
    percent,
    prefBaseScore,
    spotBonusScore,
    totalScore,
  };
}
