import React, { useEffect, useState } from 'react';
import { X, Save, Plus } from 'lucide-react';
import { CostCategory, DayIndex, ItineraryItem } from '../types';
import { DAY_META } from '../data/places';
import { addMinutes, timeToMinutes } from '../utils/time';

export interface EditItemPayload {
  title: string;
  startTime: string;
  endTime: string;
  durationMin: number;
  notes: string;
  costCategory: CostCategory;
  costMinMYR: number;
  costMaxMYR: number;
  customMapsUrl?: string;
}

interface EditItemModalProps {
  mode: 'create' | 'edit';
  day: DayIndex;
  item?: ItineraryItem | null;
  defaultStartTime?: string;
  onClose: () => void;
  onSave: (payload: EditItemPayload) => void;
}

const COST_CATS: { id: CostCategory; label: string }[] = [
  { id: 'food', label: 'Makan & Ngopi' },
  { id: 'activity', label: 'Tiket & Pijat' },
  { id: 'souvenir', label: 'Oleh-Oleh' },
  { id: 'none', label: 'Gratis / Lainnya' },
];

export const EditItemModal: React.FC<EditItemModalProps> = ({
  mode,
  day,
  item,
  defaultStartTime = '14:00',
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState(item?.title ?? '');
  const [startTime, setStartTime] = useState(item?.startTime ?? defaultStartTime);
  const [endTime, setEndTime] = useState(item?.endTime ?? addMinutes(defaultStartTime, 60));
  const [notes, setNotes] = useState(item?.notes ?? '');
  const [costCategory, setCostCategory] = useState<CostCategory>(item?.costCategory ?? 'food');
  const [costMin, setCostMin] = useState(String(item?.costMinMYR ?? 0));
  const [costMax, setCostMax] = useState(String(item?.costMaxMYR ?? 0));
  const [mapsUrl, setMapsUrl] = useState(item?.customMapsUrl ?? '');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Nama agenda wajib diisi.');
      return;
    }

    const startMin = timeToMinutes(startTime);
    const endMin = timeToMinutes(endTime);
    const durationMin = endMin > startMin ? endMin - startMin : Math.max(15, 60);

    const parsedMin = Math.max(0, Number(costMin) || 0);
    const parsedMax = Math.max(parsedMin, Number(costMax) || 0);
    const trimmedUrl = mapsUrl.trim();
    const safeUrl =
      trimmedUrl && /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl : undefined;

    onSave({
      title: cleanTitle,
      startTime,
      endTime: endMin > startMin ? endTime : addMinutes(startTime, durationMin),
      durationMin,
      notes: notes.trim(),
      costCategory,
      costMinMYR: parsedMin,
      costMaxMYR: parsedMax,
      customMapsUrl: safeUrl,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/55 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-item-title"
        className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3.5 sm:px-5">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              Hari {day} · {DAY_META[day].dayName}
            </div>
            <h3 id="edit-item-title" className="text-base font-extrabold text-stone-900">
              {mode === 'create' ? 'Tambah Spot Custom' : 'Edit Agenda'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="pb-safe flex-1 space-y-3.5 overflow-y-auto p-4 sm:p-5">
          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {error}
            </p>
          )}

          <label className="block">
            <span className="text-xs font-bold text-stone-700">Nama Tempat / Aktivitas</span>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Mis: Kedai Kopi Pinggir Sungai"
              className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-base font-semibold text-stone-900 focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-bold text-stone-700">Jam Mulai</span>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-base font-bold text-stone-900 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-stone-700">Jam Selesai</span>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-base font-bold text-stone-900 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-bold text-stone-700">Kategori Biaya</span>
            <select
              value={costCategory}
              onChange={(e) => setCostCategory(e.target.value as CostCategory)}
              className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-base font-semibold text-stone-900 focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
            >
              {COST_CATS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-bold text-stone-700">Est. Min (RM/org)</span>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                value={costMin}
                onChange={(e) => setCostMin(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-base font-bold text-stone-900 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-stone-700">Est. Max (RM/org)</span>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                value={costMax}
                onChange={(e) => setCostMax(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-base font-bold text-stone-900 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-bold text-stone-700">Catatan</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Menu rekomendasi, jam operasional, atau pengingat..."
              className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-base text-stone-900 focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
            />
          </label>

          <label className="block">
            <span className="text-xs font-bold text-stone-700">Link Google Maps (Opsional)</span>
            <input
              type="url"
              value={mapsUrl}
              onChange={(e) => setMapsUrl(e.target.value)}
              placeholder="https://maps.google.com/..."
              className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-base text-stone-900 focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
            />
          </label>

          <button
            type="submit"
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-extrabold text-white transition hover:bg-emerald-700 active:scale-[0.98]"
          >
            {mode === 'create' ? (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambahkan ke Hari {day}
              </>
            ) : (
              <>
                <Save className="h-4 w-4" aria-hidden="true" />
                Simpan Perubahan
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
