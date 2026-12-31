import React, { useMemo, useState } from 'react';
import {
  Bike,
  Utensils,
  Ticket,
  Car,
  ShoppingBag,
  RotateCcw,
  Users,
  User,
  TrendingDown,
} from 'lucide-react';
import { CostCategory, DayIndex, ItineraryItem } from '../types';
import { DAY_META } from '../data/places';
import { formatIDR, formatMYR, formatMYRRange, formatShortIDR } from '../utils/format';

interface BudgetViewProps {
  itinerary: ItineraryItem[];
  motorbikeDays: Record<DayIndex, boolean>;
  exchangeRate: number;
  onChangeExchangeRate: (rate: number) => void;
  optionalBikeCostMYR: number; // total for 2 people (user customizable, default 0)
  onChangeBikeCost: (cost: number) => void;
  onResetPlan: () => void;
}

const CATEGORY_META: {
  id: Exclude<CostCategory, 'none'>;
  label: string;
  icon: React.ReactNode;
  barClass: string;
}[] = [
  { id: 'food', label: 'Makan, Minum & Ngopi', icon: <Utensils className="h-4 w-4 text-amber-600" />, barClass: 'bg-amber-500' },
  { id: 'activity', label: 'Tiket Wisata & Pijat', icon: <Ticket className="h-4 w-4 text-indigo-600" />, barClass: 'bg-indigo-500' },
  { id: 'transport', label: 'Transportasi Lokal (Grab / Perahu)', icon: <Car className="h-4 w-4 text-emerald-600" />, barClass: 'bg-emerald-500' },
  { id: 'souvenir', label: 'Oleh-Oleh (Kek Lapis, Lada)', icon: <ShoppingBag className="h-4 w-4 text-rose-600" />, barClass: 'bg-rose-500' },
];

