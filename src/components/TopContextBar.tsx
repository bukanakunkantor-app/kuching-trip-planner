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
  Cloud,
  CloudOff,
  Copy,
} from 'lucide-react';
import { DayIndex, LocationState, TimeState } from '../types';
import { DAY_META, LOCATION_PRESETS } from '../data/places';
import { SyncStatus, TripActivityLog, normalizeTripCode } from '../lib/supabase';

interface TopContextBarProps {
  activeDay: DayIndex;
  timeState: TimeState;
  effectiveTime: string;
  effectiveDay: DayIndex;
  location: LocationState;
  hasMotorbike: boolean;
  tripCode: string;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  activityLogs: TripActivityLog[];
  onUpdateTimeState: (next: TimeState) => void;
  onUpdateLocation: (next: LocationState) => void;
  onRequestGPS: () => void;
  gpsLoading: boolean;
  gpsError: string | null;
  onSelectDay: (day: DayIndex) => void;
  onToggleMotorbike: (day: DayIndex) => void;
  onChangeTripCode: (nextCode: string) => void;
  onManualSync: () => void;
  onCopyShareLink: () => void;
}

const SYNC_META: Record<SyncStatus, { label: string; badgeClass: string; chipClass: string }> = {
  synced: {
    label: 'Tersinkron Cloud',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    chipClass: 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
  },
  syncing: {
    label: 'Menyimpan...',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    chipClass: 'border-blue-200 bg-blue-50 text-blue-700',
  },
  offline: {
    label: 'Offline (tersimpan lokal)',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    chipClass: 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100',
  },
  error: {
    label: 'Gagal Sync Cloud',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    chipClass: 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100',
  },
  unconfigured: {
    label: 'Mode Lokal (Env belum diisi)',
    badgeClass: 'bg-stone-100 text-stone-700 border-stone-200',
    chipClass: 'border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100',
  },
};

