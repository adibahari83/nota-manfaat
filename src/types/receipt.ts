export interface ReceiptItem {
  id: string;
  name: string;
  fileType: string;
  note: string;
  qty: number;
  unit: string;
  unitPrice: number;
  subtotal: number;
  manualSubtotal: boolean;
  designFee: number;
  otherFee: number;
}

export type PaymentStatus = 'lunas' | 'dp' | 'belum_bayar';

export interface Transaction {
  id: string;
  invoiceNo: string;
  orderDate: string; // ISO datetime string e.g. "2026-12-02T09:19"
  estimateDate: string; // ISO datetime string e.g. "2026-12-02T09:19"
  timezoneLabel: string; // e.g. "WIB"
  adminName: string;
  customerName: string;
  customerWa: string;
  items: ReceiptItem[];
  subtotalSales: number; // Jml. Jual
  discountPercent: number; // Diskon %
  discountAmount: number; // Diskon nominal
  totalTransaction: number; // Total Transaksi
  downPayment: number; // Uang DP
  paidAmount: number; // Jml. Bayar
  balanceDue: number; // Sisa / Kurang = (downPayment + paidAmount) - totalTransaction
  paymentStatus: PaymentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  id: string;
  storeName: string;
  addressLine1: string;
  addressLine2: string;
  contactLine1: string;
  contactLine2: string;
  footerTransferLine1: string;
  footerTransferLine2: string;
  footerTransferLine3: string;
  footerThanksLine1: string;
  footerThanksLine2: string;
  defaultAdmin: string;
  timezoneLabel: string;
  invoicePrefix: string;
  paperWidthMm: number;
  printableWidthMm: number;
  paddingTopMm: number;
  paddingBottomMm: number;
  fontMode: 'sans' | 'mono';
  fontScale: number;
}

export interface CatalogItem {
  id: string;
  name: string;
  defaultFileType: string;
  defaultNote: string;
  unit: string;
  unitPrice: number;
  category: string;
}

export type AppView = 'editor' | 'history' | 'catalog' | 'settings';
