import { createClient } from '@supabase/supabase-js';
import {
  ChecklistCategory,
  ChecklistItem,
  CostCategory,
  DayIndex,
  ItineraryItem,
  PartnerNames,
  Payer,
} from '../types';

export interface TripStatePayload {
  itinerary: ItineraryItem[];
  motorbikeDays: Record<DayIndex, boolean>;
  exchangeRate: number;
  optionalBikeCostMYR: number;
  partnerNames: PartnerNames;
  checklist: ChecklistItem[];
}

export interface TripSettingsPayload {
  motorbikeDays: Record<DayIndex, boolean>;
  exchangeRate: number;
  optionalBikeCostMYR: number;
  partnerNames: PartnerNames;
}

export interface TripActivityLog {
  id: string;
  action: string;
  summary: string;
  createdAt: string;
}

export type SyncStatus = 'unconfigured' | 'syncing' | 'synced' | 'offline' | 'error';

interface TripRow {
  trip_code: string;
  motorbike_days: Record<DayIndex, boolean>;
  exchange_rate: number;
  optional_bike_cost_myr: number;
  partner_names: PartnerNames | null;
  updated_at: string;
}

interface ItineraryItemRow {
  id: string;
  trip_code: string;
  day: DayIndex;
  place_id: string;
  title: string;
  start_time: string;
  end_time: string;
  duration_min: number;
  notes: string;
  cost_min_myr: number;
  cost_max_myr: number;
  cost_category: CostCategory;
  original_transport_myr: number;
  transport_mode_label: string | null;
  transport_covered_by_motor: boolean;
  is_fixed_anchor: boolean;
  status: 'upcoming' | 'done' | 'disrupted';
  actual_spend_myr: number | null;
  paid_by: Payer | null;
  custom_maps_url: string | null;
  replaced_from_title: string | null;
  updated_at: string;
}

interface ChecklistRow {
  id: string;
  trip_code: string;
  label: string;
  category: ChecklistCategory;
  checked: boolean;
}

interface ActivityLogRow {
  id: string;
  action: string;
  summary: string;
  created_at: string;
}

const env = import.meta.env as Record<string, string | undefined>;
const supabaseUrl = (env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL)?.trim();
const supabaseAnonKey = (
  env.VITE_SUPABASE_ANON_KEY ||
  env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
)?.trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;

export function normalizeTripCode(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'kuching-2027';
}

function itemToRow(tripCode: string, item: ItineraryItem) {
  return {
    trip_code: tripCode,
    id: item.id,
    day: item.day,
    place_id: item.placeId,
    title: item.title,
    start_time: item.startTime,
    end_time: item.endTime,
    duration_min: item.durationMin,
    notes: item.notes,
    cost_min_myr: item.costMinMYR,
    cost_max_myr: item.costMaxMYR,
    cost_category: item.costCategory,
    original_transport_myr: item.originalTransportMYR,
    transport_mode_label: item.transportModeLabel ?? null,
    transport_covered_by_motor: item.transportCoveredByMotor,
    is_fixed_anchor: Boolean(item.isFixedAnchor),
    status: item.status,
    actual_spend_myr: item.actualSpendMYR ?? null,
    paid_by: item.paidBy ?? null,
    custom_maps_url: item.customMapsUrl ?? null,
    replaced_from_title: item.replacedFromTitle ?? null,
  };
}

function rowToItem(row: ItineraryItemRow): ItineraryItem {
  return {
    id: row.id,
    day: row.day,
    placeId: row.place_id,
    title: row.title,
    startTime: row.start_time,
    endTime: row.end_time,
    durationMin: row.duration_min,
    notes: row.notes,
    costMinMYR: Number(row.cost_min_myr) || 0,
    costMaxMYR: Number(row.cost_max_myr) || 0,
    costCategory: row.cost_category,
    originalTransportMYR: Number(row.original_transport_myr) || 0,
    transportModeLabel: row.transport_mode_label ?? undefined,
    transportCoveredByMotor: Boolean(row.transport_covered_by_motor),
    isFixedAnchor: Boolean(row.is_fixed_anchor),
    status: row.status,
    actualSpendMYR: row.actual_spend_myr !== null ? Number(row.actual_spend_myr) : undefined,
    paidBy: row.paid_by ?? undefined,
    customMapsUrl: row.custom_maps_url ?? undefined,
    replacedFromTitle: row.replaced_from_title ?? undefined,
  };
}

