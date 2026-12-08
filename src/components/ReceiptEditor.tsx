import React, { useMemo, useState } from 'react';
import {
  Bluetooth,
  Copy,
  Download,
  FilePlus2,
  Plus,
  Printer,
  Save,
  Trash2,
  ZoomIn,
} from 'lucide-react';
import { CatalogItem, ReceiptItem, StoreSettings, Transaction } from '../types/receipt';
import {
  computeItemTotal,
  computeTransactionTotals,
  createId,
  formatNumberComma,
  formatRupiah,
  normalizeWaPhone,
  toLocalDateTimeInputValue,
} from '../utils/format';
import { ThermalReceipt } from './ThermalReceipt';

interface ReceiptEditorProps {
  transaction: Transaction;
  settings: StoreSettings;
  catalog: CatalogItem[];
  isEditingExisting: boolean;
  isPrintingBluetooth: boolean;
  bluetoothPrinterName: string | null;
  onChange: (updated: Transaction) => void;
  onSave: (tx: Transaction) => Promise<void>;
  onSaveAndPrint: (tx: Transaction) => Promise<void>;
  onPrintBluetooth: (tx: Transaction) => Promise<void>;
  onDownloadPng: (tx: Transaction) => Promise<void>;
  onNewReceipt: () => void;
  onLoadPhotoSample: () => void;
  onGenerateNextInvoice: () => string;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const ReceiptEditor: React.FC<ReceiptEditorProps> = ({
  transaction,
  settings,
  catalog,
  isEditingExisting,
  isPrintingBluetooth,
  bluetoothPrinterName,
  onChange,
  onSave,
  onSaveAndPrint,
  onPrintBluetooth,
  onDownloadPng,
  onNewReceipt,
  onLoadPhotoSample,
  onGenerateNextInvoice,
  onNotify,
}) => {
  const [previewScale, setPreviewScale] = useState<number>(1.25);
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const recalcTransaction = (
    partial: Partial<Transaction>,
    nextItems?: ReceiptItem[]
  ): Transaction => {
    const items = nextItems ?? partial.items ?? transaction.items;
    const discountPercent =
      partial.discountPercent ?? transaction.discountPercent;
    const downPayment = partial.downPayment ?? transaction.downPayment;
    const paidAmount = partial.paidAmount ?? transaction.paidAmount;

    const totals = computeTransactionTotals(
      items,
      discountPercent,
      downPayment,
      paidAmount
    );

    return {
      ...transaction,
      ...partial,
      items,
      ...totals,
      updatedAt: new Date().toISOString(),
    };
  };

  const handleItemChange = (
    itemId: string,
    patch: Partial<ReceiptItem>
  ) => {
    const nextItems = transaction.items.map((item) => {
      if (item.id !== itemId) return item;
      const merged = { ...item, ...patch };
      if (!merged.manualSubtotal) {
        merged.subtotal = Math.round(merged.qty * merged.unitPrice);
      }
      return merged;
    });
    onChange(recalcTransaction({}, nextItems));
  };

  const handleAddEmptyItem = () => {
    const newItem: ReceiptItem = {
      id: createId(),
      name: '',
      fileType: 'PDF',
      note: '-',
      qty: 1,
      unit: 'LBR',
      unitPrice: 0,
      subtotal: 0,
      manualSubtotal: false,
      designFee: 0,
      otherFee: 0,
    };
    onChange(recalcTransaction({}, [...transaction.items, newItem]));
  };

  const handleAddFromCatalog = (catalogId: string) => {
    const found = catalog.find((c) => c.id === catalogId);
    if (!found) return;
    const newItem: ReceiptItem = {
      id: createId(),
      name: found.name,
      fileType: found.defaultFileType,
      note: found.defaultNote || '-',
      qty: 1,
      unit: found.unit,
      unitPrice: found.unitPrice,
      subtotal: found.unitPrice,
      manualSubtotal: false,
      designFee: 0,
      otherFee: 0,
    };
    onChange(recalcTransaction({}, [...transaction.items, newItem]));
    setSelectedCatalogId('');
  };

  const handleRemoveItem = (itemId: string) => {
    if (transaction.items.length <= 1) {
      onNotify('Minimal harus ada 1 item pada nota.', 'error');
      return;
    }
    const nextItems = transaction.items.filter((i) => i.id !== itemId);
    onChange(recalcTransaction({}, nextItems));
  };

  const handleSaveClick = async () => {
    setIsSaving(true);
    try {
      await onSave(transaction);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAndPrintClick = async () => {
    setIsSaving(true);
    try {
      await onSaveAndPrint(transaction);
    } finally {
      setIsSaving(false);
    }
  };

  const waHref = useMemo(() => {
    const phone = normalizeWaPhone(transaction.customerWa);
    if (!phone) return null;
    const lines = [
      `*${settings.storeName}*`,
      `Nota: ${transaction.invoiceNo}`,
      `Customer: ${transaction.customerName || '-'}`,
      `Total Transaksi: ${formatRupiah(transaction.totalTransaction)}`,
      `DP + Bayar: ${formatRupiah(transaction.downPayment + transaction.paidAmount)}`,
      `Sisa / Kurang: ${formatRupiah(transaction.balanceDue)}`,
      '',
      'Terima kasih atas ordernya.',
    ];
    return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;
  }, [settings.storeName, transaction]);

  const handleCopySummary = async () => {
    const summary = [
      settings.storeName,
      `INVOICE: ${transaction.invoiceNo}`,
      `Customer: ${transaction.customerName || '-'}`,
      ...transaction.items.map(
        (it, idx) =>
          `${idx + 1}. ${it.name} (${it.qty} ${it.unit} x ${formatNumberComma(
            it.unitPrice
          )}) = ${formatNumberComma(computeItemTotal(it))}`
      ),
      `Total Transaksi: ${formatNumberComma(transaction.totalTransaction)}`,
      `Uang DP: ${formatNumberComma(transaction.downPayment)}`,
      `Jml. Bayar: ${formatNumberComma(transaction.paidAmount)}`,
      `Sisa / Kurang: ${formatNumberComma(transaction.balanceDue)}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      onNotify('Ringkasan nota disalin ke clipboard.', 'success');
    } catch {
      onNotify('Gagal menyalin ringkasan nota.', 'error');
    }
  };

  const statusText =
    transaction.paymentStatus === 'lunas'
      ? 'Lunas'
      : transaction.paymentStatus === 'dp'
        ? 'Uang Muka (DP)'
        : 'Belum Bayar';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: POS Form */}
      <div className="lg:col-span-7 space-y-6">
        {/* Form Header & Quick Actions */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h1 className="text-lg font-semibold text-slate-900">
                {isEditingExisting ? 'Edit Nota Transaksi' : 'Input Nota Transaksi'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {transaction.invoiceNo} · {statusText} · Kertas Termal {settings.paperWidthMm}mm
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onLoadPhotoSample}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Muat Contoh Foto
              </button>
              <button
                type="button"
                onClick={onNewReceipt}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                Nota Baru
              </button>
            </div>
          </div>

          {/* Invoice & Customer Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nomor Invoice
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={transaction.invoiceNo}
                  onChange={(e) => onChange({ ...transaction, invoiceNo: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                  placeholder="SO2612-00030"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({ ...transaction, invoiceNo: onGenerateNextInvoice() })
                  }
                  className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="Buat nomor invoice otomatis berikutnya"
                >
                  Auto
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Admin / Kasir
              </label>
              <input
                type="text"
                value={transaction.adminName}
                onChange={(e) => onChange({ ...transaction, adminName: e.target.value })}
                className="w-full px-3 py-2 text-sm uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                placeholder="DESI"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700">
                  Tanggal & Jam Order
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...transaction,
                      orderDate: toLocalDateTimeInputValue(),
                    })
                  }
                  className="text-[11px] font-medium text-slate-600 hover:text-slate-900 underline cursor-pointer"
                >
                  Sekarang
                </button>
              </div>
              <input
                type="datetime-local"
                value={transaction.orderDate}
                onChange={(e) => onChange({ ...transaction, orderDate: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700">
                  Tanggal & Jam Estimasi
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...transaction,
                      estimateDate: toLocalDateTimeInputValue(),
                    })
                  }
                  className="text-[11px] font-medium text-slate-600 hover:text-slate-900 underline cursor-pointer"
                >
                  Sekarang
                </button>
              </div>
              <input
                type="datetime-local"
                value={transaction.estimateDate}
                onChange={(e) => onChange({ ...transaction, estimateDate: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Customer
              </label>
              <input
                type="text"
                value={transaction.customerName}
                onChange={(e) => onChange({ ...transaction, customerName: e.target.value })}
                className="w-full px-3 py-2 text-sm uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                placeholder="KHILNA"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                No. WhatsApp Customer
              </label>
              <input
                type="tel"
                value={transaction.customerWa}
                onChange={(e) => onChange({ ...transaction, customerWa: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                placeholder="083846941940"
              />
            </div>
          </div>
        </div>

        {/* Items Section */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              Item Order ({transaction.items.length})
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedCatalogId}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedCatalogId(val);
                  if (val) handleAddFromCatalog(val);
                }}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 max-w-[220px]"
              >
                <option value="">+ Pilih dari Daftar Layanan</option>
                {catalog.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} ({formatNumberComma(cat.unitPrice)}/{cat.unit})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleAddEmptyItem}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Item
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-200">
            {transaction.items.map((item, idx) => {
              const autoSubtotal = Math.round(item.qty * item.unitPrice);
              const displayedSubtotal = item.manualSubtotal ? item.subtotal : autoSubtotal;

              return (
                <div key={item.id} className="py-4 first:pt-4 last:pb-1 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Item #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 px-2 py-1 rounded hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-6">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Nama Produk / Layanan
                      </label>
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) =>
                          handleItemChange(item.id, { name: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                        placeholder="PRINT HVS A4 - WARNA"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Format / File
                      </label>
                      <input
                        type="text"
                        value={item.fileType}
                        onChange={(e) =>
                          handleItemChange(item.id, { fileType: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm uppercase font-semibold bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                        placeholder="PDF"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Keterangan
                      </label>
                      <input
                        type="text"
                        value={item.note}
                        onChange={(e) =>
                          handleItemChange(item.id, { note: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                        placeholder="-"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Qty
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={item.qty}
                        onChange={(e) =>
                          handleItemChange(item.id, {
                            qty: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Satuan
                      </label>
                      <input
                        type="text"
                        value={item.unit}
                        onChange={(e) =>
                          handleItemChange(item.id, { unit: e.target.value.toUpperCase() })
                        }
                        className="w-full px-3 py-2 text-sm uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                        placeholder="LBR"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Harga Satuan (Rp)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={item.unitPrice}
                        onChange={(e) =>
                          handleItemChange(item.id, {
                            unitPrice: parseInt(e.target.value, 10) || 0,
                          })
                        }
                        className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-medium text-slate-600">
                          Subtotal Item
                        </label>
                        <label className="inline-flex items-center gap-1 text-[11px] text-slate-500 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.manualSubtotal}
                            onChange={(e) =>
                              handleItemChange(item.id, {
                                manualSubtotal: e.target.checked,
                                subtotal: e.target.checked ? displayedSubtotal : autoSubtotal,
                              })
                            }
                            className="rounded border-slate-300"
                          />
                          Manual
                        </label>
                      </div>
                      <input
                        type="number"
                        min={0}
                        disabled={!item.manualSubtotal}
                        value={displayedSubtotal}
                        onChange={(e) =>
                          handleItemChange(item.id, {
                            subtotal: parseInt(e.target.value, 10) || 0,
                          })
                        }
                        className={`w-full px-3 py-2 text-sm font-mono-tabular border rounded-lg focus:outline-none ${
                          item.manualSubtotal
                            ? 'bg-white border-slate-300 focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                      />
                    </div>

                    <div className="sm:col-span-6">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Jasa Desain (Rp)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={item.designFee}
                        onChange={(e) =>
                          handleItemChange(item.id, {
                            designFee: parseInt(e.target.value, 10) || 0,
                          })
                        }
                        className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                      />
                    </div>

                    <div className="sm:col-span-6">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Biaya Lain-lain (Rp)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={item.otherFee}
                        onChange={(e) =>
                          handleItemChange(item.id, {
                            otherFee: parseInt(e.target.value, 10) || 0,
                          })
                        }
                        className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Discount & Payment Section */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              Pembayaran & Ringkasan
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onChange(
                    recalcTransaction({
                      downPayment: 0,
                      paidAmount: transaction.totalTransaction,
                    })
                  )
                }
                className="px-2.5 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors cursor-pointer"
              >
                Bayar Lunas
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange(
                    recalcTransaction({
                      downPayment: Math.round(transaction.totalTransaction * 0.5),
                      paidAmount: 0,
                    })
                  )
                }
                className="px-2.5 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-md transition-colors cursor-pointer"
              >
                DP 50%
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange(
                    recalcTransaction({
                      downPayment: 0,
                      paidAmount: 0,
                    })
                  )
                }
                className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
              >
                Belum Bayar (0)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Diskon (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step="0.5"
                value={transaction.discountPercent}
                onChange={(e) =>
                  onChange(
                    recalcTransaction({
                      discountPercent: parseFloat(e.target.value) || 0,
                    })
                  )
                }
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Uang DP (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={transaction.downPayment}
                onChange={(e) =>
                  onChange(
                    recalcTransaction({
                      downPayment: parseInt(e.target.value, 10) || 0,
                    })
                  )
                }
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jml. Bayar (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={transaction.paidAmount}
                onChange={(e) =>
                  onChange(
                    recalcTransaction({
                      paidAmount: parseInt(e.target.value, 10) || 0,
                    })
                  )
                }
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-slate-100">
            <div>
              <div className="text-xs text-slate-500">Jml. Jual</div>
              <div className="text-sm font-semibold font-mono-tabular text-slate-900 mt-0.5">
                {formatRupiah(transaction.subtotalSales)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">
                Diskon ({transaction.discountPercent.toFixed(1)}%)
              </div>
              <div className="text-sm font-semibold font-mono-tabular text-slate-900 mt-0.5">
                {formatRupiah(transaction.discountAmount)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Total Transaksi</div>
              <div className="text-base font-bold font-mono-tabular text-slate-900 mt-0.5">
                {formatRupiah(transaction.totalTransaction)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Sisa / Kurang</div>
              <div
                className={`text-base font-bold font-mono-tabular mt-0.5 ${
                  transaction.balanceDue < 0 ? 'text-red-600' : 'text-emerald-700'
                }`}
              >
                {formatNumberComma(transaction.balanceDue)}
              </div>
            </div>
          </div>

          {/* Save & Print Buttons */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSaveClick}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              Simpan ke Database Lokal
            </button>

            <button
              type="button"
              disabled={isSaving}
              onClick={handleSaveAndPrintClick}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              Simpan & Cetak Nota 58mm
            </button>
          </div>
        </div>
      </div>

      {/* Right Column: Live 58mm Thermal Receipt Preview */}
      <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Pratinjau Nota Termal {settings.paperWidthMm}mm
              </h2>
              <p className="text-xs text-slate-500">
                Area cetak {settings.printableWidthMm}mm · Font{' '}
                {settings.fontMode === 'mono' ? 'Monospace' : 'Sans-Serif'}
              </p>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
              <ZoomIn className="w-3.5 h-3.5 text-slate-500 ml-1.5 mr-0.5" />
              {[1, 1.25, 1.4].map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setPreviewScale(z)}
                  className={`px-2 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    previewScale === z
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {Math.round(z * 100)}%
                </button>
              ))}
            </div>
          </div>

          {/* Paper Preview Surface */}
          <div className="mt-4 bg-slate-100 border border-slate-200 rounded-lg p-5 overflow-auto flex justify-center min-h-[460px]">
            <div
              style={{
                minHeight: `${480 * previewScale}px`,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'flex-start',
              }}
            >
              <ThermalReceipt
                transaction={transaction}
                settings={settings}
                scale={previewScale}
              />
            </div>
          </div>

          {/* Printer & Share Action Toolbar */}
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak Printer 58mm
            </button>

            <button
              type="button"
              disabled={isPrintingBluetooth}
              onClick={() => onPrintBluetooth(transaction)}
              className="inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <Bluetooth className="w-4 h-4" />
              {isPrintingBluetooth
                ? 'Mencetak...'
                : bluetoothPrinterName
                  ? `BT: ${bluetoothPrinterName.slice(0, 12)}`
                  : 'Bluetooth ESC/POS'}
            </button>

            <button
              type="button"
              onClick={() => onDownloadPng(transaction)}
              className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh Gambar PNG
            </button>

            {waHref ? (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-emerald-700 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
              >
                Kirim ke WhatsApp
              </a>
            ) : (
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Salin Teks Nota
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
