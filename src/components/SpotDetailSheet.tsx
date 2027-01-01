import React from 'react';
import { Calendar, Edit3, MapPin, Navigation, Route, Star, X } from 'lucide-react';
import { normalizeMunicipalityName, SPOT_CATEGORIES } from '../data/prefectures';
import { Spot, Trip } from '../types';

interface SpotDetailSheetProps {
  spot: Spot;
  trip?: Trip;
  onEdit: (spot: Spot) => void;
  onSelectTrip?: (tripId: string) => void;
  onClose: () => void;
}

export const SpotDetailSheet: React.FC<SpotDetailSheetProps> = ({
  spot,
  trip,
  onEdit,
  onSelectTrip,
  onClose,
}) => {
  const cat = SPOT_CATEGORIES.find((c) => c.id === spot.category) || SPOT_CATEGORIES[0];
  const displayMuni =
    spot.municipality ||
    (spot.prefectureCode && spot.prefectureCode >= 1
      ? normalizeMunicipalityName(spot.address, spot.prefectureCode)
      : '');

  return (
    <div className="spot-detail-card">
      {spot.photoDataUrl && (
        <div className="spot-detail-hero">
          <img src={spot.photoDataUrl} alt={spot.name} />
        </div>
      )}

      <div className="spot-detail-body">
        <div className="spot-detail-top">
          <div className="spot-badges">
            <span className="cat-pill" style={{ backgroundColor: `${cat.color}18`, color: cat.color }}>
              {cat.emoji} {cat.label}
            </span>
            {spot.prefectureName && (
              <span className="loc-pill">
                {spot.prefectureName}
                {displayMuni ? ` ${displayMuni}` : ''}
              </span>
            )}
            {!spot.prefectureName && spot.country && (
              <span className="loc-pill">{spot.country}</span>
            )}
          </div>
          <button type="button" className="icon-btn-sm" onClick={onClose} aria-label="閉じる">
            <X size={18} />
          </button>
        </div>

        <h3 className="spot-detail-title">{spot.name}</h3>

        <div className="spot-meta-row">
          {spot.visitedDate && (
            <span className="meta-item">
              <Calendar size={14} /> {spot.visitedDate}
            </span>
          )}
          {typeof spot.rating === 'number' && spot.rating > 0 && (
            <span className="meta-item stars">
              {Array.from({ length: spot.rating }).map((_, idx) => (
                <Star key={idx} size={14} fill="#f59e0b" color="#f59e0b" />
              ))}
            </span>
          )}
        </div>

        {trip && (
          <button
            type="button"
            className="spot-trip-banner"
            style={{ borderLeftColor: trip.color }}
            onClick={() => onSelectTrip?.(trip.id)}
          >
            <Route size={15} style={{ color: trip.color }} />
            <span>
              {trip.coverEmoji || '✈️'} {trip.title}
            </span>
          </button>
        )}

        {spot.address && (
          <div className="spot-address-line">
            <MapPin size={13} />
            <span>{spot.address}</span>
          </div>
        )}

        {spot.memo && <p className="spot-memo-text">{spot.memo}</p>}

        <div className="spot-detail-actions">
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${spot.lat},${spot.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline-sm"
          >
            <Navigation size={14} /> Googleマップで開く
          </a>
          <button type="button" className="btn-primary-sm" onClick={() => onEdit(spot)}>
            <Edit3 size={14} /> 編集する
          </button>
        </div>
      </div>
    </div>
  );
};
