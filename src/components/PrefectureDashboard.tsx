import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, MapPin, Sparkles, X } from 'lucide-react';
import {
  calculateTravelScore,
  PREFECTURES,
  PREFECTURE_STATUS_META,
  PrefectureMeta,
  REGIONS,
} from '../data/prefectures';
import { PrefectureRecord, PrefectureStatus, Spot } from '../types';

interface PrefectureDashboardProps {
  spots: Spot[];
  prefectureRecords: Record<number, PrefectureRecord>;
  onUpdatePrefecture: (code: number, status: PrefectureStatus, memo?: string) => Promise<void>;
  onJumpToPrefectureOnMap: (pref: PrefectureMeta) => void;
  onSelectSpotFromDashboard: (spot: Spot) => void;
  onClose?: () => void;
}

export const PrefectureDashboard: React.FC<PrefectureDashboardProps> = ({
  spots,
  prefectureRecords,
  onUpdatePrefecture,
  onJumpToPrefectureOnMap,
  onSelectSpotFromDashboard,
  onClose,
}) => {
  const [activePrefCode, setActivePrefCode] = useState<number | null>(null);
  const [memoDraft, setMemoDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const scoreData = useMemo(
    () => calculateTravelScore(spots, prefectureRecords),
    [spots, prefectureRecords]
  );

  const { spotsByPref, effectiveStatuses } = scoreData;

  const countriesCount = useMemo(() => {
    const countries = new Set<string>();
    for (const s of spots) {
      if (s.countryCode) countries.add(s.countryCode.toUpperCase());
      else if (s.prefectureCode && s.prefectureCode >= 1) countries.add('JP');
      else if (s.country) countries.add(s.country);
    }
    return countries.size;
  }, [spots]);

  const activePref = activePrefCode
    ? PREFECTURES.find((p) => p.code === activePrefCode) || null
    : null;

  const handleOpenPref = (p: PrefectureMeta) => {
    setActivePrefCode(p.code);
    setMemoDraft(prefectureRecords[p.code]?.memo || '');
  };

  const handleStatusChange = async (status: PrefectureStatus) => {
    if (!activePref) return;
    setSaving(true);
    try {
      await onUpdatePrefecture(activePref.code, status, memoDraft);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMemo = async () => {
    if (!activePref) return;
    const currentManual =
      prefectureRecords[activePref.code]?.status || effectiveStatuses[activePref.code];
    setSaving(true);
    try {
      await onUpdatePrefecture(activePref.code, currentManual, memoDraft);
    } finally {
      setSaving(false);
    }
  };

  const activePrefSpots = activePref ? spotsByPref[activePref.code] || [] : [];
  const activePrefStatusPoints = activePref
    ? PREFECTURE_STATUS_META[effectiveStatuses[activePref.code]].points
    : 0;
  const activePrefTotalPoints = activePrefStatusPoints + activePrefSpots.length;

  return (
    <div className="pref-dashboard">
      <div className="pref-dashboard-header">
        <div>
          <div className="pref-badge-row">
            <Award size={18} className="text-amber" />
            <span>47都道府県 制覇マップ＆トラベルスコア</span>
          </div>
          <h2>日本全国 旅の制覇状況</h2>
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
              / 47 ({scoreData.percent}%)
            </span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${scoreData.percent}%` }} />
          </div>
        </div>

        <div className="pref-kpi-card">
          <div className="kpi-label">総合スコア（経県値 ＋ 各観光地 +1pt）</div>
          <div className="kpi-value">
            <span className="kpi-big">{scoreData.totalScore}</span>
            <span className="kpi-sub"> pt</span>
          </div>
          <div className="kpi-breakdown">
            <span>都道府県 {scoreData.prefBaseScore}pt</span>
            <span>＋</span>
            <span className="spot-bonus-highlight">
              観光地 +{scoreData.spotBonusScore}pt（{spots.length}件）
            </span>
          </div>
        </div>

        <div className="pref-kpi-card">
          <div className="kpi-label">記録した観光地 / 訪問国・地域</div>
          <div className="kpi-value">
            <span className="kpi-big">{spots.length}</span>
            <span className="kpi-sub"> スポット（{countriesCount} ヶ国）</span>
          </div>
          <div className="kpi-breakdown" style={{ marginBottom: 4 }}>
            <span className="dot stayed" /> 宿泊 {scoreData.stayed}
            <span className="dot visited" /> 訪問 {scoreData.visited}
            <span className="dot passed" /> 通過 {scoreData.passed}
          </div>
          <div className="kpi-hint">
            <Sparkles size={13} /> 観光地を1件入力するごとに +1pt 加算されます
          </div>
        </div>
      </div>

      <div className="pref-main-layout">
        {/* Visual Japan Tile Map */}
        <div className="japan-tile-map-panel">
          <div className="tile-map-header">
            <h3>日本列島タイルマップ（タップで記録・詳細）</h3>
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
                const spotCount = (spotsByPref[p.code] || []).length;
                const tileTotalPt = meta.points + spotCount;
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
                    title={`${p.name}: ${meta.label} (${meta.points}pt) + 観光地${spotCount}件 (+${spotCount}pt) = 計${tileTotalPt}pt`}
                  >
                    <span className="tile-name">{p.shortName}</span>
                    {spotCount > 0 && <span className="tile-count">+{spotCount}pt</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Selected Prefecture Inspector or Regional Breakdown */}
        <div className="pref-inspector-panel">
          {activePref ? (
            <div className="pref-detail-card">
              <div className="pref-detail-top">
                <div>
                  <div className="pref-title-pills">
                    <span className="region-pill">{activePref.region}</span>
                    <span className="pref-points-pill">
                      計 {activePrefTotalPoints} pt（都道府県 {activePrefStatusPoints}pt ＋ 観光地 +{activePrefSpots.length}pt）
                    </span>
                  </div>
                  <h3>{activePref.name}</h3>
                </div>
                <button
                  type="button"
                  className="btn-outline-sm"
                  onClick={() => onJumpToPrefectureOnMap(activePref)}
                >
                  <MapPin size={14} /> 地図で見る
                </button>
              </div>

              <div className="status-selector-group">
                <label className="field-label">訪問ステータス（スポット未登録でも手動記録OK）</label>
                <div className="status-buttons">
                  {(['stayed', 'visited', 'passed', 'none'] as PrefectureStatus[]).map((st) => {
                    const meta = PREFECTURE_STATUS_META[st];
                    const isCurrent = effectiveStatuses[activePref.code] === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        disabled={saving}
                        onClick={() => handleStatusChange(st)}
                        className={`status-choice-btn ${isCurrent ? 'active' : ''}`}
                        style={
                          isCurrent
                            ? {
                                backgroundColor: meta.bg,
                                borderColor: meta.border,
                                color: meta.text,
                              }
                            : undefined
                        }
                      >
                        <span>{meta.label}</span>
                        <small>{meta.points}pt</small>
                      </button>
                    );
                  })}
                </div>
                {activePrefSpots.length > 0 && (
                  <p className="auto-sync-note">
                    <CheckCircle2 size={13} /> 観光地が {activePrefSpots.length} 件登録されているため +{activePrefSpots.length}pt 加算＆自動制覇カウント中です。
                  </p>
                )}
              </div>

              <div className="pref-memo-box">
                <label className="field-label">{activePref.name}の思い出ひとことメモ</label>
                <textarea
                  rows={2}
                  value={memoDraft}
                  onChange={(e) => setMemoDraft(e.target.value)}
                  placeholder="例: 家族旅行で温泉に1泊、海鮮丼が最高だった！"
                />
                <button
                  type="button"
                  className="btn-primary-sm"
                  disabled={saving}
                  onClick={handleSaveMemo}
                >
                  メモを保存
                </button>
              </div>

              <div className="pref-spots-list">
                <label className="field-label">
                  登録済み観光地 ({activePrefSpots.length}件 ・ +{activePrefSpots.length}pt)
                </label>
                {activePrefSpots.length === 0 ? (
                  <div className="empty-mini">
                    まだピン留めされた観光地がありません。「地図で見る」から観光地を追加すると1件ごとに +1pt 加算されます。
                  </div>
                ) : (
                  <ul>
                    {activePrefSpots.map((sp) => (
                      <li key={sp.id}>
                        <button
                          type="button"
                          className="pref-spot-row"
                          onClick={() => onSelectSpotFromDashboard(sp)}
                        >
                          <span className="pref-spot-name">{sp.name}</span>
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
            </div>
          ) : (
            <div className="regional-summary-list">
              <h3>地方別 制覇プログレス</h3>
              <p className="inspector-hint">
                左のタイルまたは下の都道府県をタップするとステータス変更や登録した観光地（各 +1pt）を確認できます。
              </p>
              {REGIONS.map((region) => {
                const regionPrefs = PREFECTURES.filter((p) => p.region === region);
                const doneCount = regionPrefs.filter((p) => {
                  const st = effectiveStatuses[p.code];
                  return st === 'stayed' || st === 'visited';
                }).length;
                const pct = Math.round((doneCount / regionPrefs.length) * 100);

                return (
                  <div key={region} className="region-group-card">
                    <div className="region-group-head">
                      <strong>{region}</strong>
                      <span>
                        {doneCount} / {regionPrefs.length} ({pct}%)
                      </span>
                    </div>
                    <div className="region-chips">
                      {regionPrefs.map((p) => {
                        const st = effectiveStatuses[p.code];
                        const meta = PREFECTURE_STATUS_META[st];
                        const cnt = (spotsByPref[p.code] || []).length;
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
                            {cnt > 0 ? ` +${cnt}` : ''}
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
