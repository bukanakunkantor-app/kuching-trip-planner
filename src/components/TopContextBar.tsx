import React, { useState, useRef, useEffect } from 'react';
import {
  Clock,
  MapPin,
  Navigation,
  Bike,
  Car,
  X,
  Check,
  RefreshCw,
  ChevronDown,
  LocateFixed,
} from 'lucide-react';
import { DayIndex, LocationState, TimeState } from '../types';
import { DAY_META, LOCATION_PRESETS } from '../data/places';

interface TopContextBarProps {
  activeDay: DayIndex;
  timeState: TimeState;
  effectiveTime: string;
  effectiveDay: DayIndex;
  location: LocationState;
  hasMotorbike: boolean;
  onUpdateTimeState: (next: TimeState) => void;
  onUpdateLocation: (next: LocationState) => void;
  onRequestGPS: () => void;
  gpsLoading: boolean;
  gpsError: string | null;
  onSelectDay: (day: DayIndex) => void;
  onToggleMotorbike: (day: DayIndex) => void;
}

export const TopContextBar: React.FC<TopContextBarProps> = ({
  activeDay,
  timeState,
  effectiveTime,
  effectiveDay,
  location,
  hasMotorbike,
  onUpdateTimeState,
  onUpdateLocation,
  onRequestGPS,
  gpsLoading,
  gpsError,
  onSelectDay,
  onToggleMotorbike,
}) => {
  const [openPopover, setOpenPopover] = useState<'time' | 'location' | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPopover(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <header
      ref={barRef}
      className="pt-safe sticky top-0 z-40 border-b border-stone-200/80 bg-white/95 backdrop-blur-md"
    >
      <div className="mx-auto max-w-5xl px-3 py-2.5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-sm">
              <Navigation className="h-4.5 w-4.5 rotate-45" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold tracking-tight text-stone-900">
                  Kuching<span className="text-emerald-600">Flow</span>
                </span>
                <span className="hidden rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 sm:inline-block">
                  1–4 Jan 2027
                </span>
              </div>
              <p className="text-[11px] font-medium text-stone-500">
                Trip Planner Adaptif · 2 Orang
              </p>
            </div>
          </div>

          {/* Interactive Context Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Location Chip */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openPopover === 'location'}
                aria-haspopup="dialog"
                onClick={() => setOpenPopover(openPopover === 'location' ? null : 'location')}
                className={`flex min-h-[40px] items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:min-h-[36px] ${
                  location.isSimulated
                    ? 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                }`}
              >
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="max-w-[110px] truncate sm:max-w-[150px]">{location.label}</span>
                <ChevronDown className="h-3 w-3 opacity-70" />
              </button>

              {openPopover === 'location' && (
                <div className="fixed left-3 right-3 top-16 z-50 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xl sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80">
                  <div className="mb-2.5 flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-stone-900">Lokasi Kamu Saat Ini</h4>
                      <p className="text-[11px] text-stone-500">
                        Dipakai menghitung jarak, ETA & rekomendasi terdekat
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Tutup panel"
                      onClick={() => setOpenPopover(null)}
                      className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 hover:text-stone-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onRequestGPS();
                    }}
                    disabled={gpsLoading}
                    className="mb-2.5 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <LocateFixed className={`h-3.5 w-3.5 ${gpsLoading ? 'animate-spin' : ''}`} />
                    {gpsLoading ? 'Mencari GPS...' : 'Gunakan GPS Asli'}
                  </button>

                  {gpsError && (
                    <p className="mb-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800">
                      {gpsError}
                    </p>
                  )}

                  <div className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                    Atau Simulasi Posisi di Kuching
                  </div>
                  <div className="grid max-h-56 grid-cols-1 gap-1 overflow-y-auto pr-0.5">
                    {LOCATION_PRESETS.map((preset) => {
                      const active =
                        location.label === preset.label && location.isSimulated;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            onUpdateLocation({
                              ...preset,
                              isSimulated: true,
                            });
                            setOpenPopover(null);
                          }}
                          className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium transition ${
                            active
                              ? 'bg-blue-50 text-blue-800 ring-1 ring-blue-200'
                              : 'text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          <span className="truncate">{preset.label}</span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0 text-blue-600" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Time Chip */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openPopover === 'time'}
                aria-haspopup="dialog"
                onClick={() => setOpenPopover(openPopover === 'time' ? null : 'time')}
                className={`flex min-h-[40px] items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-semibold tabular-nums transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:min-h-[36px] ${
                  timeState.isSimulated
                    ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                    : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                }`}
              >
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span>
                  H{effectiveDay} · {effectiveTime}
                </span>
                <span className="hidden text-[10px] opacity-75 sm:inline">
                  {timeState.isSimulated ? '(Sim)' : 'MYT'}
                </span>
                <ChevronDown className="h-3 w-3 opacity-70" />
              </button>

              {openPopover === 'time' && (
                <div className="fixed left-3 right-3 top-16 z-50 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xl sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80">
                  <div className="mb-2.5 flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-stone-900">Waktu Kuching (UTC+8)</h4>
                      <p className="text-[11px] text-stone-500">
                        Simulasikan jam tertentu untuk tes Plan B
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Tutup panel"
                      onClick={() => setOpenPopover(null)}
                      className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 hover:text-stone-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mb-3 flex gap-1.5 rounded-xl bg-stone-100 p-1">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTimeState({
                          ...timeState,
                          isSimulated: false,
                        })
                      }
                      className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                        !timeState.isSimulated
                          ? 'bg-white text-emerald-700 shadow-sm'
                          : 'text-stone-600 hover:text-stone-800'
                      }`}
                    >
                      Live Kuching
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTimeState({
                          day: activeDay,
                          time: timeState.time || '14:30',
                          isSimulated: true,
                        })
                      }
                      className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                        timeState.isSimulated
                          ? 'bg-white text-amber-700 shadow-sm'
                          : 'text-stone-600 hover:text-stone-800'
                      }`}
                    >
                      Simulasi Jam
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-stone-600">
                        Hari Trip
                      </label>
                      <div className="grid grid-cols-4 gap-1">
                        {([1, 2, 3, 4] as DayIndex[]).map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => {
                              onUpdateTimeState({
                                ...timeState,
                                day: d,
                                isSimulated: true,
                              });
                              onSelectDay(d);
                            }}
                            className={`rounded-lg border px-2 py-1.5 text-center text-[11px] font-bold transition ${
                              effectiveDay === d && timeState.isSimulated
                                ? 'border-amber-400 bg-amber-50 text-amber-900'
                                : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                            }`}
                          >
                            H{d}
                            <span className="block text-[9px] font-medium opacity-70">
                              {DAY_META[d].dayName.slice(0, 3)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-stone-600">
                        Jam (format 24 jam)
                      </label>
                      <input
                        type="time"
                        value={timeState.time}
                        onChange={(e) =>
                          onUpdateTimeState({
                            day: effectiveDay,
                            time: e.target.value,
                            isSimulated: true,
                          })
                        }
                        className="w-full rounded-xl border border-stone-200 px-3 py-2 text-base font-bold text-stone-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100 sm:text-sm"
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {['08:00', '11:30', '14:30', '17:15', '19:30'].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            onUpdateTimeState({
                              day: effectiveDay,
                              time: preset,
                              isSimulated: true,
                            })
                          }
                          className="rounded-lg bg-stone-100 px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-200"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>

                    {timeState.isSimulated && (
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateTimeState({ ...timeState, isSimulated: false });
                          setOpenPopover(null);
                        }}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-200 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-50"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Kembali ke Jam Live Kuching
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Motorbike Quick Toggle */}
            <button
              type="button"
              aria-pressed={hasMotorbike}
              aria-label={hasMotorbike ? 'Matikan mode sewa motor' : 'Aktifkan mode sewa motor'}
              onClick={() => onToggleMotorbike(activeDay)}
              title="Klik untuk aktifkan/matikan mode sewa motor di hari ini"
              className={`flex min-h-[40px] items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:min-h-[36px] ${
                hasMotorbike
                  ? 'border-emerald-300 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700'
                  : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-100'
              }`}
            >
              {hasMotorbike ? (
                <>
                  <Bike className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Motor Sewa</span>
                  <span className="rounded bg-white/20 px-1 text-[10px]">RM 0</span>
                </>
              ) : (
                <>
                  <Car className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Grab / Jalan</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
