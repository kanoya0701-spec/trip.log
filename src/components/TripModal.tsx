import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { TRANSPORT_OPTIONS, TRIP_COLORS, TRIP_EMOJIS } from '../data/prefectures';
import { TransportType, Trip } from '../types';

interface TripModalProps {
  initialTrip?: Trip | null;
  onSave: (data: Omit<Trip, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  onDelete?: (tripId: string) => Promise<void>;
  onClose: () => void;
}

export const TripModal: React.FC<TripModalProps> = ({
  initialTrip,
  onSave,
  onDelete,
  onClose,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [color, setColor] = useState(TRIP_COLORS[0]);
  const [coverEmoji, setCoverEmoji] = useState(TRIP_EMOJIS[0]);
  const [transport, setTransport] = useState<TransportType>('train');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialTrip) {
      setTitle(initialTrip.title);
      setDescription(initialTrip.description || '');
      setStartDate(initialTrip.startDate || '');
      setEndDate(initialTrip.endDate || '');
      setColor(initialTrip.color || TRIP_COLORS[0]);
      setCoverEmoji(initialTrip.coverEmoji || TRIP_EMOJIS[0]);
      setTransport(initialTrip.transport || 'train');
    }
  }, [initialTrip]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('旅行タイトルを入力してください');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(
        {
          title: title.trim(),
          description: description.trim(),
          startDate,
          endDate,
          color,
          coverEmoji,
          transport,
        },
        initialTrip?.id
      );
      onClose();
    } catch (err: any) {
      setError(err?.message || '保存に失敗しました');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initialTrip || !onDelete) return;
    if (!window.confirm(`「${initialTrip.title}」を削除しますか？（紐づくスポット自体は削除されず、単独スポットとして残ります）`)) {
      return;
    }
    setSaving(true);
    try {
      await onDelete(initialTrip.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{initialTrip ? '旅行ルート（トリップ）を編集' : '新しい旅行ルート（トリップ）を作成'}</h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          {error && <div className="error-banner">{error}</div>}

          <div className="form-group">
            <label className="field-label">旅行タイトル *</label>
            <input
              type="text"
              maxLength={120}
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例: 2026 夏の北海道一周ドライブ / 京都・奈良紅葉旅"
            />
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="field-label">出発日</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (!endDate) setEndDate(e.target.value);
                }}
              />
            </div>
            <div className="form-group">
              <label className="field-label">帰着日</label>
              <input
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="field-label">アイコン＆ルート線のカラー</label>
            <div className="emoji-picker-row">
              {TRIP_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  className={`emoji-choice ${coverEmoji === em ? 'selected' : ''}`}
                  onClick={() => setCoverEmoji(em)}
                >
                  {em}
                </button>
              ))}
            </div>
            <div className="color-picker-row">
              {TRIP_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`color-swatch ${color === c ? 'selected' : ''}`}
                  style={{ backgroundColor: c }}
                  onClick={() => setColor(c)}
                  aria-label={c}
                />
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="field-label">主な移動手段</label>
            <div className="chip-select-row">
              {TRANSPORT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`choice-chip ${transport === opt.id ? 'selected' : ''}`}
                  onClick={() => setTransport(opt.id)}
                >
                  <span>{opt.emoji}</span> {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="field-label">旅のテーマ・全体メモ</label>
            <textarea
              rows={3}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="誰と行ったか、旅全体の思い出などを自由に記録できます"
            />
          </div>

          <div className="modal-footer">
            {initialTrip && onDelete ? (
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
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? '保存中...' : initialTrip ? '更新する' : 'トリップを作成'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
