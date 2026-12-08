import { PaymentStatus, ReceiptItem, Transaction } from '../types/receipt';

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Formats integer numbers with comma thousands separator matching the photo:
 * 10000 -> "10,000"
 * -10000 -> "-10,000"
 */
export function formatNumberComma(value: number): string {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  const abs = Math.abs(rounded);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return rounded < 0 ? `-${formatted}` : formatted;
}

/**
 * Formats rupiah for dashboard displays (e.g. "Rp 10,000")
 */
export function formatRupiah(value: number): string {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  const abs = Math.abs(rounded);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return rounded < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

/**
 * Formats discount percentage with 1 decimal place like "0.0 %"
 */
export function formatDiscountPercent(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(1)} %`;
}

/**
 * Formats ISO/local datetime string "2026-12-02T09:19" ->
 * { dateStr: "02 Dec 2026", timeStr: "09:19" }
 */
export function formatReceiptDateTime(isoLike: string): {
  dateStr: string;
  timeStr: string;
} {
  if (!isoLike) {
    const now = new Date();
    return formatDateObj(now);
  }

  // Handle "YYYY-MM-DDTHH:mm" cleanly without timezone shifts
  const match = isoLike.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (match) {
    const year = match[1];
    const monthIdx = Math.max(0, Math.min(11, parseInt(match[2], 10) - 1));
    const day = match[3];
    const hh = match[4];
    const mm = match[5];
    return {
      dateStr: `${day} ${MONTHS_SHORT[monthIdx]} ${year}`,
      timeStr: `${hh}:${mm}`,
    };
  }

  const parsed = new Date(isoLike);
  if (Number.isNaN(parsed.getTime())) {
    return formatDateObj(new Date());
  }
  return formatDateObj(parsed);
}

function formatDateObj(d: Date): { dateStr: string; timeStr: string } {
  const day = String(d.getDate()).padStart(2, '0');
  const mon = MONTHS_SHORT[d.getMonth()];
  const year = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return {
    dateStr: `${day} ${mon} ${year}`,
    timeStr: `${hh}:${mm}`,
  };
}

export function toLocalDateTimeInputValue(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hh}:${mm}`;
}

export function generateInvoiceNumber(
  existingTransactions: Transaction[],
  prefix: string = 'SO',
  date: Date = new Date()
): string {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const basePrefix = `${prefix}${yy}${mm}-`;

  let maxSeq = 0;
  for (const tx of existingTransactions) {
    if (tx.invoiceNo && tx.invoiceNo.startsWith(basePrefix)) {
      const suffix = tx.invoiceNo.slice(basePrefix.length);
      const parsed = parseInt(suffix, 10);
      if (!Number.isNaN(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }

  const nextSeq = String(maxSeq + 1).padStart(5, '0');
  return `${basePrefix}${nextSeq}`;
}

export function computeItemTotal(item: ReceiptItem): number {
  const lineBase = item.manualSubtotal
    ? item.subtotal
    : Math.round(item.qty * item.unitPrice);
  return lineBase + (item.designFee || 0) + (item.otherFee || 0);
}

export function computeTransactionTotals(
  items: ReceiptItem[],
  discountPercent: number,
  downPayment: number,
  paidAmount: number
): {
  subtotalSales: number;
  discountAmount: number;
  totalTransaction: number;
  balanceDue: number;
  paymentStatus: PaymentStatus;
} {
  const subtotalSales = items.reduce((sum, item) => sum + computeItemTotal(item), 0);
  const safePercent = Math.max(0, Math.min(100, Number.isFinite(discountPercent) ? discountPercent : 0));
  const discountAmount = Math.round((subtotalSales * safePercent) / 100);
  const totalTransaction = Math.max(0, subtotalSales - discountAmount);
  const totalPaid = (downPayment || 0) + (paidAmount || 0);
  const balanceDue = totalPaid - totalTransaction;

  let paymentStatus: PaymentStatus = 'belum_bayar';
  if (totalTransaction === 0 || balanceDue >= 0) {
    paymentStatus = 'lunas';
  } else if (totalPaid > 0) {
    paymentStatus = 'dp';
  }

  return {
    subtotalSales,
    discountAmount,
    totalTransaction,
    balanceDue,
    paymentStatus,
  };
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function normalizeWaPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('62')) {
    return digits;
  }
  return `62${digits}`;
}
