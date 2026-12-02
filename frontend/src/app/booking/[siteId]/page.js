'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Calendar as CalendarIcon,
  Clock,
  Users,
  Ticket,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Lock,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  Compass,
  Phone,
  MapPin,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatINR, formatDate } from '@/lib/utils';
import CrowdBadge from '@/components/CrowdBadge';
import ThreeCard from '@/components/ThreeCard';

const MAX_TICKETS_PER_BOOKING = 6;

export default function BookingFlowPage() {
  const { siteId } = useParams();
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();

  const [site, setSite] = useState(null);
  const [slots, setSlots] = useState([]);
  const [guides, setGuides] = useState([]);
  const [needGuide, setNeedGuide] = useState(false);
  const [selectedGuideId, setSelectedGuideId] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Today's date YYYY-MM-DD as default min
  const todayStr = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [visitorCount, setVisitorCount] = useState(1);

  // Visitor contact details
  const [visitorName, setVisitorName] = useState(user?.name || '');
  const [visitorEmail, setVisitorEmail] = useState(user?.email || '');
  const [visitorPhone, setVisitorPhone] = useState(user?.phone || '');

  // Pre-fill user info when authenticated
  useEffect(() => {
    if (user) {
      if (!visitorName) setVisitorName(user.name || '');
      if (!visitorEmail) setVisitorEmail(user.email || '');
      if (!visitorPhone) setVisitorPhone(user.phone || '');
    }
  }, [user]);

  // Fetch live availability from database
  const fetchSiteAndSlots = useCallback(
    async (silent = false) => {
      if (!silent) setIsLoading(true);
      else setIsRefreshing(true);
      setError(null);

      try {
        const decodedSiteId = decodeURIComponent(siteId);
        const [res, guidesRes] = await Promise.all([
          api.get(`/sites/${encodeURIComponent(decodedSiteId)}/slots?date=${selectedDate}`),
          api.get(`/sites/${encodeURIComponent(decodedSiteId)}/guides`).catch(() => ({ success: false, data: [] })),
        ]);
        if (guidesRes?.success && Array.isArray(guidesRes.data)) {
          setGuides(guidesRes.data);
        }
        if (res.success) {
          setSite(res.site);
          const fetchedSlots = res.slots || [];
          setSlots(fetchedSlots);

          // Maintain or auto-select first available slot
          setSelectedSlotId((currentSlotId) => {
            const currentStillExists = fetchedSlots.find((s) => s.id === currentSlotId);
            if (currentStillExists && currentStillExists.isAvailable) {
              return currentSlotId;
            }
            const firstAvailable = fetchedSlots.find((s) => s.isAvailable);
            return firstAvailable ? firstAvailable.id : '';
          });
        }
      } catch (err) {
        setError(err.message || 'Could not load site slots.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [siteId, selectedDate]
  );

  // Fetch slots whenever site or selectedDate changes
  useEffect(() => {
    if (siteId && selectedDate) {
      fetchSiteAndSlots();
    }
  }, [siteId, selectedDate, fetchSiteAndSlots]);

  const selectedSlot = slots.find((s) => s.id === selectedSlotId);
  const remainingTickets = selectedSlot ? Math.max(0, selectedSlot.remainingCapacity) : 0;
  const isSoldOut = selectedSlot ? remainingTickets <= 0 : false;
  const maxAllowed = selectedSlot
    ? Math.min(MAX_TICKETS_PER_BOOKING, remainingTickets)
    : MAX_TICKETS_PER_BOOKING;

  // Keep visitor count within bounds whenever slot or remaining tickets change
  useEffect(() => {
    if (selectedSlot) {
      if (remainingTickets <= 0) {
        setVisitorCount(0);
      } else if (visitorCount > maxAllowed) {
        setVisitorCount(maxAllowed);
      } else if (visitorCount < 1) {
        setVisitorCount(1);
      }
    }
  }, [selectedSlotId, slots, remainingTickets, maxAllowed]);

  // Format availability text and style
  const getAvailabilityInfo = (slot) => {
    if (!slot || slot.remainingCapacity <= 0) {
      return {
        text: 'Sold Out – No tickets available',
        shortText: 'Sold Out',
        isSoldOut: true,
        badgeClass:
          'bg-rose-500/20 text-rose-600 dark:text-rose-300 border-rose-500/30',
        summaryClass:
          'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
      };
    }
    if (slot.remainingCapacity <= 5) {
      return {
        text: `Only ${slot.remainingCapacity} ticket${slot.remainingCapacity === 1 ? '' : 's'} left!`,
        shortText: `Only ${slot.remainingCapacity} left!`,
        isSoldOut: false,
        badgeClass:
          'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30',
        summaryClass:
          'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
      };
    }
    return {
      text: `${slot.remainingCapacity} tickets available`,
      shortText: `${slot.remainingCapacity} available`,
      isSoldOut: false,
      badgeClass:
        'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
      summaryClass:
        'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
    };
  };

  const selectedGuide = needGuide ? guides.find((g) => g._id === selectedGuideId) || guides[0] || null : null;
  const unitPrice = site?.entryFee || 0;
  const guideFee = selectedGuide ? Number(selectedGuide.tourFee) || 0 : 0;
  const totalPrice = unitPrice * (typeof visitorCount === 'number' ? visitorCount : 0) + guideFee;

  // Visitor count modifiers with strict whole-number enforcement
  const handleIncrement = () => {
    if (visitorCount < maxAllowed) {
      setVisitorCount((prev) => Math.min(maxAllowed, (Number(prev) || 0) + 1));
    }
  };

  const handleDecrement = () => {
    if (visitorCount > 1) {
      setVisitorCount((prev) => Math.max(1, (Number(prev) || 2) - 1));
    }
  };

  const handleCountChange = (e) => {
    const rawVal = e.target.value;
    if (rawVal === '') {
      setVisitorCount('');
      return;
    }
    const parsed = parseInt(rawVal, 10);
    if (isNaN(parsed)) return;

    if (parsed < 1) {
      setVisitorCount(1);
    } else if (parsed > maxAllowed) {
      setVisitorCount(maxAllowed);
    } else {
      setVisitorCount(parsed);
    }
  };

  const handleCountBlur = () => {
    if (visitorCount === '' || isNaN(visitorCount) || visitorCount < 1) {
      setVisitorCount(maxAllowed > 0 ? 1 : 0);
    }
  };

  // Submission handler
  const handleBooking = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      router.push(`/login?redirect=/booking/${encodeURIComponent(siteId)}`);
      return;
    }

    if (!selectedSlotId || !selectedSlot) {
      setError('Please select an available time slot.');
      return;
    }

    if (selectedSlot.remainingCapacity <= 0) {
      setError('The selected time slot is sold out. Please select another time slot.');
      return;
    }

    const countNum = parseInt(visitorCount, 10);
    if (isNaN(countNum) || countNum < 1) {
      setError('Please select a valid ticket quantity (at least 1 ticket).');
      return;
    }

    if (countNum > MAX_TICKETS_PER_BOOKING) {
      setError(`Maximum ${MAX_TICKETS_PER_BOOKING} tickets allowed per booking.`);
      return;
    }

    if (countNum > selectedSlot.remainingCapacity) {
      setError(
        `Cannot book ${countNum} tickets. Only ${selectedSlot.remainingCapacity} ticket(s) are remaining for this time slot.`
      );
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const payload = {
        siteId: site.id,
        slotId: selectedSlotId,
        date: selectedDate,
        visitorCount: countNum,
        visitorName: visitorName.trim(),
        visitorEmail: visitorEmail.trim(),
        visitorPhone: visitorPhone.trim(),
        needGuide: Boolean(needGuide && selectedGuide),
        guideId: needGuide && selectedGuide ? selectedGuide._id : null,
      };

      const res = await api.post('/bookings', payload);
      if (res.success && res.data?.booking) {
        // Refresh local availability before navigating
        await fetchSiteAndSlots(true);
        // Successfully booked! Navigate to ticket pass
        router.push(`/ticket/${res.data.booking.id}`);
      }
    } catch (err) {
      setError(err.message || 'Booking failed. Please try again.');
      // Immediately refresh live availability from database to reflect updated remaining tickets
      await fetchSiteAndSlots(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isBookingDisabled =
    isSubmitting ||
    !selectedSlotId ||
    !selectedSlot ||
    isSoldOut ||
    visitorCount < 1 ||
    visitorCount > maxAllowed;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div>
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 text-sm font-medium text-charcoal-600 dark:text-charcoal-300 hover:text-charcoal-900 dark:hover:text-ivory-50 transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4 text-gold-500 dark:text-gold-400" />
          <span>Back to Monument Details</span>
        </button>

        <h1 className="font-serif text-3xl font-bold text-charcoal-900 dark:text-ivory-50">
          Book Entry Ticket Pass
        </h1>
        <p className="mt-1 text-sm text-charcoal-600 dark:text-charcoal-300 font-light">
          Select date, time slot, and ticket quantity. Live capacity is reserved atomically in MongoDB.
        </p>
      </div>

      {/* Error Notice */}
      {error && (
        <div className="p-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs sm:text-sm flex items-start gap-3 backdrop-blur-md">
          <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-bold text-rose-800 dark:text-rose-200">Booking Notice</h4>
            <p className="mt-0.5 text-rose-700/90 dark:text-rose-300/90 leading-relaxed">{error}</p>
          </div>
        </div>
      )}

      {/* Booking Form Layout */}
      <form onSubmit={handleBooking} className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Column: Date & Slot Selection */}
        <div className="md:col-span-2 space-y-6">
          {/* Site Overview Banner */}
          <div className="glass-card p-5 sm:p-6 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-gold-600 dark:text-gold-400 uppercase tracking-widest block">
                Selected Heritage Site
              </span>
              <h2 className="font-serif text-xl font-bold text-charcoal-900 dark:text-ivory-50 mt-1">
                {site?.name || 'Loading Monument...'}
              </h2>
            </div>
            <div className="text-right">
              <span className="text-xs text-charcoal-500 dark:text-charcoal-400 block font-light">
                Official Tariff
              </span>
              <span className="text-2xl font-bold text-gold-gradient font-serif">
                {formatINR(site?.entryFee)}
              </span>
            </div>
          </div>

          {/* Date Picker */}
          <div className="glass-card p-6 rounded-2xl space-y-3">
            <label className="flex items-center gap-2 text-sm font-bold text-charcoal-900 dark:text-ivory-50">
              <CalendarIcon className="w-4 h-4 text-gold-500 dark:text-gold-400" />
              <span>1. Choose Visit Date</span>
            </label>
            <input
              type="date"
              required
              min={todayStr}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-sandstone-300 dark:border-white/[0.1] bg-sandstone-50 dark:bg-navy-950/70 text-sm font-semibold text-charcoal-900 dark:text-ivory-50 focus:outline-none focus:border-gold-500/50"
            />
            <p className="text-xs text-charcoal-500 dark:text-charcoal-400 font-light">
              Bookings are open up to 30 days in advance.
            </p>
          </div>

          {/* Time Slot Picker */}
          <div className="glass-card p-6 rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm font-bold text-charcoal-900 dark:text-ivory-50">
                <Clock className="w-4 h-4 text-gold-500 dark:text-gold-400" />
                <span>2. Select Entry Time Slot</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fetchSiteAndSlots(true)}
                  disabled={isLoading || isRefreshing}
                  className="p-1 text-charcoal-500 hover:text-gold-600 dark:text-charcoal-400 dark:hover:text-gold-400 transition-colors"
                  title="Refresh live ticket availability"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                  />
                </button>
                <span className="text-xs text-charcoal-500 dark:text-charcoal-400">
                  {slots.length} slots for {formatDate(selectedDate)}
                </span>
              </div>
            </div>

            {isLoading ? (
              <div className="space-y-3 animate-pulse">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-16 rounded-xl bg-sandstone-200 dark:bg-navy-800/60" />
                ))}
              </div>
            ) : slots.length > 0 ? (
              <div className="space-y-3">
                {slots.map((slot) => {
                  const isSelected = selectedSlotId === slot.id;
                  const isAvailable = slot.isAvailable && slot.remainingCapacity > 0;
                  const availInfo = getAvailabilityInfo(slot);

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={`w-full p-4 rounded-xl border text-left flex items-center justify-between transition-all ${
                        !isAvailable
                          ? 'opacity-50 cursor-not-allowed bg-sandstone-100/60 dark:bg-navy-950/40 border-sandstone-200 dark:border-white/[0.04]'
                          : isSelected
                          ? 'border-gold-500 bg-gold-500/10 shadow-gold-glow'
                          : 'border-sandstone-200 dark:border-white/[0.08] bg-white/80 dark:bg-navy-950/60 hover:border-gold-500/30 hover:bg-sandstone-50 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-sm font-bold text-charcoal-900 dark:text-ivory-50 font-mono">
                            {slot.slotTime}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded border uppercase tracking-wider ${availInfo.badgeClass}`}
                          >
                            {availInfo.text}
                          </span>
                        </div>
                        <p className="text-xs text-charcoal-500 dark:text-charcoal-400 font-light">
                          Total slot capacity: {slot.capacity} visitors
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <CrowdBadge crowdStatus={slot.crowdStatus} />
                        <div
                          className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                            isSelected
                              ? 'border-gold-400 bg-gold-400 text-navy-950'
                              : 'border-sandstone-300 dark:border-white/[0.2]'
                          }`}
                        >
                          {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                        </div>
                      </div>
                    </button>
                  );
                })}

                {/* Selected Slot Live Availability Callout */}
                {selectedSlot && (
                  <div
                    className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm font-medium ${
                      selectedSlot.remainingCapacity <= 0
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                        : selectedSlot.remainingCapacity <= 5
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-200'
                        : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 flex-shrink-0" />
                      <span>
                        Selected Slot:{' '}
                        <strong className="font-mono">{selectedSlot.slotTime}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span>Available Tickets:</span>
                      <span
                        className={`px-2.5 py-0.5 rounded-md font-bold border text-xs ${
                          getAvailabilityInfo(selectedSlot).badgeClass
                        }`}
                      >
                        {getAvailabilityInfo(selectedSlot).text}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-charcoal-500 dark:text-charcoal-400 font-light">
                No active time slots found for {formatDate(selectedDate)}. Please choose another date.
              </div>
            )}
          </div>

          {/* Visitor Count Selector with Maximum 6 Limit */}
          <div className="glass-card p-6 rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm font-bold text-charcoal-900 dark:text-ivory-50">
                <Users className="w-4 h-4 text-gold-500 dark:text-gold-400" />
                <span>3. Number of Visitors</span>
              </label>
              {selectedSlot && (
                <span className="text-xs font-semibold text-charcoal-600 dark:text-charcoal-300">
                  {remainingTickets > 0 ? (
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {remainingTickets} remaining
                    </span>
                  ) : (
                    <span className="text-rose-600 dark:text-rose-400 font-bold">Sold Out</span>
                  )}
                </span>
              )}
            </div>

            <div className="flex items-center justify-between p-4 bg-sandstone-50 dark:bg-navy-950/70 rounded-xl border border-sandstone-200 dark:border-white/[0.08]">
              <div>
                <p className="text-sm font-bold text-charcoal-900 dark:text-ivory-50">
                  General Admission Passes
                </p>
                <p className="text-xs text-charcoal-500 dark:text-charcoal-400 font-light">
                  {formatINR(unitPrice)} per ticket
                </p>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={handleDecrement}
                  disabled={visitorCount <= 1 || isSoldOut}
                  className="w-9 h-9 rounded-lg border border-sandstone-300 dark:border-white/[0.12] bg-white dark:bg-white/[0.04] hover:bg-sandstone-100 dark:hover:bg-white/[0.08] disabled:opacity-30 font-bold text-lg text-charcoal-900 dark:text-ivory-50 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  -
                </button>
                <input
                  type="number"
                  min="1"
                  max={maxAllowed}
                  step="1"
                  disabled={isSoldOut}
                  value={visitorCount}
                  onChange={handleCountChange}
                  onBlur={handleCountBlur}
                  className="w-14 h-9 text-center font-mono text-lg font-bold text-gold-600 dark:text-gold-300 rounded-lg border border-sandstone-300 dark:border-white/[0.12] bg-white dark:bg-white/[0.04] focus:outline-none focus:border-gold-500 disabled:opacity-30"
                />
                <button
                  type="button"
                  onClick={handleIncrement}
                  disabled={visitorCount >= maxAllowed || isSoldOut}
                  className="w-9 h-9 rounded-lg border border-sandstone-300 dark:border-white/[0.12] bg-white dark:bg-white/[0.04] hover:bg-sandstone-100 dark:hover:bg-white/[0.08] disabled:opacity-30 font-bold text-lg text-charcoal-900 dark:text-ivory-50 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  +
                </button>
              </div>
            </div>

            {/* Clear Limit & Remaining Notices */}
            <div className="space-y-1.5 text-xs">
              <p className="text-charcoal-500 dark:text-charcoal-400 font-light flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-gold-500 flex-shrink-0" />
                <span>Maximum 6 tickets allowed per booking.</span>
              </p>

              {selectedSlot && remainingTickets > 0 && remainingTickets < MAX_TICKETS_PER_BOOKING && (
                <p className="text-amber-700 dark:text-amber-300 font-medium flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                  <span>
                    Only {remainingTickets} ticket(s) remaining for this slot. Selection restricted to {maxAllowed}.
                  </span>
                </p>
              )}

              {isSoldOut && (
                <p className="text-rose-600 dark:text-rose-400 font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-500 flex-shrink-0" />
                  <span>Sold Out – No tickets available. Please choose another date or time slot.</span>
                </p>
              )}
            </div>
          </div>

          {/* Optional Certified Heritage Guide Selection */}
          <div className="glass-card p-6 rounded-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-sm font-bold text-charcoal-900 dark:text-ivory-50">
                <Compass className="w-4 h-4 text-gold-500 dark:text-gold-400" />
                <span>4. Heritage Guide &amp; Monument Escort (Optional)</span>
              </label>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-gold-500/10 text-gold-700 dark:text-gold-300 border border-gold-500/25">
                ASI Verified Guides
              </span>
            </div>
            <p className="text-xs text-charcoal-600 dark:text-charcoal-300 font-light">
              Add a verified guide to meet you at the monument gate, escort your group smoothly, and share historical insights.
            </p>

            <div className="grid grid-cols-1 gap-3">
              {/* Self-Guided Option */}
              <button
                type="button"
                onClick={() => {
                  setNeedGuide(false);
                  setSelectedGuideId('');
                }}
                className={`w-full p-4 rounded-xl border text-left flex items-center justify-between transition-all ${
                  !needGuide
                    ? 'border-gold-500 bg-gold-500/10 shadow-gold-glow'
                    : 'border-sandstone-200 dark:border-white/[0.08] bg-white/80 dark:bg-navy-950/60 hover:border-gold-500/30'
                }`}
              >
                <div>
                  <span className="text-sm font-bold text-charcoal-900 dark:text-ivory-50 block">
                    Self-Guided Visit (No Guide)
                  </span>
                  <span className="text-xs text-charcoal-500 dark:text-charcoal-400 font-light">
                    Navigate independently using digital map directions on your pass.
                  </span>
                </div>
                <span className="text-xs font-bold text-charcoal-700 dark:text-ivory-200 font-mono">
                  ₹0
                </span>
              </button>

              {/* Available Guides List */}
              {guides.map((g) => {
                const isSelected = needGuide && (selectedGuide?._id === g._id);
                return (
                  <button
                    key={g._id}
                    type="button"
                    onClick={() => {
                      setNeedGuide(true);
                      setSelectedGuideId(g._id);
                    }}
                    className={`w-full p-4 rounded-xl border text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                      isSelected
                        ? 'border-gold-500 bg-gold-500/10 shadow-gold-glow'
                        : 'border-sandstone-200 dark:border-white/[0.08] bg-white/80 dark:bg-navy-950/60 hover:border-gold-500/30'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-charcoal-900 dark:text-ivory-50">
                          {g.name}
                        </span>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                          {g.badgeId}
                        </span>
                        <span className="text-[10px] font-semibold text-charcoal-500 dark:text-charcoal-400">
                          {g.experienceYears} yrs exp
                        </span>
                      </div>
                      <p className="text-xs text-charcoal-600 dark:text-charcoal-300 font-light">
                        {g.specialty} • Languages: {(g.languages || []).join(', ')}
                      </p>
                      <p className="text-[11px] text-gold-700 dark:text-gold-300 flex items-center gap-1.5 font-medium">
                        <MapPin className="w-3 h-3 flex-shrink-0" />
                        <span>Meet at: {g.meetingPoint}</span>
                      </p>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 flex-shrink-0">
                      <span className="text-sm font-bold text-gold-600 dark:text-gold-300 font-mono">
                        {g.tourFee > 0 ? `+${formatINR(g.tourFee)}` : 'Free Escort'}
                      </span>
                      <span className="text-[10px] text-charcoal-500 dark:text-charcoal-400 flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {g.phone}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Visitor Info */}
          <div className="glass-card p-6 rounded-2xl space-y-4">
            <label className="text-sm font-bold text-charcoal-900 dark:text-ivory-50 block">
              5. Primary Visitor Contact Information
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-charcoal-600 dark:text-charcoal-300 mb-1.5 uppercase tracking-wider">
                  Full Name (as per Gov ID Proof)
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aarav Sharma"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-sandstone-300 dark:border-white/[0.1] bg-sandstone-50 dark:bg-navy-950/70 text-sm focus:outline-none focus:border-gold-500/50 text-charcoal-900 dark:text-ivory-50 placeholder-charcoal-400 dark:placeholder-charcoal-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal-600 dark:text-charcoal-300 mb-1.5 uppercase tracking-wider">
                  Email Address (for Digital Pass)
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={visitorEmail}
                  onChange={(e) => setVisitorEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-sandstone-300 dark:border-white/[0.1] bg-sandstone-50 dark:bg-navy-950/70 text-sm focus:outline-none focus:border-gold-500/50 text-charcoal-900 dark:text-ivory-50 placeholder-charcoal-400 dark:placeholder-charcoal-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal-600 dark:text-charcoal-300 mb-1.5 uppercase tracking-wider">
                  Phone Number
                </label>
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={visitorPhone}
                  onChange={(e) => setVisitorPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-sandstone-300 dark:border-white/[0.1] bg-sandstone-50 dark:bg-navy-950/70 text-sm focus:outline-none focus:border-gold-500/50 text-charcoal-900 dark:text-ivory-50 placeholder-charcoal-400 dark:placeholder-charcoal-500 font-medium"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Order Summary & Checkout Card */}
        <div className="space-y-6">
          <ThreeCard maxTilt={7} glare={true} holographic={true} className="sticky top-28 rounded-3xl">
            <div className="glass-panel-gold p-6 rounded-3xl space-y-6 shadow-glass-card">
              <h3 className="font-serif text-lg font-bold text-charcoal-900 dark:text-ivory-50 border-b border-sandstone-200 dark:border-white/[0.08] pb-3">
                Booking Summary
              </h3>

              <div className="space-y-3 text-xs text-charcoal-600 dark:text-charcoal-300 font-light">
                <div className="flex justify-between py-1 border-b border-sandstone-200 dark:border-white/[0.04]">
                  <span>Monument</span>
                  <span className="font-semibold text-charcoal-900 dark:text-ivory-100 text-right">
                    {site?.name || 'Loading...'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-sandstone-200 dark:border-white/[0.04]">
                  <span>Date</span>
                  <span className="font-semibold text-charcoal-900 dark:text-ivory-100">
                    {formatDate(selectedDate)}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-sandstone-200 dark:border-white/[0.04]">
                  <span>Time Slot</span>
                  <span className="font-semibold text-gold-600 dark:text-gold-300 font-mono">
                    {selectedSlot?.slotTime || 'Not Selected'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-sandstone-200 dark:border-white/[0.04]">
                  <span>Available Tickets</span>
                  <span className="font-semibold text-right">
                    {selectedSlot ? (
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                          getAvailabilityInfo(selectedSlot).summaryClass
                        }`}
                      >
                        {getAvailabilityInfo(selectedSlot).text}
                      </span>
                    ) : (
                      <span className="text-charcoal-400">Select a slot</span>
                    )}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-sandstone-200 dark:border-white/[0.04]">
                  <span>Selected Tickets</span>
                  <span className="font-semibold text-charcoal-900 dark:text-ivory-100 font-mono">
                    {visitorCount} Ticket(s)
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-sandstone-200 dark:border-white/[0.04]">
                  <span>Ticket Price</span>
                  <span className="text-charcoal-800 dark:text-ivory-200">
                    {formatINR(unitPrice)} each
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span>Heritage Guide</span>
                  <span className="text-charcoal-800 dark:text-ivory-200 text-right">
                    {selectedGuide
                      ? `${selectedGuide.name} (${guideFee > 0 ? formatINR(guideFee) : 'Free'})`
                      : 'Self-Guided'}
                  </span>
                </div>
              </div>

              {/* Total Price Display */}
              <div className="pt-4 border-t border-sandstone-200 dark:border-white/[0.08] flex items-baseline justify-between">
                <div>
                  <span className="text-xs uppercase font-bold text-charcoal-500 dark:text-charcoal-400 block tracking-wider">
                    Total Amount
                  </span>
                  <span className="text-2xl font-serif font-bold text-gold-gradient">
                    {formatINR(totalPrice)}
                  </span>
                </div>
                <span className="text-[11px] text-emerald-600 dark:text-emerald-300 bg-emerald-500/15 px-2.5 py-1 rounded-md font-semibold border border-emerald-500/30">
                  Official ASI Tariff
                </span>
              </div>

              {/* Submit Action */}
              {isAuthenticated ? (
                <button
                  type="submit"
                  disabled={isBookingDisabled}
                  className="btn-gold w-full py-3.5 px-6 rounded-2xl disabled:opacity-50 text-sm font-semibold flex items-center justify-center gap-2 group cursor-pointer disabled:cursor-not-allowed"
                >
                  <Ticket className="w-4 h-4 text-navy-950" />
                  <span>
                    {isSubmitting
                      ? 'Reserving Slot...'
                      : isSoldOut
                      ? 'Sold Out – Select Another Slot'
                      : 'Confirm & Generate Ticket'}
                  </span>
                </button>
              ) : (
                <Link
                  href={`/login?redirect=/booking/${encodeURIComponent(siteId)}`}
                  className="btn-gold w-full py-3.5 px-6 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4 text-navy-950" />
                  <span>Sign In to Complete Booking</span>
                </Link>
              )}

              <div className="text-[11px] text-charcoal-500 dark:text-charcoal-400 space-y-1.5 leading-relaxed font-light">
                <p className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-300">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 flex-shrink-0" />
                  <span>Immediate digital pass with cryptographic QR code.</span>
                </p>
                <p>Cancellation allowed up to slot start time.</p>
              </div>
            </div>
          </ThreeCard>
        </div>
      </form>
    </div>
  );
}
