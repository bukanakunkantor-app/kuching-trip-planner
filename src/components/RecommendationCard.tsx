import React from 'react';
import {
  MapPin,
  ExternalLink,
  Plus,
  Bike,
  Footprints,
  Car,
  AlertTriangle,
  Star,
  CheckCircle2,
  ArrowRightLeft,
} from 'lucide-react';
import { ScoredRecommendation } from '../types';
import { formatDistance, googleMapsUrl } from '../utils/geo';
import { formatMYRRange } from '../utils/format';
import { PlaceBadges } from './PlaceBadges';

interface RecommendationCardProps {
  rec: ScoredRecommendation;
  actionLabel: string;
  onAction: (rec: ScoredRecommendation) => void;
  variant?: 'default' | 'compact';
  showInsertDay?: number;
}

export const RecommendationCard: React.FC<RecommendationCardProps> = ({
  rec,
  actionLabel,
  onAction,
  variant = 'default',
  showInsertDay,
}) => {
  const { place, travel, openStatus, reasons, fitsBeforeAnchor } = rec;

  const ModeIcon =
    travel.mode === 'Motor Sewa'
      ? Bike
      : travel.mode === 'Jalan Kaki'
      ? Footprints
      : Car;

  return (
    <article
      className={`flex flex-col justify-between rounded-2xl border bg-white p-3.5 shadow-sm transition hover:border-emerald-300 hover:shadow-md sm:p-4 ${
        !openStatus.isOpen ? 'border-stone-200/80 opacity-85' : 'border-stone-200'
      }`}
    >
      <div>
        <PlaceBadges
          place={place}
          openStatus={openStatus}
          showCategory={variant !== 'compact'}
          compact={variant === 'compact'}
        />

        {/* Title & Cost */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <h4 className="text-[15px] font-extrabold leading-snug text-stone-900">
              {place.name}
            </h4>
            <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-stone-500">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{place.area}</span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0 tabular-nums">~{place.durationMin} mnt</span>
            </p>
          </div>
          <div className="shrink-0 text-right tabular-nums">
            <div className="text-xs font-extrabold text-stone-900">
              {formatMYRRange(place.costMinMYR, place.costMaxMYR)}
            </div>
            <div className="text-[11px] text-stone-500">per org</div>
          </div>
        </div>

        {variant !== 'compact' && (
          <p className="mt-2 text-xs leading-relaxed text-stone-600">{place.description}</p>
        )}

        {/* Why Rational */}
        <div className="mt-2.5 rounded-xl border border-emerald-100 bg-emerald-50/70 p-2.5">
          <div className="mb-1 flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-900">
            <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            Kenapa rasional sekarang
          </div>
          <div className="flex flex-wrap gap-1.5">
            {reasons.map((r, i) => (
              <span
                key={i}
                className="rounded-lg bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-900 shadow-2xs"
              >
                {r}
              </span>
            ))}
            {!fitsBeforeAnchor && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                Mepet dgn agenda kunci
              </span>
            )}
          </div>
        </div>

        {/* Travel Meta */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600 tabular-nums">
          <span className="inline-flex items-center gap-1 font-bold text-stone-800">
            <ModeIcon className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            {formatDistance(travel.distanceKm)} · {travel.durationMin} mnt
          </span>
          <span
            className={`font-bold ${
              travel.costPerPersonMYR === 0 ? 'text-emerald-700' : 'text-stone-700'
            }`}
          >
            {travel.costPerPersonMYR === 0
              ? `Ongkos RM 0${travel.savedVsGrabMYR > 0 ? ` (hemat RM ${travel.savedVsGrabMYR})` : ''}`
              : `~RM ${travel.costPerPersonMYR}/org`}
          </span>
          <span className="inline-flex items-center gap-0.5 font-semibold text-amber-700">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
            Santai {place.jompoFriendly}/5
          </span>
        </div>

        {place.mustTry.length > 0 && (
          <p className="mt-1.5 text-xs text-stone-500">
            <strong className="font-bold text-stone-700">Wajib coba:</strong>{' '}
            {place.mustTry.slice(0, 3).join(' · ')}
          </p>
        )}
      </div>

      {/* Actions (44px min mobile tap target) */}
      <div className="mt-3 flex items-center gap-2 border-t border-stone-100 pt-2.5">
        <button
          type="button"
          onClick={() => onAction(rec)}
          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white transition hover:bg-emerald-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1 sm:min-h-[38px]"
        >
          {showInsertDay ? (
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <ArrowRightLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span className="truncate">{actionLabel}</span>
        </button>
        <a
          href={googleMapsUrl(place.lat, place.lng, place.name)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Buka ${place.name} di Google Maps`}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:min-h-[38px]"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          Maps
        </a>
      </div>
    </article>
  );
};
