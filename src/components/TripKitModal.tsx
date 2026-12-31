import React, { useEffect, useState } from 'react';
import {
  X,
  CheckSquare,
  Square,
  Plus,
  Trash2,
  Building2,
  Copy,
  ExternalLink,
  Info,
} from 'lucide-react';
import { ChecklistCategory, ChecklistItem } from '../types';
import { googleMapsUrl } from '../utils/geo';

interface TripKitModalProps {
  open: boolean;
  onClose: () => void;
  checklist: ChecklistItem[];
  onToggleChecklist: (id: string) => void;
  onAddChecklist: (label: string, category: ChecklistCategory) => void;
  onDeleteChecklist: (id: string) => void;
  onCopyAddress: () => void;
}

const CAT_LABELS: Record<ChecklistCategory, string> = {
  dokumen: 'Dokumen',
  bengoh: 'Bengoh Dam',
  gadget: 'Gadget',
  keuangan: 'Keuangan',
  umum: 'Umum',
};

const HOTEL_ADDRESS = 'Urban Capsule Kuching, Jalan Haji Taha, 93400 Kuching, Sarawak, Malaysia';

export const TripKitModal: React.FC<TripKitModalProps> = ({
  open,
  onClose,
  checklist,
  onToggleChecklist,
  onAddChecklist,
  onDeleteChecklist,
  onCopyAddress,
}) => {
  const [subTab, setSubTab] = useState<'checklist' | 'hotel'>('checklist');
  const [catFilter, setCatFilter] = useState<'all' | ChecklistCategory>('all');
  const [newLabel, setNewLabel] = useState('');
  const [newCat, setNewCat] = useState<ChecklistCategory>('umum');

  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose]);

  if (!open) return null;

  const doneCount = checklist.filter((i) => i.checked).length;
  const pct = checklist.length > 0 ? Math.round((doneCount / checklist.length) * 100) : 0;
  const filtered =
    catFilter === 'all' ? checklist : checklist.filter((i) => i.category === catFilter);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newLabel.trim();
    if (!clean) return;
    onAddChecklist(clean, newCat);
    setNewLabel('');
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
        aria-labelledby="trip-kit-title"
        className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-stone-50 shadow-2xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="border-b border-stone-200 bg-white px-4 py-3.5 sm:px-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 id="trip-kit-title" className="text-base font-extrabold text-stone-900">
                Kit Perjalanan Kuching
              </h3>
              <p className="text-xs text-stone-500">
                Checklist sync 2 HP &amp; info penginapan offline
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup kit perjalanan"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-3 flex gap-1.5 rounded-xl bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => setSubTab('checklist')}
              className={`min-h-[38px] flex-1 rounded-lg text-xs font-bold transition ${
                subTab === 'checklist'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-stone-600'
              }`}
            >
              Checklist ({doneCount}/{checklist.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('hotel')}
              className={`min-h-[38px] flex-1 rounded-lg text-xs font-bold transition ${
                subTab === 'hotel'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-stone-600'
              }`}
            >
              Info Hotel &amp; Tips
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="pb-safe flex-1 overflow-y-auto p-4 sm:p-5">
          {subTab === 'checklist' ? (
            <div className="space-y-3">
              {/* Progress Bar */}
              <div className="rounded-2xl border border-emerald-200 bg-white p-3.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-stone-800">Kesiapan Packing</span>
                  <span className="text-emerald-700 tabular-nums">
                    {doneCount}/{checklist.length} ({pct}%)
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              {/* Filter Pills */}
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                {(['all', 'dokumen', 'bengoh', 'gadget', 'keuangan', 'umum'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCatFilter(c)}
                    className={`min-h-[34px] shrink-0 rounded-full border px-3 text-[11px] font-bold transition ${
                      catFilter === c
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-stone-200 bg-white text-stone-600'
                    }`}
                  >
                    {c === 'all' ? 'Semua' : CAT_LABELS[c]}
                  </button>
                ))}
              </div>

              {/* Checklist Rows */}
              <ul className="space-y-2">
                {filtered.map((item) => (
                  <li
                    key={item.id}
                    className={`flex items-center gap-2 rounded-2xl border p-2.5 transition ${
                      item.checked
                        ? 'border-emerald-200 bg-emerald-50/50'
                        : 'border-stone-200 bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleChecklist(item.id)}
                      className="flex min-h-[38px] flex-1 items-center gap-2.5 text-left"
                    >
                      {item.checked ? (
                        <CheckSquare className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                      ) : (
                        <Square className="h-5 w-5 shrink-0 text-stone-400" aria-hidden="true" />
                      )}
                      <div className="min-w-0">
                        <div
                          className={`text-xs font-semibold leading-snug ${
                            item.checked ? 'text-stone-500 line-through' : 'text-stone-900'
                          }`}
                        >
                          {item.label}
                        </div>
                        <span className="text-[10px] font-medium text-stone-400">
                          {CAT_LABELS[item.category]}
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteChecklist(item.id)}
                      aria-label={`Hapus ${item.label}`}
                      className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>

              {/* Add Item Form */}
              <form
                onSubmit={handleAdd}
                className="flex flex-col gap-2 rounded-2xl border border-stone-200 bg-white p-3 sm:flex-row"
              >
                <input
                  type="text"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Tambah barang baru..."
                  className="min-w-0 flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-base text-stone-900 focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
                />
                <div className="flex gap-2">
                  <select
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value as ChecklistCategory)}
                    className="rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-xs font-bold text-stone-700"
                  >
                    {(Object.keys(CAT_LABELS) as ChecklistCategory[]).map((k) => (
                      <option key={k} value={k}>
                        {CAT_LABELS[k]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    aria-label="Tambah item checklist"
                    className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Tambah
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Hotel Card */}
              <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <Building2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      Penginapan Basecamp
                    </div>
                    <h4 className="text-sm font-extrabold text-stone-900">
                      Urban Capsule Kuching
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-stone-600">
                      {HOTEL_ADDRESS}
                    </p>
                    <p className="mt-1 text-[11px] text-stone-500">
                      Check-in mulai 14.00 · Check-out sblm 12.00 (bisa titip koper).
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={onCopyAddress}
                    className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Salin Alamat
                  </button>
                  <a
                    href={googleMapsUrl(1.5546, 110.3418, 'Urban Capsule Kuching')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-xs font-bold text-stone-700 hover:bg-stone-100"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    Maps
                  </a>
                </div>
              </div>

              {/* Quick Kuching Cheat-Sheet (no Kontak Cepat) */}
              <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-stone-900">
                  <Info className="h-4 w-4 text-amber-600" aria-hidden="true" />
                  Catatan Cepat Kuching
                </div>
                <ul className="space-y-2 text-xs leading-relaxed text-stone-600">
                  <li>
                    <strong className="text-stone-800">MDAC Wajib:</strong> Isi Malaysia Digital Arrival Card online maksimal H-3 sebelum tiba.
                  </li>
                  <li>
                    <strong className="text-stone-800">Stop Kontak:</strong> Malaysia memakai colokan kaki 3 UK (<strong>Type G</strong>, 240V).
                  </li>
                  <li>
                    <strong className="text-stone-800">Perahu Tambang:</strong> Siapkan uang pas <strong>RM 1–2</strong> per orang untuk menyeberang ke Kampung Boyan.
                  </li>
                  <li>
                    <strong className="text-stone-800">Tutup Hari Senin:</strong> Banyak kopitiam &amp; kafe (Chong Choon, KANTIN, Nam Joo, Choon Hui) tutup Senin. Spot aman Senin sudah disiapkan di jadwal &amp; filter Plan B.
                  </li>
                  <li>
                    <strong className="text-stone-800">Diskon Museum:</strong> Bawa kartu mahasiswa aktif untuk harga tiket Borneo Cultures Museum <strong>RM 25</strong> (normal RM 50).
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
