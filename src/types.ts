export type DayIndex = 1 | 2 | 3 | 4;

export type PlaceCategory =
  | 'kuliner'
  | 'kafe'
  | 'wisata'
  | 'hidden_gem'
  | 'relaksasi'
  | 'belanja'
  | 'ibadah'
  | 'akomodasi'
  | 'transport';

export type HalalStatus = 'halal' | 'pork_free' | 'non_halal' | 'na';

export type CostCategory = 'food' | 'activity' | 'souvenir' | 'transport' | 'none';

export type Payer = 'me' | 'partner';

export interface PartnerNames {
  me: string;
  partner: string;
}

export type ChecklistCategory = 'dokumen' | 'bengoh' | 'gadget' | 'keuangan' | 'umum';

export interface ChecklistItem {
  id: string;
  label: string;
  category: ChecklistCategory;
  checked: boolean;
}

export interface WeatherSummary {
  locationName: string;
  tempC: number;
  weatherCode: number;
  label: string;
  isRainy: boolean;
  rainProbPct: number;
}

export interface DailyHours {
  open: string;  // "HH:mm"
  close: string; // "HH:mm" (if <= open, crosses midnight e.g. "01:00")
}

export type OpeningHours = Record<number, DailyHours | null>; // 0=Sun .. 6=Sat

export interface Place {
  id: string;
  name: string;
  area: string;
  category: PlaceCategory;
  lat: number;
  lng: number;
  hours: OpeningHours;
  hoursLabel: string;
  costMinMYR: number;
  costMaxMYR: number;
  durationMin: number;
  isHiddenGem: boolean;
  isInstagrammable?: boolean;
  isIndoor: boolean;
  jompoFriendly: 1 | 2 | 3 | 4 | 5;
  halalStatus: HalalStatus;
  mustTry: string[];
  description: string;
  tips: string;
  costCategory: 'food' | 'activity' | 'souvenir' | 'none';
}

export interface ItineraryItem {
  id: string;
  day: DayIndex;
  placeId: string;
  title: string;
  startTime: string; // "HH:mm"
  endTime: string;   // "HH:mm"
  durationMin: number;
  notes: string;
  costMinMYR: number;
  costMaxMYR: number;
  costCategory: CostCategory;
  originalTransportMYR: number; // per person
  transportModeLabel?: string;  // e.g. "Grab dibagi 2", "Driver PP dibagi 2", "Perahu tambang"
  transportCoveredByMotor: boolean;
  isFixedAnchor?: boolean;
  status: 'upcoming' | 'done' | 'disrupted';
  actualSpendMYR?: number; // per person actual spend recorded
  paidBy?: Payer;          // split bill payer
  customMapsUrl?: string;  // optional custom Google Maps URL
  replacedFromTitle?: string;
}

export interface LocationState {
  lat: number;
  lng: number;
  label: string;
  isSimulated: boolean;
}

export interface TimeState {
  day: DayIndex;
  time: string; // "HH:mm"
  isSimulated: boolean;
}

export type DisruptionMood =
  | 'all'
  | 'rain'
  | 'tired'
  | 'hungry'
  | 'hidden_gem'
  | 'instagrammable'
  | 'budget'
  | 'open_now';

export type AppTab = 'itinerary' | 'adaptive' | 'map' | 'budget';

export interface DayMeta {
  day: DayIndex;
  dateLabel: string;
  shortDate: string;
  dayName: string;
  weekday: number; // 0=Sun..6=Sat
  theme: string;
  defaultMotorbike: boolean;
  highlight?: string;
}

export interface TravelEstimate {
  distanceKm: number;
  mode: 'Jalan Kaki' | 'Motor Sewa' | 'Grab';
  durationMin: number;
  costPerPersonMYR: number;
  savedVsGrabMYR: number;
}

export interface OpenStatus {
  isOpen: boolean;
  isClosingSoon: boolean;
  statusText: string;
  minutesUntilClose?: number;
  opensAt?: string;
  closedAllDay?: boolean;
}

export interface ScoredRecommendation {
  place: Place;
  score: number;
  travel: TravelEstimate;
  openStatus: OpenStatus;
  fitsBeforeAnchor: boolean;
  reasons: string[];
  estimatedReturnTime?: string;
}
