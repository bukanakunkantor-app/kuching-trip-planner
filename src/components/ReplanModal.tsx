import React, { useEffect, useMemo, useState } from 'react';
import { X, AlertTriangle } from 'lucide-react';
import {
  DisruptionMood,
  ItineraryItem,
  LocationState,
  ScoredRecommendation,
} from '../types';
import { DAY_META, KUCHING_PLACES, PLACE_MAP } from '../data/places';
import { getSmartRecommendations } from '../utils/recommender';
import { timeToMinutes } from '../utils/time';
import { RecommendationCard } from './RecommendationCard';
import { MoodChips } from './MoodChips';

interface ReplanModalProps {
  targetItem: ItineraryItem | null;
  initialMood?: DisruptionMood;
  onClose: () => void;
  location: LocationState;
  hasMotorbike: boolean;
  itinerary: ItineraryItem[];
  onReplaceItem: (targetId: string, rec: ScoredRecommendation) => void;
}

export const ReplanModal: React.FC<ReplanModalProps> = ({
  targetItem,
  initialMood,
  onClose,
  location,
  hasMotorbike,
  itinerary,
  onReplaceItem,
}) => {
  const [mood, setMood] = useState<DisruptionMood>(initialMood ?? 'all');

  useEffect(() => {
    if (targetItem) {
      setMood(initialMood ?? 'all');
    }
  }, [targetItem, initialMood]);

  useEffect(() => {
    if (!targetItem) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [targetItem, onClose]);

  const recommendations = useMemo(() => {
    if (!targetItem) return [];
    const targetStartMin = timeToMinutes(targetItem.startTime);
    const nextAnchor = itinerary
      .filter(
        (i) =>
          i.day === targetItem.day &&
          i.id !== targetItem.id &&
          i.isFixedAnchor &&
          timeToMinutes(i.startTime) > targetStartMin
      )
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))[0];

    return getSmartRecommendations({
      places: KUCHING_PLACES,
      currentLocation: location,
      day: targetItem.day,
      timeStr: targetItem.startTime,
      hasMotorbike,
      mood,
      excludePlaceIds: [targetItem.placeId],
      nextAnchorTime: nextAnchor?.startTime,
      nextAnchorTitle: nextAnchor?.title,
    });
  }, [targetItem, itinerary, location, hasMotorbike, mood]);

  if (!targetItem) return null;

  const targetPlace = PLACE_MAP[targetItem.placeId];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/55 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="replan-modal-title"
        className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-stone-50 shadow-2xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="border-b border-stone-200 bg-white px-4 py-3.5 sm:px-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900">
                <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                Ganti Plan B · H{targetItem.day} ({DAY_META[targetItem.day].dayName})
              </div>
              <h3 id="replan-modal-title" className="mt-1 truncate text-base font-extrabold text-stone-900">
                {targetItem.title}
              </h3>
              <p className="text-xs text-stone-500 tabular-nums">
                {targetItem.startTime}–{targetItem.endTime} · Dari <strong>{location.label}</strong> ({hasMotorbike ? 'Motor RM 0' : 'Grab/Jalan'})
                {targetPlace && !targetPlace.isIndoor && ' · Outdoor'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup jendela Plan B"
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-stone-500 transition hover:bg-stone-100 hover:text-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-3">
            <MoodChips value={mood} onChange={setMood} compact />
          </div>
        </div>

        {/* Scrollable List */}
        <div className="pb-safe flex-1 overflow-y-auto p-4 sm:p-5">
          {recommendations.length === 0 ? (
            <div className="rounded-2xl bg-white p-8 text-center text-xs text-stone-500">
              Tidak ada tempat yang cocok dengan filter ini pada jam {targetItem.startTime}.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {recommendations.slice(0, 10).map((rec) => (
                <RecommendationCard
                  key={rec.place.id}
                  rec={rec}
                  variant="compact"
                  actionLabel="Ganti ke Plan Ini"
                  onAction={(r) => {
                    onReplaceItem(targetItem.id, r);
                    onClose();
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
