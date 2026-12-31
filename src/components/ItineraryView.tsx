import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  AlertTriangle,
  Bike,
  Car,
  MapPin,
  ExternalLink,
  RefreshCw,
  Trash2,
  Pencil,
  Check,
  X,
  Plus,
  Compass,
  Lock,
  Sparkles,
} from 'lucide-react';
import { DayIndex, ItineraryItem, LocationState } from '../types';
import { DAY_META, PLACE_MAP } from '../data/places';
import { estimateTravel, formatDistance, googleMapsUrl } from '../utils/geo';
import { isPlaceOpen, timeToMinutes } from '../utils/time';
import { formatMYR, formatMYRRange } from '../utils/format';
import { PlaceBadges } from './PlaceBadges';

interface ItineraryViewProps {
  activeDay: DayIndex;
  onSelectDay: (day: DayIndex) => void;
  itinerary: ItineraryItem[];
  motorbikeDays: Record<DayIndex, boolean>;
  onToggleMotorbike: (day: DayIndex) => void;
  location: LocationState;
  effectiveTime: string;
  effectiveDay: DayIndex;
  onToggleDone: (id: string) => void;
  onTriggerReplan: (item: ItineraryItem) => void;
  onDeleteItem: (id: string) => void;
  onUpdateActualSpend: (id: string, amount: number | undefined) => void;
  onGoToAdaptive: () => void;
  onAddCustomClick: () => void;
}

