import { formatINR, formatDate } from './utils';

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

const drawRoundedRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
};

const fitText = (ctx, text, maxWidth) => {
  if (!text) return '';
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 3 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}...`;
};

/**
 * Render a standalone PNG digital ticket pass with embedded QR code and trigger download.
 */
export async function downloadTicketAsPng(ticket) {
  if (!ticket) {
    throw new Error('Ticket details unavailable for download.');
  }

  const width = 1040;
  const height = ticket.guide ? 680 : 580;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Background
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#090F1E');
  bgGrad.addColorStop(1, '#111A30');
  ctx.fillStyle = bgGrad;
  drawRoundedRect(ctx, 0, 0, width, height, 28);
  ctx.fill();

  // Outer gold border
  ctx.strokeStyle = 'rgba(230, 168, 23, 0.55)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 12, 12, width - 24, height - 24, 22);
  ctx.stroke();

  // Top Header Strip
  ctx.fillStyle = 'rgba(230, 168, 23, 0.1)';
  drawRoundedRect(ctx, 24, 24, width - 48, 86, 16);
  ctx.fill();

  ctx.fillStyle = '#F6CD55';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('HeritageConnect', 48, 66);

  ctx.fillStyle = '#9CA3AF';
  ctx.font = '600 13px monospace';
  ctx.fillText('GOVERNMENT VERIFIED MONUMENT ADMISSION PASS', 48, 92);

  // Status Pill
  const statusMap = {
    confirmed: { label: 'ACTIVE & VALID', bg: 'rgba(16, 185, 129, 0.2)', fg: '#6EE7B7', border: '#10B981' },
    checked_in: { label: 'ADMITTED / USED', bg: 'rgba(14, 165, 233, 0.2)', fg: '#7DD3FC', border: '#38BDF8' },
    cancelled: { label: 'CANCELLED', bg: 'rgba(244, 63, 94, 0.2)', fg: '#FDA4AF', border: '#F43F5E' },
  };
  const st = statusMap[ticket.status] || statusMap.confirmed;
  ctx.fillStyle = st.bg;
  ctx.strokeStyle = st.border;
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, width - 240, 44, 192, 42, 21);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = st.fg;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(st.label, width - 144, 70);
  ctx.textAlign = 'left';

  // Monument Title & Location
  ctx.fillStyle = '#E6A817';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('DESIGNATED HERITAGE MONUMENT', 48, 150);

  ctx.fillStyle = '#F9FAFB';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(fitText(ctx, ticket.site?.name || 'Heritage Monument', 600), 48, 190);

  const locationStr = [ticket.site?.city, ticket.site?.state].filter(Boolean).join(', ') || 'India';
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '16px sans-serif';
  ctx.fillText(locationStr, 48, 220);

  // Info Cards Grid (2x2 on left)
  const fields = [
    { label: 'BOOKING REFERENCE', value: ticket.bookingReference || 'N/A', color: '#F6CD55' },
    { label: 'VISIT DATE', value: formatDate(ticket.date), color: '#F9FAFB' },
    { label: 'TIME SLOT', value: ticket.slotTime || 'N/A', color: '#F6CD55' },
    { label: 'VISITORS & FEE', value: `${ticket.visitorCount} Person(s) • ${formatINR(ticket.totalPrice)}`, color: '#6EE7B7' },
  ];

  fields.forEach((f, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const fx = 48 + col * 310;
    const fy = 250 + row * 82;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.lineWidth = 1;
    drawRoundedRect(ctx, fx, fy, 292, 68, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(f.label, fx + 16, fy + 24);

    ctx.fillStyle = f.color;
    ctx.font = 'bold 18px monospace';
    ctx.fillText(fitText(ctx, f.value, 260), fx + 16, fy + 50);
  });

  // Visitor Details Row
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('PRIMARY VISITOR', 48, 438);
  ctx.fillText('REGISTERED EMAIL', 358, 438);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(fitText(ctx, ticket.visitorName || '', 290), 48, 464);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '15px sans-serif';
  ctx.fillText(fitText(ctx, ticket.visitorEmail || '', 290), 358, 464);

  // Assigned Heritage Guide Section (if present)
  if (ticket.guide) {
    ctx.fillStyle = 'rgba(230, 168, 23, 0.1)';
    ctx.strokeStyle = 'rgba(230, 168, 23, 0.35)';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, 48, 492, 602, 108, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F6CD55';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(
      `ASSIGNED HERITAGE GUIDE (${ticket.guide.badgeId || 'CERTIFIED'})`,
      66,
      518
    );

    ctx.fillStyle = '#F9FAFB';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(
      fitText(
        ctx,
        `${ticket.guide.name}  •  ${ticket.guide.phone || ''}`,
        566
      ),
      66,
      548
    );

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '14px sans-serif';
    ctx.fillText(
      fitText(ctx, `Meet at: ${ticket.guide.meetingPoint || 'Main Entry Gate'}`, 566),
      66,
      578
    );
  }

  // Right Side QR Container
  const qrBoxX = width - 332;
  const qrBoxY = 148;
  const qrBoxW = 284;
  const qrBoxH = 340;

  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxW, qrBoxH, 20);
  ctx.fill();

  if (ticket.qrCodeDataUrl) {
    try {
      const qrImg = await loadImage(ticket.qrCodeDataUrl);
      ctx.drawImage(qrImg, qrBoxX + 32, qrBoxY + 26, 220, 220);
    } catch (e) {
      // Fallback text if image fails
      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('QR VERIFICATION CODE', qrBoxX + qrBoxW / 2, qrBoxY + 140);
      ctx.textAlign = 'left';
    }
  }

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(ticket.bookingReference || '', qrBoxX + qrBoxW / 2, qrBoxY + 282);

  ctx.fillStyle = '#475569';
  ctx.font = '12px sans-serif';
  ctx.fillText('Scan at monument gate turnstile', qrBoxX + qrBoxW / 2, qrBoxY + 310);
  ctx.textAlign = 'left';

  // Footer
  ctx.fillStyle = '#64748B';
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    'Archaeological Survey of India Certified • Carry matching Government Photo ID • Single-entry QR enforcement',
    width / 2,
    height - 34
  );

  // Trigger file download
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `HeritageConnect-Pass-${ticket.bookingReference || ticket.id || 'ticket'}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