export const BudgetView: React.FC<BudgetViewProps> = ({
  itinerary,
  motorbikeDays,
  exchangeRate,
  onChangeExchangeRate,
  optionalBikeCostMYR,
  onChangeBikeCost,
  onResetPlan,
}) => {
  const [people, setPeople] = useState<1 | 2>(1);

  const summary = useMemo(() => {
    const cats: Record<Exclude<CostCategory, 'none'>, { min: number; max: number }> = {
      food: { min: 0, max: 0 },
      activity: { min: 0, max: 0 },
      transport: { min: 0, max: 0 },
      souvenir: { min: 0, max: 0 },
    };

    let savedTransportPerPerson = 0;
    let totalActualPerPerson = 0;
    let hasActual = false;

    const byDay: Record<DayIndex, { min: number; max: number; transport: number; saved: number }> = {
      1: { min: 0, max: 0, transport: 0, saved: 0 },
      2: { min: 0, max: 0, transport: 0, saved: 0 },
      3: { min: 0, max: 0, transport: 0, saved: 0 },
      4: { min: 0, max: 0, transport: 0, saved: 0 },
    };

    for (const item of itinerary) {
      const hasMotor = motorbikeDays[item.day];
      if (item.costCategory !== 'none' && item.costCategory !== 'transport') {
        cats[item.costCategory].min += item.costMinMYR;
        cats[item.costCategory].max += item.costMaxMYR;
      }

      if (hasMotor && item.originalTransportMYR > 0) {
        savedTransportPerPerson += item.originalTransportMYR;
        byDay[item.day].saved += item.originalTransportMYR;
      } else if (item.originalTransportMYR > 0) {
        cats.transport.min += item.originalTransportMYR;
        cats.transport.max += item.originalTransportMYR;
        byDay[item.day].transport += item.originalTransportMYR;
      }

      byDay[item.day].min += item.costMinMYR;
      byDay[item.day].max += item.costMaxMYR;

      if (item.actualSpendMYR !== undefined) {
        totalActualPerPerson += item.actualSpendMYR;
        hasActual = true;
      }
    }

    // Add optional bike rental/fuel split per person
    const bikePerPerson = optionalBikeCostMYR / 2;
    cats.transport.min += bikePerPerson;
    cats.transport.max += bikePerPerson;

    const totalMin =
      cats.food.min + cats.activity.min + cats.transport.min + cats.souvenir.min;
    const totalMax =
      cats.food.max + cats.activity.max + cats.transport.max + cats.souvenir.max;

    return {
      cats,
      totalMin,
      totalMax,
      savedTransportPerPerson,
      totalActualPerPerson,
      hasActual,
      byDay,
    };
  }, [itinerary, motorbikeDays, optionalBikeCostMYR]);

  const mul = people;
  const grandMin = summary.totalMin * mul;
  const grandMax = summary.totalMax * mul;
  const savedDisplay = summary.savedTransportPerPerson * mul;
  const maxBarRef = Math.max(1, summary.totalMax);

  const motorDaysActive = ([1, 2, 3, 4] as DayIndex[]).filter((d) => motorbikeDays[d]);

  return (
    <div className="space-y-4">
      {/* Main Total Hero */}
      <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
              Estimasi Total Anggaran ({people === 1 ? 'Per Orang' : 'Berdua · 2 Org'})
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              <span className="text-2xl font-extrabold tracking-tight text-stone-900 tabular-nums sm:text-3xl">
                {formatMYRRange(grandMin, grandMax)}
              </span>
            </div>
            <p className="mt-0.5 text-xs font-semibold text-emerald-700">
              ≈ {formatShortIDR(grandMin, exchangeRate)} – {formatShortIDR(grandMax, exchangeRate)}{' '}
              <span className="font-normal text-stone-400">
                (di luar hotel, DAMRI/pesawat &amp; paket tur Guide Samy)
              </span>
            </p>
          </div>

          {/* 1 / 2 People Switcher */}
          <div className="flex rounded-xl bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => setPeople(1)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition ${
                people === 1 ? 'bg-white text-emerald-700 shadow-sm' : 'text-stone-600'
              }`}
            >
              <User className="h-3.5 w-3.5" />
              1 Org
            </button>
            <button
              type="button"
              onClick={() => setPeople(2)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition ${
                people === 2 ? 'bg-white text-emerald-700 shadow-sm' : 'text-stone-600'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Berdua
            </button>
          </div>
        </div>

        {/* Actual spend indicator */}
        {summary.hasActual && (
          <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs text-blue-900">
            Total pengeluaran aktual tercatat:{' '}
            <strong>{formatMYR(summary.totalActualPerPerson * mul)}</strong>{' '}
            ({formatIDR(summary.totalActualPerPerson * mul, exchangeRate)})
          </div>
        )}

        {/* Controls: Kurs & Optional Bike Cost */}
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-stone-100 pt-3.5 sm:grid-cols-2">
          <label className="block">
            <span className="text-[11px] font-bold text-stone-600">Kurs 1 MYR ke IDR</span>
            <input
              type="number"
              inputMode="numeric"
              min="1000"
              step="50"
              value={exchangeRate}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!isNaN(v) && v > 0) onChangeExchangeRate(v);
              }}
              className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-base font-bold text-stone-900 focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-bold text-stone-600">
              Sewa Motor + Bensin (Opsional, total berdua RM)
            </span>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              step="5"
              value={optionalBikeCostMYR}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                onChangeBikeCost(!isNaN(v) && v >= 0 ? v : 0);
              }}
              className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-base font-bold text-stone-900 focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
            />
          </label>
        </div>
      </div>

      {/* Motorbike Savings Highlight */}
      <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-600 to-teal-700 p-4 text-white shadow-md sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
            <Bike className="h-5 w-5" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">
              <TrendingDown className="h-3 w-3" />
              Hemat Transport Lokal
            </div>
            <h3 className="mt-1 text-base font-extrabold">
              {savedDisplay > 0
                ? `Hemat ~${formatMYR(savedDisplay)} (${formatShortIDR(savedDisplay, exchangeRate)})`
                : 'Belum ada hari mode motor aktif'}
            </h3>
            <p className="mt-0.5 text-xs text-emerald-50/90">
              {motorDaysActive.length > 0
                ? `Mode motor aktif di Hari ${motorDaysActive.join(' & ')} — biaya Grab & driver PP Bengoh Dam otomatis dieliminasi.`
                : 'Aktifkan toggle Sewa Motor di halaman Jadwal untuk mengeliminasi biaya Grab.'}
            </p>
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
        <h3 className="mb-3 text-sm font-extrabold text-stone-900">
          Rincian per Kategori ({people === 1 ? 'Per Orang' : 'Berdua'})
        </h3>
        <div className="space-y-3.5">
          {CATEGORY_META.map((cat) => {
            const c = summary.cats[cat.id];
            const widthPct = Math.min(100, Math.round((c.max / maxBarRef) * 100));
            return (
              <div key={cat.id}>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-2 font-bold text-stone-800">
                    {cat.icon}
                    {cat.label}
                  </span>
                  <div className="shrink-0 text-right tabular-nums">
                    <span className="font-extrabold text-stone-900">
                      {formatMYRRange(c.min * mul, c.max * mul)}
                    </span>
                    <span className="ml-1.5 hidden text-[10px] text-stone-400 sm:inline">
                      ({formatShortIDR(c.max * mul, exchangeRate)})
                    </span>
                  </div>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-stone-100">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${cat.barClass}`}
                    style={{ width: `${Math.max(c.max > 0 ? 4 : 0, widthPct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-Day Breakdown */}
      <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
        <h3 className="mb-3 text-sm font-extrabold text-stone-900">
          Estimasi per Hari ({people === 1 ? 'Per Orang' : 'Berdua'})
        </h3>
        <div className="divide-y divide-stone-100">
          {([1, 2, 3, 4] as DayIndex[]).map((d) => {
            const row = summary.byDay[d];
            const dayMin = (row.min + row.transport) * mul;
            const dayMax = (row.max + row.transport) * mul;
            return (
              <div key={d} className="flex items-center justify-between gap-3 py-2.5">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-extrabold text-stone-900">
                      Hari {d} · {DAY_META[d].shortDate}
                    </span>
                    {motorbikeDays[d] && (
                      <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-800">
                        Motor RM 0
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-stone-500">
                    {DAY_META[d].dayName} · Transport: {motorbikeDays[d] ? 'RM 0' : `~RM ${row.transport * mul}`}
                    {row.saved > 0 && (
                      <span className="ml-1 text-emerald-700 font-semibold">
                        (hemat RM {row.saved * mul})
                      </span>
                    )}
                  </p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <div className="text-xs font-extrabold text-stone-900">
                    {formatMYRRange(dayMin, dayMax)}
                  </div>
                  <div className="text-[10px] text-stone-400">
                    ≈ {formatShortIDR(dayMax, exchangeRate)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Reset Button */}
      <button
        type="button"
        onClick={() => {
          if (window.confirm('Reset seluruh jadwal, perubahan Plan B, dan catatan pengeluaran kembali ke Plan A awal?')) {
            onResetPlan();
          }
        }}
        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 text-xs font-bold text-stone-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Reset Semua ke Plan A Awal (Gemini)
      </button>
    </div>
  );
};
