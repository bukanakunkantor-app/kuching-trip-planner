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

// Penyesuaian jam agenda sekitar agar seluruh 13 slot sholat tidak ada yang tabrakan
export const PRAYER_TIME_ADJUSTMENTS: Record<
  string,
  { startTime: string; endTime: string; durationMin: number }
> = {
  'd1-2': { startTime: '15:15', endTime: '16:15', durationMin: 60 },
  'd1-3': { startTime: '16:50', endTime: '18:35', durationMin: 105 },
  'd1-4': { startTime: '19:10', endTime: '20:20', durationMin: 70 },
  'd1-5': { startTime: '20:55', endTime: '21:25', durationMin: 30 },
  'd2-3': { startTime: '13:45', endTime: '14:30', durationMin: 45 },
  'd2-4': { startTime: '15:00', endTime: '16:05', durationMin: 65 },
  'd2-5': { startTime: '17:25', endTime: '18:40', durationMin: 75 },
  'd2-6': { startTime: '19:10', endTime: '20:45', durationMin: 95 },
  'd3-2': { startTime: '10:30', endTime: '12:45', durationMin: 135 },
  'd3-4': { startTime: '15:15', endTime: '16:05', durationMin: 50 },
  'd3-6': { startTime: '19:30', endTime: '20:50', durationMin: 80 },
  'd4-4': { startTime: '13:05', endTime: '13:45', durationMin: 40 },
};

