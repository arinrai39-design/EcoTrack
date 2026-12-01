import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

function ensureSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }
}

export async function fetchAllProfiles() {
  ensureSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function fetchCleaningStaff() {
  ensureSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, department, phone')
    .eq('role', 'staff')
    .order('full_name', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function fetchEcoLeaderboard(limit = 8) {
  ensureSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, department, role, eco_points')
    .order('eco_points', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data || [];
}

export async function updateUserRole(userId, role) {
  ensureSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .update({ role })
    .eq('id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function updateOwnProfile(userId, { fullName, department, phone }) {
  ensureSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: fullName.trim(),
      department: department.trim(),
      phone: phone?.trim() || '',
    })
    .eq('id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}