export async function fetchFullTrip(tripCode: string): Promise<{
  exists: boolean;
  data: TripStatePayload | null;
  checklistTableReady: boolean;
  logs: TripActivityLog[];
  updatedAt?: string;
  error?: string;
}> {
  if (!supabase) {
    return { exists: false, data: null, checklistTableReady: false, logs: [], error: 'unconfigured' };
  }

  const [tripRes, itemsRes, logsRes, checkRes] = await Promise.all([
    supabase.from('trips').select('*').eq('trip_code', tripCode).maybeSingle(),
    supabase
      .from('itinerary_items')
      .select('*')
      .eq('trip_code', tripCode)
      .order('day', { ascending: true })
      .order('start_time', { ascending: true }),
    supabase
      .from('trip_activity_logs')
      .select('id, action, summary, created_at')
      .eq('trip_code', tripCode)
      .order('created_at', { ascending: false })
      .limit(10),
    supabase
      .from('trip_checklist_items')
      .select('id, trip_code, label, category, checked')
      .eq('trip_code', tripCode)
      .order('category', { ascending: true }),
  ]);

  if (tripRes.error) {
    return { exists: false, data: null, checklistTableReady: false, logs: [], error: tripRes.error.message };
  }
  if (itemsRes.error) {
    return { exists: false, data: null, checklistTableReady: false, logs: [], error: itemsRes.error.message };
  }

  const logs: TripActivityLog[] = ((logsRes.data as ActivityLogRow[] | null) ?? []).map((r) => ({
    id: r.id,
    action: r.action,
    summary: r.summary,
    createdAt: r.created_at,
  }));

  const checklistTableReady = !checkRes.error;
  const checklist: ChecklistItem[] = checklistTableReady
    ? ((checkRes.data as ChecklistRow[] | null) ?? []).map((r) => ({
        id: r.id,
        label: r.label,
        category: r.category,
        checked: Boolean(r.checked),
      }))
    : [];

  if (!tripRes.data) {
    return { exists: false, data: null, checklistTableReady, logs };
  }

  const tripRow = tripRes.data as TripRow;
  const items = ((itemsRes.data as ItineraryItemRow[] | null) ?? []).map(rowToItem);

  return {
    exists: true,
    data: {
      itinerary: items,
      motorbikeDays: tripRow.motorbike_days ?? { 1: true, 2: true, 3: false, 4: false },
      exchangeRate: Number(tripRow.exchange_rate) || 3600,
      optionalBikeCostMYR: Number(tripRow.optional_bike_cost_myr) || 0,
      partnerNames: tripRow.partner_names ?? { me: 'Aku', partner: 'Pasangan' },
      checklist,
    },
    checklistTableReady,
    logs,
    updatedAt: tripRow.updated_at,
  };
}

export async function saveTripSettings(
  tripCode: string,
  settings: TripSettingsPayload
): Promise<{ ok: boolean; updatedAt?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'unconfigured' };

  const updatedAt = new Date().toISOString();
  const { error } = await supabase.from('trips').upsert(
    {
      trip_code: tripCode,
      motorbike_days: settings.motorbikeDays,
      exchange_rate: settings.exchangeRate,
      optional_bike_cost_myr: settings.optionalBikeCostMYR,
      partner_names: settings.partnerNames,
      updated_at: updatedAt,
    },
    { onConflict: 'trip_code' }
  );

  if (error) return { ok: false, error: error.message };
  return { ok: true, updatedAt };
}

export async function upsertItineraryItem(
  tripCode: string,
  item: ItineraryItem
): Promise<{ ok: boolean; updatedAt?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'unconfigured' };

  const updatedAt = new Date().toISOString();
  const { error } = await supabase
    .from('itinerary_items')
    .upsert({ ...itemToRow(tripCode, item), updated_at: updatedAt }, { onConflict: 'trip_code,id' });

  if (error) return { ok: false, error: error.message };
  return { ok: true, updatedAt };
}

export async function batchUpsertItineraryItems(
  tripCode: string,
  items: ItineraryItem[]
): Promise<{ ok: boolean; updatedAt?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'unconfigured' };
  if (items.length === 0) return { ok: true };

  const updatedAt = new Date().toISOString();
  const rows = items.map((item) => ({ ...itemToRow(tripCode, item), updated_at: updatedAt }));
  const { error } = await supabase
    .from('itinerary_items')
    .upsert(rows, { onConflict: 'trip_code,id' });

  if (error) return { ok: false, error: error.message };
  return { ok: true, updatedAt };
}

