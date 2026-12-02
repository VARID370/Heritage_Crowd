'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Printer,
  ArrowLeft,
  AlertTriangle,
  Download,
  Share2,
} from 'lucide-react';
import { api } from '@/lib/api';
import { downloadTicketAsPng } from '@/lib/downloadTicket';
import HolographicTicket3D from '@/components/HolographicTicket3D';

export default function TicketPassPage() {
  const { bookingId } = useParams();
  const router = useRouter();

  const [ticket, setTicket] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTicket = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const decodedId = decodeURIComponent(bookingId);
        const res = await api.get(`/bookings/${encodeURIComponent(decodedId)}`);
        if (res.success && res.data) {
          setTicket(res.data);
        } else {
          setError('Ticket not found or access denied.');
        }
      } catch (err) {
        setError(err.message || 'Could not load ticket pass.');
      } finally {
        setIsLoading(false);
      }
    };

    if (bookingId) {
      fetchTicket();
    }
  }, [bookingId]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = async () => {
    if (!ticket) return;
    setIsDownloading(true);
    try {
      await downloadTicketAsPng(ticket);
    } catch (err) {
      console.error('Failed to download ticket:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 space-y-6 animate-pulse">
        <div className="h-8 w-40 bg-sandstone-200 dark:bg-navy-800/80 rounded-xl" />
        <div className="h-[520px] bg-sandstone-100 dark:bg-navy-900/60 rounded-3xl border border-sandstone-200 dark:border-white/[0.06]" />
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center mx-auto text-amber-500 dark:text-amber-400 shadow-gold-glow">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h2 className="font-serif text-2xl font-bold text-charcoal-900 dark:text-ivory-50">
          Ticket Not Found
        </h2>
        <p className="text-sm text-charcoal-600 dark:text-charcoal-300 font-light leading-relaxed">
          {error || 'Unable to locate ticket pass.'}
        </p>
        <Link
          href="/my-bookings"
          className="btn-gold inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold mt-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Go to My Bookings</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Action Bar (Hidden on print) */}
      <div className="flex items-center justify-between no-print">
        <Link
          href="/my-bookings"
          className="inline-flex items-center gap-2 text-sm font-medium text-charcoal-600 dark:text-charcoal-300 hover:text-charcoal-900 dark:hover:text-ivory-50 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-gold-500 dark:text-gold-400" />
          <span>Back to My Bookings</span>
        </Link>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={isDownloading}
            onClick={handleDownload}
            className="px-4 py-2.5 rounded-xl border border-gold-500/40 bg-gold-500/10 hover:bg-gold-500/20 text-gold-700 dark:text-gold-300 text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{isDownloading ? 'Preparing...' : 'Download PNG'}</span>
          </button>

          <button
            onClick={handlePrint}
            className="btn-gold px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm"
          >
            <Printer className="w-4 h-4 text-navy-950" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* 3D Holographic Interactive Admission Pass */}
      <HolographicTicket3D ticket={ticket} />
    </div>
  );
}
