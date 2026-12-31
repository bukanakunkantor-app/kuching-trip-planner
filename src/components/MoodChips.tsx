import React from 'react';
import {
  Umbrella,
  BatteryLow,
  Utensils,
  Sparkles,
  Camera,
  Wallet,
  Clock,
  SlidersHorizontal,
} from 'lucide-react';
import { DisruptionMood } from '../types';

export interface MoodOption {
  id: DisruptionMood;
  label: string;
  shortLabel: string;
  desc: string;
  icon: React.ReactNode;
}

export const MOOD_OPTIONS: MoodOption[] = [
  { id: 'all', label: 'Paling Rasional', shortLabel: 'Semua', icon: <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />, desc: 'Gabungan jarak dekat, jam buka & kenyamanan.' },
  { id: 'rain', label: 'Hujan / Indoor', shortLabel: 'Hujan', icon: <Umbrella className="h-3.5 w-3.5" aria-hidden="true" />, desc: 'Hanya tempat indoor full AC / beratap aman.' },
  { id: 'tired', label: 'Capek / Jompo', shortLabel: 'Capek', icon: <BatteryLow className="h-3.5 w-3.5" aria-hidden="true" />, desc: 'Prioritas pijat, kafe nyaman & minim jalan kaki.' },
  { id: 'hungry', label: 'Laper Berat', shortLabel: 'Lapar', icon: <Utensils className="h-3.5 w-3.5" aria-hidden="true" />, desc: 'Kuliner & kafe enak yang dekat dan buka.' },
  { id: 'hidden_gem', label: 'Hidden Gem', shortLabel: 'Hidden Gem', icon: <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />, desc: 'Spot lokal autentik, anti-mainstream.' },
  { id: 'instagrammable', label: 'Spot Foto IG', shortLabel: 'Foto IG', icon: <Camera className="h-3.5 w-3.5" aria-hidden="true" />, desc: 'Mural estetik, bangunan heritage & view cantik buat OOTD/Instagram.' },
  { id: 'budget', label: 'Mode Hemat', shortLabel: 'Hemat', icon: <Wallet className="h-3.5 w-3.5" aria-hidden="true" />, desc: 'Gratis atau makan enak di bawah RM 20.' },
  { id: 'open_now', label: 'Buka Sekarang', shortLabel: 'Buka', icon: <Clock className="h-3.5 w-3.5" aria-hidden="true" />, desc: 'Filter ketat hanya yang sedang buka di jam ini.' },
];

interface MoodChipsProps {
  value: DisruptionMood;
  onChange: (mood: DisruptionMood) => void;
  compact?: boolean;
}

export const MoodChips: React.FC<MoodChipsProps> = ({ value, onChange, compact = false }) => (
  <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter situasi Plan B">
    {MOOD_OPTIONS.map((m) => {
      const active = value === m.id;
      return (
        <button
          key={m.id}
          type="button"
          aria-pressed={active}
          onClick={() => onChange(m.id)}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border font-bold transition active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
            compact ? 'min-h-[38px] px-3 text-[11px]' : 'min-h-[42px] px-3.5 text-xs'
          } ${
            active
              ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
              : 'border-stone-200 bg-white text-stone-700 hover:border-emerald-300 hover:bg-emerald-50/40'
          }`}
        >
          {m.icon}
          {compact ? m.shortLabel : m.label}
        </button>
      );
    })}
  </div>
);