export const TopContextBar: React.FC<TopContextBarProps> = ({
  activeDay,
  timeState,
  effectiveTime,
  effectiveDay,
  location,
  hasMotorbike,
  tripCode,
  syncStatus,
  lastSyncedAt,
  activityLogs,
  onUpdateTimeState,
  onUpdateLocation,
  onRequestGPS,
  gpsLoading,
  gpsError,
  onSelectDay,
  onToggleMotorbike,
  onChangeTripCode,
  onManualSync,
  onCopyShareLink,
}) => {
  const [openPopover, setOpenPopover] = useState<'time' | 'location' | 'sync' | null>(null);
  const [codeDraft, setCodeDraft] = useState(tripCode);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCodeDraft(tripCode);
  }, [tripCode]);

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

  const syncInfo = SYNC_META[syncStatus];
  const SyncIcon =
    syncStatus === 'syncing'
      ? RefreshCw
      : syncStatus === 'offline' || syncStatus === 'unconfigured' || syncStatus === 'error'
      ? CloudOff
      : Cloud;

  const formattedSyncTime = lastSyncedAt
    ? new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(new Date(lastSyncedAt))
    : null;

  const handleSubmitCode = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeTripCode(codeDraft);
    setCodeDraft(normalized);
    onChangeTripCode(normalized);
    setOpenPopover(null);
  };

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
              <Navigation className="h-4.5 w-4.5 rotate-45" aria-hidden="true" />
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
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="max-w-[96px] truncate sm:max-w-[140px]">{location.label}</span>
                <ChevronDown className="h-3 w-3 opacity-70" aria-hidden="true" />
              </button>

              {openPopover === 'location' && (
                <div className="fixed left-3 right-3 top-16 z-50 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xl sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80">
                  <div className="mb-2.5 flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-stone-900">Lokasi Kamu Saat Ini</h4>
                      <p className="text-[11px] text-stone-500">
                        Dipakai menghitung jarak, ETA &amp; rekomendasi terdekat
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
                    onClick={onRequestGPS}
                    disabled={gpsLoading}
                    className="mb-2.5 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <LocateFixed className={`h-3.5 w-3.5 ${gpsLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                    {gpsLoading ? 'Mencari GPS...' : 'Gunakan GPS Asli'}
                  </button>

                  {gpsError && (
                    <p className="mb-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800">
                      {gpsError}
                    </p>
                  )}

                  <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                    Atau Simulasi Posisi di Kuching
                  </div>
                  <div className="grid max-h-56 grid-cols-1 gap-1 overflow-y-auto pr-0.5">
                    {LOCATION_PRESETS.map((preset) => {
                      const active = location.label === preset.label && location.isSimulated;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            onUpdateLocation({ ...preset, isSimulated: true });
                            setOpenPopover(null);
                          }}
                          className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium transition ${
                            active
                              ? 'bg-blue-50 text-blue-800 ring-1 ring-blue-200'
                              : 'text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          <span className="truncate">{preset.label}</span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0 text-blue-600" aria-hidden="true" />}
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
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  H{effectiveDay} · {effectiveTime}
                </span>
                <span className="hidden text-[10px] opacity-75 sm:inline">
                  {timeState.isSimulated ? '(Sim)' : 'MYT'}
                </span>
                <ChevronDown className="h-3 w-3 opacity-70" aria-hidden="true" />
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
                      onClick={() => onUpdateTimeState({ ...timeState, isSimulated: false })}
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
                              onUpdateTimeState({ ...timeState, day: d, isSimulated: true });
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
                        <RefreshCw className="h-3 w-3" aria-hidden="true" />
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
                  <Bike className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Motor Sewa</span>
                  <span className="rounded bg-white/20 px-1 text-[10px]">RM 0</span>
                </>
              ) : (
                <>
                  <Car className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Grab / Jalan</span>
                </>
              )}
            </button>

            {/* Supabase Cloud Sync Chip */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openPopover === 'sync'}
                aria-haspopup="dialog"
                aria-label={`Status cloud sync: ${syncInfo.label}`}
                onClick={() => setOpenPopover(openPopover === 'sync' ? null : 'sync')}
                className={`flex min-h-[40px] min-w-[40px] items-center justify-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:min-h-[36px] sm:min-w-0 ${syncInfo.chipClass}`}
              >
                <SyncIcon
                  className={`h-3.5 w-3.5 shrink-0 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span className="hidden md:inline">
                  {syncStatus === 'synced'
                    ? 'Cloud'
                    : syncStatus === 'syncing'
                    ? 'Sync...'
                    : 'Lokal'}
                </span>
              </button>

              {openPopover === 'sync' && (
                <div className="fixed left-3 right-3 top-16 z-50 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xl sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80">
                  <div className="mb-2.5 flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-stone-900">Sync Database Supabase</h4>
                      <p className="text-[11px] text-stone-500">
                        Simpan cloud &amp; sinkronisasi live 2 HP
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

                  <div className={`mb-3 rounded-xl border px-3 py-2 text-xs font-semibold ${syncInfo.badgeClass}`}>
                    <div>{syncInfo.label}</div>
                    {formattedSyncTime && syncStatus === 'synced' && (
                      <div className="mt-0.5 text-[11px] font-normal opacity-80 tabular-nums">
                        Terakhir tersimpan: {formattedSyncTime}
                      </div>
                    )}
                    {syncStatus === 'unconfigured' && (
                      <div className="mt-0.5 text-[11px] font-normal opacity-85">
                        Isi <code className="font-mono">VITE_SUPABASE_URL</code> &amp;{' '}
                        <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> (atau koneksi Vercel-Supabase) lalu redeploy.
                      </div>
                    )}
                  </div>

                  <form onSubmit={handleSubmitCode} className="space-y-2">
                    <label className="block">
                      <span className="text-[11px] font-bold text-stone-600">
                        Kode Trip Bersama
                      </span>
                      <div className="mt-1 flex gap-1.5">
                        <input
                          type="text"
                          value={codeDraft}
                          onChange={(e) => setCodeDraft(e.target.value)}
                          placeholder="kuching-2027"
                          className="min-w-0 flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-base font-bold text-stone-900 focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
                        />
                        <button
                          type="submit"
                          className="min-h-[40px] shrink-0 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white transition hover:bg-emerald-700"
                        >
                          Ganti
                        </button>
                      </div>
                    </label>
                  </form>

                  <div className="mt-2.5 flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onCopyShareLink();
                        setOpenPopover(null);
                      }}
                      className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs font-bold text-stone-800 transition hover:bg-stone-100"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Salin Link Sync Pasangan
                    </button>

                    {syncStatus !== 'unconfigured' && (
                      <button
                        type="button"
                        onClick={onManualSync}
                        disabled={syncStatus === 'syncing'}
                        className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        Sinkronkan Sekarang
                      </button>
                    )}
                  </div>

                  {activityLogs.length > 0 && (
                    <div className="mt-3 border-t border-stone-100 pt-2.5">
                      <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                        Riwayat Perubahan Terbaru
                      </div>
                      <ul className="max-h-36 space-y-1.5 overflow-y-auto pr-0.5">
                        {activityLogs.slice(0, 5).map((log) => (
                          <li
                            key={log.id}
                            className="rounded-lg bg-stone-50 px-2.5 py-1.5 text-[11px] text-stone-700"
                          >
                            <div className="font-semibold leading-snug">{log.summary}</div>
                            <div className="mt-0.5 text-[10px] text-stone-400 tabular-nums">
                              {new Intl.DateTimeFormat('id-ID', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              }).format(new Date(log.createdAt))}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