// Slot sholat 5 waktu lengkap di masjid/surau terdekat terkonfirmasi (termasuk Masjid Jamek Negeri Sarawak)
export const PRAYER_ITINERARY_SLOTS: ItineraryItem[] = [
  // === HARI 1 (Ashar 16:03, Maghrib 18:39, Isya 19:54) ===
  {
    id: 'd1-ashar',
    day: 1,
    placeId: 'masjid-bandaraya-kuching',
    title: 'Sholat Ashar — Masjid Bandaraya / Penginapan',
    startTime: '16:15',
    endTime: '16:35',
    durationMin: 20,
    notes: 'Masuk Ashar 16:03. Bisa sholat di penginapan atau jalan kaki ~5 mnt ke Masjid Bandaraya Kuching (450 m) sebelum jalan sore ke Waterfront.',
    costMinMYR: 0,
    costMaxMYR: 0,
    costCategory: 'none',
    originalTransportMYR: 0,
    transportModeLabel: 'Di hotel / jalan kaki 5 mnt',
    transportCoveredByMotor: true,
    status: 'upcoming',
  },
  {
    id: 'd1-maghrib',
    day: 1,
    placeId: 'masjid-india-kuching',
    title: 'Sholat Maghrib — Masjid India (Masjid Terapung)',
    startTime: '18:40',
    endTime: '19:00',
    durationMin: 20,
    notes: 'Masuk Maghrib 18:39 tepat di penghujung sunset Waterfront! Singgah sholat di Masjid Terapung (~3 mnt jalan kaki dari Darul Hana Bridge) sebelum lanjut ke Topspot.',
    costMinMYR: 0,
    costMaxMYR: 0,
    costCategory: 'none',
    originalTransportMYR: 0,
    transportModeLabel: 'Jalan kaki 3 mnt dari Waterfront',
    transportCoveredByMotor: true,
    status: 'upcoming',
  },
  {
    id: 'd1-isya',
    day: 1,
    placeId: 'surau-topspot-utc',
    title: 'Sholat Isya — Surau Kompleks UTC / Bukit Mata',
    startTime: '20:25',
    endTime: '20:45',
    durationMin: 20,
    notes: 'Masuk Isya 19:54. Selesai makan seafood di Topspot, turun ke surau di kompleks gedung parkir/UTC Bukit Mata (~100 m dari foodcourt) sebelum balik ke hotel.',
    costMinMYR: 0,
    costMaxMYR: 0,
    costCategory: 'none',
    originalTransportMYR: 0,
    transportModeLabel: 'Kompleks gedung yang sama',
    transportCoveredByMotor: true,
    status: 'upcoming',
  },

  // === HARI 2 (Subuh 05:24, Dzuhur 12:40, Ashar 16:04, Maghrib 18:40, Isya 19:55) ===
  {
    id: 'd2-subuh',
    day: 2,
    placeId: 'masjid-bandaraya-kuching',
    title: 'Sholat Subuh — Penginapan / Masjid Bandaraya',
    startTime: '05:25',
    endTime: '05:50',
    durationMin: 25,
    notes: 'Masuk Subuh 05:24. Sholat Subuh & siap-siap bekal sebelum berangkat motoran ke Bengoh Dam jam 06:15.',
    costMinMYR: 0,
    costMaxMYR: 0,
    costCategory: 'none',
    originalTransportMYR: 0,
    transportModeLabel: 'Di hotel / jalan kaki 5 mnt',
    transportCoveredByMotor: true,
    status: 'upcoming',
  },
  {
    id: 'd2-dzuhur',
    day: 2,
    placeId: 'masjid-bandaraya-kuching',
    title: 'Sholat Dzuhur — Penginapan / Masjid Bandaraya',
    startTime: '14:35',
    endTime: '14:55',
    durationMin: 20,
    notes: 'Masuk Dzuhur 12:40 (bisa jamak ta\'khir dengan Ashar atau sholat Dzuhur setiba balik dari Bengoh Dam & makan siang).',
    costMinMYR: 0,
    costMaxMYR: 0,
    costCategory: 'none',
    originalTransportMYR: 0,
    transportModeLabel: 'Di hotel / jalan kaki 5 mnt',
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
    notes: 'Masuk Ashar 16:04. Kunjungan & sholat di Masjid Agung Negeri Sarawak yang megah! Mumpung bawa motor sewa (RM 0, ~8 mnt dari hotel) sebelum sesi pijat jam 17:25.',
    costMinMYR: 0,
    costMaxMYR: 0,
    costCategory: 'none',
    originalTransportMYR: 4,
    transportModeLabel: 'Motor Sewa ~8 mnt (RM 0)',
    transportCoveredByMotor: true,
    status: 'upcoming',
  },
  {
    id: 'd2-maghrib',
    day: 2,
    placeId: 'masjid-bandaraya-kuching',
    title: 'Sholat Maghrib — Masjid Bandaraya (Sblm Makan Malam)',
    startTime: '18:45',
    endTime: '19:05',
    durationMin: 20,
    notes: 'Masuk Maghrib 18:40. Karena Lepau Restaurant belum dikonfirmasi punya surau, mampir sholat Maghrib di Masjid Bandaraya / surau area Padungan sebelum makan malam jam 19:10. (Isya bisa di hotel setelah pulang.)',
    costMinMYR: 0,
    costMaxMYR: 0,
    costCategory: 'none',
    originalTransportMYR: 0,
    transportModeLabel: 'Motor Sewa ~5 mnt (RM 0)',
    transportCoveredByMotor: true,
    status: 'upcoming',
  },

  // === HARI 3 (Subuh 05:24, Dzuhur 12:40, Ashar 16:04, Maghrib 18:40, Isya 19:55) ===
  {
    id: 'd3-subuh',
    day: 3,
    placeId: 'masjid-bandaraya-kuching',
    title: 'Sholat Subuh — Penginapan / Masjid Bandaraya',
    startTime: '05:25',
    endTime: '05:50',
    durationMin: 25,
    notes: 'Masuk Subuh 05:24. Sholat santai lalu lanjut istirahat pagi sebelum sarapan jam 09:00.',
    costMinMYR: 0,
    costMaxMYR: 0,
    costCategory: 'none',
    originalTransportMYR: 0,
    transportModeLabel: 'Di hotel / jalan kaki 5 mnt',
    transportCoveredByMotor: false,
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
    notes: 'Masuk Dzuhur 12:40. Konfirm ada surau bersih full AC di dalam gedung museum — sholat dulu sebelum makan siang di KANTIN at The Granary.',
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
    notes: 'Masuk Ashar 16:04. Persis di sebelah Waterfront Jetty — selesai sholat tinggal jalan kaki 2 menit untuk boarding Sarawak River Cruise jam 17:00.',
    costMinMYR: 0,
    costMaxMYR: 0,
    costCategory: 'none',
    originalTransportMYR: 0,
    transportModeLabel: 'Jalan kaki 2 mnt ke Jetty',
    transportCoveredByMotor: false,
    status: 'upcoming',
  },
  {
    id: 'd3-maghrib',
    day: 3,
    placeId: 'masjid-india-kuching',
    title: 'Sholat Maghrib — Masjid India (Sblm Kampung Boyan)',
    startTime: '19:05',
    endTime: '19:25',
    durationMin: 20,
    notes: 'Masuk Maghrib 18:40 saat masih di kapal cruise. Begitu turun di Jetty jam 19:00, langsung sholat Maghrib di Masjid Terapung (~2 mnt jalan) sebelum makan malam di Kampung Boyan. (Isya bisa di Masjid Kampung Boyan.)',
    costMinMYR: 0,
    costMaxMYR: 0,
    costCategory: 'none',
    originalTransportMYR: 0,
    transportModeLabel: 'Jalan kaki 2 mnt dari Jetty',
    transportCoveredByMotor: false,
    status: 'upcoming',
  },

  // === HARI 4 (Subuh 05:25, Dzuhur 12:41, Ashar 16:05) ===
  {
    id: 'd4-subuh',
    day: 4,
    placeId: 'masjid-bandaraya-kuching',
    title: 'Sholat Subuh — Penginapan / Masjid Bandaraya',
    startTime: '05:25',
    endTime: '05:50',
    durationMin: 25,
    notes: 'Masuk Subuh 05:25. Sholat pagi terakhir di Kuching sebelum packing & ngopi jam 09:00.',
    costMinMYR: 0,
    costMaxMYR: 0,
    costCategory: 'none',
    originalTransportMYR: 0,
    transportModeLabel: 'Di hotel / jalan kaki 5 mnt',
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
    notes: 'Masuk Dzuhur 12:41. Masjid berkubah pink-emas (~450 m dari hotel). Sholat dulu sebelum ambil tas & ke bandara. (Ashar tersedia di Surau Bandara KIA.)',
    costMinMYR: 0,
    costMaxMYR: 0,
    costCategory: 'none',
    originalTransportMYR: 0,
    transportModeLabel: 'Jalan kaki 5 mnt dari hotel',
    transportCoveredByMotor: false,
    status: 'upcoming',
  },
];
