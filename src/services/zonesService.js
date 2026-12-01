import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

function ensureSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }
}

export async function fetchCampusZones({ activeOnly = false } = {}) {
  ensureSupabase();
  let query = supabase.from('campus_zones').select('*').order('name', { ascending: true });
  if (activeOnly) query = query.eq('is_active', true);

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function createCampusZone({ name, code, buildingType, binCapacityKg, locationHint }) {
  ensureSupabase();
  const { data, error } = await supabase
    .from('campus_zones')
    .insert({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      building_type: buildingType.trim(),
      bin_capacity_kg: Number(binCapacityKg) || 100,
      location_hint: locationHint?.trim() || '',
      is_active: true,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function updateCampusZone(zoneId, updates) {
  ensureSupabase();
  const { data, error } = await supabase
    .from('campus_zones')
    .update(updates)
    .eq('id', zoneId)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}
