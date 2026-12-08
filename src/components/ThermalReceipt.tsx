import React from 'react';
import { StoreSettings, Transaction } from '../types/receipt';
import {
  formatDiscountPercent,
  formatNumberComma,
  formatReceiptDateTime,
} from '../utils/format';

interface ThermalReceiptProps {
  transaction: Transaction;
  settings: StoreSettings;
  scale?: number;
  forPrint?: boolean;
}

const DASH_LINE = '----------------------------------------------------------------';

const ReceiptDivider: React.FC<{ fontScale?: number; className?: string }> = ({
  fontScale = 1,
  className = 'my-1',
}) => (
  <div
    className={`receipt-font-mono w-full overflow-hidden whitespace-nowrap leading-none font-normal text-black select-none ${className}`}
    style={{ fontSize: `${9 * fontScale}px`, letterSpacing: '0em' }}
    aria-hidden="true"
  >
    {DASH_LINE}
  </div>
);

export const ThermalReceipt: React.FC<ThermalReceiptProps> = ({
  transaction,
  settings,
  scale = 1,
  forPrint = false,
}) => {
  const orderDt = formatReceiptDateTime(transaction.orderDate);
  const estDt = formatReceiptDateTime(transaction.estimateDate);
  const tz = transaction.timezoneLabel || settings.timezoneLabel || 'WIB';

  const paperWidth = settings.paperWidthMm || 58;
  const printableWidth = Math.min(paperWidth, settings.printableWidthMm || 50);
  const sidePaddingMm = Math.max(1.5, (paperWidth - printableWidth) / 2);
  const fontScale = settings.fontScale || 1;
  const baseFontPx = 10.5 * fontScale;

  const fontClass =
    settings.fontMode === 'mono' ? 'receipt-font-mono' : 'receipt-font-sans';

  const containerStyle: React.CSSProperties = {
    width: `${paperWidth}mm`,
    paddingLeft: `${sidePaddingMm}mm`,
    paddingRight: `${sidePaddingMm}mm`,
    paddingTop: `${settings.paddingTopMm ?? 10}mm`,
    paddingBottom: `${settings.paddingBottomMm ?? 10}mm`,
    fontSize: `${baseFontPx}px`,
    lineHeight: 1.28,
    color: '#000000',
    backgroundColor: '#ffffff',
    transform: !forPrint && scale !== 1 ? `scale(${scale})` : undefined,
    transformOrigin: 'top center',
  };

  return (
    <div
      className={`${fontClass} select-text text-black bg-white ${
        forPrint ? '' : 'shadow-[0_4px_20px_rgba(15,23,42,0.12)]'
      }`}
      style={containerStyle}
    >
      {/* Header Toko */}
      <div className="mb-1">
        <div
          className="font-bold uppercase tracking-tight leading-tight"
          style={{ fontSize: `${12.5 * fontScale}px` }}
        >
          {settings.storeName}
        </div>
        <div className="mt-0.5 leading-[1.22]" style={{ fontSize: `${9.8 * fontScale}px` }}>
          {settings.addressLine1 && <div>{settings.addressLine1}</div>}
          {settings.addressLine2 && <div>{settings.addressLine2}</div>}
          {settings.contactLine1 && <div>{settings.contactLine1}</div>}
          {settings.contactLine2 && <div className="break-all">{settings.contactLine2}</div>}
        </div>
      </div>

      {/* Divider */}
      <ReceiptDivider fontScale={fontScale} className="my-1" />

      {/* Invoice & Order Info */}
      <div style={{ fontSize: `${9.8 * fontScale}px` }} className="leading-[1.3]">
        <div className="flex items-baseline font-bold">
          <span className="w-[18.5mm] shrink-0">INVOICE</span>
          <span className="w-[2mm] shrink-0"></span>
          <span className="flex-1 break-all">{transaction.invoiceNo}</span>
        </div>

        <div className="flex items-baseline">
          <span className="w-[18.5mm] shrink-0">Tgl.Order</span>
          <span className="w-[2mm] shrink-0 text-center">:</span>
          <span className="flex-1 flex justify-between whitespace-nowrap">
            <span>{orderDt.dateStr}</span>
            <span>
              {orderDt.timeStr} &nbsp;{tz}
            </span>
          </span>
        </div>

        <div className="flex items-baseline">
          <span className="w-[18.5mm] shrink-0">Tgl.Estimasi</span>
          <span className="w-[2mm] shrink-0 text-center">:</span>
          <span className="flex-1 flex justify-between whitespace-nowrap">
            <span>{estDt.dateStr}</span>
            <span>
              {estDt.timeStr} &nbsp;{tz}
            </span>
          </span>
        </div>

        <div className="mt-2 flex items-baseline">
          <span className="w-[18.5mm] shrink-0">Admin</span>
          <span className="w-[2mm] shrink-0 text-center">:</span>
          <span className="flex-1 uppercase break-words">{transaction.adminName || '-'}</span>
        </div>

        <div className="flex items-baseline">
          <span className="w-[18.5mm] shrink-0">Customer</span>
          <span className="w-[2mm] shrink-0 text-center">:</span>
          <span className="flex-1 uppercase break-words">{transaction.customerName || '-'}</span>
        </div>

        <div className="flex items-baseline">
          <span className="w-[18.5mm] shrink-0">No. WA</span>
          <span className="w-[2mm] shrink-0 text-center">:</span>
          <span className="flex-1 break-all">{transaction.customerWa || '-'}</span>
        </div>
      </div>

      {/* Items List */}
      <div className="mt-3 space-y-2.5" style={{ fontSize: `${10 * fontScale}px` }}>
        {transaction.items.map((item, idx) => {
          const lineBase = item.manualSubtotal
            ? item.subtotal
            : Math.round(item.qty * item.unitPrice);

          return (
            <div key={item.id} className="leading-[1.3]">
              {/* Nomor + Nama Item */}
              <div className="flex items-start gap-1.5 uppercase">
                <span className="shrink-0">{idx + 1}</span>
                <span className="flex-1 break-words">{item.name}</span>
              </div>

              {/* Format / File (Bold) */}
              {item.fileType && (
                <div className="pl-[3.5mm] font-bold uppercase">{item.fileType}</div>
              )}

              {/* Catatan / Sub-info */}
              {item.note && <div className="pl-[3.5mm]">{item.note}</div>}

              {/* Qty x Hrg : Subtotal */}
              <div className="mt-1.5 pl-[5mm] flex items-baseline justify-between gap-1">
                <span className="whitespace-nowrap">
                  {item.qty} {item.unit} x Hrg
                </span>
                <span className="whitespace-nowrap">
                  {formatNumberComma(item.unitPrice)} :
                </span>
                <span className="text-right font-normal min-w-[12mm]">
                  {formatNumberComma(lineBase)}
                </span>
              </div>

              {/* Jasa Desain & Biaya Lain */}
              <div className="pl-[3.5mm] flex items-baseline justify-between">
                <span>Jasa Desain</span>
                <span className="text-right">{formatNumberComma(item.designFee || 0)}</span>
              </div>
              <div className="pl-[3.5mm] flex items-baseline justify-between">
                <span>Biaya Lain-lain</span>
                <span className="text-right">{formatNumberComma(item.otherFee || 0)}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Divider */}
      <ReceiptDivider fontScale={fontScale} />

      {/* Jml. Jual & Diskon */}
      <div className="pl-[10.5mm] space-y-0.5 leading-[1.3]" style={{ fontSize: `${10 * fontScale}px` }}>
        <div className="flex items-baseline justify-between">
          <span>Jml. Jual</span>
          <span className="text-right">{formatNumberComma(transaction.subtotalSales)}</span>
        </div>
        <div className="flex items-baseline justify-between">
          <span>Diskon</span>
          <span>{formatDiscountPercent(transaction.discountPercent)}</span>
          <span className="text-right min-w-[8mm]">
            {formatNumberComma(transaction.discountAmount)}
          </span>
        </div>
      </div>

      {/* Divider */}
      <ReceiptDivider fontScale={fontScale} />

      {/* Total Transaksi (Bold / Lebih Besar) */}
      <div
        className="pl-[6.5mm] flex items-baseline justify-between font-bold leading-[1.25] py-0.5"
        style={{ fontSize: `${12 * fontScale}px` }}
      >
        <span>Total Transaksi</span>
        <span className="text-right">{formatNumberComma(transaction.totalTransaction)}</span>
      </div>

      {/* Divider */}
      <ReceiptDivider fontScale={fontScale} />

      {/* Payment Breakdown */}
      <div className="pl-[10.5mm] space-y-0.5 leading-[1.3]" style={{ fontSize: `${10 * fontScale}px` }}>
        <div className="flex items-baseline justify-between">
          <span>Uang DP</span>
          <span className="text-right">{formatNumberComma(transaction.downPayment)}</span>
        </div>
        <div className="flex items-baseline justify-between">
          <span>Jml. Bayar</span>
          <span className="text-right">{formatNumberComma(transaction.paidAmount)}</span>
        </div>
        <div className="flex items-baseline justify-between">
          <span>Sisa / Kurang</span>
          <span className="text-right">{formatNumberComma(transaction.balanceDue)}</span>
        </div>
      </div>

      {/* Divider */}
      <ReceiptDivider fontScale={fontScale} />

      {/* Footer Info Rekening & Ucapan */}
      <div
        className="text-center leading-[1.3] pt-0.5 space-y-0.5"
        style={{ fontSize: `${9.6 * fontScale}px` }}
      >
        {settings.footerTransferLine1 && <div>{settings.footerTransferLine1}</div>}
        {settings.footerTransferLine2 && <div>{settings.footerTransferLine2}</div>}
        {settings.footerTransferLine3 && <div>{settings.footerTransferLine3}</div>}
        {settings.footerThanksLine1 && <div>{settings.footerThanksLine1}</div>}
        {settings.footerThanksLine2 && <div>{settings.footerThanksLine2}</div>}
      </div>
    </div>
  );
};
