import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Search,
  Sparkles,
  Camera,
  Umbrella,
  Plus,
  ExternalLink,
  MapPin,
  Clock,
  Star,
  Navigation,
  X,
} from 'lucide-react';
import {
  DayIndex,
  ItineraryItem,
  LocationState,
  Place,
  PlaceCategory,
} from '../types';
import { DAY_META, KUCHING_PLACES, PLACE_MAP } from '../data/places';
import { estimateTravel, formatDistance, googleMapsUrl } from '../utils/geo';
import { isPlaceOpen, timeToMinutes } from '../utils/time';
import { CATEGORY_LABELS, HALAL_BADGE, formatMYRRange } from '../utils/format';

interface ExploreMapViewProps {
  activeDay: DayIndex;
  effectiveTime: string;
  location: LocationState;
  hasMotorbike: boolean;
  itinerary: ItineraryItem[];
  onAddPlaceToDay: (place: Place, day: DayIndex, startTime: string) => void;
}

const escapeHtml = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const CATEGORIES: { id: 'all' | PlaceCategory; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'kuliner', label: 'Kuliner' },
  { id: 'kafe', label: 'Kafe' },
  { id: 'hidden_gem', label: 'Hidden Gem' },
  { id: 'wisata', label: 'Wisata' },
  { id: 'ibadah', label: 'Masjid / Surau' },
  { id: 'relaksasi', label: 'Pijat' },
  { id: 'belanja', label: 'Oleh-Oleh' },
];

