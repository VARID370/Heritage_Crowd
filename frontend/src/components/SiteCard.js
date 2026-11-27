'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { MapPin, Ticket, Compass, ArrowRight, Sparkles } from 'lucide-react';
import CrowdBadge from './CrowdBadge';
import ThreeCard from './ThreeCard';
import { formatINR } from '@/lib/utils';

export default function SiteCard({ site }) {
  const [imageError, setImageError] = useState(false);

  // Fallback neutral architectural illustration if remote image fails or is missing
  const fallbackImage = '/placeholder-monument.svg';

  const siteLink = `/sites/${encodeURIComponent(site.osmId)}`;
  const bookingLink = site.isBookable && site.bookableSiteId
    ? `/booking/${site.bookableSiteId}`
    : siteLink;

  const categoryLabels = {
    fort: 'Historic Fort',
    palace: 'Royal Palace',
    monument: 'Monument',
    archaeological_site: 'Archaeological Site',
    temple_heritage: 'Heritage Temple',
    historic: 'Historic Landmark',
    other: 'Heritage Structure',
  };

  // Crowd status glow styles (ThreeUI reactive lighting)
  const crowdGlowStyles = {
    low: 'shadow-[0_0_20px_-5px_rgba(16,185,129,0.25)] border-emerald-500/20',
    moderate: 'shadow-[0_0_20px_-5px_rgba(245,158,11,0.25)] border-amber-500/20',
    high: 'shadow-[0_0_20px_-5px_rgba(249,115,22,0.25)] border-orange-500/20',
    peak: 'shadow-[0_0_20px_-5px_rgba(239,68,68,0.3)] border-rose-500/30',
  };

  return (
    <ThreeCard
      maxTilt={10}
      scale={1.02}
      glare={true}
      holographic={site.isBookable}
      className="h-full rounded-2xl"
    >
      <div className={`relative h-full bg-white/85 dark:bg-navy-900/75 backdrop-blur-md rounded-2xl border border-sandstone-200 dark:border-white/[0.08] hover:border-sandstone-400 dark:hover:border-gold-500/40 overflow-hidden shadow-sm dark:shadow-glass-card hover:shadow-2xl dark:hover:shadow-[0_20px_45px_-10px_rgba(0,0,0,0.85),0_0_30px_rgba(230,168,23,0.2)] transition-colors duration-300 flex flex-col justify-between ${crowdGlowStyles[site.crowdStatus] || ''}`}>
        
        {/* Top 3D Image Container */}
        <div
          className="relative h-56 w-full bg-sandstone-200 dark:bg-navy-950 overflow-hidden"
          style={{ transform: 'translateZ(18px)', transformStyle: 'preserve-3d' }}
        >
          <Image
            src={imageError || !site.imageUrl ? fallbackImage : site.imageUrl}
            alt={site.name}
            fill
            unoptimized
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover group-hover:scale-108 transition-transform duration-700 brightness-95 dark:brightness-90 group-hover:brightness-100"
            onError={() => setImageError(true)}
          />
          {/* Cinematic gradient vignette */}
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/85 via-charcoal-950/30 to-transparent dark:from-navy-950 dark:via-navy-950/45" />

          {/* Top Badges with 3D Depth */}
          <div
            className="absolute top-3.5 left-3.5 right-3.5 flex justify-between items-center gap-2"
            style={{ transform: 'translateZ(25px)' }}
          >
            <span className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-white/95 dark:bg-navy-950/85 backdrop-blur-md text-charcoal-800 dark:text-gold-300 border border-sandstone-200/50 dark:border-gold-400/25 shadow-sm">
              {categoryLabels[site.category] || 'Heritage Site'}
            </span>

            {site.isBookable ? (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-600/95 dark:bg-emerald-500/25 border border-emerald-400/35 backdrop-blur-md text-white dark:text-emerald-300 shadow-sm flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-white dark:bg-emerald-400 animate-pulse" />
                <Ticket className="w-3.5 h-3.5" /> Bookable
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-charcoal-900/85 dark:bg-navy-900/85 border border-white/10 backdrop-blur-md text-ivory-100 dark:text-charcoal-300 shadow-sm flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-gold-400" /> Explore Only
              </span>
            )}
          </div>

          {/* Bottom overlay with location */}
          <div
            className="absolute bottom-3 left-3.5 right-3.5 text-white"
            style={{ transform: 'translateZ(20px)' }}
          >
            <p className="flex items-center text-xs text-ivory-100 drop-shadow">
              <MapPin className="w-3.5 h-3.5 mr-1.5 text-gold-400 flex-shrink-0" />
              <span className="truncate font-medium">
                {[site.city, site.state].filter(Boolean).join(', ') || 'India'}
              </span>
            </p>
          </div>
        </div>

        {/* Content Container */}
        <div
          className="p-5 flex-1 flex flex-col justify-between space-y-4"
          style={{ transform: 'translateZ(12px)' }}
        >
          <div className="space-y-2">
            <Link href={siteLink} className="block group/title">
              <h3 className="font-serif text-lg font-bold text-charcoal-900 dark:text-ivory-50 group-hover/title:text-sandstone-700 dark:group-hover/title:text-gold-300 transition-colors line-clamp-1">
                {site.name}
              </h3>
            </Link>
            <p className="text-xs text-charcoal-600 dark:text-charcoal-300 line-clamp-2 leading-relaxed font-light">
              {site.description || 'Verified archaeological landmark recorded on OpenStreetMap.'}
            </p>
          </div>

          {/* Crowd Indicator & Entry Fee */}
          <div className="pt-3 border-t border-sandstone-100 dark:border-white/[0.08] flex items-center justify-between">
            <CrowdBadge crowdStatus={site.crowdStatus} />
            <div className="text-right">
              <span className="text-[10px] text-charcoal-500 dark:text-charcoal-400 block uppercase tracking-wider font-semibold">Entry Fee</span>
              <span className="text-sm font-bold text-charcoal-900 dark:text-ivory-100">
                {site.isBookable && typeof site.entryFee === 'number'
                  ? formatINR(site.entryFee)
                  : 'Free / Direct Visit'}
              </span>
            </div>
          </div>

          {/* Action Button with 3D Depth Pop */}
          <div className="pt-1" style={{ transform: 'translateZ(22px)' }}>
            {site.isBookable ? (
              <Link
                href={bookingLink}
                className="btn-gold w-full py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 group-hover:shadow-gold-glow transition-all"
              >
                <span>Book Priority Pass</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
            ) : (
              <Link
                href={siteLink}
                className="w-full py-2.5 px-4 rounded-xl border border-sandstone-300 dark:border-white/[0.12] hover:border-sandstone-400 dark:hover:border-gold-400/40 bg-sandstone-50 dark:bg-white/[0.04] hover:bg-sandstone-100 dark:hover:bg-white/[0.08] text-charcoal-800 dark:text-ivory-100 text-sm font-medium flex items-center justify-center gap-2 transition-all"
              >
                <span>Explore Monument</span>
                <ArrowRight className="w-4 h-4 text-sandstone-600 dark:text-gold-400 transition-transform group-hover:translate-x-1" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </ThreeCard>
  );
}
