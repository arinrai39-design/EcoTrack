import { useCallback, useEffect, useState } from 'react';
import { MapPin, Plus, Power } from 'lucide-react';
import DashboardLayout from '../components/common/DashboardLayout';
import { useToast } from '../context/ToastContext';
import { fetchReports } from '../services/reportsService';
import { createCampusZone, fetchCampusZones, updateCampusZone } from '../services/zonesService';

export default function AdminZonesPage() {
  const { showToast } = useToast();
  const [zones, setZones] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [buildingType, setBuildingType] = useState('Academic');
  const [binCapacityKg, setBinCapacityKg] = useState(120);
  const [locationHint, setLocationHint] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [zData, rData] = await Promise.all([fetchCampusZones(), fetchReports()]);
      setZones(zData);
      setReports(rData);
    } catch (err) {
      showToast(err.message || 'Failed to load campus zones.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createCampusZone({
        name,
        code,
        buildingType,
        binCapacityKg,
        locationHint,
      });
      showToast('Campus zone added!', 'success');
      setName('');
      setCode('');
      setLocationHint('');
      await loadData();
    } catch (err) {
      showToast(err.message || 'Could not create zone.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (zone) => {
    try {
      await updateCampusZone(zone.id, { is_active: !zone.is_active });
      showToast(`${zone.name} ${zone.is_active ? 'paused' : 'activated'}.`, 'info');
      await loadData();
    } catch (err) {
      showToast(err.message || 'Failed to update zone.', 'error');
    }
  };

  return (
    <DashboardLayout
      title="Campus Zones & Smart Bins"
      subtitle="Configure physical campus blocks and monitor live open/resolved counts per zone."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="eco-card p-6 lg:col-span-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Add Campus Zone</h2>
          <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
            <div>
              <label htmlFor="zone-name" className="block text-xs font-semibold text-slate-700">
                Zone Name
              </label>
              <input
                id="zone-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Engineering Workshop Wing"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="zone-code" className="block text-xs font-semibold text-slate-700">
                  Short Code
                </label>
                <input
                  id="zone-code"
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="ENG-03"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase"
                />
              </div>
              <div>
                <label htmlFor="zone-cap" className="block text-xs font-semibold text-slate-700">
                  Bin Cap (kg)
                </label>
                <input
                  id="zone-cap"
                  type="number"
                  min={20}
                  value={binCapacityKg}
                  onChange={(e) => setBinCapacityKg(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="zone-type" className="block text-xs font-semibold text-slate-700">
                Zone Type
              </label>
              <select
                id="zone-type"
                value={buildingType}
                onChange={(e) => setBuildingType(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Academic">Academic</option>
                <option value="Dining">Dining / Canteen</option>
                <option value="Residential">Residential / Hostel</option>
                <option value="Research">Research / Lab</option>
                <option value="Recreation">Sports / Grounds</option>
              </select>
            </div>

            <div>
              <label htmlFor="zone-hint" className="block text-xs font-semibold text-slate-700">
                Location Hint
              </label>
              <input
                id="zone-hint"
                type="text"
                value={locationHint}
                onChange={(e) => setLocationHint(e.target.value)}
                placeholder="Near East Courtyard Gate"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="eco-btn-primary flex w-full items-center justify-center gap-2 py-2.5 text-sm font-bold"
            >
              <Plus className="h-4 w-4" />
              <span>{saving ? 'Adding Zone...' : 'Create Zone'}</span>
            </button>
          </form>
        </section>

        <section className="eco-card p-6 lg:col-span-8">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Active Campus Zones ({zones.length})
          </h2>

          {loading ? (
            <div className="mt-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="eco-skeleton h-20 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
              {zones.map((zone) => {
                const zReports = reports.filter((r) => r.zone_id === zone.id);
                const openCount = zReports.filter(
                  (r) => r.status !== 'resolved' && r.status !== 'rejected',
                ).length;
                const resolvedCount = zReports.filter((r) => r.status === 'resolved').length;

                return (
                  <article
                    key={zone.id}
                    className={`rounded-xl border p-4 ${
                      zone.is_active
                        ? 'border-slate-200 bg-white'
                        : 'border-slate-200 bg-slate-100 opacity-75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] font-bold text-emerald-700">
                          {zone.code} · {zone.building_type}
                        </span>
                        <h3 className="font-display text-base font-bold text-slate-900">
                          {zone.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleActive(zone)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                          zone.is_active
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        <Power className="h-3 w-3" />
                        <span>{zone.is_active ? 'Active' : 'Paused'}</span>
                      </button>
                    </div>

                    {zone.location_hint && (
                      <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span>{zone.location_hint}</span>
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                      <span className="text-slate-500">Capacity: {zone.bin_capacity_kg} kg</span>
                      <div className="flex gap-2 font-semibold">
                        <span className="text-amber-700">{openCount} open</span>
                        <span className="text-emerald-700">{resolvedCount} resolved</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
