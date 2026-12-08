import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Printer } from 'lucide-react';
import {
  DEFAULT_STORE_SETTINGS,
  SAMPLE_PHOTO_TRANSACTION,
  deleteCatalogItem,
  deleteTransaction,
  exportAllDatabaseJson,
  getAllTransactions,
  importDatabaseJson,
  initializeLocalDb,
  saveCatalogItem,
  saveStoreSettings,
  saveTransaction,
} from './db/localDb';
import { AppView, CatalogItem, StoreSettings, Transaction } from './types/receipt';
import {
  computeTransactionTotals,
  createId,
  generateInvoiceNumber,
  toLocalDateTimeInputValue,
} from './utils/format';
import {
  BluetoothPrinterConnection,
  buildEscPosPayload,
  connectBluetoothThermalPrinter,
} from './utils/escpos';
import { downloadReceiptPng } from './utils/receiptCanvas';
import { ReceiptEditor } from './components/ReceiptEditor';
import { TransactionHistory } from './components/TransactionHistory';
import { CatalogManager } from './components/CatalogManager';
import { StoreSettingsForm } from './components/StoreSettingsForm';
import { ThermalReceipt } from './components/ThermalReceipt';

interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error';
}

export default function App() {
  const [view, setView] = useState<AppView>('editor');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);

  const [activeTx, setActiveTx] = useState<Transaction>(SAMPLE_PHOTO_TRANSACTION);
  const [isEditingExisting, setIsEditingExisting] = useState<boolean>(false);
  const [printTargetTx, setPrintTargetTx] = useState<Transaction>(SAMPLE_PHOTO_TRANSACTION);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [isPrintingBt, setIsPrintingBt] = useState<boolean>(false);
  const btConnRef = useRef<BluetoothPrinterConnection | null>(null);
  const [btPrinterName, setBtPrinterName] = useState<string | null>(null);

  const notify = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    const id = createId();
    setToast({ id, text, type });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3500);
  }, []);

  const buildBlankTransaction = useCallback(
    (
      existingList: Transaction[],
      storeSettings: StoreSettings
    ): Transaction => {
      const nowStr = toLocalDateTimeInputValue();
      const firstItem = {
        id: createId(),
        name: 'PRINT HVS A4 - WARNA',
        fileType: 'PDF',
        note: '-',
        qty: 1,
        unit: 'LBR',
        unitPrice: 750,
        subtotal: 750,
        manualSubtotal: false,
        designFee: 0,
        otherFee: 0,
      };
      const items = [firstItem];
      const totals = computeTransactionTotals(items, 0, 0, 0);

      return {
        id: createId(),
        invoiceNo: generateInvoiceNumber(
          existingList,
          storeSettings.invoicePrefix || 'SO'
        ),
        orderDate: nowStr,
        estimateDate: nowStr,
        timezoneLabel: storeSettings.timezoneLabel || 'WIB',
        adminName: storeSettings.defaultAdmin || 'DESI',
        customerName: '',
        customerWa: '',
        items,
        discountPercent: 0,
        downPayment: 0,
        paidAmount: 0,
        ...totals,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    },
    []
  );

  useEffect(() => {
    let active = true;
    initializeLocalDb()
      .then((data) => {
        if (!active) return;
        setTransactions(data.transactions);
        setSettings(data.settings);
        setCatalog(data.catalog);

        const initialTx = buildBlankTransaction(data.transactions, data.settings);
        setActiveTx(initialTx);
        setPrintTargetTx(initialTx);
        setIsEditingExisting(false);
      })
      .catch((err) => {
        if (!active) return;
        notify(
          err instanceof Error ? err.message : 'Gagal memuat database lokal.',
          'error'
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [buildBlankTransaction, notify]);

  const handleNewReceipt = () => {
    const fresh = buildBlankTransaction(transactions, settings);
    setActiveTx(fresh);
    setPrintTargetTx(fresh);
    setIsEditingExisting(false);
    setView('editor');
  };

  const handleLoadPhotoSample = () => {
    const sample = { ...SAMPLE_PHOTO_TRANSACTION };
    setActiveTx(sample);
    setPrintTargetTx(sample);
    setIsEditingExisting(transactions.some((t) => t.id === sample.id));
    notify('Contoh nota persis foto (SO2612-00030) dimuat.', 'success');
  };

  const handleSaveTransaction = async (tx: Transaction) => {
    const nowIso = new Date().toISOString();
    const cleanTx: Transaction = {
      ...tx,
      invoiceNo: tx.invoiceNo.trim() || generateInvoiceNumber(transactions, settings.invoicePrefix),
      updatedAt: nowIso,
      createdAt: tx.createdAt || nowIso,
    };

    await saveTransaction(cleanTx);
    const updatedList = await getAllTransactions();
    setTransactions(updatedList);
    setActiveTx(cleanTx);
    setPrintTargetTx(cleanTx);
    setIsEditingExisting(true);
    notify(`Nota ${cleanTx.invoiceNo} disimpan ke database lokal.`, 'success');
  };

  const handleSaveAndPrint = async (tx: Transaction) => {
    await handleSaveTransaction(tx);
    setPrintTargetTx(tx);
    setTimeout(() => {
      window.print();
    }, 120);
  };

  const handlePrintTransaction = (tx: Transaction) => {
    setPrintTargetTx(tx);
    setTimeout(() => {
      window.print();
    }, 120);
  };

  const handlePrintBluetooth = async (tx: Transaction) => {
    setIsPrintingBt(true);
    try {
      if (!btConnRef.current) {
        const conn = await connectBluetoothThermalPrinter();
        btConnRef.current = conn;
        setBtPrinterName(conn.deviceName);
      }
      const payload = buildEscPosPayload(tx, settings);
      await btConnRef.current.writeData(payload);
      notify(`Nota ${tx.invoiceNo} berhasil dikirim ke printer Bluetooth.`, 'success');
    } catch (err) {
      btConnRef.current = null;
      setBtPrinterName(null);
      notify(
        err instanceof Error ? err.message : 'Gagal mencetak via Bluetooth ESC/POS.',
        'error'
      );
    } finally {
      setIsPrintingBt(false);
    }
  };

  const handleDownloadPng = async (tx: Transaction) => {
    try {
      await downloadReceiptPng(tx, settings);
      notify(`Gambar Nota-${tx.invoiceNo}.png berhasil diunduh.`, 'success');
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Gagal mengunduh gambar nota.',
        'error'
      );
    }
  };

  const handleEditFromHistory = (tx: Transaction) => {
    setActiveTx(tx);
    setPrintTargetTx(tx);
    setIsEditingExisting(true);
    setView('editor');
  };

  const handleDuplicateFromHistory = (tx: Transaction) => {
    const nowStr = toLocalDateTimeInputValue();
    const duplicated: Transaction = {
      ...tx,
      id: createId(),
      invoiceNo: generateInvoiceNumber(transactions, settings.invoicePrefix),
      orderDate: nowStr,
      estimateDate: nowStr,
      items: tx.items.map((item) => ({ ...item, id: createId() })),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setActiveTx(duplicated);
    setPrintTargetTx(duplicated);
    setIsEditingExisting(false);
    setView('editor');
    notify(`Nota diduplikat sebagai ${duplicated.invoiceNo}.`, 'success');
  };

  const handleDeleteFromHistory = async (id: string) => {
    await deleteTransaction(id);
    const updatedList = await getAllTransactions();
    setTransactions(updatedList);
    if (activeTx.id === id) {
      setIsEditingExisting(false);
    }
    notify('Transaksi dihapus dari database lokal.', 'success');
  };

  const handleExportJson = async () => {
    const json = await exportAllDatabaseJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-nota-manfaat-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify('Backup database lokal (.json) diunduh.', 'success');
  };

  const handleImportJson = async (file: File) => {
    try {
      const content = await file.text();
      const result = await importDatabaseJson(content);
      const data = await initializeLocalDb();
      setTransactions(data.transactions);
      setSettings(data.settings);
      setCatalog(data.catalog);
      notify(
        `Berhasil memulihkan ${result.importedTransactions} transaksi dan ${result.importedCatalog} layanan.`,
        'success'
      );
    } catch {
      notify('File JSON backup tidak valid.', 'error');
    }
  };

  const handleSaveCatalog = async (item: CatalogItem) => {
    await saveCatalogItem(item);
    const data = await initializeLocalDb();
    setCatalog(data.catalog);
    notify(`Layanan "${item.name}" disimpan.`, 'success');
  };

  const handleDeleteCatalog = async (id: string) => {
    await deleteCatalogItem(id);
    const data = await initializeLocalDb();
    setCatalog(data.catalog);
    notify('Layanan dihapus.', 'success');
  };

  const handleAddCatalogToReceipt = (item: CatalogItem) => {
    const newItem = {
      id: createId(),
      name: item.name,
      fileType: item.defaultFileType,
      note: item.defaultNote || '-',
      qty: 1,
      unit: item.unit,
      unitPrice: item.unitPrice,
      subtotal: item.unitPrice,
      manualSubtotal: false,
      designFee: 0,
      otherFee: 0,
    };
    const nextItems = [...activeTx.items, newItem];
    const totals = computeTransactionTotals(
      nextItems,
      activeTx.discountPercent,
      activeTx.downPayment,
      activeTx.paidAmount
    );
    const nextTx = {
      ...activeTx,
      items: nextItems,
      ...totals,
      updatedAt: new Date().toISOString(),
    };
    setActiveTx(nextTx);
    setPrintTargetTx(nextTx);
    setView('editor');
    notify(`"${item.name}" ditambahkan ke nota.`, 'success');
  };

  const handleSaveSettings = async (updated: StoreSettings) => {
    await saveStoreSettings(updated);
    setSettings(updated);
    notify('Pengaturan toko & kalibrasi 58mm disimpan.', 'success');
  };

  return (
    <>
      {/* Main App Shell (Hidden during 58mm Thermal Print) */}
      <div className="min-h-screen bg-slate-50 text-slate-900 no-print">
        {/* Top Navigation Bar (Strict 3-Zone Contract) */}
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => setView('editor')}
              className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Manfaat POS 58mm
            </button>

            <nav className="flex items-center gap-5 overflow-x-auto text-sm font-medium text-slate-600">
              {(
                [
                  { id: 'editor', label: 'Buat Nota' },
                  { id: 'history', label: `Riwayat (${transactions.length})` },
                  { id: 'catalog', label: 'Daftar Layanan' },
                  { id: 'settings', label: 'Pengaturan' },
                ] as const
              ).map((navItem) => (
                <button
                  key={navItem.id}
                  type="button"
                  onClick={() => setView(navItem.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    view === navItem.id
                      ? 'text-slate-900 border-slate-900 font-semibold'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  {navItem.label}
                </button>
              ))}
            </nav>

            <div className="shrink-0 hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  setPrintTargetTx(activeTx);
                  setTimeout(() => window.print(), 100);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak Nota 58mm
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          {isLoading ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              Memuat database lokal...
            </div>
          ) : (
            <>
              {view === 'editor' && (
                <ReceiptEditor
                  transaction={activeTx}
                  settings={settings}
                  catalog={catalog}
                  isEditingExisting={isEditingExisting}
                  isPrintingBluetooth={isPrintingBt}
                  bluetoothPrinterName={btPrinterName}
                  onChange={(updated) => {
                    setActiveTx(updated);
                    setPrintTargetTx(updated);
                  }}
                  onSave={handleSaveTransaction}
                  onSaveAndPrint={handleSaveAndPrint}
                  onPrintBluetooth={handlePrintBluetooth}
                  onDownloadPng={handleDownloadPng}
                  onNewReceipt={handleNewReceipt}
                  onLoadPhotoSample={handleLoadPhotoSample}
                  onGenerateNextInvoice={() =>
                    generateInvoiceNumber(transactions, settings.invoicePrefix)
                  }
                  onNotify={notify}
                />
              )}

              {view === 'history' && (
                <TransactionHistory
                  transactions={transactions}
                  settings={settings}
                  onEdit={handleEditFromHistory}
                  onDuplicate={handleDuplicateFromHistory}
                  onDelete={handleDeleteFromHistory}
                  onPrintTransaction={handlePrintTransaction}
                  onDownloadPng={handleDownloadPng}
                  onExportJson={handleExportJson}
                  onImportJson={handleImportJson}
                />
              )}

              {view === 'catalog' && (
                <CatalogManager
                  catalog={catalog}
                  onSaveItem={handleSaveCatalog}
                  onDeleteItem={handleDeleteCatalog}
                  onAddToReceipt={handleAddCatalogToReceipt}
                />
              )}

              {view === 'settings' && (
                <StoreSettingsForm
                  settings={settings}
                  onSave={handleSaveSettings}
                />
              )}
            </>
          )}
        </main>

        {/* Non-intrusive Toast Notification */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 max-w-sm">
            <div
              className={`flex items-center gap-2.5 px-4 py-3 rounded-lg border shadow-lg text-sm font-medium ${
                toast.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-800'
                  : 'bg-slate-900 border-slate-800 text-white'
              }`}
            >
              {toast.type === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              )}
              <span>{toast.text}</span>
            </div>
          </div>
        )}
      </div>

      {/* Dedicated 58mm Thermal Print Container (Visible ONLY when printing) */}
      <div className="hidden print-only-container">
        <ThermalReceipt
          transaction={printTargetTx}
          settings={settings}
          forPrint
        />
      </div>
    </>
  );
}
