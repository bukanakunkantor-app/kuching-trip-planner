import { useEffect, useState } from 'react';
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
import { TopContextBar } from './components/TopContextBar';
import { ItineraryView } from './components/ItineraryView';
import { AdaptiveView } from './components/AdaptiveView';
import { ReplanModal } from './components/ReplanModal';
import { ExploreMapView } from './components/ExploreMapView';
import { BudgetView } from './components/BudgetView';

const STORAGE_KEY = 'kuchingflow_state_v1';

interface SavedState {
  itinerary: ItineraryItem[];
  motorbikeDays: Record<DayIndex, boolean>;
  exchangeRate: number;
  optionalBikeCostMYR: number;
}

const DEFAULT_MOTOR_DAYS: Record<DayIndex, boolean> = {
  1: true,
  2: true,
  3: false,
  4: false,
};

function loadSavedState(): SavedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedState>;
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
  { id: 'itinerary', label: 'Jadwal', icon: <CalendarDays className="h-5 w-5" /> },
  { id: 'adaptive', label: 'Plan B', icon: <Sparkles className="h-5 w-5" /> },
  { id: 'map', label: 'Peta & Gem', icon: <MapIcon className="h-5 w-5" /> },
  { id: 'budget', label: 'Anggaran', icon: <Wallet className="h-5 w-5" /> },
];

export default function App() {
  const [initial] = useState(loadSavedState);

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

  // Persist to localStorage
  useEffect(() => {
    try {
      const payload: SavedState = {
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

  // Update live Kuching clock every 30s
  useEffect(() => {
    const id = window.setInterval(() => setLiveClock(getKuchingNow()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
  };

  const effectiveTime = timeState.isSimulated ? timeState.time : liveClock.time;
  const effectiveDay = timeState.isSimulated
    ? timeState.day
    : getEffectiveDayFromWeekday(liveClock.weekday);
  const hasMotorbike = motorbikeDays[activeDay];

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
    setMotorbikeDays((prev) => {
      const nextVal = !prev[day];
      showToast(
        nextVal
          ? `Hari ${day}: Sewa Motor ON (transport lokal RM 0)`
          : `Hari ${day}: Mode Grab / Jalan Kaki aktif`
      );
      return { ...prev, [day]: nextVal };
    });
  };

  const handleToggleDone = (id: string) => {
    setItinerary((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: item.status === 'done' ? 'upcoming' : 'done' }
          : item
      )
    );
  };

  const handleDeleteItem = (id: string) => {
    setItinerary((prev) => prev.filter((item) => item.id !== id));
    showToast('Agenda dihapus dari jadwal');
  };

  const handleUpdateActualSpend = (id: string, amount: number | undefined) => {
    setItinerary((prev) =>
      prev.map((item) => (item.id === id ? { ...item, actualSpendMYR: amount } : item))
    );
    showToast(amount !== undefined ? `Pengeluaran aktual dicatat: RM ${amount}` : 'Catatan aktual dihapus');
  };

  const handleReplaceItem = (targetId: string, rec: ScoredRecommendation) => {
    const { place, travel } = rec;
    setItinerary((prev) =>
      prev.map((item) => {
        if (item.id !== targetId) return item;
        const nextEnd = addMinutes(item.startTime, place.durationMin);
        return {
          ...item,
          placeId: place.id,
          title: place.name,
          endTime: nextEnd,
          durationMin: place.durationMin,
          notes: `${place.description} ${place.tips}`,
          costMinMYR: place.costMinMYR,
          costMaxMYR: place.costMaxMYR,
          costCategory: place.costCategory,
          originalTransportMYR:
            travel.mode === 'Motor Sewa'
              ? travel.savedVsGrabMYR
              : travel.costPerPersonMYR,
          transportModeLabel:
            travel.mode === 'Motor Sewa'
              ? 'Motor Sewa (hemat Grab)'
              : travel.mode === 'Jalan Kaki'
              ? `Jalan kaki ~${travel.durationMin} mnt`
              : `Grab ~${travel.durationMin} mnt (dibagi 2)`,
          status: 'upcoming',
          replacedFromTitle: item.replacedFromTitle || item.title,
        };
      })
    );
    showToast(`Diganti ke Plan B: ${place.name}`);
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
    setItinerary(INITIAL_ITINERARY);
    setMotorbikeDays(DEFAULT_MOTOR_DAYS);
    setExchangeRate(3600);
    setOptionalBikeCostMYR(0);
    localStorage.removeItem(STORAGE_KEY);
    showToast('Jadwal direset ke Plan A awal');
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
        onUpdateTimeState={setTimeState}
        onUpdateLocation={setLocation}
        onRequestGPS={handleRequestGPS}
        gpsLoading={gpsLoading}
        gpsError={gpsError}
        onSelectDay={setActiveDay}
        onToggleMotorbike={handleToggleMotorbike}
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
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span className="whitespace-nowrap">{toast}</span>
        </div>
      )}
    </div>
  );
}
