export const WASTE_CATEGORIES = [
  {
    value: 'plastic',
    label: 'Plastic & Packaging',
    binColor: 'Blue Recyclables Bin',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    chartColor: '#0284c7',
  },
  {
    value: 'organic',
    label: 'Organic & Food Waste',
    binColor: 'Green Compost Bin',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    chartColor: '#059669',
  },
  {
    value: 'paper',
    label: 'Paper & Cardboard',
    binColor: 'Blue Paper Bin',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    chartColor: '#d97706',
  },
  {
    value: 'ewaste',
    label: 'E-Waste & Batteries',
    binColor: 'Purple E-Waste Dropoff',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
    chartColor: '#7c3aed',
  },
  {
    value: 'glass_metal',
    label: 'Glass & Metal Cans',
    binColor: 'Teal Dry Recyclables',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    chartColor: '#0d9488',
  },
  {
    value: 'hazardous',
    label: 'Hazardous / Chemical',
    binColor: 'Red Bio/Hazard Container',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    chartColor: '#e11d48',
  },
  {
    value: 'mixed',
    label: 'Mixed Litter / Overflow',
    binColor: 'General Landfill / Sort',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    chartColor: '#475569',
  },
];

export const SEVERITY_OPTIONS = [
  {
    value: 'low',
    label: 'Low',
    points: 10,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  {
    value: 'medium',
    label: 'Medium',
    points: 15,
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  {
    value: 'high',
    label: 'High',
    points: 25,
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  {
    value: 'critical',
    label: 'Critical',
    points: 40,
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
];

export const STATUS_OPTIONS = [
  {
    value: 'pending',
    label: 'Pending Triage',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    value: 'assigned',
    label: 'Assigned',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    value: 'in_progress',
    label: 'In Progress',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    value: 'resolved',
    label: 'Resolved',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    value: 'rejected',
    label: 'Dismissed',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
  },
];

export function getCategoryMeta(category) {
  return WASTE_CATEGORIES.find((c) => c.value === category) || WASTE_CATEGORIES[6];
}

export function getSeverityMeta(severity) {
  return SEVERITY_OPTIONS.find((s) => s.value === severity) || SEVERITY_OPTIONS[1];
}

export function getStatusMeta(status) {
  return STATUS_OPTIONS.find((s) => s.value === status) || STATUS_OPTIONS[0];
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeTime(isoString) {
  if (!isoString) return '—';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function getDashboardPathForRole(role) {
  if (role === 'admin') return '/admin';
  if (role === 'staff') return '/staff';
  return '/student';
}

export function exportReportsCsv(reports) {
  const headers = [
    'ID',
    'Title',
    'Zone',
    'Category',
    'Severity',
    'Status',
    'Reporter',
    'Assigned Staff',
    'AI Confidence',
    'Points Awarded',
    'Created At',
    'Resolved At',
  ];

  const escapeCsv = (val) => `"${String(val ?? '').replaceAll('"', '""')}"`;

  const rows = reports.map((r) => [
    r.id,
    r.title,
    r.zone?.name || '',
    r.waste_category,
    r.severity,
    r.status,
    r.reporter?.full_name || '',
    r.assigned_staff?.full_name || 'Unassigned',
    `${r.ai_confidence ?? 0}%`,
    r.points_awarded ?? 0,
    r.created_at,
    r.resolved_at || '',
  ]);

  const csvContent = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ecotrack-reports-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
