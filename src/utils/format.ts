import { HalalStatus, PlaceCategory } from '../types';

export function formatMYR(amount: number): string {
  return `RM ${Math.round(amount).toLocaleString('id-ID')}`;
}

export function formatMYRRange(min: number, max: number): string {
  if (min === 0 && max === 0) return 'Gratis';
  if (min === max) return formatMYR(min);
  return `RM ${Math.round(min)}–${Math.round(max)}`;
}

export function formatIDR(myr: number, rate: number): string {
  const idr = Math.round((myr * rate) / 1000) * 1000;
  return `Rp ${idr.toLocaleString('id-ID')}`;
}

export function formatShortIDR(myr: number, rate: number): string {
  const idr = myr * rate;
  if (idr >= 1_000_000) {
    return `Rp ${(idr / 1_000_000).toFixed(2).replace('.', ',')} jt`;
  }
  if (idr >= 1_000) {
    return `Rp ${Math.round(idr / 1_000)} rb`;
  }
  return `Rp ${Math.round(idr)}`;
}

export const CATEGORY_LABELS: Record<PlaceCategory, string> = {
  kuliner: 'Kuliner',
  kafe: 'Kafe',
  wisata: 'Wisata',
  hidden_gem: 'Hidden Gem',
  relaksasi: 'Pijat / Spa',
  belanja: 'Oleh-Oleh',
  ibadah: 'Masjid / Surau',
  akomodasi: 'Hotel',
  transport: 'Terminal/Bandara',
};

export const HALAL_BADGE: Record<HalalStatus, { label: string; className: string } | null> = {
  halal: { label: 'Halal', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  pork_free: { label: 'Pork-Free', className: 'bg-teal-50 text-teal-700 border-teal-200' },
  non_halal: { label: 'Non-Halal', className: 'bg-rose-50 text-rose-700 border-rose-200' },
  na: null,
};
