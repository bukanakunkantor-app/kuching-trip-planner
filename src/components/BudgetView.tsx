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
  Calculator,
  ArrowLeftRight,
} from 'lucide-react';
import { CostCategory, DayIndex, ItineraryItem, PartnerNames } from '../types';
import { DAY_META } from '../data/places';
import { formatIDR, formatMYR, formatMYRRange, formatShortIDR } from '../utils/format';

interface BudgetViewProps {
  itinerary: ItineraryItem[];
  motorbikeDays: Record<DayIndex, boolean>;
  exchangeRate: number;
  onChangeExchangeRate: (rate: number) => void;
  optionalBikeCostMYR: number;
  onChangeBikeCost: (cost: number) => void;
  partnerNames: PartnerNames;
  onChangePartnerNames: (names: PartnerNames) => void;
  onResetPlan: () => void;
}

const CATEGORY_META: {
  id: Exclude<CostCategory, 'none'>;
  label: string;
  icon: React.ReactNode;
  barClass: string;
}[] = [
  { id: 'food', label: 'Makan, Minum & Ngopi', icon: <Utensils className="h-4 w-4 text-amber-600" aria-hidden="true" />, barClass: 'bg-amber-500' },
  { id: 'activity', label: 'Tiket Wisata & Pijat', icon: <Ticket className="h-4 w-4 text-indigo-600" aria-hidden="true" />, barClass: 'bg-indigo-500' },
  { id: 'transport', label: 'Transportasi Lokal (Grab / Perahu)', icon: <Car className="h-4 w-4 text-emerald-600" aria-hidden="true" />, barClass: 'bg-emerald-500' },
  { id: 'souvenir', label: 'Oleh-Oleh (Kek Lapis, Lada)', icon: <ShoppingBag className="h-4 w-4 text-rose-600" aria-hidden="true" />, barClass: 'bg-rose-500' },
];

