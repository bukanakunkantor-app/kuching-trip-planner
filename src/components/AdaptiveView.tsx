import React, { useMemo, useState } from 'react';
import { MapPin, Clock, Bike, Car } from 'lucide-react';
import {
  DayIndex,
  DisruptionMood,
  ItineraryItem,
  LocationState,
  ScoredRecommendation,
} from '../types';
import { DAY_META, KUCHING_PLACES } from '../data/places';
import { getSmartRecommendations } from '../utils/recommender';
import { timeToMinutes } from '../utils/time';
import { RecommendationCard } from './RecommendationCard';
import { MOOD_OPTIONS, MoodChips } from './MoodChips';

interface AdaptiveViewProps {
  activeDay: DayIndex;
  effectiveTime: string;
  location: LocationState;
  hasMotorbike: boolean;
  itinerary: ItineraryItem[];
  onInsertRecommendation: (rec: ScoredRecommendation, day: DayIndex, startTime: string) => void;
}

export const AdaptiveView: React.FC<AdaptiveViewProps> = ({
  activeDay,
  effectiveTime,
  location,
  hasMotorbike,
  itinerary,
  onInsertRecommendation,
}) => {
  const [mood, setMood] = useState<DisruptionMood>('all');

  const dayItems = useMemo(
    () =>
      itinerary
        .filter((i) => i.day === activeDay)
        .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)),
    [itinerary, activeDay]
  );

  const nowMin = timeToMinutes(effectiveTime);
  const nextAnchor = dayItems.find(
    (i) => i.isFixedAnchor && timeToMinutes(i.startTime) > nowMin
  );

  const existingDayPlaceIds = useMemo(() => dayItems.map((i) => i.placeId), [dayItems]);

  const recommendations = useMemo(
    () =>
      getSmartRecommendations({
        places: KUCHING_PLACES,
        currentLocation: location,
        day: activeDay,
        timeStr: effectiveTime,
        hasMotorbike,
        mood,
        nextAnchorTime: nextAnchor?.startTime,
        nextAnchorTitle: nextAnchor?.title,
      }),
    [location, activeDay, effectiveTime, hasMotorbike, mood, nextAnchor]
  );

  const currentMoodInfo = MOOD_OPTIONS.find((m) => m.id === mood)!;

  return (
    <div className="space-y-4">
      {/* Header Explanation */}
      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-teal-50/60 to-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-stone-900 sm:text-lg">
              Mesin Plan B Realtime
            </h2>
            <p className="mt-0.5 text-xs text-stone-600">
              Menghitung ulang opsi rasional dari posisi, jam buka{' '}
              <strong>{DAY_META[activeDay].dayName}</strong>, dan mode transport.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-stone-700">
              <MapPin className="h-3 w-3 text-emerald-600" aria-hidden="true" />
              {location.label}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-stone-700 tabular-nums">
              <Clock className="h-3 w-3 text-amber-600" aria-hidden="true" />
              H{activeDay} · {effectiveTime}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${
                hasMotorbike
                  ? 'bg-emerald-600 text-white'
                  : 'border border-stone-200 bg-white text-stone-700'
              }`}
            >
              {hasMotorbike ? <Bike className="h-3 w-3" aria-hidden="true" /> : <Car className="h-3 w-3" aria-hidden="true" />}
              {hasMotorbike ? 'Motor RM 0' : 'Grab/Jalan'}
            </span>
          </div>
        </div>

        {nextAnchor && (
          <div className="mt-2.5 rounded-xl border border-indigo-100 bg-white/80 px-3 py-1.5 text-xs font-medium text-indigo-900">
            Agenda kunci berikutnya:{' '}
            <strong className="tabular-nums">{nextAnchor.startTime}</strong> — {nextAnchor.title}
          </div>
        )}
      </div>

      {/* Shared Mood Filter Chips */}
      <div>
        <MoodChips value={mood} onChange={setMood} />
        <p className="mt-1.5 px-1 text-xs font-medium text-stone-500">
          {currentMoodInfo.desc} Menampilkan <strong className="tabular-nums">{recommendations.length}</strong> tempat.
        </p>
      </div>

      {/* Results */}
      {recommendations.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center">
          <Clock className="mx-auto h-8 w-8 text-stone-300" aria-hidden="true" />
          <h3 className="mt-2 text-sm font-bold text-stone-700">Tidak ada tempat yang cocok jam ini</h3>
          <p className="mt-1 text-xs text-stone-500">
            Matikan filter &quot;Buka Sekarang&quot; atau geser simulasi jam di header atas.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {recommendations.slice(0, 14).map((rec) => {
            const alreadyInDay = existingDayPlaceIds.includes(rec.place.id);
            return (
              <RecommendationCard
                key={rec.place.id}
                rec={rec}
                showInsertDay={activeDay}
                actionLabel={
                  alreadyInDay
                    ? `Tambah lagi (H${activeDay})`
                    : `Sisipkan H${activeDay} · ${effectiveTime}`
                }
                onAction={(r) => onInsertRecommendation(r, activeDay, effectiveTime)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};
