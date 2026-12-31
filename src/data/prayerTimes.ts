import { DayIndex, ItineraryItem, Place, TravelEstimate } from '../types';
import { KUCHING_PLACES } from './places';
import { estimateTravel } from '../utils/geo';
import { timeToMinutes } from '../utils/time';

export interface PrayerSchedule {
  subuh: string;
  dzuhur: string;
  ashar: string;
  maghrib: string;
  isya: string;
}

// Anggaran resmi JAKIM Zon SWK08 (Kuching, Sarawak) — 1 s/d 4 Januari 2027 (UTC+8)
export const KUCHING_PRAYER_TIMES: Record<DayIndex, PrayerSchedule> = {
  1: { subuh: '05:23', dzuhur: '12:39', ashar: '16:03', maghrib: '18:39', isya: '19:54' },
  2: { subuh: '05:24', dzuhur: '12:40', ashar: '16:04', maghrib: '18:40', isya: '19:55' },
  3: { subuh: '05:24', dzuhur: '12:40', ashar: '16:04', maghrib: '18:40', isya: '19:55' },
  4: { subuh: '05:25', dzuhur: '12:41', ashar: '16:05', maghrib: '18:41', isya: '19:56' },
};

export const PRAYER_LIST: { key: keyof PrayerSchedule; label: string }[] = [
  { key: 'subuh', label: 'Subuh' },
  { key: 'dzuhur', label: 'Dzuhur' },
  { key: 'ashar', label: 'Ashar' },
  { key: 'maghrib', label: 'Maghrib' },
  { key: 'isya', label: 'Isya' },
];

export function getNextPrayer(
  day: DayIndex,
  timeStr: string
): { key: keyof PrayerSchedule; label: string; time: string } {
  const schedule = KUCHING_PRAYER_TIMES[day];
  const nowMin = timeToMinutes(timeStr);
  for (const p of PRAYER_LIST) {
    if (timeToMinutes(schedule[p.key]) >= nowMin) {
      return { key: p.key, label: p.label, time: schedule[p.key] };
    }
  }
  return { key: 'subuh', label: 'Subuh', time: schedule.subuh };
}

export function findNearestMosque(
  lat: number,
  lng: number,
  hasMotorbike: boolean
): { place: Place; travel: TravelEstimate } | null {
  const mosques = KUCHING_PLACES.filter((p) => p.category === 'ibadah');
  if (mosques.length === 0) return null;

  let best: { place: Place; travel: TravelEstimate } | null = null;
  for (const place of mosques) {
    const travel = estimateTravel(lat, lng, place.lat, place.lng, hasMotorbike);
    if (!best || travel.distanceKm < best.travel.distanceKm) {
      best = { place, travel };
    }
  }
  return best;
}

// Slot sholat bawaan (termasuk kunjungan Masjid Jamek Negeri Sarawak di Hari 2 Ashar)
export const PRAYER_ITINERARY_SLOTS: ItineraryItem[] = [
  {
    id: 'd1-maghrib',
    day: 1,
    placeId: 'masjid-india-kuching',
    title: 'Sholat Maghrib — Masjid India (Masjid Terapung)',
    startTime: '18:40',
    endTime: '19:00',
    durationMin: 20,
    notes: 'Masjid terapung cantik persis di tepi Waterfront (jalan kaki ~3 mnt dari Darul Hana Bridge) sebelum lanjut makan malam di Topspot.',
    costMinMYR: 0,
    costMaxMYR: 0,
    costCategory: 'none',
    originalTransportMYR: 0,
    transportModeLabel: 'Jalan kaki dari Waterfront',
    transportCoveredByMotor: true,
    status: 'upcoming',
  },
  {
    id: 'd2-ashar-jamek',
    day: 2,
    placeId: 'masjid-jamek-sarawak',
    title: 'Sholat Ashar — Masjid Jamek Negeri Sarawak',
    startTime: '16:15',
    endTime: '17:10',
    durationMin: 55,
    notes: 'Masjid Agung Negeri Sarawak berkubah megah & sejuk! Paling pas dikunjungi sore ini mumpung bawa motor sewa (RM 0, ~8 mnt dari penginapan) sebelum pijat jam 17.30.',
    costMinMYR: 0,
    costMaxMYR: 0,
    costCategory: 'none',
    originalTransportMYR: 4,
    transportModeLabel: 'Motor Sewa ~8 mnt (RM 0)',
    transportCoveredByMotor: true,
    status: 'upcoming',
  },
  {
    id: 'd3-dzuhur',
    day: 3,
    placeId: 'surau-borneo-museum',
    title: 'Sholat Dzuhur — Surau Borneo Cultures Museum',
    startTime: '12:45',
    endTime: '13:10',
    durationMin: 25,
    notes: 'Surau bersih ber-AC di dalam gedung museum sebelum makan siang santai di KANTIN at The Granary. (Isya bisa di Masjid Kampung Boyan saat makan malam.)',
    costMinMYR: 0,
    costMaxMYR: 0,
    costCategory: 'none',
    originalTransportMYR: 0,
    transportModeLabel: 'Di dalam gedung museum',
    transportCoveredByMotor: false,
    status: 'upcoming',
  },
  {
    id: 'd3-ashar',
    day: 3,
    placeId: 'masjid-india-kuching',
    title: 'Sholat Ashar — Masjid India (Dekat Jetty Cruise)',
    startTime: '16:10',
    endTime: '16:35',
    durationMin: 25,
    notes: 'Lokasi persis di sebelah Waterfront Jetty — selesai sholat Ashar tinggal jalan santai 2 menit untuk boarding Sunset Cruise jam 17.00.',
    costMinMYR: 0,
    costMaxMYR: 0,
    costCategory: 'none',
    originalTransportMYR: 0,
    transportModeLabel: 'Jalan kaki 2 mnt ke Jetty',
    transportCoveredByMotor: false,
    status: 'upcoming',
  },
  {
    id: 'd4-dzuhur',
    day: 4,
    placeId: 'masjid-bandaraya-kuching',
    title: 'Sholat Dzuhur — Masjid Bandaraya Kuching',
    startTime: '12:40',
    endTime: '13:00',
    durationMin: 20,
    notes: 'Masjid lama berkubah pink-emas (~450 m dari Urban Capsule). Sholat Dzuhur dulu sebelum ambil tas & berangkat ke bandara.',
    costMinMYR: 0,
    costMaxMYR: 0,
    costCategory: 'none',
    originalTransportMYR: 0,
    transportModeLabel: 'Jalan kaki ~5 mnt dari hotel',
    transportCoveredByMotor: false,
    status: 'upcoming',
  },
];
