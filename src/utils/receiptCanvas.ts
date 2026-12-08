import { StoreSettings, Transaction } from '../types/receipt';
import {
  formatDiscountPercent,
  formatNumberComma,
  formatReceiptDateTime,
} from './format';

/**
 * Renders an identical high-DPI 58mm thermal receipt image onto an offscreen canvas
 * and downloads it as a PNG file (ideal for sending to customer WhatsApp).
 */
export async function downloadReceiptPng(
  transaction: Transaction,
  settings: StoreSettings
): Promise<void> {
  const width = 440; // ~58mm at ~192dpi for ultra-crisp WhatsApp sharing
  const padX = 26;
  const contentWidth = width - padX * 2;
  const fontFamily =
    settings.fontMode === 'mono'
      ? '"IBM Plex Mono", monospace'
      : 'Arial, "Helvetica Neue", sans-serif';

  // First pass: measure height cleanly using a temp canvas
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) throw new Error('Canvas tidak didukung browser.');

  const wrapLines = (text: string, font: string, maxW: number): string[] => {
    mCtx.font = font;
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (mCtx.measureText(test).width <= maxW) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = w;
      }
    }
    if (current) lines.push(current);
    return lines.length ? lines : [''];
  };

  // Build draw instructions
  type DrawOp =
    | { type: 'text'; x: number; y: number; text: string; font: string; align?: CanvasTextAlign }
    | { type: 'dash'; y: number };

  const ops: DrawOp[] = [];
  let y = 34;

  const fontHeader = `bold 20px ${fontFamily}`;
  const fontSub = `14.5px ${fontFamily}`;
  const fontBody = `15px ${fontFamily}`;
  const fontBodyBold = `bold 15px ${fontFamily}`;
  const fontTotal = `bold 18.5px ${fontFamily}`;
  const fontFooter = `14px ${fontFamily}`;

  // Store name
  for (const line of wrapLines(settings.storeName.toUpperCase(), fontHeader, contentWidth)) {
    ops.push({ type: 'text', x: padX, y, text: line, font: fontHeader });
    y += 24;
  }

  for (const lineRaw of [
    settings.addressLine1,
    settings.addressLine2,
    settings.contactLine1,
    settings.contactLine2,
  ]) {
    if (lineRaw) {
      for (const l of wrapLines(lineRaw, fontSub, contentWidth)) {
        ops.push({ type: 'text', x: padX, y, text: l, font: fontSub });
        y += 19;
      }
    }
  }

  y += 4;
  ops.push({ type: 'dash', y });
  y += 18;

  const colColon = padX + 105;
  const colVal = padX + 115;

  const orderDt = formatReceiptDateTime(transaction.orderDate);
  const estDt = formatReceiptDateTime(transaction.estimateDate);
  const tz = transaction.timezoneLabel || settings.timezoneLabel || 'WIB';

  ops.push({ type: 'text', x: padX, y, text: 'INVOICE', font: fontBodyBold });
  ops.push({ type: 'text', x: colVal, y, text: transaction.invoiceNo, font: fontBodyBold });
  y += 20;

  ops.push({ type: 'text', x: padX, y, text: 'Tgl.Order', font: fontSub });
  ops.push({ type: 'text', x: colColon, y, text: ':', font: fontSub });
  ops.push({ type: 'text', x: colVal, y, text: orderDt.dateStr, font: fontSub });
  ops.push({
    type: 'text',
    x: width - padX,
    y,
    text: `${orderDt.timeStr}  ${tz}`,
    font: fontSub,
    align: 'right',
  });
  y += 19;

  ops.push({ type: 'text', x: padX, y, text: 'Tgl.Estimasi', font: fontSub });
  ops.push({ type: 'text', x: colColon, y, text: ':', font: fontSub });
  ops.push({ type: 'text', x: colVal, y, text: estDt.dateStr, font: fontSub });
  ops.push({
    type: 'text',
    x: width - padX,
    y,
    text: `${estDt.timeStr}  ${tz}`,
    font: fontSub,
    align: 'right',
  });
  y += 28;

  ops.push({ type: 'text', x: padX, y, text: 'Admin', font: fontSub });
  ops.push({ type: 'text', x: colColon, y, text: ':', font: fontSub });
  ops.push({ type: 'text', x: colVal, y, text: (transaction.adminName || '-').toUpperCase(), font: fontSub });
  y += 19;

  ops.push({ type: 'text', x: padX, y, text: 'Customer', font: fontSub });
  ops.push({ type: 'text', x: colColon, y, text: ':', font: fontSub });
  ops.push({ type: 'text', x: colVal, y, text: (transaction.customerName || '-').toUpperCase(), font: fontSub });
  y += 19;

  ops.push({ type: 'text', x: padX, y, text: 'No. WA', font: fontSub });
  ops.push({ type: 'text', x: colColon, y, text: ':', font: fontSub });
  ops.push({ type: 'text', x: colVal, y, text: transaction.customerWa || '-', font: fontSub });
  y += 30;

  // Items
  transaction.items.forEach((item, idx) => {
    const lineBase = item.manualSubtotal
      ? item.subtotal
      : Math.round(item.qty * item.unitPrice);

    const titleLines = wrapLines(`${idx + 1}  ${item.name.toUpperCase()}`, fontBody, contentWidth);
    for (const tl of titleLines) {
      ops.push({ type: 'text', x: padX, y, text: tl, font: fontBody });
      y += 20;
    }

    if (item.fileType) {
      ops.push({ type: 'text', x: padX + 22, y, text: item.fileType.toUpperCase(), font: fontBodyBold });
      y += 20;
    }

    if (item.note) {
      ops.push({ type: 'text', x: padX + 22, y, text: item.note, font: fontBody });
      y += 20;
    }

    y += 6;
    ops.push({
      type: 'text',
      x: padX + 34,
      y,
      text: `${item.qty} ${item.unit} x Hrg`,
      font: fontBody,
    });
    ops.push({
      type: 'text',
      x: padX + 225,
      y,
      text: `${formatNumberComma(item.unitPrice)} :`,
      font: fontBody,
      align: 'right',
    });
    ops.push({
      type: 'text',
      x: width - padX,
      y,
      text: formatNumberComma(lineBase),
      font: fontBody,
      align: 'right',
    });
    y += 21;

    ops.push({ type: 'text', x: padX + 22, y, text: 'Jasa Desain', font: fontBody });
    ops.push({
      type: 'text',
      x: width - padX,
      y,
      text: formatNumberComma(item.designFee || 0),
      font: fontBody,
      align: 'right',
    });
    y += 20;

    ops.push({ type: 'text', x: padX + 22, y, text: 'Biaya Lain-lain', font: fontBody });
    ops.push({
      type: 'text',
      x: width - padX,
      y,
      text: formatNumberComma(item.otherFee || 0),
      font: fontBody,
      align: 'right',
    });
    y += 24;
  });

  ops.push({ type: 'dash', y });
  y += 20;

  const summaryX = padX + 76;
  ops.push({ type: 'text', x: summaryX, y, text: 'Jml. Jual', font: fontBody });
  ops.push({
    type: 'text',
    x: width - padX,
    y,
    text: formatNumberComma(transaction.subtotalSales),
    font: fontBody,
    align: 'right',
  });
  y += 21;

  ops.push({ type: 'text', x: summaryX, y, text: 'Diskon', font: fontBody });
  ops.push({
    type: 'text',
    x: padX + 225,
    y,
    text: formatDiscountPercent(transaction.discountPercent),
    font: fontBody,
    align: 'right',
  });
  ops.push({
    type: 'text',
    x: width - padX,
    y,
    text: formatNumberComma(transaction.discountAmount),
    font: fontBody,
    align: 'right',
  });
  y += 14;

  ops.push({ type: 'dash', y });
  y += 24;

  ops.push({ type: 'text', x: padX + 46, y, text: 'Total Transaksi', font: fontTotal });
  ops.push({
    type: 'text',
    x: width - padX,
    y,
    text: formatNumberComma(transaction.totalTransaction),
    font: fontTotal,
    align: 'right',
  });
  y += 16;

  ops.push({ type: 'dash', y });
  y += 20;

  ops.push({ type: 'text', x: summaryX, y, text: 'Uang DP', font: fontBody });
  ops.push({
    type: 'text',
    x: width - padX,
    y,
    text: formatNumberComma(transaction.downPayment),
    font: fontBody,
    align: 'right',
  });
  y += 20;

  ops.push({ type: 'text', x: summaryX, y, text: 'Jml. Bayar', font: fontBody });
  ops.push({
    type: 'text',
    x: width - padX,
    y,
    text: formatNumberComma(transaction.paidAmount),
    font: fontBody,
    align: 'right',
  });
  y += 20;

  ops.push({ type: 'text', x: summaryX, y, text: 'Sisa / Kurang', font: fontBody });
  ops.push({
    type: 'text',
    x: width - padX,
    y,
    text: formatNumberComma(transaction.balanceDue),
    font: fontBody,
    align: 'right',
  });
  y += 14;

  ops.push({ type: 'dash', y });
  y += 20;

  for (const fLine of [
    settings.footerTransferLine1,
    settings.footerTransferLine2,
    settings.footerTransferLine3,
    settings.footerThanksLine1,
    settings.footerThanksLine2,
  ]) {
    if (fLine) {
      for (const wrapped of wrapLines(fLine, fontFooter, contentWidth)) {
        ops.push({
          type: 'text',
          x: width / 2,
          y,
          text: wrapped,
          font: fontFooter,
          align: 'center',
        });
        y += 19;
      }
    }
  }

  const totalHeight = y + 20;

  // Render to final canvas
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Gagal membuat canvas nota.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, totalHeight);
  ctx.fillStyle = '#000000';
  ctx.textBaseline = 'alphabetic';

  for (const op of ops) {
    if (op.type === 'text') {
      ctx.font = op.font;
      ctx.textAlign = op.align || 'left';
      ctx.fillText(op.text, op.x, op.y);
    } else if (op.type === 'dash') {
      const dashFont = '14px "IBM Plex Mono", "Courier New", monospace';
      ctx.font = dashFont;
      ctx.textAlign = 'left';
      const dashWidth = Math.max(1, ctx.measureText('-').width);
      const count = Math.max(20, Math.floor(contentWidth / dashWidth));
      ctx.fillText('-'.repeat(count), padX, op.y);
    }
  }

  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = `Nota-${transaction.invoiceNo}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
