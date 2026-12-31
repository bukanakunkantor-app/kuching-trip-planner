import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  Sparkles,
  Map as MapIcon,
  Wallet,
  CheckCircle2,
} from 'lucide-react';
import {
  AppTab,
  DayIndex,
  ItineraryItem,
  LocationState,
  Place,
  ScoredRecommendation,
  TimeState,
} from './types';
import { INITIAL_ITINERARY } from './data/initialItinerary';
import { DAY_META, LOCATION_PRESETS } from './data/places';
import { addMinutes, getKuchingNow } from './utils/time';
import { estimateTravel } from './utils/geo';
import {
  SyncStatus,
  TripActivityLog,
  TripStatePayload,
  deleteItineraryItem,
  fetchFullTrip,
  isSupabaseConfigured,
  logTripActivity,
  normalizeTripCode,
  replaceAllItineraryItems,
  saveTripSettings,
  seedFullTrip,
  subscribeFullTrip,
  upsertItineraryItem,
} from './lib/supabase';
import { TopContextBar } from './components/TopContextBar';
import { ItineraryView } from './components/ItineraryView';
import { AdaptiveView } from './components/AdaptiveView';
import { ReplanModal } from './components/ReplanModal';
import { ExploreMapView } from './components/ExploreMapView';
import { BudgetView } from './components/BudgetView';

const STORAGE_KEY = 'kuchingflow_state_v1';
const TRIP_CODE_KEY = 'kuchingflow_trip_code';

const DEFAULT_MOTOR_DAYS: Record<DayIndex, boolean> = {
  1: true,
  2: true,
  3: false,
  4: false,
};

function getInitialTripCode(): string {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('trip');
    if (fromUrl) {
      const code = normalizeTripCode(fromUrl);
      localStorage.setItem(TRIP_CODE_KEY, code);
      return code;
    }
    const saved = localStorage.getItem(TRIP_CODE_KEY);
    if (saved) return normalizeTripCode(saved);
  } catch {
    // ignore storage errors
  }
  return 'kuching-2027';
}

