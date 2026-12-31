import React from 'react';
import { Camera, Clock, Sparkles, Umbrella } from 'lucide-react';
import { OpenStatus, Place } from '../types';
import { CATEGORY_LABELS, HALAL_BADGE } from '../utils/format';

interface PlaceBadgesProps {
  place: Place;
  openStatus: OpenStatus;
  showCategory?: boolean;
  compact?: boolean;
}

export const PlaceBadges: React.FC<PlaceBadgesProps> = ({
  place,
  openStatus,
  showCategory = false,
  compact = false,
}) => {
  const halal = HALAL_BADGE[place.halalStatus];

  return (
    <div className="mb-2 flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold leading-none ${
          openStatus.isOpen
            ? openStatus.isClosingSoon
              ? 'border-amber-200 bg-amber-50 text-amber-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            : 'border-rose-200 bg-rose-50 text-rose-800'
        }`}
      >
        <Clock className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
        {openStatus.statusText}
      </span>

      {showCategory && !compact && (
        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold leading-none text-stone-700">
          {CATEGORY_LABELS[place.category]}
        </span>
      )}

      {place.isHiddenGem && (
        <span className="inline-flex items-center gap-0.5 rounded-full bg-purple-100 px-2 py-0.5 text-[11px] font-bold leading-none text-purple-900">
          <Sparkles className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
          Hidden Gem
        </span>
      )}

      {place.isInstagrammable && !compact && (
        <span className="inline-flex items-center gap-0.5 rounded-full border border-pink-200 bg-pink-50 px-2 py-0.5 text-[11px] font-bold leading-none text-pink-700">
          <Camera className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
          Foto IG
        </span>
      )}

      {place.isIndoor && !compact && (
        <span className="inline-flex items-center gap-0.5 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-bold leading-none text-sky-800">
          <Umbrella className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
          Indoor
        </span>
      )}

      {halal && (
        <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold leading-none ${halal.className}`}>
          {halal.label}
        </span>
      )}
    </div>
  );
};
