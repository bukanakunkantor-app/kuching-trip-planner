import { TravelEstimate } from '../types';

const ROAD_MULTIPLIER = 1.35;

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function estimateTravel(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  hasMotorbike: boolean
): TravelEstimate {
  const distanceKm = Math.max(0.1, haversineKm(fromLat, fromLng, toLat, toLng) * ROAD_MULTIPLIER);

  // Typical Kuching Grab fare split between 2 people
  const totalGrabMYR = distanceKm <= 0.7 ? 0 : Math.max(6, Math.round(5 + distanceKm * 1.7));
  const grabPerPerson = Math.ceil(totalGrabMYR / 2);

  if (distanceKm <= 0.9 && !hasMotorbike) {
    return {
      distanceKm,
      mode: 'Jalan Kaki',
      durationMin: Math.max(2, Math.ceil((distanceKm / 4.5) * 60)),
      costPerPersonMYR: 0,
      savedVsGrabMYR: 0,
    };
  }

  if (hasMotorbike) {
    return {
      distanceKm,
      mode: 'Motor Sewa',
      durationMin: Math.max(3, Math.ceil((distanceKm / 34) * 60)),
      costPerPersonMYR: 0,
      savedVsGrabMYR: grabPerPerson,
    };
  }

  return {
    distanceKm,
    mode: 'Grab',
    durationMin: Math.max(4, Math.ceil((distanceKm / 28) * 60)),
    costPerPersonMYR: grabPerPerson,
    savedVsGrabMYR: 0,
  };
}

export function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

export function googleMapsUrl(lat: number, lng: number, name: string): string {
  const q = encodeURIComponent(`${name}, Kuching, Sarawak`);
  return `https://www.google.com/maps/search/?api=1&query=${q}&center=${lat},${lng}`;
}
