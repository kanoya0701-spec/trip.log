import React, { useMemo, useState } from 'react';
import { Award, Building2, Loader2, MapPin, Plus, Search, Sparkles, X } from 'lucide-react';
import {
  calculateTravelScore,
  normalizeMunicipalityName,
  PREFECTURES,
  PREFECTURE_STATUS_META,
  PrefectureMeta,
  REGIONS,
  TOTAL_JAPAN_MUNICIPALITIES,
} from '../data/prefectures';
import { MunicipalityRecord, PrefectureRecord, PrefectureStatus, Spot } from '../types';
import { searchMunicipalitiesInPrefecture } from '../utils/geo';

interface PrefectureDashboardProps {
  spots: Spot[];
  prefectureRecords: Record<number, PrefectureRecord>;
  municipalityRecords: Record<string, MunicipalityRecord>;
  onUpdatePrefecture: (code: number, status: PrefectureStatus, memo?: string) => Promise<void>;
  onUpdateMunicipality: (
    prefectureCode: number,
    municipalityName: string,
    status: PrefectureStatus,
    memo?: string
  ) => Promise<void>;
  onJumpToPrefectureOnMap: (pref: PrefectureMeta) => void;
  onSelectSpotFromDashboard: (spot: Spot) => void;
  onClose?: () => void;
}