export const ExploreMapView: React.FC<ExploreMapViewProps> = ({
  activeDay,
  effectiveTime,
  location,
  hasMotorbike,
  itinerary,
  onAddPlaceToDay,
}) => {
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | PlaceCategory>('all');
  const [onlyHiddenGem, setOnlyHiddenGem] = useState(false);
  const [onlyInstagrammable, setOnlyInstagrammable] = useState(false);
  const [onlyHalal, setOnlyHalal] = useState(false);
  const [onlyIndoor, setOnlyIndoor] = useState(false);

  const dayItems = useMemo(
    () =>
      itinerary
        .filter((i) => i.day === activeDay)
        .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)),
    [itinerary, activeDay]
  );

  const filteredPlaces = useMemo(() => {
    const q = query.trim().toLowerCase();
    return KUCHING_PLACES.filter((p) => {
      if (p.category === 'transport' || p.category === 'akomodasi') return false;
      if (category === 'hidden_gem') {
        if (!p.isHiddenGem) return false;
      } else if (category !== 'all' && p.category !== category) {
        return false;
      }
      if (onlyHiddenGem && !p.isHiddenGem) return false;
      if (onlyInstagrammable && !p.isInstagrammable) return false;
      if (onlyHalal && p.halalStatus !== 'halal' && p.halalStatus !== 'pork_free') return false;
      if (onlyIndoor && !p.isIndoor) return false;
      if (q) {
        const hay = `${p.name} ${p.area} ${p.description} ${p.mustTry.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
      .map((place) => ({
        place,
        travel: estimateTravel(location.lat, location.lng, place.lat, place.lng, hasMotorbike),
        openStatus: isPlaceOpen(place, activeDay, effectiveTime),
      }))
      .sort((a, b) => a.travel.distanceKm - b.travel.distanceKm);
  }, [query, category, onlyHiddenGem, onlyInstagrammable, onlyHalal, onlyIndoor, location, hasMotorbike, activeDay, effectiveTime]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;

    const map = L.map(mapElRef.current, {
      center: [1.5572, 110.3468],
      zoom: 14,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;
    layerGroupRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Re-render markers and route polyline when state changes
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // User location marker
    const userIcon = L.divIcon({
      className: '',
      html: `<div class="custom-user-pulse"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });
    L.marker([location.lat, location.lng], { icon: userIcon, zIndexOffset: 1000 })
      .bindPopup(
        `<div style="font-size:12px"><strong>Posisimu Sekarang</strong><br/>${escapeHtml(location.label)}</div>`
      )
      .addTo(group);

    // Day itinerary route & numbered pins
    const routeCoords: L.LatLngExpression[] = [];
    const seenIds = new Set<string>();

    dayItems.forEach((item, idx) => {
      const place = PLACE_MAP[item.placeId];
      if (!place) return;
      routeCoords.push([place.lat, place.lng]);
      seenIds.add(place.id);

      const numIcon = L.divIcon({
        className: '',
        html: `<div style="width:26px;height:26px;border-radius:9999px;background:#059669;color:#fff;font-weight:800;font-size:11px;display:flex;align-items:center;justify-content:center;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.28);">${idx + 1}</div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });

      L.marker([place.lat, place.lng], { icon: numIcon, zIndexOffset: 500 })
        .bindPopup(
          `<div style="font-size:12px;line-height:1.4">
            <div style="font-weight:800;color:#065f46">Hari ${activeDay} · #${idx + 1} (${escapeHtml(item.startTime)})</div>
            <div style="font-weight:700;color:#1c1917;margin-top:2px">${escapeHtml(item.title)}</div>
            <div style="color:#57534e;font-size:11px">${escapeHtml(place.area)}</div>
            <a href="${googleMapsUrl(place.lat, place.lng, place.name)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;color:#059669;font-weight:700;text-decoration:none">Buka Google Maps →</a>
          </div>`
        )
        .addTo(group);
    });

    if (routeCoords.length >= 2) {
      L.polyline(routeCoords, {
        color: '#059669',
        weight: 3,
        opacity: 0.75,
        dashArray: '6, 8',
      }).addTo(group);
    }

    // Filtered explore pins (non-itinerary)
    filteredPlaces.forEach(({ place, travel, openStatus }) => {
      if (seenIds.has(place.id)) return;
      const color =
        place.category === 'ibadah'
          ? '#0d9488'
          : place.id.startsWith('mural-') || (place.isInstagrammable && place.category === 'hidden_gem') || (place.isInstagrammable && place.costMaxMYR === 0)
          ? '#db2777'
          : place.isHiddenGem
          ? '#9333ea'
          : '#d97706';
      const dotIcon = L.divIcon({
        className: '',
        html: `<div style="width:16px;height:16px;border-radius:9999px;background:${color};border:2.5px solid #fff;box-shadow:0 2px 5px rgba(0,0,0,0.25);"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });

      const popupContainer = document.createElement('div');
      popupContainer.style.fontSize = '12px';
      popupContainer.style.lineHeight = '1.4';
      popupContainer.innerHTML = `
        <div style="font-weight:800;color:${color};font-size:10px;text-transform:uppercase">${place.isHiddenGem ? 'Hidden Gem' : escapeHtml(CATEGORY_LABELS[place.category])} · ${openStatus.isOpen ? 'Buka' : 'Tutup'}</div>
        <div style="font-weight:800;color:#1c1917;margin-top:2px">${escapeHtml(place.name)}</div>
        <div style="color:#57534e;font-size:11px">${escapeHtml(formatDistance(travel.distanceKm))} (${travel.durationMin} mnt ${escapeHtml(travel.mode)}) · ${escapeHtml(formatMYRRange(place.costMinMYR, place.costMaxMYR))}</div>
        <div style="display:flex;gap:8px;margin-top:8px;align-items:center">
          <button data-add-id="${escapeHtml(place.id)}" style="background:#059669;color:#fff;border:none;border-radius:8px;padding:5px 9px;font-size:11px;font-weight:700;cursor:pointer">+ Hari ${activeDay}</button>
          <a href="${googleMapsUrl(place.lat, place.lng, place.name)}" target="_blank" rel="noopener noreferrer" style="color:#059669;font-weight:700;font-size:11px;text-decoration:none">Maps →</a>
        </div>
      `;

      const addBtn = popupContainer.querySelector(`[data-add-id="${place.id}"]`);
      if (addBtn) {
        addBtn.addEventListener('click', () => {
          onAddPlaceToDay(place, activeDay, effectiveTime);
          map.closePopup();
        });
      }

      L.marker([place.lat, place.lng], { icon: dotIcon })
        .bindPopup(popupContainer)
        .addTo(group);
    });
  }, [location, dayItems, filteredPlaces, activeDay, effectiveTime, onAddPlaceToDay]);

  const focusCityCenter = () => {
    mapRef.current?.setView([1.5572, 110.3468], 14, { animate: true });
  };

  const focusPlace = (place: Place) => {
    mapRef.current?.setView([place.lat, place.lng], 16, { animate: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-4">
      {/* Map Card */}
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 px-3.5 py-2.5">
          <div>
            <h2 className="text-sm font-extrabold text-stone-900">
              Peta Rute Hari {activeDay} &amp; Hidden Gem
            </h2>
            <p className="text-[11px] text-stone-500">
              {DAY_META[activeDay].dayName}, {DAY_META[activeDay].shortDate} · Ketuk pin untuk detail &amp; tambah jadwal
            </p>
          </div>
          <button
            type="button"
            onClick={focusCityCenter}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-100"
          >
            <Navigation className="h-3.5 w-3.5 text-emerald-600" />
            Pusat Kota
          </button>
        </div>

        <div ref={mapElRef} className="h-[310px] w-full sm:h-[390px]" />

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-stone-100 bg-stone-50 px-3.5 py-2 text-[11px] font-semibold text-stone-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600 ring-2 ring-blue-200" />
            Posisimu
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            Rute Hari {activeDay}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-purple-600" />
            Hidden Gem
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-600" />
            Kuliner / Wisata
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
            Masjid / Surau
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-pink-600" />
            Spot Foto IG
          </span>
        </div>
      </div>

      {/* Search & Filter Panel */}
      <div className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari laksa, kopi, hidden gem, indoor..."
            className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-9 pr-9 text-base font-medium text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-100 sm:text-sm"
          />
          {query && (
            <button
              type="button"
              aria-label="Hapus kata kunci pencarian"
              onClick={() => setQuery('')}
              className="absolute right-1.5 top-1/2 flex min-h-[36px] min-w-[36px] -translate-y-1/2 items-center justify-center rounded-lg text-stone-500 hover:text-stone-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`min-h-[36px] shrink-0 rounded-full border px-3 text-xs font-bold transition ${
                category === c.id
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Quick Toggles */}
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setOnlyHiddenGem((v) => !v)}
            className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl border px-2.5 text-[11px] font-bold transition ${
              onlyHiddenGem
                ? 'border-purple-300 bg-purple-100 text-purple-900'
                : 'border-stone-200 bg-stone-50 text-stone-600'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            Hidden Gem
          </button>
          <button
            type="button"
            aria-pressed={onlyInstagrammable}
            onClick={() => setOnlyInstagrammable((v) => !v)}
            className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl border px-2.5 text-[11px] font-bold transition ${
              onlyInstagrammable
                ? 'border-pink-300 bg-pink-100 text-pink-900'
                : 'border-stone-200 bg-stone-50 text-stone-600'
            }`}
          >
            <Camera className="h-3 w-3" aria-hidden="true" />
            Spot Foto IG
          </button>
          <button
            type="button"
            onClick={() => setOnlyHalal((v) => !v)}
            className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl border px-2.5 text-[11px] font-bold transition ${
              onlyHalal
                ? 'border-emerald-300 bg-emerald-100 text-emerald-900'
                : 'border-stone-200 bg-stone-50 text-stone-600'
            }`}
          >
            Halal / Pork-Free
          </button>
          <button
            type="button"
            onClick={() => setOnlyIndoor((v) => !v)}
            className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl border px-2.5 text-[11px] font-bold transition ${
              onlyIndoor
                ? 'border-sky-300 bg-sky-100 text-sky-900'
                : 'border-stone-200 bg-stone-50 text-stone-600'
            }`}
          >
            <Umbrella className="h-3 w-3" />
            Indoor / AC
          </button>
          <span className="ml-auto self-center text-[11px] font-semibold text-stone-500">
            {filteredPlaces.length} lokasi
          </span>
        </div>
      </div>

      {/* Directory List */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {filteredPlaces.map(({ place, travel, openStatus }) => {
          const halal = HALAL_BADGE[place.halalStatus];
          return (
            <div
              key={place.id}
              className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm transition hover:border-emerald-300"
            >
              <div>
                <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      openStatus.isOpen
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    <Clock className="h-2.5 w-2.5" />
                    {openStatus.statusText}
                  </span>
                  {place.isHiddenGem && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-800">
                      <Sparkles className="h-2.5 w-2.5" />
                      Hidden Gem
                    </span>
                  )}
                  {place.isInstagrammable && (
                    <span className="inline-flex items-center gap-0.5 rounded-full border border-pink-200 bg-pink-50 px-2 py-0.5 text-[10px] font-bold text-pink-700">
                      <Camera className="h-2.5 w-2.5" aria-hidden="true" />
                      Foto IG
                    </span>
                  )}
                  {place.isIndoor && (
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                      Indoor
                    </span>
                  )}
                  {halal && (
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${halal.className}`}>
                      {halal.label}
                    </span>
                  )}
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-extrabold text-stone-900">{place.name}</h4>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-stone-500">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {place.area} · {formatDistance(travel.distanceKm)} ({travel.durationMin} mnt)
                    </p>
                  </div>
                  <div className="shrink-0 text-right text-xs font-extrabold text-stone-900">
                    {formatMYRRange(place.costMinMYR, place.costMaxMYR)}
                  </div>
                </div>

                <p className="mt-1.5 text-xs leading-relaxed text-stone-600">{place.description}</p>

                <div className="mt-2 flex flex-wrap items-center gap-x-2 text-[11px] text-stone-500">
                  <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    Santai {place.jompoFriendly}/5
                  </span>
                  <span>·</span>
                  <span>{place.hoursLabel}</span>
                </div>

                {place.mustTry.length > 0 && (
                  <p className="mt-1.5 text-[11px] text-stone-500">
                    <strong className="text-stone-700">Coba:</strong> {place.mustTry.slice(0, 2).join(', ')}
                  </p>
                )}
              </div>

              <div className="mt-3 flex items-center gap-2 border-t border-stone-100 pt-2.5">
                <button
                  type="button"
                  onClick={() => onAddPlaceToDay(place, activeDay, effectiveTime)}
                  className="flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white transition hover:bg-emerald-700 active:scale-[0.98] sm:min-h-[40px]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Tambah ke H{activeDay}
                </button>
                <button
                  type="button"
                  onClick={() => focusPlace(place)}
                  className="min-h-[44px] rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-xs font-bold text-stone-700 hover:bg-stone-100 sm:min-h-[40px]"
                >
                  Peta
                </button>
                <a
                  href={googleMapsUrl(place.lat, place.lng, place.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Buka ${place.name} di Google Maps`}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100 sm:min-h-[40px] sm:min-w-[40px]"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
