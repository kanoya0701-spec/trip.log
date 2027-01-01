export type SpotCategory =
  | 'sightseeing'
  | 'gourmet'
  | 'onsen'
  | 'nature'
  | 'culture'
  | 'activity'
  | 'other';

export type TransportType =
  | 'train'
  | 'car'
  | 'flight'
  | 'ship'
  | 'walk'
  | 'mixed';

export type PrefectureStatus = 'none' | 'passed' | 'visited' | 'stayed';

export interface Trip {
  id: string;
  title: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  color: string;
  coverEmoji?: string;
  transport?: TransportType;
  createdAt: number;
  updatedAt: number;
}

export interface Spot {
  id: string;
  name: string;
  lat: number;
  lng: number;
  country?: string;
  countryCode?: string;
  prefectureCode?: number; // 1..47 for Japan, 0 for overseas
  prefectureName?: string;
  municipality?: string; // 全国1,741市区町村名（例: 京都市, 渋谷区, 中富良野町）
  address?: string;
  visitedDate?: string;
  tripId?: string;
  orderInTrip?: number;
  category?: SpotCategory;
  rating?: number;
  memo?: string;
  photoDataUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export interface PrefectureRecord {
  code: number; // 1..47
  status: PrefectureStatus;
  memo?: string;
  updatedAt: number;
}

export interface MunicipalityRecord {
  id: string; // `${prefectureCode}_${name}`
  prefectureCode: number; // 1..47
  name: string; // Normalized municipality name (全国1,741市区町村基準)
  status: PrefectureStatus;
  memo?: string;
  updatedAt: number;
}

export type MapLayerStyle = 'osm' | 'gsi' | 'satellite' | 'dark';
