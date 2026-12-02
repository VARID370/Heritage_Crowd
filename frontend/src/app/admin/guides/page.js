'use client';

import { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  MapPin,
  Phone,
  CheckCircle2,
  XCircle,
  Compass,
  RefreshCw,
  Award,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatINR } from '@/lib/utils';

export default function AdminGuidesPage() {
  const [guides, setGuides] = useState([]);
  const [sites, setSites] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    badgeId: '',
    phone: '',
    languages: 'English, Hindi',
    specialty: 'Monument Escort & Historical Tour',
    experienceYears: 5,
    siteId: '',
    meetingPoint: '',
    tourFee: 0,
  });

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [guidesRes, sitesRes] = await Promise.all([
        api.get('/admin/guides'),
        api.get('/admin/sites'),
      ]);
      if (guidesRes.success && Array.isArray(guidesRes.data)) {
        setGuides(guidesRes.data);
      }
      if (sitesRes.success && Array.isArray(sitesRes.data)) {
        setSites(sitesRes.data);
        setFormData((prev) =>
          !prev.siteId && sitesRes.data.length > 0
            ? { ...prev, siteId: sitesRes.data[0]._id }
            : prev
        );
      }
    } catch (err) {
      console.warn('Error loading guides:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateGuide = async (e) => {
    e.preventDefault();
    setNotice(null);
    try {
      const payload = {
        name: formData.name.trim(),
        badgeId: formData.badgeId.trim().toUpperCase(),
        phone: formData.phone.trim(),
        languages: formData.languages
          .split(',')
          .map((l) => l.trim())
          .filter(Boolean),
        specialty: formData.specialty.trim(),
        experienceYears: Number(formData.experienceYears) || 0,
        siteId: formData.siteId,
        meetingPoint: formData.meetingPoint.trim() || 'Main Ticket Verification Gate',
        tourFee: Number(formData.tourFee) || 0,
      };

      const res = await api.post('/admin/guides', payload);
      if (res.success) {
        setNotice(`Added certified guide ${res.data.name} (${res.data.badgeId}).`);
        setShowForm(false);
        setFormData({
          name: '',
          badgeId: '',
          phone: '',
          languages: 'English, Hindi',
          specialty: 'Monument Escort & Historical Tour',
          experienceYears: 5,
          siteId: '',
          meetingPoint: '',
          tourFee: 0,
        });
        fetchData();
      }
    } catch (err) {
      alert(`Could not register guide: ${err.message}`);
    }
  };

  const handleToggleAvailability = async (guide) => {
    try {
      const res = await api.patch(`/admin/guides/${guide._id}`, {
        isAvailable: !guide.isAvailable,
      });
      if (res.success) {
        setNotice(`${guide.name} marked as ${!guide.isAvailable ? 'Available' : 'Unavailable'}.`);
        fetchData();
      }
    } catch (err) {
      alert(`Update failed: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-ivory-50">
            Certified Heritage Guides
          </h2>
          <p className="text-xs sm:text-sm text-charcoal-300 font-light mt-0.5">
            Manage verified ASI tour guides who meet visitors at gates and escort them to booked monuments.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchData}
            className="p-2.5 rounded-xl border border-white/[0.1] hover:border-gold-500/40 bg-navy-950/70 hover:bg-white/[0.05] text-charcoal-300 hover:text-ivory-50 transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="btn-gold px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 text-navy-950" />
            <span>{showForm ? 'Close Form' : 'Add Certified Guide'}</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{notice}</span>
        </div>
      )}

      {showForm && (
        <form onSubmit={handleCreateGuide} className="glass-card p-6 rounded-3xl space-y-4">
          <h3 className="font-serif text-lg font-bold text-ivory-50">
            Register New Certified Guide
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-charcoal-300 mb-1 uppercase">Full Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Rajeshwar Kulkarni"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/[0.1] bg-navy-950/70 text-ivory-50"
              />
            </div>

            <div>
              <label className="block font-semibold text-charcoal-300 mb-1 uppercase">ASI Badge ID</label>
              <input
                type="text"
                required
                placeholder="e.g. ASI-DEL-205"
                value={formData.badgeId}
                onChange={(e) => setFormData({ ...formData, badgeId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/[0.1] bg-navy-950/70 text-ivory-50 font-mono uppercase"
              />
            </div>

            <div>
              <label className="block font-semibold text-charcoal-300 mb-1 uppercase">Contact Phone</label>
              <input
                type="text"
                required
                placeholder="+91 98100 12345"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/[0.1] bg-navy-950/70 text-ivory-50"
              />
            </div>

            <div>
              <label className="block font-semibold text-charcoal-300 mb-1 uppercase">Assigned Monument (Required)</label>
              <select
                required
                value={formData.siteId}
                onChange={(e) => setFormData({ ...formData, siteId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/[0.1] bg-navy-950 text-ivory-50"
              >
                <option value="" disabled>Select Monument</option>
                {sites.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} ({s.city})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-charcoal-300 mb-1 uppercase">Gate Meeting Point</label>
              <input
                type="text"
                placeholder="e.g. Lahore Gate Counter"
                value={formData.meetingPoint}
                onChange={(e) => setFormData({ ...formData, meetingPoint: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/[0.1] bg-navy-950/70 text-ivory-50"
              />
            </div>

            <div>
              <label className="block font-semibold text-charcoal-300 mb-1 uppercase">Tour Fee (₹, 0 = Free Escort)</label>
              <input
                type="number"
                min="0"
                value={formData.tourFee}
                onChange={(e) => setFormData({ ...formData, tourFee: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/[0.1] bg-navy-950/70 text-ivory-50"
              />
            </div>

            <div>
              <label className="block font-semibold text-charcoal-300 mb-1 uppercase">Languages (comma separated)</label>
              <input
                type="text"
                value={formData.languages}
                onChange={(e) => setFormData({ ...formData, languages: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/[0.1] bg-navy-950/70 text-ivory-50"
              />
            </div>

            <div>
              <label className="block font-semibold text-charcoal-300 mb-1 uppercase">Specialty</label>
              <input
                type="text"
                value={formData.specialty}
                onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/[0.1] bg-navy-950/70 text-ivory-50"
              />
            </div>

            <div>
              <label className="block font-semibold text-charcoal-300 mb-1 uppercase">Experience (Years)</label>
              <input
                type="number"
                min="0"
                value={formData.experienceYears}
                onChange={(e) => setFormData({ ...formData, experienceYears: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/[0.1] bg-navy-950/70 text-ivory-50"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" className="btn-gold px-6 py-2.5 rounded-xl text-xs font-semibold">
              Save Heritage Guide
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-40 bg-navy-900/60 rounded-3xl border border-white/[0.06]" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {guides.map((g) => (
            <div key={g._id} className="glass-card p-6 rounded-3xl space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-serif text-lg font-bold text-ivory-50">{g.name}</h3>
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-gold-500/15 text-gold-300 border border-gold-500/30">
                      {g.badgeId}
                    </span>
                  </div>
                  <p className="text-xs text-charcoal-300 font-light mt-0.5">
                    {g.specialty}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleAvailability(g)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 border transition-colors ${
                    g.isAvailable
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                      : 'bg-rose-500/15 text-rose-300 border-rose-500/30 hover:bg-rose-500/25'
                  }`}
                >
                  {g.isAvailable ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Available
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5" /> Off Duty
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-charcoal-200 pt-2 border-t border-white/[0.08]">
                <div className="flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-gold-400" />
                  <span>{g.siteId ? `${g.siteId.name}` : 'Unassigned Monument'}</span>
                </div>
                <div className="flex items-center gap-1.5 font-mono">
                  <Phone className="w-3.5 h-3.5 text-gold-400" />
                  <span>{g.phone}</span>
                </div>
                <div className="flex items-center gap-1.5 sm:col-span-2 text-gold-300">
                  <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>Meeting Point: {g.meetingPoint}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-gold-400" />
                  <span>{(g.languages || []).join(', ')}</span>
                </div>
                <div className="flex items-center gap-1.5 font-semibold">
                  <Award className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{g.tourFee > 0 ? `${formatINR(g.tourFee)} Tour Fee` : 'Free Gate Escort'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