function loadSavedState(): TripStatePayload {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TripStatePayload>;
      if (Array.isArray(parsed.itinerary) && parsed.itinerary.length > 0) {
        return {
          itinerary: parsed.itinerary,
          motorbikeDays: parsed.motorbikeDays ?? DEFAULT_MOTOR_DAYS,
          exchangeRate: parsed.exchangeRate ?? 3600,
          optionalBikeCostMYR: parsed.optionalBikeCostMYR ?? 0,
        };
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return {
    itinerary: INITIAL_ITINERARY,
    motorbikeDays: DEFAULT_MOTOR_DAYS,
    exchangeRate: 3600,
    optionalBikeCostMYR: 0,
  };
}

function getEffectiveDayFromWeekday(weekday: number): DayIndex {
  const map: Record<number, DayIndex> = {
    5: 1, // Fri
    6: 2, // Sat
    0: 3, // Sun
    1: 4, // Mon
  };
  return map[weekday] ?? 1;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: React.ReactNode }[] = [
  { id: 'itinerary', label: 'Jadwal', icon: <CalendarDays className="h-5 w-5" aria-hidden="true" /> },
  { id: 'adaptive', label: 'Plan B', icon: <Sparkles className="h-5 w-5" aria-hidden="true" /> },
  { id: 'map', label: 'Peta & Gem', icon: <MapIcon className="h-5 w-5" aria-hidden="true" /> },
  { id: 'budget', label: 'Anggaran', icon: <Wallet className="h-5 w-5" aria-hidden="true" /> },
];

export default function App() {
  const [initial] = useState(loadSavedState);
  const [tripCode, setTripCode] = useState<string>(getInitialTripCode);

  const [tab, setTab] = useState<AppTab>('itinerary');
  const [activeDay, setActiveDay] = useState<DayIndex>(1);
  const [itinerary, setItinerary] = useState<ItineraryItem[]>(initial.itinerary);
  const [motorbikeDays, setMotorbikeDays] = useState<Record<DayIndex, boolean>>(
    initial.motorbikeDays
  );
  const [exchangeRate, setExchangeRate] = useState<number>(initial.exchangeRate);
  const [optionalBikeCostMYR, setOptionalBikeCostMYR] = useState<number>(
    initial.optionalBikeCostMYR
  );

  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    isSupabaseConfigured ? 'syncing' : 'unconfigured'
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [activityLogs, setActivityLogs] = useState<TripActivityLog[]>([]);

  const selfWriteUntilRef = useRef(0);
  const latestStateRef = useRef<TripStatePayload>(initial);
  const skipBudgetDebounceRef = useRef(true);

  useEffect(() => {
    latestStateRef.current = {
      itinerary,
      motorbikeDays,
      exchangeRate,
      optionalBikeCostMYR,
    };
  }, [itinerary, motorbikeDays, exchangeRate, optionalBikeCostMYR]);

  const [location, setLocation] = useState<LocationState>({
    ...LOCATION_PRESETS[0],
    isSimulated: true,
  });
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const [liveClock, setLiveClock] = useState(() => getKuchingNow());
  const [timeState, setTimeState] = useState<TimeState>({
    day: 1,
    time: '16:30',
    isSimulated: false,
  });

  const [replanTarget, setReplanTarget] = useState<ItineraryItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
  }, []);

  const markSelfWrite = useCallback(() => {
    selfWriteUntilRef.current = Date.now() + 1400;
  }, []);

  const prependLog = useCallback((entry: TripActivityLog | null) => {
    if (!entry) return;
    setActivityLogs((prev) => [entry, ...prev.filter((l) => l.id !== entry.id)].slice(0, 10));
  }, []);

  const runDbWrite = useCallback(
    (action: string, summary: string, work: () => Promise<{ ok: boolean; updatedAt?: string }>) => {
      if (!isSupabaseConfigured) return;
      if (!navigator.onLine) {
        setSyncStatus('offline');
        return;
      }
      markSelfWrite();
      setSyncStatus('syncing');
      void work().then((res) => {
        if (res.ok) {
          setLastSyncedAt(res.updatedAt ?? new Date().toISOString());
          setSyncStatus('synced');
          void logTripActivity(tripCode, action, summary).then(prependLog);
        } else {
          setSyncStatus(navigator.onLine ? 'error' : 'offline');
        }
      });
    },
    [tripCode, markSelfWrite, prependLog]
  );

  // Persist to localStorage immediately
  useEffect(() => {
    try {
      const payload: TripStatePayload = {
        itinerary,
        motorbikeDays,
        exchangeRate,
        optionalBikeCostMYR,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [itinerary, motorbikeDays, exchangeRate, optionalBikeCostMYR]);

  // Initial fetch & realtime subscription from Supabase (3-table normalized schema)
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setSyncStatus('unconfigured');
      return;
    }

    let active = true;
    const pullFromCloud = async (isRemoteEvent: boolean) => {
      const res = await fetchFullTrip(tripCode);
      if (!active) return;

      if (res.error) {
        setSyncStatus(navigator.onLine ? 'error' : 'offline');
        return;
      }

      setActivityLogs(res.logs);

      if (res.exists && res.data) {
        skipBudgetDebounceRef.current = true;
        setItinerary(res.data.itinerary.length > 0 ? res.data.itinerary : INITIAL_ITINERARY);
        setMotorbikeDays(res.data.motorbikeDays);
        setExchangeRate(res.data.exchangeRate);
        setOptionalBikeCostMYR(res.data.optionalBikeCostMYR);
        setLastSyncedAt(res.updatedAt ?? new Date().toISOString());
        setSyncStatus('synced');
        if (isRemoteEvent) {
          showToast('Jadwal diperbarui dari perangkat pasangan');
        }
      } else if (!isRemoteEvent) {
        markSelfWrite();
        const seeded = await seedFullTrip(tripCode, latestStateRef.current);
        if (!active) return;
        if (seeded.ok) {
          setLastSyncedAt(seeded.updatedAt ?? new Date().toISOString());
          setSyncStatus('synced');
          const log = await logTripActivity(tripCode, 'init_trip', 'Inisialisasi Plan A ke database');
          prependLog(log);
        } else {
          setSyncStatus(navigator.onLine ? 'error' : 'offline');
        }
      }
    };

    setSyncStatus('syncing');
    void pullFromCloud(false);

    const unsubscribe = subscribeFullTrip(tripCode, () => {
      if (Date.now() < selfWriteUntilRef.current) return;
      void pullFromCloud(true);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [tripCode, showToast, markSelfWrite, prependLog]);

  // Debounced settings save when user edits exchangeRate or optionalBikeCostMYR
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    if (skipBudgetDebounceRef.current) {
      skipBudgetDebounceRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      runDbWrite(
        'update_budget',
        `Update kurs RM 1 = Rp ${exchangeRate.toLocaleString('id-ID')} / motor RM ${optionalBikeCostMYR}`,
        () =>
          saveTripSettings(tripCode, {
            motorbikeDays: latestStateRef.current.motorbikeDays,
            exchangeRate,
            optionalBikeCostMYR,
          })
      );
    }, 650);

    return () => window.clearTimeout(timer);
  }, [exchangeRate, optionalBikeCostMYR, tripCode, runDbWrite]);

  // Update live Kuching clock every 30s
  useEffect(() => {
    const id = window.setInterval(() => setLiveClock(getKuchingNow()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const effectiveTime = timeState.isSimulated ? timeState.time : liveClock.time;
  const effectiveDay = timeState.isSimulated
    ? timeState.day
    : getEffectiveDayFromWeekday(liveClock.weekday);
  const hasMotorbike = motorbikeDays[activeDay];

  const handleChangeTripCode = (nextRaw: string) => {
    const nextCode = normalizeTripCode(nextRaw);
    try {
      localStorage.setItem(TRIP_CODE_KEY, nextCode);
      const url = new URL(window.location.href);
      url.searchParams.set('trip', nextCode);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore URL/storage errors
    }
    setTripCode(nextCode);
    showToast(`Kode trip diganti ke: ${nextCode}`);
  };

  const handleManualSync = () => {
    if (!isSupabaseConfigured) {
      showToast('Env Supabase belum dikonfigurasi di Vercel');
      return;
    }
    markSelfWrite();
    setSyncStatus('syncing');
    void seedFullTrip(tripCode, latestStateRef.current).then((res) => {
      if (res.ok) {
        setLastSyncedAt(res.updatedAt ?? new Date().toISOString());
        setSyncStatus('synced');
        void logTripActivity(tripCode, 'manual_sync', 'Sinkronisasi manual semua jadwal').then(
          prependLog
        );
        showToast('Semua jadwal tersimpan ke Supabase!');
      } else {
        setSyncStatus(navigator.onLine ? 'error' : 'offline');
        showToast('Gagal menyimpan ke Supabase — tersimpan lokal');
      }
    });
  };

  const handleCopyShareLink = () => {
    const shareUrl = `${window.location.origin}/?trip=${encodeURIComponent(tripCode)}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(shareUrl)
        .then(() => showToast('Link sync pasangan berhasil disalin!'))
        .catch(() => showToast(`Salin link ini: ${shareUrl}`));
    } else {
      showToast(`Salin link ini: ${shareUrl}`);
    }
  };

  const handleRequestGPS = () => {
    if (!navigator.geolocation) {
      setGpsError('Browser ini tidak mendukung GPS. Pilih lokasi simulasi di bawah.');
      return;
    }
    setGpsLoading(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        setLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'GPS Asli',
          isSimulated: false,
        });
        showToast('Lokasi GPS asli berhasil dideteksi!');
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError('Izin lokasi ditolak. Aktifkan izin GPS di browser atau pakai simulasi.');
        } else {
          setGpsError('Gagal mendapatkan sinyal GPS. Coba pilih preset lokasi Kuching.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  };

  const handleToggleMotorbike = (day: DayIndex) => {
    const nextVal = !motorbikeDays[day];
    const nextMotorDays = { ...motorbikeDays, [day]: nextVal };
    setMotorbikeDays(nextMotorDays);
    showToast(
      nextVal
        ? `Hari ${day}: Sewa Motor ON (transport lokal RM 0)`
        : `Hari ${day}: Mode Grab / Jalan Kaki aktif`
    );
    runDbWrite(
      'toggle_motor',
      `Hari ${day}: Sewa motor ${nextVal ? 'ON (RM 0)' : 'OFF (Grab/Jalan)'}`,
      () =>
        saveTripSettings(tripCode, {
          motorbikeDays: nextMotorDays,
          exchangeRate: latestStateRef.current.exchangeRate,
          optionalBikeCostMYR: latestStateRef.current.optionalBikeCostMYR,
        })
    );
  };

  const handleToggleDone = (id: string) => {
    const current = itinerary.find((i) => i.id === id);
    if (!current) return;
    const updated: ItineraryItem = {
      ...current,
      status: current.status === 'done' ? 'upcoming' : 'done',
    };
    setItinerary((prev) => prev.map((item) => (item.id === id ? updated : item)));
    runDbWrite(
      updated.status === 'done' ? 'mark_done' : 'mark_upcoming',
      `${updated.status === 'done' ? 'Selesai' : 'Buka lagi'}: ${updated.title}`,
      () => upsertItineraryItem(tripCode, updated)
    );
  };

  const handleDeleteItem = (id: string) => {
    const current = itinerary.find((i) => i.id === id);
    setItinerary((prev) => prev.filter((item) => item.id !== id));
    showToast('Agenda dihapus dari jadwal');
    if (current) {
      runDbWrite('delete_item', `Hapus agenda: ${current.title}`, () =>
        deleteItineraryItem(tripCode, id)
      );
    }
  };

  const handleUpdateActualSpend = (id: string, amount: number | undefined) => {
    const current = itinerary.find((i) => i.id === id);
    if (!current) return;
    const updated: ItineraryItem = { ...current, actualSpendMYR: amount };
    setItinerary((prev) => prev.map((item) => (item.id === id ? updated : item)));
    showToast(
      amount !== undefined ? `Pengeluaran aktual dicatat: RM ${amount}` : 'Catatan aktual dihapus'
    );
    runDbWrite(
      'update_spend',
      amount !== undefined
        ? `Aktual RM ${amount} (${current.title})`
        : `Hapus aktual (${current.title})`,
      () => upsertItineraryItem(tripCode, updated)
    );
  };

  const handleReplaceItem = (targetId: string, rec: ScoredRecommendation) => {
    const current = itinerary.find((i) => i.id === targetId);
    if (!current) return;
    const { place, travel } = rec;
    const updated: ItineraryItem = {
      ...current,
      placeId: place.id,
      title: place.name,
      endTime: addMinutes(current.startTime, place.durationMin),
      durationMin: place.durationMin,
      notes: `${place.description} ${place.tips}`,
      costMinMYR: place.costMinMYR,
      costMaxMYR: place.costMaxMYR,
      costCategory: place.costCategory,
      originalTransportMYR:
        travel.mode === 'Motor Sewa' ? travel.savedVsGrabMYR : travel.costPerPersonMYR,
      transportModeLabel:
        travel.mode === 'Motor Sewa'
          ? 'Motor Sewa (hemat Grab)'
          : travel.mode === 'Jalan Kaki'
          ? `Jalan kaki ~${travel.durationMin} mnt`
          : `Grab ~${travel.durationMin} mnt (dibagi 2)`,
      status: 'upcoming',
      replacedFromTitle: current.replacedFromTitle || current.title,
    };
    setItinerary((prev) => prev.map((item) => (item.id === targetId ? updated : item)));
    showToast(`Diganti ke Plan B: ${place.name}`);
    runDbWrite(
      'swap_plan_b',
      `Plan B H${current.day}: ${current.title} → ${place.name}`,
      () => upsertItineraryItem(tripCode, updated)
    );
  };

  const handleAddPlaceToDay = (place: Place, day: DayIndex, startTime: string) => {
    const grabEst = estimateTravel(location.lat, location.lng, place.lat, place.lng, false);
    const estTransportMYR =
      grabEst.costPerPersonMYR > 0
        ? grabEst.costPerPersonMYR
        : grabEst.distanceKm > 0.9
        ? 4
        : 0;
    const newItem: ItineraryItem = {
      id: `custom-${Date.now()}`,
      day,
      placeId: place.id,
      title: place.name,
      startTime,
      endTime: addMinutes(startTime, place.durationMin),
      durationMin: place.durationMin,
      notes: `${place.description} ${place.tips}`,
      costMinMYR: place.costMinMYR,
      costMaxMYR: place.costMaxMYR,
      costCategory: place.costCategory,
      originalTransportMYR: estTransportMYR,
      transportModeLabel: motorbikeDays[day]
        ? 'Motor Sewa (RM 0)'
        : estTransportMYR === 0
        ? `Jalan kaki ~${grabEst.durationMin} mnt`
        : `Grab ~${grabEst.durationMin} mnt (dibagi 2)`,
      transportCoveredByMotor: motorbikeDays[day],
      status: 'upcoming',
    };
    setItinerary((prev) => [...prev, newItem]);
    showToast(`${place.name} ditambahkan ke Hari ${day} (${startTime})`);
    runDbWrite(
      'add_item',
      `Tambah H${day} (${startTime}): ${place.name}`,
      () => upsertItineraryItem(tripCode, newItem)
    );
  };

  const handleInsertRecommendation = (
    rec: ScoredRecommendation,
    day: DayIndex,
    startTime: string
  ) => {
    handleAddPlaceToDay(rec.place, day, startTime);
    setTab('itinerary');
  };

  const handleResetPlan = () => {
    skipBudgetDebounceRef.current = true;
    setItinerary(INITIAL_ITINERARY);
    setMotorbikeDays(DEFAULT_MOTOR_DAYS);
    setExchangeRate(3600);
    setOptionalBikeCostMYR(0);
    localStorage.removeItem(STORAGE_KEY);
    showToast('Jadwal direset ke Plan A awal');
    runDbWrite('reset_plan', 'Reset semua jadwal ke Plan A awal', async () => {
      const s = await saveTripSettings(tripCode, {
        motorbikeDays: DEFAULT_MOTOR_DAYS,
        exchangeRate: 3600,
        optionalBikeCostMYR: 0,
      });
      if (!s.ok) return s;
      const r = await replaceAllItineraryItems(tripCode, INITIAL_ITINERARY);
      return { ok: r.ok, updatedAt: s.updatedAt };
    });
  };

  return (
    <div className="min-h-dvh bg-stone-50 text-stone-900">
      <TopContextBar
        activeDay={activeDay}
        timeState={timeState}
        effectiveTime={effectiveTime}
        effectiveDay={effectiveDay}
        location={location}
        hasMotorbike={hasMotorbike}
        tripCode={tripCode}
        syncStatus={syncStatus}
        lastSyncedAt={lastSyncedAt}
        activityLogs={activityLogs}
        onUpdateTimeState={setTimeState}
        onUpdateLocation={setLocation}
        onRequestGPS={handleRequestGPS}
        gpsLoading={gpsLoading}
        gpsError={gpsError}
        onSelectDay={setActiveDay}
        onToggleMotorbike={handleToggleMotorbike}
        onChangeTripCode={handleChangeTripCode}
        onManualSync={handleManualSync}
        onCopyShareLink={handleCopyShareLink}
      />

      {/* Desktop Top Navigation Tabs */}
      <nav className="hidden border-b border-stone-200 bg-white sm:block">
        <div className="mx-auto flex max-w-5xl gap-1 px-5 py-2">
          {NAV_ITEMS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
          <span className="ml-auto self-center text-[11px] font-semibold text-stone-400">
            Hari aktif: {DAY_META[activeDay].dateLabel}
          </span>
        </div>
      </nav>

      {/* Main Content */}
      <main className="pb-nav-safe mx-auto max-w-5xl px-3 pt-4 sm:px-5 sm:pb-10">
        {tab === 'itinerary' && (
          <ItineraryView
            activeDay={activeDay}
            onSelectDay={setActiveDay}
            itinerary={itinerary}
            motorbikeDays={motorbikeDays}
            onToggleMotorbike={handleToggleMotorbike}
            location={location}
            effectiveTime={effectiveTime}
            effectiveDay={effectiveDay}
            onToggleDone={handleToggleDone}
            onTriggerReplan={setReplanTarget}
            onDeleteItem={handleDeleteItem}
            onUpdateActualSpend={handleUpdateActualSpend}
            onGoToAdaptive={() => setTab('adaptive')}
            onAddCustomClick={() => setTab('map')}
          />
        )}

        {tab === 'adaptive' && (
          <AdaptiveView
            activeDay={activeDay}
            effectiveTime={effectiveTime}
            location={location}
            hasMotorbike={hasMotorbike}
            itinerary={itinerary}
            onInsertRecommendation={handleInsertRecommendation}
          />
        )}

        {tab === 'map' && (
          <ExploreMapView
            activeDay={activeDay}
            effectiveTime={effectiveTime}
            location={location}
            hasMotorbike={hasMotorbike}
            itinerary={itinerary}
            onAddPlaceToDay={handleAddPlaceToDay}
          />
        )}

        {tab === 'budget' && (
          <BudgetView
            itinerary={itinerary}
            motorbikeDays={motorbikeDays}
            exchangeRate={exchangeRate}
            onChangeExchangeRate={setExchangeRate}
            optionalBikeCostMYR={optionalBikeCostMYR}
            onChangeBikeCost={setOptionalBikeCostMYR}
            onResetPlan={handleResetPlan}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation (Android & iPhone Safe Area) */}
      <nav
        aria-label="Navigasi utama"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-stone-200/90 bg-white/95 backdrop-blur-md sm:hidden"
      >
        <div className="grid grid-cols-4 px-1 pt-1.5 pb-1">
          {NAV_ITEMS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-xl transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  active ? 'text-emerald-700' : 'text-stone-400 active:text-stone-600'
                }`}
              >
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                    active ? 'bg-emerald-100 text-emerald-700' : ''
                  }`}
                >
                  {item.icon}
                </span>
                <span className={`text-[10px] ${active ? 'font-extrabold' : 'font-semibold'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Replan Modal */}
      <ReplanModal
        targetItem={replanTarget}
        onClose={() => setReplanTarget(null)}
        location={location}
        hasMotorbike={hasMotorbike}
        itinerary={itinerary}
        onReplaceItem={handleReplaceItem}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed left-1/2 top-20 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-stone-900 px-4 py-2.5 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <span className="whitespace-nowrap">{toast}</span>
        </div>
      )}
    </div>
  );
}