export async function deleteItineraryItem(
  tripCode: string,
  itemId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'unconfigured' };

  const { error } = await supabase
    .from('itinerary_items')
    .delete()
    .eq('trip_code', tripCode)
    .eq('id', itemId);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function seedChecklistItems(
  tripCode: string,
  items: ChecklistItem[]
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase || items.length === 0) return { ok: true };

  const rows = items.map((item) => ({
    trip_code: tripCode,
    id: item.id,
    label: item.label,
    category: item.category,
    checked: item.checked,
  }));
  const { error } = await supabase
    .from('trip_checklist_items')
    .upsert(rows, { onConflict: 'trip_code,id' });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function upsertChecklistItem(
  tripCode: string,
  item: ChecklistItem
): Promise<{ ok: boolean; updatedAt?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'unconfigured' };

  const updatedAt = new Date().toISOString();
  const { error } = await supabase.from('trip_checklist_items').upsert(
    {
      trip_code: tripCode,
      id: item.id,
      label: item.label,
      category: item.category,
      checked: item.checked,
      updated_at: updatedAt,
    },
    { onConflict: 'trip_code,id' }
  );
  if (error) return { ok: false, error: error.message };
  return { ok: true, updatedAt };
}

export async function deleteChecklistItem(
  tripCode: string,
  itemId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'unconfigured' };

  const { error } = await supabase
    .from('trip_checklist_items')
    .delete()
    .eq('trip_code', tripCode)
    .eq('id', itemId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function seedFullTrip(
  tripCode: string,
  state: TripStatePayload
): Promise<{ ok: boolean; updatedAt?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'unconfigured' };

  const settingsRes = await saveTripSettings(tripCode, {
    motorbikeDays: state.motorbikeDays,
    exchangeRate: state.exchangeRate,
    optionalBikeCostMYR: state.optionalBikeCostMYR,
    partnerNames: state.partnerNames,
  });
  if (!settingsRes.ok) return settingsRes;

  if (state.itinerary.length > 0) {
    const rows = state.itinerary.map((item) => itemToRow(tripCode, item));
    const { error } = await supabase
      .from('itinerary_items')
      .upsert(rows, { onConflict: 'trip_code,id' });
    if (error) return { ok: false, error: error.message };
  }

  // Non-fatal if checklist table hasn't been migrated yet
  await seedChecklistItems(tripCode, state.checklist);

  return { ok: true, updatedAt: settingsRes.updatedAt };
}

export async function replaceAllItineraryItems(
  tripCode: string,
  items: ItineraryItem[]
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'unconfigured' };

  const delRes = await supabase.from('itinerary_items').delete().eq('trip_code', tripCode);
  if (delRes.error) return { ok: false, error: delRes.error.message };

  if (items.length > 0) {
    const { error } = await supabase
      .from('itinerary_items')
      .insert(items.map((item) => itemToRow(tripCode, item)));
    if (error) return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function logTripActivity(
  tripCode: string,
  action: string,
  summary: string
): Promise<TripActivityLog | null> {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('trip_activity_logs')
    .insert({ trip_code: tripCode, action, summary })
    .select('id, action, summary, created_at')
    .single();

  if (error || !data) return null;
  const row = data as ActivityLogRow;
  return {
    id: row.id,
    action: row.action,
    summary: row.summary,
    createdAt: row.created_at,
  };
}

export function subscribeFullTrip(
  tripCode: string,
  onRemoteChange: () => void
): () => void {
  if (!supabase) return () => {};

  let timer: number | undefined;
  const scheduleRefresh = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(onRemoteChange, 350);
  };

  const channel = supabase
    .channel(`trip-full-${tripCode}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'trips', filter: `trip_code=eq.${tripCode}` },
      scheduleRefresh
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'itinerary_items', filter: `trip_code=eq.${tripCode}` },
      scheduleRefresh
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'trip_checklist_items', filter: `trip_code=eq.${tripCode}` },
      scheduleRefresh
    )
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'trip_activity_logs', filter: `trip_code=eq.${tripCode}` },
      scheduleRefresh
    )
    .subscribe();

  return () => {
    window.clearTimeout(timer);
    void supabase.removeChannel(channel);
  };
}