export const PrefectureDashboard: React.FC<PrefectureDashboardProps> = ({
  spots,
  prefectureRecords,
  municipalityRecords,
  onUpdatePrefecture,
  onUpdateMunicipality,
  onJumpToPrefectureOnMap,
  onSelectSpotFromDashboard,
  onClose,
}) => {
  const [activePrefCode, setActivePrefCode] = useState<number | null>(null);
  const [memoDraft, setMemoDraft] = useState('');
  const [saving, setSaving] = useState(false);

  // Add municipality form state inside selected prefecture
  const [newMuniInput, setNewMuniInput] = useState('');
  const [newMuniStatus, setNewMuniStatus] = useState<PrefectureStatus>('visited');
  const [muniSuggestions, setMuniSuggestions] = useState<string[]>([]);
  const [searchingMuni, setSearchingMuni] = useState(false);

  const scoreData = useMemo(
    () => calculateTravelScore(spots, prefectureRecords, municipalityRecords),
    [spots, prefectureRecords, municipalityRecords]
  );

  const { prefectureSummaries, effectiveStatuses } = scoreData;

  const activePref = activePrefCode
    ? PREFECTURES.find((p) => p.code === activePrefCode) || null
    : null;
  const activeSummary = activePref ? prefectureSummaries[activePref.code] : null;

  const handleOpenPref = (p: PrefectureMeta) => {
    setActivePrefCode(p.code);
    setMemoDraft(prefectureRecords[p.code]?.memo || '');
    setNewMuniInput('');
    setMuniSuggestions([]);
  };

  const handleSearchMuniSuggestions = async () => {
    if (!activePref || !newMuniInput.trim()) return;
    setSearchingMuni(true);
    try {
      const list = await searchMunicipalitiesInPrefecture(
        activePref.name,
        activePref.code,
        newMuniInput
      );
      setMuniSuggestions(list);
    } finally {
      setSearchingMuni(false);
    }
  };

  const handleAddMunicipality = async (rawName?: string) => {
    if (!activePref) return;
    const target = (rawName ?? newMuniInput).trim();
    if (!target) return;
    const normalized = normalizeMunicipalityName(target, activePref.code) || target;
    setSaving(true);
    try {
      await onUpdateMunicipality(activePref.code, normalized, newMuniStatus);
      setNewMuniInput('');
      setMuniSuggestions([]);
    } finally {
      setSaving(false);
    }
  };

  const handleChangeMuniStatus = async (muniName: string, status: PrefectureStatus) => {
    if (!activePref) return;
    setSaving(true);
    try {
      await onUpdateMunicipality(activePref.code, muniName, status);
    } finally {
      setSaving(false);
    }
  };

  const handleSavePrefMemo = async () => {
    if (!activePref) return;
    const currentManual = prefectureRecords[activePref.code]?.status || 'none';
    setSaving(true);
    try {
      await onUpdatePrefecture(activePref.code, currentManual, memoDraft);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pref-dashboard">
      <div className="pref-dashboard-header">
        <div>
          <div className="pref-badge-row">
            <Award size={18} className="text-amber" />
            <span>都道府県 × 全国1,741市区町村 制覇＆積み上げスコア</span>
          </div>
          <h2>県＋市区町村別 旅のスコアボード</h2>
        </div>
        {onClose && (
          <button className="icon-btn" onClick={onClose} aria-label="閉じる">
            <X size={20} />
          </button>
        )}
      </div>

      {/* Top KPI Cards */}
      <div className="pref-kpi-grid">
        <div className="pref-kpi-card highlight">
          <div className="kpi-label">都道府県 制覇数（訪問・宿泊）</div>
          <div className="kpi-value">
            <span className="kpi-big">{scoreData.conqueredCount}</span>
            <span className="kpi-sub">
              {' '}
              / 47 県 ({scoreData.percent}%)
            </span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${scoreData.percent}%` }} />
          </div>
          <div className="kpi-breakdown" style={{ marginTop: 8 }}>
            <span className="dot stayed" /> 宿泊 {scoreData.stayed}県
            <span className="dot visited" /> 訪問 {scoreData.visited}県
            <span className="dot passed" /> 通過 {scoreData.passed}県
          </div>
        </div>

        <div className="pref-kpi-card">
          <div className="kpi-label">全国1,741市区町村 制覇数（政令市は市単位・東京23区は区単位）</div>
          <div className="kpi-value">
            <span className="kpi-big">{scoreData.conqueredMuniCount}</span>
            <span className="kpi-sub">
              {' '}
              / {TOTAL_JAPAN_MUNICIPALITIES.toLocaleString()} ({scoreData.muniPercent}%)
            </span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${Math.min(100, Math.max(scoreData.conqueredMuniCount > 0 ? 1.5 : 0, scoreData.muniPercent))}%` }}
            />
          </div>
          <div className="kpi-breakdown" style={{ marginTop: 8 }}>
            <span className="dot stayed" /> 宿泊 {scoreData.stayedMuniCount}
            <span className="dot visited" /> 訪問 {scoreData.visitedMuniCount}
            <span className="dot passed" /> 通過 {scoreData.passedMuniCount}
          </div>
        </div>

        <div className="pref-kpi-card">
          <div className="kpi-label">総合スコア（各県の市区町村ステータス ＋ 観光地 +1pt 合計）</div>
          <div className="kpi-value">
            <span className="kpi-big">{scoreData.totalScore}</span>
            <span className="kpi-sub"> pt</span>
          </div>
          <div className="kpi-breakdown" style={{ marginBottom: 4 }}>
            <span>市区町村 {scoreData.prefBaseScore}pt</span>
            <span>＋</span>
            <span className="spot-bonus-highlight">
              観光地 +{scoreData.spotBonusScore}pt（{spots.length}件）
            </span>
          </div>
          <div className="kpi-hint">
            <Sparkles size={13} /> 市区町村ごとのポイント合計が各都道府県のスコアになります
          </div>
        </div>
      </div>

      <div className="pref-main-layout">
        {/* Visual Japan Tile Map showing per-prefecture accumulated score */}
        <div className="japan-tile-map-panel">
          <div className="tile-map-header">
            <h3>都道府県別スコアマップ（タイルをタップして市区町村内訳を表示）</h3>
            <div className="tile-legend">
              {(['stayed', 'visited', 'passed', 'none'] as PrefectureStatus[]).map((st) => (
                <span key={st} className="legend-item">
                  <i style={{ background: PREFECTURE_STATUS_META[st].mapFill }} />
                  {PREFECTURE_STATUS_META[st].label}
                </span>
              ))}
            </div>
          </div>

          <div className="japan-grid-wrapper">
            <div className="japan-grid">
              {PREFECTURES.map((p) => {
                const st = effectiveStatuses[p.code];
                const meta = PREFECTURE_STATUS_META[st];
                const summary = prefectureSummaries[p.code];
                const prefPts = summary.totalPoints;
                const isSelected = activePrefCode === p.code;
                return (
                  <button
                    key={p.code}
                    type="button"
                    onClick={() => handleOpenPref(p)}
                    className={`japan-tile status-${st} ${isSelected ? 'selected' : ''} ${
                      p.code === 1 ? 'tile-hokkaido' : ''
                    } ${p.code === 47 ? 'tile-okinawa' : ''}`}
                    style={{
                      gridColumn: p.code === 1 ? '13 / span 3' : p.col + 1,
                      gridRow: p.code === 1 ? '1 / span 2' : p.row + 1,
                      backgroundColor: meta.mapFill,
                      color: st === 'none' || st === 'passed' ? '#1e293b' : '#ffffff',
                    }}
                    title={`${p.name}: スコア ${prefPts}pt（制覇市区町村 ${summary.conqueredMuniCount}/${p.totalMunicipalities}・観光地 ${summary.spotsCount}件）`}
                  >
                    <span className="tile-name">{p.shortName}</span>
                    {prefPts > 0 && <span className="tile-count">{prefPts}pt</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Selected Prefecture Municipality Breakdown or Regional Prefecture Score List */}
        <div className="pref-inspector-panel">
          {activePref && activeSummary ? (
            <div className="pref-detail-card">
              <div className="pref-detail-top">
                <div>
                  <div className="pref-title-pills">
                    <span className="region-pill">{activePref.region}</span>
                    <span className="pref-points-pill">
                      県スコア {activeSummary.totalPoints} pt
                    </span>
                    <span className="muni-count-pill">
                      <Building2 size={12} /> {activeSummary.conqueredMuniCount} /{' '}
                      {activePref.totalMunicipalities} 市区町村
                    </span>
                  </div>
                  <h3>{activePref.name}（市区町村別スコア内訳）</h3>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn-outline-sm"
                    onClick={() => onJumpToPrefectureOnMap(activePref)}
                  >
                    <MapPin size={14} /> 地図
                  </button>
                  <button
                    type="button"
                    className="icon-btn-sm"
                    title="地方一覧に戻る"
                    onClick={() => setActivePrefCode(null)}
                  >
                    <X size={17} />
                  </button>
                </div>
              </div>

              {/* Add Municipality inside Active Prefecture */}
              <div className="muni-add-box">
                <label className="field-label">
                  {activePref.name}の市区町村を追加してステータス記録（スポット未登録でもOK）
                </label>
                <div className="muni-add-row">
                  <input
                    type="text"
                    value={newMuniInput}
                    onChange={(e) => setNewMuniInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddMunicipality();
                      }
                    }}
                    placeholder={
                      activePref.code === 13
                        ? '例: 渋谷区 / 新宿区 / 八王子市'
                        : `例: ${activePref.shortName}内の市・町・村名`
                    }
                  />
                  <select
                    value={newMuniStatus}
                    onChange={(e) => setNewMuniStatus(e.target.value as PrefectureStatus)}
                  >
                    <option value="stayed">宿泊 (4pt)</option>
                    <option value="visited">訪問 (3pt)</option>
                    <option value="passed">通過 (1pt)</option>
                  </select>
                  <button
                    type="button"
                    className="btn-outline-sm"
                    disabled={searchingMuni || !newMuniInput.trim()}
                    onClick={handleSearchMuniSuggestions}
                    title="自治体名候補を検索"
                  >
                    {searchingMuni ? <Loader2 size={14} className="spin" /> : <Search size={14} />}
                  </button>
                  <button
                    type="button"
                    className="btn-primary-sm"
                    disabled={saving || !newMuniInput.trim()}
                    onClick={() => handleAddMunicipality()}
                  >
                    <Plus size={14} /> 追加
                  </button>
                </div>

                {muniSuggestions.length > 0 && (
                  <div className="muni-suggest-chips">
                    <small>候補をタップして追加:</small>
                    {muniSuggestions.map((m) => (
                      <button
                        key={m}
                        type="button"
                        className="choice-chip"
                        onClick={() => handleAddMunicipality(m)}
                      >
                        + {m}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Recorded Municipalities List */}
              <div className="muni-cards-section">
                <label className="field-label">
                  記録済み市区町村 ({activeSummary.municipalities.length} 自治体 ・ 計{' '}
                  {activeSummary.muniStatusPoints + activeSummary.spotBonusPoints} pt)
                </label>

                {activeSummary.municipalities.length === 0 ? (
                  <div className="empty-mini">
                    まだ {activePref.name} の市区町村記録がありません。地図で観光地をピン留めすると自動的に市区町村が判定されてスコアが積み上がります（上の欄から市区町村を直接追加することもできます）。
                  </div>
                ) : (
                  <div className="muni-cards-list">
                    {activeSummary.municipalities.map((m) => {
                      const stMeta = PREFECTURE_STATUS_META[m.status];
                      return (
                        <div key={m.id} className="muni-item-card">
                          <div className="muni-item-header">
                            <div className="muni-item-title">
                              <strong>{m.name}</strong>
                              <span
                                className="muni-status-tag"
                                style={{
                                  backgroundColor: stMeta.bg,
                                  borderColor: stMeta.border,
                                  color: stMeta.text,
                                }}
                              >
                                {stMeta.label} {m.statusPoints}pt
                              </span>
                              {m.spotPoints > 0 && (
                                <span className="spot-plus-one">観光地 +{m.spotPoints}pt</span>
                              )}
                            </div>
                            <span className="muni-total-badge">{m.totalPoints} pt</span>
                          </div>

                          {/* Inline Municipality Status Switcher */}
                          <div className="muni-inline-statuses">
                            {(['stayed', 'visited', 'passed', 'none'] as PrefectureStatus[]).map(
                              (st) => {
                                const meta = PREFECTURE_STATUS_META[st];
                                const isCurrent = m.status === st;
                                // If spots exist in this municipality, minimum effective status is visited
                                const disabledByAuto =
                                  m.spots.length > 0 && (st === 'none' || st === 'passed');
                                return (
                                  <button
                                    key={st}
                                    type="button"
                                    disabled={saving || disabledByAuto}
                                    onClick={() => handleChangeMuniStatus(m.name, st)}
                                    className={`muni-st-btn ${isCurrent ? 'active' : ''}`}
                                    style={
                                      isCurrent
                                        ? {
                                            backgroundColor: meta.bg,
                                            borderColor: meta.border,
                                            color: meta.text,
                                          }
                                        : undefined
                                    }
                                    title={
                                      disabledByAuto
                                        ? '観光地が登録されているため訪問以上になります'
                                        : `${meta.label} (${meta.points}pt)`
                                    }
                                  >
                                    {st === 'none' ? '未訪問' : `${meta.label.slice(0, 2)} ${meta.points}pt`}
                                  </button>
                                );
                              }
                            )}
                          </div>

                          {/* Spots inside this Municipality */}
                          {m.spots.length > 0 && (
                            <ul className="muni-spot-sublist">
                              {m.spots.map((sp) => (
                                <li key={sp.id}>
                                  <button
                                    type="button"
                                    className="pref-spot-row"
                                    onClick={() => onSelectSpotFromDashboard(sp)}
                                  >
                                    <span className="pref-spot-name">📍 {sp.name}</span>
                                    <span className="pref-spot-right">
                                      <span className="spot-plus-one">+1pt</span>
                                      {sp.visitedDate && (
                                        <span className="pref-spot-date">{sp.visitedDate}</span>
                                      )}
                                    </span>
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {activeSummary.unassignedSpots.length > 0 && (
                  <div className="muni-unassigned-box">
                    <label className="field-label">
                      市区町村未設定のスポット (+{activeSummary.unassignedSpots.length}pt)
                    </label>
                    <ul>
                      {activeSummary.unassignedSpots.map((sp) => (
                        <li key={sp.id}>
                          <button
                            type="button"
                            className="pref-spot-row"
                            onClick={() => onSelectSpotFromDashboard(sp)}
                          >
                            <span className="pref-spot-name">{sp.name}</span>
                            <span className="spot-plus-one">+1pt</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="pref-memo-box">
                <label className="field-label">{activePref.name}全体の思い出ひとことメモ</label>
                <textarea
                  rows={2}
                  value={memoDraft}
                  onChange={(e) => setMemoDraft(e.target.value)}
                  placeholder="例: 家族旅行で温泉めぐり、海鮮丼が最高だった！"
                />
                <button
                  type="button"
                  className="btn-primary-sm"
                  disabled={saving}
                  onClick={handleSavePrefMemo}
                >
                  メモを保存
                </button>
              </div>
            </div>
          ) : (
            <div className="regional-summary-list">
              <h3>地方・都道府県別スコア＆市区町村制覇</h3>
              <p className="inspector-hint">
                都道府県をタップすると、県内の市区町村ごとのスコア（宿泊4pt / 訪問3pt / 通過1pt ＋ 観光地1件ごとに+1pt）の確認・追加ができます。
              </p>
              {REGIONS.map((region) => {
                const regionPrefs = PREFECTURES.filter((p) => p.region === region);
                const donePrefCount = regionPrefs.filter((p) => {
                  const st = effectiveStatuses[p.code];
                  return st === 'stayed' || st === 'visited';
                }).length;
                const regionScore = regionPrefs.reduce(
                  (sum, p) => sum + prefectureSummaries[p.code].totalPoints,
                  0
                );
                const regionMuniDone = regionPrefs.reduce(
                  (sum, p) => sum + prefectureSummaries[p.code].conqueredMuniCount,
                  0
                );
                const regionMuniTotal = regionPrefs.reduce(
                  (sum, p) => sum + p.totalMunicipalities,
                  0
                );

                return (
                  <div key={region} className="region-group-card">
                    <div className="region-group-head">
                      <strong>{region}</strong>
                      <span>
                        {donePrefCount}/{regionPrefs.length}県 ・ {regionMuniDone}/{regionMuniTotal}市区町村 ・{' '}
                        <b style={{ color: '#15803d' }}>{regionScore}pt</b>
                      </span>
                    </div>
                    <div className="region-chips">
                      {regionPrefs.map((p) => {
                        const st = effectiveStatuses[p.code];
                        const meta = PREFECTURE_STATUS_META[st];
                        const pSummary = prefectureSummaries[p.code];
                        return (
                          <button
                            key={p.code}
                            type="button"
                            className="pref-chip"
                            onClick={() => handleOpenPref(p)}
                            style={{
                              backgroundColor: meta.bg,
                              borderColor: meta.border,
                              color: meta.text,
                            }}
                          >
                            {p.shortName}
                            {pSummary.totalPoints > 0 ? ` ${pSummary.totalPoints}pt` : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
