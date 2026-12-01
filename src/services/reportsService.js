import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const BUCKET_NAME = 'waste-images';

function ensureSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.');
  }
}

export async function uploadWasteImage(file, folder = 'reports') {
  ensureSupabase();
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const uniqueId =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const filePath = `${folder}/${uniqueId}.${ext || 'jpg'}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || 'image/jpeg',
    });

  if (uploadError) {
    throw new Error(`Image upload failed: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);
  return data.publicUrl;
}

const REPORT_SELECT = `
  *,
  zone:campus_zones(id, name, code, building_type),
  reporter:profiles!waste_reports_reporter_id_fkey(id, full_name, email, role, department, eco_points),
  assigned_staff:profiles!waste_reports_assigned_staff_id_fkey(id, full_name, email, role, department)
`;

export async function fetchReports({ status, category, zoneId, reporterId, assignedStaffId, limit = 200 } = {}) {
  ensureSupabase();
  let query = supabase
    .from('waste_reports')
    .select(REPORT_SELECT)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (status && status !== 'all') query = query.eq('status', status);
  if (category && category !== 'all') query = query.eq('waste_category', category);
  if (zoneId && zoneId !== 'all') query = query.eq('zone_id', zoneId);
  if (reporterId) query = query.eq('reporter_id', reporterId);
  if (assignedStaffId) query = query.eq('assigned_staff_id', assignedStaffId);

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function fetchReportById(reportId) {
  ensureSupabase();
  const { data, error } = await supabase
    .from('waste_reports')
    .select(REPORT_SELECT)
    .eq('id', reportId)
    .single();

  if (error) throw error;

  const { data: logs, error: logsError } = await supabase
    .from('report_logs')
    .select(`
      *,
      actor:profiles(id, full_name, role)
    `)
    .eq('report_id', reportId)
    .order('created_at', { ascending: true });

  if (logsError) throw logsError;

  return { ...data, logs: logs || [] };
}

export async function createWasteReport({
  reporterId,
  zoneId,
  title,
  description,
  locationDetail,
  imageFile,
  wasteCategory,
  severity,
  aiConfidence,
  aiSummary,
  aiDisposalTip,
  aiSource,
}) {
  ensureSupabase();
  const imageUrl = await uploadWasteImage(imageFile, `reports/${reporterId}`);

  const { data, error } = await supabase
    .from('waste_reports')
    .insert({
      reporter_id: reporterId,
      zone_id: zoneId,
      title: title.trim(),
      description: description?.trim() || '',
      location_detail: locationDetail?.trim() || '',
      image_url: imageUrl,
      waste_category: wasteCategory,
      severity,
      ai_confidence: Number(aiConfidence || 0),
      ai_summary: aiSummary || '',
      ai_disposal_tip: aiDisposalTip || '',
      ai_source: aiSource || 'Local Visual Analyzer',
      status: 'pending',
    })
    .select(REPORT_SELECT)
    .single();

  if (error) throw error;

  await supabase.from('report_logs').insert({
    report_id: data.id,
    actor_id: reporterId,
    action: 'REPORT_CREATED',
    note: `Submitted in ${data.zone?.name || 'campus zone'} (${wasteCategory}, ${severity} severity).`,
  });

  return data;
}

export async function assignStaffToReport({ reportId, staffId, actorId, staffName }) {
  ensureSupabase();
  const { data, error } = await supabase
    .from('waste_reports')
    .update({
      assigned_staff_id: staffId || null,
      status: staffId ? 'assigned' : 'pending',
      assigned_at: staffId ? new Date().toISOString() : null,
    })
    .eq('id', reportId)
    .select(REPORT_SELECT)
    .single();

  if (error) throw error;

  await supabase.from('report_logs').insert({
    report_id: reportId,
    actor_id: actorId,
    action: staffId ? 'STAFF_ASSIGNED' : 'STAFF_UNASSIGNED',
    note: staffId ? `Assigned to ${staffName || 'cleaning staff'}.` : 'Returned to unassigned queue.',
  });

  return data;
}

export async function claimAndStartReport({ reportId, staffId }) {
  ensureSupabase();
  const { data, error } = await supabase
    .from('waste_reports')
    .update({
      assigned_staff_id: staffId,
      assigned_at: new Date().toISOString(),
      status: 'in_progress',
    })
    .eq('id', reportId)
    .select(REPORT_SELECT)
    .single();

  if (error) throw error;

  await supabase.from('report_logs').insert({
    report_id: reportId,
    actor_id: staffId,
    action: 'CLEANUP_STARTED',
    note: 'Staff checked in and started waste clearance.',
  });

  return data;
}

export async function resolveReportWithProof({ reportId, staffId, proofFile, resolutionNotes }) {
  ensureSupabase();
  const resolvedImageUrl = await uploadWasteImage(proofFile, `resolutions/${staffId}`);

  const { data, error } = await supabase
    .from('waste_reports')
    .update({
      assigned_staff_id: staffId,
      status: 'resolved',
      resolved_image_url: resolvedImageUrl,
      resolution_notes: resolutionNotes?.trim() || 'Area cleared, sorted, and sanitized.',
      resolved_at: new Date().toISOString(),
    })
    .eq('id', reportId)
    .select(REPORT_SELECT)
    .single();

  if (error) throw error;

  await supabase.from('report_logs').insert({
    report_id: reportId,
    actor_id: staffId,
    action: 'CLEANUP_RESOLVED',
    note: resolutionNotes?.trim() || 'Cleanup verified with after-photo proof.',
  });

  return data;
}

export async function updateReportStatus({ reportId, actorId, status, note }) {
  ensureSupabase();
  const updates = { status };
  if (status === 'resolved') {
    updates.resolved_at = new Date().toISOString();
  }

  const { data, error } = await supabase
    .from('waste_reports')
    .update(updates)
    .eq('id', reportId)
    .select(REPORT_SELECT)
    .single();

  if (error) throw error;

  await supabase.from('report_logs').insert({
    report_id: reportId,
    actor_id: actorId,
    action: `STATUS_${status.toUpperCase()}`,
    note: note || `Status changed to ${status}.`,
  });

  return data;
}

export async function fetchPublicCampusStats() {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase.rpc('get_public_campus_stats');
  if (error) return null;
  return data;
}

export function subscribeToReports(onChange) {
  if (!isSupabaseConfigured || !supabase) return () => {};

  const channel = supabase
    .channel('waste_reports_live')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'waste_reports' },
      (payload) => onChange(payload),
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