export const BudgetView: React.FC<BudgetViewProps> = ({
  itinerary,
  motorbikeDays,
  exchangeRate,
  onChangeExchangeRate,
  optionalBikeCostMYR,
  onChangeBikeCost,
  partnerNames,
  onChangePartnerNames,
  onResetPlan,
}) => {
  const [people, setPeople] = useState<1 | 2>(1);
  const [calcMYR, setCalcMYR] = useState<string>('35');

  const summary = useMemo(() => {
    const cats: Record<Exclude<CostCategory, 'none'>, { min: number; max: number }> = {
      food: { min: 0, max: 0 },
      activity: { min: 0, max: 0 },
      transport: { min: 0, max: 0 },
      souvenir: { min: 0, max: 0 },
    };

    let savedTransportPerPerson = 0;
    let totalActualPerPerson = 0;
    let paidByMe = 0;
    let paidByPartner = 0;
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
        if (item.paidBy === 'partner') {
          paidByPartner += item.actualSpendMYR;
        } else {
          paidByMe += item.actualSpendMYR;
        }
      }
    }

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
      paidByMe,
      paidByPartner,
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

  const calcNum = Math.max(0, parseFloat(calcMYR) || 0);
  const diffHalf = (summary.paidByMe - summary.paidByPartner) / 2;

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

          <div className="flex rounded-xl bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => setPeople(1)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition ${
                people === 1 ? 'bg-white text-emerald-700 shadow-sm' : 'text-stone-600'
              }`}
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              1 Org
            </button>
            <button
              type="button"
              onClick={() => setPeople(2)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition ${
                people === 2 ? 'bg-white text-emerald-700 shadow-sm' : 'text-stone-600'
              }`}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Berdua
            </button>
          </div>
        </div>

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
              className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-base font-bold text-stone-900 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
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
              className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-base font-bold text-stone-900 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
            />
          </label>
        </div>
      </div>

      {/* Quick MYR <-> IDR Calculator + Split Bill Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Kalkulator Cepat MYR -> IDR */}
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <div className="mb-2.5 flex items-center gap-2">
            <Calculator className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <h3 className="text-sm font-extrabold text-stone-900">Kalkulator Cepat MYR → IDR</h3>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-stone-500">
                RM
              </span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                value={calcMYR}
                onChange={(e) => setCalcMYR(e.target.value)}
                aria-label="Jumlah Ringgit Malaysia"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-3 text-base font-extrabold text-stone-900 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
              />
            </div>
            <div className="shrink-0 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-right border border-emerald-200">
              <div className="text-xs font-extrabold text-emerald-900 tabular-nums">
                {formatIDR(calcNum, exchangeRate)}
              </div>
              <div className="text-[10px] text-emerald-700 tabular-nums">
                kurs {exchangeRate.toLocaleString('id-ID')}
              </div>
            </div>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {[10, 20, 35, 50, 100].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setCalcMYR(String(v))}
                className="min-h-[34px] rounded-lg bg-stone-100 px-2.5 text-[11px] font-bold text-stone-700 tabular-nums hover:bg-emerald-100 hover:text-emerald-800"
              >
                RM {v}
              </button>
            ))}
          </div>
        </div>

        {/* Split Bill / Rekap Patungan Berdua */}
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <div className="mb-2.5 flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <h3 className="text-sm font-extrabold text-stone-900">Rekap Patungan Berdua</h3>
          </div>

          <div className="mb-2.5 grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[10px] font-bold text-stone-500">Nama 1</span>
              <input
                type="text"
                value={partnerNames.me}
                onChange={(e) => onChangePartnerNames({ ...partnerNames, me: e.target.value || 'Aku' })}
                className="mt-0.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-base font-bold text-stone-800 focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-xs"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-bold text-stone-500">Nama 2</span>
              <input
                type="text"
                value={partnerNames.partner}
                onChange={(e) =>
                  onChangePartnerNames({ ...partnerNames, partner: e.target.value || 'Pasangan' })
                }
                className="mt-0.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-base font-bold text-stone-800 focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-xs"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2 text-center text-xs tabular-nums">
            <div className="rounded-xl bg-stone-50 p-2">
              <div className="truncate text-[10px] font-semibold text-stone-500">{partnerNames.me}</div>
              <div className="font-extrabold text-stone-900">{formatMYR(summary.paidByMe)}</div>
            </div>
            <div className="rounded-xl bg-stone-50 p-2">
              <div className="truncate text-[10px] font-semibold text-stone-500">{partnerNames.partner}</div>
              <div className="font-extrabold text-stone-900">{formatMYR(summary.paidByPartner)}</div>
            </div>
          </div>

          <div className="mt-2.5 rounded-xl border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-900 tabular-nums">
            {!summary.hasActual ? (
              'Catat aktual & pembayar di tab Jadwal untuk hitung otomatis.'
            ) : Math.abs(diffHalf) < 0.5 ? (
              'Pengeluaran kalian sudah impas!'
            ) : diffHalf > 0 ? (
              `${partnerNames.partner} → ${partnerNames.me}: ${formatMYR(diffHalf)} (${formatShortIDR(diffHalf, exchangeRate)})`
            ) : (
              `${partnerNames.me} → ${partnerNames.partner}: ${formatMYR(Math.abs(diffHalf))} (${formatShortIDR(Math.abs(diffHalf), exchangeRate)})`
            )}
          </div>
        </div>
      </div>

      {/* Motorbike Savings Highlight */}
      <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-600 to-teal-700 p-4 text-white shadow-md sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
            <Bike className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">
              <TrendingDown className="h-3 w-3" aria-hidden="true" />
              Hemat Transport Lokal
            </div>
            <h3 className="mt-1 text-base font-extrabold tabular-nums">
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
                      <span className="ml-1 font-semibold text-emerald-700">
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
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        Reset Semua ke Plan A Awal (Gemini)
      </button>
    </div>
  );
};
