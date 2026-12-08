import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  Printer,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PaymentStatus, StoreSettings, Transaction } from '../types/receipt';
import {
  formatNumberComma,
  formatReceiptDateTime,
  formatRupiah,
} from '../utils/format';
import { ThermalReceipt } from './ThermalReceipt';

interface TransactionHistoryProps {
  transactions: Transaction[];
  settings: StoreSettings;
  onEdit: (tx: Transaction) => void;
  onDuplicate: (tx: Transaction) => void;
  onDelete: (id: string) => Promise<void>;
  onPrintTransaction: (tx: Transaction) => void;
  onDownloadPng: (tx: Transaction) => Promise<void>;
  onExportJson: () => Promise<void>;
  onImportJson: (file: File) => Promise<void>;
}

export const TransactionHistory: React.FC<TransactionHistoryProps> = ({
  transactions,
  settings,
  onEdit,
  onDuplicate,
  onDelete,
  onPrintTransaction,
  onDownloadPng,
  onExportJson,
  onImportJson,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [previewTx, setPreviewTx] = useState<Transaction | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (statusFilter !== 'all' && tx.paymentStatus !== statusFilter) {
        return false;
      }
      if (dateFilter && !tx.orderDate.startsWith(dateFilter)) {
        return false;
      }
      if (!q) return true;
      const inInvoice = tx.invoiceNo.toLowerCase().includes(q);
      const inCust = tx.customerName.toLowerCase().includes(q);
      const inWa = tx.customerWa.toLowerCase().includes(q);
      const inAdmin = tx.adminName.toLowerCase().includes(q);
      const inItems = tx.items.some((i) => i.name.toLowerCase().includes(q));
      return inInvoice || inCust || inWa || inAdmin || inItems;
    });
  }, [transactions, statusFilter, dateFilter, searchQuery]);

  const metrics = useMemo(() => {
    let totalOmzet = 0;
    let totalTerbayar = 0;
    let totalKurang = 0;
    for (const tx of filteredTransactions) {
      totalOmzet += tx.totalTransaction;
      totalTerbayar += tx.downPayment + tx.paidAmount;
      if (tx.balanceDue < 0) {
        totalKurang += Math.abs(tx.balanceDue);
      }
    }
    return {
      count: filteredTransactions.length,
      totalOmzet,
      totalTerbayar,
      totalKurang,
    };
  }, [filteredTransactions]);

  const handleExportCsv = () => {
    const headers = [
      'Invoice',
      'Tgl Order',
      'Tgl Estimasi',
      'Admin',
      'Customer',
      'No WA',
      'Item',
      'Jml Jual',
      'Diskon %',
      'Total Transaksi',
      'Uang DP',
      'Jml Bayar',
      'Sisa / Kurang',
      'Status',
    ];

    const escapeCsv = (val: string | number) => {
      const str = String(val ?? '');
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = filteredTransactions.map((tx) => [
      tx.invoiceNo,
      tx.orderDate,
      tx.estimateDate,
      tx.adminName,
      tx.customerName,
      tx.customerWa,
      tx.items.map((i) => `${i.name} (${i.qty} ${i.unit})`).join('; '),
      tx.subtotalSales,
      tx.discountPercent,
      tx.totalTransaction,
      tx.downPayment,
      tx.paidAmount,
      tx.balanceDue,
      tx.paymentStatus,
    ]);

    const csvContent = [
      headers.map(escapeCsv).join(','),
      ...rows.map((r) => r.map(escapeCsv).join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `riwayat-nota-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatStatusLabel = (status: PaymentStatus) => {
    if (status === 'lunas') return 'Lunas';
    if (status === 'dp') return 'DP';
    return 'Belum Bayar';
  };

  const formatStatusClass = (status: PaymentStatus) => {
    if (status === 'lunas') return 'text-emerald-700 font-medium';
    if (status === 'dp') return 'text-amber-700 font-medium';
    return 'text-red-600 font-medium';
  };

  return (
    <div className="space-y-6">
      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Jumlah Transaksi</div>
          <div className="text-2xl font-bold font-mono-tabular text-slate-900 mt-1">
            {metrics.count}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Total Omzet</div>
          <div className="text-2xl font-bold font-mono-tabular text-slate-900 mt-1">
            {formatRupiah(metrics.totalOmzet)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Uang Masuk (DP + Bayar)</div>
          <div className="text-2xl font-bold font-mono-tabular text-emerald-700 mt-1">
            {formatRupiah(metrics.totalTerbayar)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Total Sisa / Kurang</div>
          <div className="text-2xl font-bold font-mono-tabular text-red-600 mt-1">
            {formatRupiah(metrics.totalKurang)}
          </div>
        </div>
      </div>

      {/* Filters & Backup Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-slate-900">
              Riwayat Transaksi Database Lokal
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Tersimpan otomatis di browser (IndexedDB) · Siap cetak ulang kapan saja
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Ekspor CSV
            </button>
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Backup JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Pulihkan JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  await onImportJson(file);
                  e.target.value = '';
                }
              }}
            />
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari no. invoice, nama customer, WA, atau item..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            />
          </div>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
          />

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'lunas', label: 'Lunas' },
                { id: 'dp', label: 'DP' },
                { id: 'belum_bayar', label: 'Belum Bayar' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        {filteredTransactions.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-slate-200 rounded-lg">
            <p className="text-sm font-medium text-slate-700">
              Belum ada transaksi yang cocok dengan pencarian.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Simpan nota baru dari tab Buat Nota atau ubah filter pencarian.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4">Invoice</th>
                  <th className="py-2.5 px-3">Tanggal Order</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Item</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                  <th className="py-2.5 px-3 text-right">Sisa / Kurang</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 pl-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredTransactions.map((tx) => {
                  const dt = formatReceiptDateTime(tx.orderDate);
                  const firstItem = tx.items[0]?.name || '-';
                  const extraCount = tx.items.length > 1 ? ` (+${tx.items.length - 1})` : '';
                  const isConfirming = confirmDeleteId === tx.id;

                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 pr-4 font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">
                        {tx.invoiceNo}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-xs text-slate-600 whitespace-nowrap">
                        {dt.dateStr} · {dt.timeStr}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-slate-900 uppercase text-xs">
                          {tx.customerName || '-'}
                        </div>
                        {tx.customerWa && (
                          <div className="text-xs font-mono-tabular text-slate-500">
                            {tx.customerWa}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-700 max-w-[220px] truncate">
                        {firstItem}
                        {extraCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">
                        {formatNumberComma(tx.totalTransaction)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono-tabular whitespace-nowrap ${
                          tx.balanceDue < 0 ? 'text-red-600' : 'text-emerald-700'
                        }`}
                      >
                        {formatNumberComma(tx.balanceDue)}
                      </td>
                      <td className={`py-2.5 px-3 text-xs whitespace-nowrap ${formatStatusClass(tx.paymentStatus)}`}>
                        {formatStatusLabel(tx.paymentStatus)}
                      </td>
                      <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                await onDelete(tx.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                            >
                              Ya, Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setPreviewTx(tx)}
                              title="Lihat & Cetak Nota"
                              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onPrintTransaction(tx)}
                              title="Cetak Langsung 58mm"
                              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEdit(tx)}
                              title="Edit Transaksi"
                              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicate(tx)}
                              title="Duplikat Jadi Nota Baru"
                              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(tx.id)}
                              title="Hapus Transaksi"
                              className="p-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 rounded transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {previewTx && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Nota {previewTx.invoiceNo}
                </h3>
                <p className="text-xs text-slate-500">
                  {previewTx.customerName || 'Umum'} · {formatRupiah(previewTx.totalTransaction)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTx(null)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 bg-slate-100 overflow-y-auto flex justify-center">
              <ThermalReceipt transaction={previewTx} settings={settings} scale={1.15} />
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-end gap-2 bg-white">
              <button
                type="button"
                onClick={() => onDownloadPng(previewTx)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Unduh PNG
              </button>
              <button
                type="button"
                onClick={() => {
                  onEdit(previewTx);
                  setPreviewTx(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Nota
              </button>
              <button
                type="button"
                onClick={() => onPrintTransaction(previewTx)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak 58mm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
