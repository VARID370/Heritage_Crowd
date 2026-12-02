'use client';

import { useState } from 'react';
import { Copy, Check } from 'lucide-react';

/**
 * Reusable one-click copy button for booking reference IDs (e.g. HC-20261202-XXXX).
 */
export default function CopyReferenceButton({ reference, className = '', showLabel = true }) {
  const [copied, setCopied] = useState(false);

  if (!reference) return null;

  const handleCopy = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(reference);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = reference;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Copy ${reference}`}
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer no-print ${
        copied
          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
          : 'bg-sandstone-100/80 dark:bg-white/[0.06] border-sandstone-300 dark:border-white/[0.12] hover:border-gold-500/50 text-charcoal-700 dark:text-ivory-100'
      } ${className}`}
    >
      {copied ? (
        <>
          <Check className="w-3 h-3 text-emerald-500 dark:text-emerald-400" />
          {showLabel && <span>Copied!</span>}
        </>
      ) : (
        <>
          <Copy className="w-3 h-3 text-gold-600 dark:text-gold-400" />
          {showLabel && <span>Copy ID</span>}
        </>
      )}
    </button>
  );
}