export const ItineraryView: React.FC<ItineraryViewProps> = ({
  activeDay,
  onSelectDay,
  itinerary,
  motorbikeDays,
  onToggleMotorbike,
  location,
  effectiveTime,
  effectiveDay,
  onToggleDone,
  onTriggerReplan,
  onDeleteItem,
  onUpdateActualSpend,
  onGoToAdaptive,
  onAddCustomClick,
}) => {
  const [editingSpendId, setEditingSpendId] = useState<string | null>(null);
  const [spendDraft, setSpendDraft] = useState('');

  const dayMeta = DAY_META[activeDay];
  const hasMotor = motorbikeDays[activeDay];
  const dayItems = itinerary
    .filter((i) => i.day === activeDay)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  // Compute day summary stats
  const savedMotorMYR = dayItems.reduce(
    (sum, i) => (hasMotor && i.originalTransportMYR > 0 ? sum + i.originalTransportMYR : sum),
    0
  );
  const dayFoodMin = dayItems
    .filter((i) => i.costCategory === 'food')
    .reduce((s, i) => s + i.costMinMYR, 0);
  const dayFoodMax = dayItems
    .filter((i) => i.costCategory === 'food')
    .reduce((s, i) => s + i.costMaxMYR, 0);

  // Determine current/next radar slot
  const nowMin = timeToMinutes(effectiveTime);
  const radarSlot =
    dayItems.find((i) => i.status !== 'done' && timeToMinutes(i.endTime) >= nowMin) ||
    dayItems.find((i) => i.status !== 'done') ||
    dayItems[0];

  const radarPlace = radarSlot ? PLACE_MAP[radarSlot.placeId] : undefined;
  const radarTravel = radarPlace
    ? estimateTravel(location.lat, location.lng, radarPlace.lat, radarPlace.lng, hasMotor)
    : null;

  const startEditSpend = (item: ItineraryItem) => {
    setEditingSpendId(item.id);
    setSpendDraft(item.actualSpendMYR !== undefined ? String(item.actualSpendMYR) : '');
  };

  const commitSpend = (id: string) => {
    const val = spendDraft.trim();
    if (val === '') {
      onUpdateActualSpend(id, undefined);
    } else {
      const num = parseFloat(val);
      if (!isNaN(num) && num >= 0) {
        onUpdateActualSpend(id, num);
      }
    }
    setEditingSpendId(null);
  };

  return (
    <div className="space-y-4">
      {/* Day Selector Pills */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {([1, 2, 3, 4] as DayIndex[]).map((d) => {
          const meta = DAY_META[d];
          const isSelected = d === activeDay;
          const isMotor = motorbikeDays[d];
          return (
            <button
              key={d}
              type="button"
              onClick={() => onSelectDay(d)}
              className={`flex min-w-[138px] flex-1 flex-col items-start rounded-2xl border p-3 text-left transition ${
                isSelected
                  ? 'border-emerald-600 bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-600/20'
                  : 'border-stone-200 bg-white text-stone-800 hover:border-emerald-300 hover:bg-emerald-50/40'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className={`text-[11px] font-bold uppercase tracking-wide ${isSelected ? 'text-emerald-100' : 'text-stone-500'}`}>
                  Hari {d} · {meta.shortDate}
                </span>
                {isMotor && (
                  <span
                    className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    <Bike className="h-2.5 w-2.5" />
                    RM 0
                  </span>
                )}
              </div>
              <div className="mt-1 text-sm font-extrabold">{meta.dayName}</div>
              <div className={`mt-0.5 line-clamp-1 text-[11px] ${isSelected ? 'text-emerald-50/90' : 'text-stone-500'}`}>
                {meta.theme}
              </div>
            </button>
          );
        })}
      </div>

      {/* Day Overview + Motorbike Toggle Banner */}
      <div className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-extrabold text-stone-900 sm:text-lg">
              {dayMeta.dateLabel}
            </h2>
            {dayMeta.highlight && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                {dayMeta.highlight}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-stone-600">
            {dayMeta.theme} · Est. makan/ngopi: <strong className="text-stone-900">{formatMYRRange(dayFoodMin, dayFoodMax)}</strong>/org
          </p>
        </div>

        <button
          type="button"
          onClick={() => onToggleMotorbike(activeDay)}
          className={`flex shrink-0 items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
            hasMotor
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
              : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
          }`}
        >
          <div className="flex items-center gap-2">
            {hasMotor ? (
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <Bike className="h-4 w-4" />
              </div>
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-200 text-stone-700">
                <Car className="h-4 w-4" />
              </div>
            )}
            <div>
              <div className="text-xs font-extrabold">
                {hasMotor ? 'Sewa Motor: ON' : 'Mode Grab / Jalan'}
              </div>
              <div className="text-[10px] font-semibold opacity-80">
                {hasMotor
                  ? savedMotorMYR > 0
                    ? `Transport dieliminasi (hemat ~${formatMYR(savedMotorMYR)}/org)`
                    : 'Biaya transport lokal RM 0'
                  : 'Klik jika pakai motor sewa'}
              </div>
            </div>
          </div>
          <span
            className={`h-5 w-9 rounded-full p-0.5 transition ${
              hasMotor ? 'bg-emerald-600' : 'bg-stone-300'
            }`}
          >
            <span
              className={`block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                hasMotor ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </span>
        </button>
      </div>

      {/* Radar Sekarang Card */}
      {radarSlot && (
        <div className="relative overflow-hidden rounded-2xl border border-teal-800/20 bg-gradient-to-br from-emerald-900 via-teal-900 to-stone-900 p-4 text-white shadow-md">
          <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-emerald-400/15 blur-2xl" />
          <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Radar Agenda {activeDay === effectiveDay ? 'Saat Ini' : `Hari ${activeDay}`}
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-emerald-100">
                  {radarSlot.startTime} – {radarSlot.endTime}
                </span>
              </div>
              <h3 className="mt-1.5 text-base font-extrabold leading-snug text-white">
                {radarSlot.title}
              </h3>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-emerald-100/90">
                {radarTravel && (
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Compass className="h-3.5 w-3.5 text-emerald-300" />
                    {formatDistance(radarTravel.distanceKm)} dari posisimu · {radarTravel.durationMin} mnt ({radarTravel.mode})
                  </span>
                )}
                {radarTravel && (
                  <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-bold">
                    Ongkos: {radarTravel.costPerPersonMYR === 0 ? 'RM 0' : `~RM ${radarTravel.costPerPersonMYR}/org`}
                  </span>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onTriggerReplan(radarSlot)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2.5 text-xs font-extrabold text-stone-950 shadow-sm transition hover:bg-amber-300 active:scale-[0.98] sm:flex-initial"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                Plan A Kacau? Cari Plan B
              </button>
              <button
                type="button"
                onClick={onGoToAdaptive}
                className="flex items-center justify-center gap-1 rounded-xl border border-white/25 bg-white/10 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Radar Sekitar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Timeline Header */}
      <div className="flex items-center justify-between pt-1">
        <h3 className="text-sm font-extrabold text-stone-800">
          Timeline Hari {activeDay} ({dayItems.length} agenda)
        </h3>
        <button
          type="button"
          onClick={onAddCustomClick}
          className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
        >
          <Plus className="h-3.5 w-3.5" />
          Sisipkan Tempat
        </button>
      </div>

      {/* Vertical Timeline */}
      <div className="space-y-3">
        {dayItems.map((item, idx) => {
          const place = PLACE_MAP[item.placeId];
          const openStatus = place ? isPlaceOpen(place, activeDay, item.startTime) : null;
          const isDone = item.status === 'done';
          const transportEliminated = hasMotor && item.originalTransportMYR > 0;
          const transportDisplayCost = transportEliminated ? 0 : item.originalTransportMYR;

          return (
            <div key={item.id} className="relative flex gap-3">
              {/* Timeline Rail */}
              <div className="flex w-13 shrink-0 flex-col items-end pt-2 tabular-nums sm:w-16">
                <span className="text-xs font-extrabold text-stone-900">{item.startTime}</span>
                <span className="text-[10px] font-medium text-stone-400">{item.endTime}</span>
                {idx < dayItems.length - 1 && (
                  <div className="mr-2 mt-2 h-full w-0.5 flex-1 rounded-full bg-stone-200" />
                )}
              </div>

              {/* Card */}
              <div
                className={`mb-1 flex-1 rounded-2xl border bg-white p-3.5 shadow-sm transition sm:p-4 ${
                  isDone
                    ? 'border-emerald-200 bg-emerald-50/30 opacity-75'
                    : item.replacedFromTitle
                    ? 'border-amber-300 ring-1 ring-amber-200/70'
                    : 'border-stone-200 hover:border-emerald-300'
                }`}
              >
                {/* Status Badges */}
                <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleDone(item.id)}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                      isDone
                        ? 'bg-emerald-600 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-emerald-100 hover:text-emerald-800'
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="h-3 w-3" /> : <Circle className="h-3 w-3" />}
                    {isDone ? 'Selesai' : 'Tandai selesai'}
                  </button>

                  {item.isFixedAnchor && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 border border-indigo-200">
                      <Lock className="h-2.5 w-2.5" />
                      Agenda Kunci
                    </span>
                  )}

                  {item.replacedFromTitle && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                      <RefreshCw className="h-2.5 w-2.5" aria-hidden="true" />
                      Plan B
                    </span>
                  )}
                </div>

                {place && openStatus && place.category !== 'akomodasi' && place.category !== 'transport' && (
                  <PlaceBadges place={place} openStatus={openStatus} compact />
                )}

                {/* Title */}
                <h4
                  className={`text-sm font-extrabold sm:text-[15px] ${
                    isDone ? 'text-stone-500 line-through' : 'text-stone-900'
                  }`}
                >
                  {item.title}
                </h4>

                {place && (
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-stone-500">
                    <MapPin className="h-3 w-3 shrink-0" />
                    {place.area} · {place.hoursLabel}
                  </p>
                )}

                <p className="mt-1.5 text-xs leading-relaxed text-stone-600">{item.notes}</p>

                {/* Cost & Transport Strip */}
                <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl bg-stone-50 px-3 py-2 text-[11px]">
                  <span className="font-bold text-stone-800">
                    Biaya: {formatMYRRange(item.costMinMYR, item.costMaxMYR)}
                    {item.costMaxMYR > 0 && <span className="font-normal text-stone-500"> /org</span>}
                  </span>

                  <span className="text-stone-300">|</span>

                  {transportEliminated ? (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                      <Bike className="h-3.5 w-3.5" />
                      Motor: RM 0
                      <span className="font-normal text-stone-400 line-through">
                        RM {item.originalTransportMYR}
                      </span>
                    </span>
                  ) : item.originalTransportMYR > 0 ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-stone-700">
                      <Car className="h-3.5 w-3.5 text-stone-500" />
                      Transport: ~{formatMYR(transportDisplayCost)}/org
                      {item.transportModeLabel && (
                        <span className="hidden text-stone-400 sm:inline">({item.transportModeLabel})</span>
                      )}
                    </span>
                  ) : (
                    <span className="text-stone-500">
                      {item.transportModeLabel || 'Tanpa ongkos transport'}
                    </span>
                  )}

                  {/* Actual spend quick editor */}
                  <div className="ml-auto flex items-center gap-1">
                    {editingSpendId === item.id ? (
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-bold text-stone-500">Aktual RM</span>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          autoFocus
                          value={spendDraft}
                          onChange={(e) => setSpendDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitSpend(item.id);
                            if (e.key === 'Escape') setEditingSpendId(null);
                          }}
                          className="w-20 rounded-lg border border-emerald-400 bg-white px-2 py-1 text-base font-bold text-stone-900 focus:outline-none sm:w-16 sm:py-0.5 sm:text-xs"
                        />
                        <button
                          type="button"
                          aria-label="Simpan pengeluaran aktual"
                          onClick={() => commitSpend(item.id)}
                          className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg bg-emerald-600 text-white"
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label="Batal edit pengeluaran"
                          onClick={() => setEditingSpendId(null)}
                          className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg bg-stone-200 text-stone-700"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEditSpend(item)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold text-stone-600 transition hover:bg-stone-200"
                      >
                        <Pencil className="h-2.5 w-2.5" />
                        {item.actualSpendMYR !== undefined
                          ? `Aktual: RM ${item.actualSpendMYR}`
                          : 'Catat aktual'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Action Row */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onTriggerReplan(item)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100 active:scale-[0.98] sm:min-h-[38px]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Ganti Plan B
                  </button>

                  {place && (
                    <a
                      href={googleMapsUrl(place.lat, place.lng, place.name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Buka ${place.name} di Google Maps`}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-stone-200 bg-white px-3.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 sm:min-h-[38px]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      Maps
                    </a>
                  )}

                  {!item.isFixedAnchor && (
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      aria-label={`Hapus ${item.title}`}
                      className="ml-auto inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-stone-400 transition hover:bg-rose-50 hover:text-rose-600 sm:min-h-[38px] sm:min-w-[38px]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
