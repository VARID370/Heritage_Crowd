'use client';

import { useState, useRef, useCallback } from 'react';
import Image from 'next/image';
import {
  Calendar,
  Clock,
  Users,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Landmark,
  QrCode,
  Sparkles,
  Award,
  Compass,
  Phone,
  ExternalLink,
} from 'lucide-react';
import { formatINR, formatDate } from '@/lib/utils';
import CopyReferenceButton from './CopyReferenceButton';

export default function HolographicTicket3D({ ticket }) {
  const cardRef = useRef(null);
  const [coords, setCoords] = useState({ x: 50, y: 50 });
  const [isHovered, setIsHovered] = useState(false);
  const [transform, setTransform] = useState('');

  const isConfirmed = ticket.status === 'confirmed';
  const isCheckedIn = ticket.status === 'checked_in';
  const isCancelled = ticket.status === 'cancelled';

  const handleMouseMove = useCallback((e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const normX = (x / rect.width) * 2 - 1;
    const normY = (y / rect.height) * 2 - 1;

    // Gentle 3D perspective tilt
    const tiltX = -normY * 9;
    const tiltY = normX * 9;

    setCoords({
      x: (x / rect.width) * 100,
      y: (y / rect.height) * 100,
    });

    setTransform(
      `perspective(1200px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) scale3d(1.015, 1.015, 1.015)`
    );
  }, []);

  const handleMouseLeave = () => {
    setIsHovered(false);
    setTransform('perspective(1200px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: transform,
        transformStyle: 'preserve-3d',
        transition: isHovered
          ? 'transform 0.08s ease-out'
          : 'transform 0.6s cubic-bezier(0.23, 1, 0.32, 1)',
      }}
      className="relative will-change-transform ticket-container select-none group"
    >
      {/* Dynamic 3D Iridescent Hologram Sheen (ThreeUI Shader Simulation) */}
      <div
        className="pointer-events-none absolute -inset-[2px] rounded-3xl z-40 transition-opacity duration-300 opacity-0 group-hover:opacity-100"
        style={{
          background: `radial-gradient(circle 420px at ${coords.x}% ${coords.y}%, rgba(246, 205, 85, 0.4), rgba(217, 70, 239, 0.3), rgba(56, 189, 248, 0.3), transparent 70%)`,
          mixBlendMode: 'screen',
        }}
      />

      {/* Main Boarding Pass Card Structure */}
      <div
        style={{ transformStyle: 'preserve-3d' }}
        className="relative bg-white/95 dark:bg-navy-900/90 backdrop-blur-xl rounded-3xl border border-gold-500/30 dark:border-gold-400/25 shadow-2xl overflow-hidden print:shadow-none print:bg-white print:border-black print:text-black"
      >
        {/* Pass Top Banner with 3D Depth */}
        <div
          style={{ transform: 'translateZ(20px)' }}
          className="bg-gradient-to-r from-sandstone-100 via-sandstone-50 to-sandstone-100 dark:from-navy-950 dark:via-navy-900 dark:to-navy-950 p-6 sm:p-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-sandstone-200 dark:border-white/[0.08]"
        >
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 rounded-xl bg-gold-500/20 border border-gold-400/40 flex items-center justify-center text-gold-600 dark:text-gold-400 shadow-gold-glow">
              <Landmark className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-2xl font-bold tracking-tight text-charcoal-900 dark:text-ivory-50 print:text-black">
                  Heritage<span className="text-gold-600 dark:text-gold-400">Connect</span>
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono tracking-wider bg-gold-500/15 border border-gold-500/30 text-gold-700 dark:text-gold-300 font-semibold uppercase">
                  VIP Pass
                </span>
              </div>
              <p className="text-[11px] text-charcoal-500 dark:text-charcoal-400 font-mono tracking-widest uppercase mt-0.5">
                Government Verified Admission Pass
              </p>
            </div>
          </div>

          {/* Status Badge */}
          <div style={{ transform: 'translateZ(10px)' }}>
            {isConfirmed && (
              <span className="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-400/40 flex items-center gap-2 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
                <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-ping" />
                <span>Active & Valid</span>
              </span>
            )}
            {isCheckedIn && (
              <span className="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-sky-500/20 text-sky-700 dark:text-sky-300 border border-sky-400/40 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <span>Admitted / Used</span>
              </span>
            )}
            {isCancelled && (
              <span className="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-400/40 flex items-center gap-1.5">
                <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <span>Cancelled Pass</span>
              </span>
            )}
          </div>
        </div>

        {/* Pass Main Body */}
        <div className="p-6 sm:p-8 space-y-6" style={{ transform: 'translateZ(15px)' }}>
          {/* Monument Title & Booking Reference */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-sandstone-200 dark:border-white/[0.08] pb-5">
            <div>
              <span className="text-[11px] font-semibold text-gold-600 dark:text-gold-400 uppercase tracking-widest flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Designated Heritage Monument
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-charcoal-900 dark:text-ivory-50 mt-1">
                {ticket.site?.name || 'Heritage Monument'}
              </h2>
              <p className="text-xs text-charcoal-600 dark:text-charcoal-300 flex items-center gap-1.5 mt-1 font-light">
                <MapPin className="w-3.5 h-3.5 text-gold-600 dark:text-gold-400" />
                <span>{[ticket.site?.city, ticket.site?.state].filter(Boolean).join(', ') || 'India'}</span>
              </p>
            </div>

            <div className="bg-sandstone-50 dark:bg-navy-950/90 border border-gold-500/25 rounded-2xl p-4 text-right shadow-sm space-y-1.5">
              <span className="text-[10px] text-charcoal-500 dark:text-charcoal-400 uppercase tracking-widest font-semibold block">
                Cryptographic Reference
              </span>
              <div className="flex items-center justify-end gap-2">
                <span className="font-mono text-lg font-bold text-gold-600 dark:text-gold-300 tracking-wider">
                  {ticket.bookingReference}
                </span>
                <CopyReferenceButton reference={ticket.bookingReference} showLabel={false} />
              </div>
            </div>
          </div>

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-2 border-b border-sandstone-200 dark:border-white/[0.08]">
            <div className="bg-sandstone-50/60 dark:bg-navy-950/40 p-3 rounded-xl border border-sandstone-200/50 dark:border-white/[0.05]">
              <span className="text-charcoal-500 dark:text-charcoal-400 uppercase font-semibold text-[10px] tracking-wider block flex items-center gap-1">
                <Calendar className="w-3 h-3 text-gold-500" /> Visit Date
              </span>
              <span className="font-bold text-charcoal-900 dark:text-ivory-100 text-sm mt-1 block">
                {formatDate(ticket.date)}
              </span>
            </div>

            <div className="bg-sandstone-50/60 dark:bg-navy-950/40 p-3 rounded-xl border border-sandstone-200/50 dark:border-white/[0.05]">
              <span className="text-charcoal-500 dark:text-charcoal-400 uppercase font-semibold text-[10px] tracking-wider block flex items-center gap-1">
                <Clock className="w-3 h-3 text-gold-500" /> Time Slot
              </span>
              <span className="font-mono font-bold text-gold-600 dark:text-gold-300 text-sm mt-1 block">
                {ticket.slotTime}
              </span>
            </div>

            <div className="bg-sandstone-50/60 dark:bg-navy-950/40 p-3 rounded-xl border border-sandstone-200/50 dark:border-white/[0.05]">
              <span className="text-charcoal-500 dark:text-charcoal-400 uppercase font-semibold text-[10px] tracking-wider block flex items-center gap-1">
                <Users className="w-3 h-3 text-gold-500" /> Visitors
              </span>
              <span className="font-bold text-charcoal-900 dark:text-ivory-100 text-sm mt-1 block">
                {ticket.visitorCount} Person(s)
              </span>
            </div>

            <div className="bg-sandstone-50/60 dark:bg-navy-950/40 p-3 rounded-xl border border-sandstone-200/50 dark:border-white/[0.05]">
              <span className="text-charcoal-500 dark:text-charcoal-400 uppercase font-semibold text-[10px] tracking-wider block flex items-center gap-1">
                <Award className="w-3 h-3 text-emerald-500" /> Amount Paid
              </span>
              <span className="font-bold text-emerald-600 dark:text-emerald-300 text-sm mt-1 block">
                {formatINR(ticket.totalPrice)}
              </span>
            </div>
          </div>

          {/* Visitor Information */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs py-1 border-b border-sandstone-200 dark:border-white/[0.08]">
            <div>
              <span className="text-charcoal-500 dark:text-charcoal-400 uppercase font-semibold text-[10px] tracking-wider block">
                Primary Visitor
              </span>
              <span className="font-semibold text-charcoal-900 dark:text-ivory-100 text-sm mt-0.5 block">
                {ticket.visitorName}
              </span>
            </div>

            <div>
              <span className="text-charcoal-500 dark:text-charcoal-400 uppercase font-semibold text-[10px] tracking-wider block">
                Registered Contact Email
              </span>
              <span className="font-medium text-charcoal-700 dark:text-charcoal-200 text-sm mt-0.5 block">
                {ticket.visitorEmail}
              </span>
            </div>
          </div>

          {/* Assigned Heritage Guide & Navigation Section */}
          {(ticket.guide || ticket.site?.coordinates) && (
            <div className="p-4 sm:p-5 rounded-2xl bg-gold-500/[0.07] border border-gold-500/25 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              {ticket.guide ? (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gold-700 dark:text-gold-300 flex items-center gap-1">
                      <Compass className="w-3.5 h-3.5" /> Assigned Heritage Guide
                    </span>
                    {ticket.guide.badgeId && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                        {ticket.guide.badgeId}
                      </span>
                    )}
                  </div>
                  <p className="font-serif text-base font-bold text-charcoal-900 dark:text-ivory-50">
                    {ticket.guide.name}
                    {ticket.guide.languages?.length > 0 && (
                      <span className="font-sans text-xs font-normal text-charcoal-600 dark:text-charcoal-300 ml-2">
                        ({ticket.guide.languages.join(', ')})
                      </span>
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-charcoal-700 dark:text-charcoal-200">
                    {ticket.guide.meetingPoint && (
                      <span className="flex items-center gap-1 font-medium text-gold-700 dark:text-gold-300">
                        <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                        Meet at: {ticket.guide.meetingPoint}
                      </span>
                    )}
                    {ticket.guide.phone && (
                      <a
                        href={`tel:${ticket.guide.phone}`}
                        className="flex items-center gap-1 font-mono font-semibold text-charcoal-800 dark:text-ivory-100 hover:text-gold-600 dark:hover:text-gold-300 underline"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        {ticket.guide.phone}
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-gold-700 dark:text-gold-300 flex items-center gap-1">
                    <Compass className="w-3.5 h-3.5" /> Monument Navigation
                  </span>
                  <p className="text-xs text-charcoal-700 dark:text-charcoal-300 font-light">
                    Self-guided pass. Use live GPS directions to reach {ticket.site?.name}.
                  </p>
                </div>
              )}

              {ticket.site?.coordinates?.lat && ticket.site?.coordinates?.lng && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${ticket.site.coordinates.lat},${ticket.site.coordinates.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-gold px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 flex-shrink-0 no-print"
                >
                  <MapPin className="w-3.5 h-3.5 text-navy-950" />
                  <span>Directions</span>
                  <ExternalLink className="w-3 h-3 text-navy-950" />
                </a>
              )}
            </div>
          )}

          {/* 3D Holographic QR Scan Section with Laser Brackets */}
          <div
            style={{ transform: 'translateZ(25px)' }}
            className="pt-2 flex flex-col sm:flex-row items-center gap-6 bg-gradient-to-r from-sandstone-50 to-sandstone-100/50 dark:from-navy-950/90 dark:to-navy-900/60 p-6 rounded-2xl border border-gold-500/20 shadow-inner"
          >
            {/* High-Tech QR Box with Corner Targeting Brackets */}
            <div className="relative flex-shrink-0 bg-white p-4 rounded-2xl border-2 border-gold-500/40 shadow-xl text-center group/qr">
              {/* Corner Targeting Accents */}
              <div className="absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-gold-600 rounded-tl-sm pointer-events-none" />
              <div className="absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-gold-600 rounded-tr-sm pointer-events-none" />
              <div className="absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-gold-600 rounded-bl-sm pointer-events-none" />
              <div className="absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-gold-600 rounded-br-sm pointer-events-none" />

              {ticket.qrCodeDataUrl ? (
                <div className="relative">
                  <Image
                    src={ticket.qrCodeDataUrl}
                    alt={`QR Pass ${ticket.bookingReference}`}
                    width={180}
                    height={180}
                    className="mx-auto"
                  />
                  {/* Subtle Animated Holographic Laser Sweep */}
                  <div className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent animate-pulse top-1/2 opacity-75" />
                </div>
              ) : (
                <div className="w-44 h-44 flex items-center justify-center bg-gray-100 rounded-xl">
                  <QrCode className="w-16 h-16 text-gray-500" />
                </div>
              )}

              <span className="block mt-2 font-mono text-[10px] font-bold text-navy-950">
                {ticket.bookingReference}
              </span>
            </div>

            {/* Verification Instructions */}
            <div className="space-y-3 text-xs text-charcoal-600 dark:text-charcoal-300">
              <h4 className="font-serif text-sm font-bold text-charcoal-900 dark:text-ivory-100 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-gold-600 dark:text-gold-400" />
                <span>Gate Turnstile Instructions</span>
              </h4>
              <ul className="space-y-1.5 text-xs text-charcoal-600 dark:text-charcoal-300 list-disc list-inside font-light">
                <li>Present this QR pass directly on your smartphone screen at the turnstile scanner.</li>
                <li>Each pass grants verified entry for the registered visitor party of {ticket.visitorCount}.</li>
                <li>Primary visitor must carry a government photo ID matching the registered name.</li>
                <li>Strict single-entry quota enforcement prevents pass duplication exploits.</li>
              </ul>
              {isCheckedIn && ticket.checkedInAt && (
                <p className="text-xs text-sky-700 dark:text-sky-300 font-semibold bg-sky-500/15 p-2 rounded-lg border border-sky-500/30">
                  Admitted at turnstile on: {new Date(ticket.checkedInAt).toLocaleString('en-IN')}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Perforated Tear-Line Side Cutouts (Physical Stub Illusion) */}
        <div className="relative flex items-center justify-between no-print px-4 -my-2 z-30">
          <div className="w-5 h-5 rounded-full bg-ivory-50 dark:bg-navy-950 border-r border-gold-500/30 -ml-6" />
          <div className="flex-1 border-b-2 border-dashed border-sandstone-300 dark:border-white/10 mx-2" />
          <div className="w-5 h-5 rounded-full bg-ivory-50 dark:bg-navy-950 border-l border-gold-500/30 -mr-6" />
        </div>

        {/* Ticket Footer */}
        <div className="bg-sandstone-100 dark:bg-navy-950 px-6 py-3.5 border-t border-sandstone-200 dark:border-white/[0.08] text-center text-[10px] text-charcoal-500 dark:text-charcoal-400 font-mono tracking-wider">
          Archaeological Survey of India Certified • HeritageConnect Digital Turnstile Pass • Powered by ThreeUI Experience
        </div>
      </div>
    </div>
  );
}
