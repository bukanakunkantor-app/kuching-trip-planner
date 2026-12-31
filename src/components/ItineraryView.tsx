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
  CloudRain,
  Sun,
  Cloud,
  Backpack,
  ClockArrowUp,
  MoonStar,
} from 'lucide-react';
import {
  DayIndex,
  DisruptionMood,
  ItineraryItem,
  LocationState,
  PartnerNames,
  Payer,
  WeatherSummary,
} from '../types';
import { DAY_META, PLACE_MAP } from '../data/places';
import {
  KUCHING_PRAYER_TIMES,
  PRAYER_ITINERARY_SLOTS,
  PRAYER_LIST,
  findNearestMosque,
  getNextPrayer,
} from '../data/prayerTimes';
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
  weather: WeatherSummary | null;
  checklistProgress: { done: number; total: number };
  partnerNames: PartnerNames;
  onOpenTripKit: () => void;
  onEditItem: (item: ItineraryItem) => void;
  onOpenAddCustom: () => void;
  onShiftDay: (minutes: 30 | 60) => void;
  onInjectPrayerSlots: () => void;
  onToggleDone: (id: string) => void;
  onTriggerReplan: (item: ItineraryItem, initialMood?: DisruptionMood) => void;
  onDeleteItem: (id: string) => void;
  onUpdateActualSpend: (id: string, amount: number | undefined, paidBy?: Payer) => void;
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
  weather,
  checklistProgress,
  partnerNames,
  onOpenTripKit,
  onEditItem,
  onOpenAddCustom,
  onShiftDay,
  onInjectPrayerSlots,
  onToggleDone,
  onTriggerReplan,
  onDeleteItem,
  onUpdateActualSpend,
  onGoToAdaptive,
  onAddCustomClick,
}) => {
  const [editingSpendId, setEditingSpendId] = useState<string | null>(null);
  const [spendDraft, setSpendDraft] = useState('');
  const [payerDraft, setPayerDraft] = useState<Payer>('me');

  const dayMeta = DAY_META[activeDay];
  const hasMotor = motorbikeDays[activeDay];
  const dayItems = itinerary
    .filter((i) => i.day === activeDay)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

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

  const nowMin = timeToMinutes(effectiveTime);
  const radarSlot =
    dayItems.find((i) => i.status !== 'done' && timeToMinutes(i.endTime) >= nowMin) ||
    dayItems.find((i) => i.status !== 'done') ||
    dayItems[0];

  const radarPlace = radarSlot ? PLACE_MAP[radarSlot.placeId] : undefined;
  const radarTravel = radarPlace
    ? estimateTravel(location.lat, location.lng, radarPlace.lat, radarPlace.lng, hasMotor)
    : null;
  const rainAlertForRadar = Boolean(weather?.isRainy && radarPlace && !radarPlace.isIndoor);
  const prayerSchedule = KUCHING_PRAYER_TIMES[activeDay];
  const nextPrayer = getNextPrayer(activeDay, effectiveTime);
  const nearestMosque = findNearestMosque(location.lat, location.lng, hasMotor);
  const existingIds = new Set(itinerary.map((i) => i.id));
  const missingPrayerCount = PRAYER_ITINERARY_SLOTS.filter((s) => !existingIds.has(s.id)).length;

  const WeatherIcon = !weather
    ? Cloud
    : weather.isRainy
    ? CloudRain
    : weather.weatherCode === 0
    ? Sun
    : Cloud;

  const startEditSpend = (item: ItineraryItem) => {
    setEditingSpendId(item.id);
    setSpendDraft(item.actualSpendMYR !== undefined ? String(item.actualSpendMYR) : '');
    setPayerDraft(item.paidBy ?? 'me');
  };

  const commitSpend = (id: string) => {
    const val = spendDraft.trim();
    if (val === '') {
      onUpdateActualSpend(id, undefined, undefined);
    } else {
      const num = parseFloat(val);
      if (!isNaN(num) && num >= 0) {
        onUpdateActualSpend(id, num, payerDraft);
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
                    <Bike className="h-2.5 w-2.5" aria-hidden="true" />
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
            {dayMeta.theme} · Est. makan/ngopi:{' '}
            <strong className="text-stone-900 tabular-nums">{formatMYRRange(dayFoodMin, dayFoodMax)}</strong>/org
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
                <Bike className="h-4 w-4" aria-hidden="true" />
              </div>
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-200 text-stone-700">
                <Car className="h-4 w-4" aria-hidden="true" />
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

      {/* Radar Sekarang + Live Weather */}
      {radarSlot && (
        <div className="relative overflow-hidden rounded-2xl border border-teal-800/20 bg-gradient-to-br from-emerald-900 via-teal-900 to-stone-900 p-4 text-white shadow-md">
          <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-emerald-400/15 blur-2xl" />
          <div className="relative space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                  <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  Radar Agenda {activeDay === effectiveDay ? 'Saat Ini' : `Hari ${activeDay}`}
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-emerald-100 tabular-nums">
                    {radarSlot.startTime} – {radarSlot.endTime}
                  </span>
                  {weather && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold normal-case ${
                        weather.isRainy
                          ? 'bg-sky-400/25 text-sky-100'
                          : 'bg-white/15 text-emerald-50'
                      }`}
                    >
                      <WeatherIcon className="h-3 w-3" aria-hidden="true" />
                      <span className="tabular-nums">{weather.tempC}°C</span> · {weather.label}
                      {weather.rainProbPct > 0 && (
                        <span className="opacity-85 tabular-nums"> ({weather.rainProbPct}%)</span>
                      )}
                    </span>
                  )}
                </div>
                <h3 className="mt-1.5 text-base font-extrabold leading-snug text-white">
                  {radarSlot.title}
                </h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-emerald-100/90 tabular-nums">
                  {radarTravel && (
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Compass className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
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
                  onClick={() => onTriggerReplan(radarSlot, weather?.isRainy ? 'rain' : 'all')}
                  className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3.5 text-xs font-extrabold text-stone-950 shadow-sm transition hover:bg-amber-300 active:scale-[0.98] sm:flex-initial"
                >
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  Plan A Kacau? Cari Plan B
                </button>
                <button
                  type="button"
                  onClick={onGoToAdaptive}
                  className="flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-bold text-white transition hover:bg-white/20"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Radar Sekitar
                </button>
              </div>
            </div>

            {rainAlertForRadar && weather && (
              <div className="flex flex-col gap-2 rounded-xl border border-sky-300/40 bg-sky-500/20 px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold text-sky-50">
                  <CloudRain className="h-4 w-4 shrink-0 text-sky-200" aria-hidden="true" />
                  Terdeteksi potensi hujan di {weather.locationName} ({weather.rainProbPct}%). Agenda ini area outdoor.
                </span>
                <button
                  type="button"
                  onClick={() => onTriggerReplan(radarSlot, 'rain')}
                  className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1 rounded-lg bg-sky-100 px-3 text-[11px] font-extrabold text-sky-950 hover:bg-white"
                >
                  Cari Plan B Indoor AC
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Jadwal Sholat 5 Waktu Kuching (Zon SWK08) & Masjid Terdekat */}
      <div className="rounded-2xl border border-teal-200 bg-white p-3.5 shadow-sm sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <MoonStar className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold text-stone-900 sm:text-sm">
                Jadwal Sholat Kuching (Zon SWK08)
              </h3>
              <p className="text-[11px] text-stone-500">
                {dayMeta.dateLabel} · Berikutnya: <strong className="text-teal-700">{nextPrayer.label} {nextPrayer.time}</strong>
              </p>
            </div>
          </div>

          {missingPrayerCount > 0 && (
            <button
              type="button"
              onClick={onInjectPrayerSlots}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-teal-600 px-3 text-[11px] font-bold text-white transition hover:bg-teal-700"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Sisipkan {missingPrayerCount} Slot Sholat &amp; Rapikan Jam
            </button>
          )}
        </div>

        <div className="mt-2.5 grid grid-cols-5 gap-1.5 text-center tabular-nums">
          {PRAYER_LIST.map((p) => {
            const isNext = p.key === nextPrayer.key;
            return (
              <div
                key={p.key}
                className={`rounded-xl border px-1 py-2 ${
                  isNext
                    ? 'border-teal-500 bg-teal-600 text-white shadow-2xs'
                    : 'border-stone-200/80 bg-stone-50 text-stone-800'
                }`}
              >
                <div className={`text-[10px] font-semibold ${isNext ? 'text-teal-100' : 'text-stone-500'}`}>
                  {p.label}
                </div>
                <div className="mt-0.5 text-xs font-extrabold">{prayerSchedule[p.key]}</div>
              </div>
            );
          })}
        </div>

        {nearestMosque && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-teal-50/70 px-3 py-2 text-[11px]">
            <div className="min-w-0">
              <span className="font-bold text-teal-900">Masjid/Surau terdekat: </span>
              <span className="font-semibold text-stone-800">{nearestMosque.place.name}</span>
              <span className="ml-1 text-stone-500 tabular-nums">
                ({formatDistance(nearestMosque.travel.distanceKm)} · {nearestMosque.travel.durationMin} mnt {nearestMosque.travel.mode.toLowerCase()})
              </span>
            </div>
            <a
              href={googleMapsUrl(
                nearestMosque.place.lat,
                nearestMosque.place.lng,
                nearestMosque.place.name
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 font-extrabold text-teal-700 hover:underline"
            >
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
              Maps
            </a>
          </div>
        )}
      </div>

      {/* Quick Utility Action Bar (Kit Trip, Smart Shift, Add Custom) */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
        <button
          type="button"
          onClick={onOpenTripKit}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 text-xs font-bold text-emerald-800 shadow-2xs transition hover:bg-emerald-50"
        >
          <Backpack className="h-3.5 w-3.5" aria-hidden="true" />
          Kit Trip
          <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums">
            {checklistProgress.done}/{checklistProgress.total}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onShiftDay(30)}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 text-xs font-bold text-stone-700 shadow-2xs transition hover:bg-stone-50"
        >
          <ClockArrowUp className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
          Geser +30m
        </button>

        <button
          type="button"
          onClick={() => onShiftDay(60)}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 text-xs font-bold text-stone-700 shadow-2xs transition hover:bg-stone-50"
        >
          <ClockArrowUp className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
          +1 jam
        </button>

        <button
          type="button"
          onClick={onOpenAddCustom}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 text-xs font-bold text-stone-700 shadow-2xs transition hover:bg-stone-50"
        >
          <Plus className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          Spot Custom
        </button>

        <button
          type="button"
          onClick={onAddCustomClick}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 text-xs font-bold text-stone-700 shadow-2xs transition hover:bg-stone-50"
        >
          <Sparkles className="h-3.5 w-3.5 text-purple-600" aria-hidden="true" />
          Dari Peta Gem
        </button>
      </div>

      {/* Timeline Header */}
      <div className="flex items-center justify-between pt-0.5">
        <h3 className="text-sm font-extrabold text-stone-800">
          Timeline Hari {activeDay} ({dayItems.length} agenda)
        </h3>
      </div>

      {/* Vertical Timeline */}
      <div className="space-y-3">
        {dayItems.map((item, idx) => {
          const place = PLACE_MAP[item.placeId];
          const openStatus = place ? isPlaceOpen(place, activeDay, item.startTime) : null;
          const isDone = item.status === 'done';
          const transportEliminated = hasMotor && item.originalTransportMYR > 0;
          const transportDisplayCost = transportEliminated ? 0 : item.originalTransportMYR;
          const mapsLink =
            item.customMapsUrl || (place ? googleMapsUrl(place.lat, place.lng, place.name) : null);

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
                className={`mb-1 flex-1 rounded-2xl border p-3.5 shadow-sm transition sm:p-4 ${
                  isDone
                    ? 'border-emerald-200 bg-emerald-50/30 opacity-80'
                    : place?.category === 'ibadah'
                    ? 'border-teal-200 bg-teal-50/40 hover:border-teal-300'
                    : item.replacedFromTitle
                    ? 'border-amber-300 bg-white ring-1 ring-amber-200/70'
                    : 'border-stone-200 bg-white hover:border-emerald-300'
                }`}
              >
                {/* Status Badges */}
                <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                  {place?.category === 'ibadah' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                      <MoonStar className="h-2.5 w-2.5" aria-hidden="true" />
                      Waktu Sholat
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleDone(item.id)}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                      isDone
                        ? 'bg-emerald-600 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-emerald-100 hover:text-emerald-800'
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> : <Circle className="h-3 w-3" aria-hidden="true" />}
                    {isDone ? 'Selesai' : 'Tandai selesai'}
                  </button>

                  {item.isFixedAnchor && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                      <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                      Agenda Kunci
                    </span>
                  )}

                  {item.replacedFromTitle && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                      <RefreshCw className="h-2.5 w-2.5" aria-hidden="true" />
                      Plan B
                    </span>
                  )}

                  {item.placeId === 'custom' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-900">
                      Custom
                    </span>
                  )}
                </div>

                {place && openStatus && place.category !== 'akomodasi' && place.category !== 'transport' && (
                  <PlaceBadges place={place} openStatus={openStatus} compact />
                )}

                <h4
                  className={`text-sm font-extrabold sm:text-[15px] ${
                    isDone ? 'text-stone-500 line-through' : 'text-stone-900'
                  }`}
                >
                  {item.title}
                </h4>

                {place && (
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-stone-500">
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {place.area} · {place.hoursLabel}
                  </p>
                )}

                {item.notes && (
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-600">{item.notes}</p>
                )}

                {/* Cost & Transport Strip */}
                <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl bg-stone-50 px-3 py-2 text-[11px] tabular-nums">
                  <span className="font-bold text-stone-800">
                    Biaya: {formatMYRRange(item.costMinMYR, item.costMaxMYR)}
                    {item.costMaxMYR > 0 && <span className="font-normal text-stone-500"> /org</span>}
                  </span>

                  <span className="text-stone-300">|</span>

                  {transportEliminated ? (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                      <Bike className="h-3.5 w-3.5" aria-hidden="true" />
                      Motor: RM 0
                      <span className="font-normal text-stone-400 line-through">
                        RM {item.originalTransportMYR}
                      </span>
                    </span>
                  ) : item.originalTransportMYR > 0 ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-stone-700">
                      <Car className="h-3.5 w-3.5 text-stone-500" aria-hidden="true" />
                      Transport: ~{formatMYR(transportDisplayCost)}/org
                    </span>
                  ) : (
                    <span className="text-stone-500">
                      {item.transportModeLabel || 'Tanpa ongkos transport'}
                    </span>
                  )}

                  {/* Actual spend + payer quick editor */}
                  <div className="ml-auto w-full sm:w-auto">
                    {editingSpendId === item.id ? (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1 sm:pt-0">
                        <span className="text-[10px] font-bold text-stone-500">Aktual RM</span>
                        <input
                          type="number"
                          inputMode="decimal"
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
                        <div className="flex rounded-lg bg-stone-200 p-0.5 text-[10px] font-bold">
                          <button
                            type="button"
                            onClick={() => setPayerDraft('me')}
                            className={`rounded-md px-2 py-1 transition ${
                              payerDraft === 'me' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-stone-600'
                            }`}
                          >
                            {partnerNames.me}
                          </button>
                          <button
                            type="button"
                            onClick={() => setPayerDraft('partner')}
                            className={`rounded-md px-2 py-1 transition ${
                              payerDraft === 'partner' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-stone-600'
                            }`}
                          >
                            {partnerNames.partner}
                          </button>
                        </div>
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
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-stone-600 transition hover:bg-stone-200"
                      >
                        <Pencil className="h-2.5 w-2.5" aria-hidden="true" />
                        {item.actualSpendMYR !== undefined
                          ? `Aktual: RM ${item.actualSpendMYR} · ${
                              item.paidBy === 'partner' ? partnerNames.partner : partnerNames.me
                            }`
                          : 'Catat aktual & bayar'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Action Row */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onTriggerReplan(item)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 text-xs font-bold text-amber-900 transition hover:bg-amber-100 active:scale-[0.98] sm:min-h-[38px]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Plan B
                  </button>

                  <button
                    type="button"
                    onClick={() => onEditItem(item)}
                    className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 sm:min-h-[38px]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>

                  {mapsLink && (
                    <a
                      href={mapsLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Buka ${item.title} di Google Maps`}
                      className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 sm:min-h-[38px]"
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
                      className="ml-auto inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl text-stone-400 transition hover:bg-rose-50 hover:text-rose-600 sm:min-h-[38px] sm:min-w-[38px]"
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
