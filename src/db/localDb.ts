import { CatalogItem, StoreSettings, Transaction } from '../types/receipt';

const DB_NAME = 'manfaat_pos_58mm_db';
const DB_VERSION = 1;

const STORE_TRANSACTIONS = 'transactions';
const STORE_SETTINGS = 'settings';
const STORE_CATALOG = 'catalog';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  id: 'default',
  storeName: 'MANFAAT DIGITAL PRINTING',
  addressLine1: 'Jl. Cokroaminoto No.04 Blayu,',
  addressLine2: 'Wajak, Malang - 65173',
  contactLine1: 'Tlp/Email : 085860000282 -',
  contactLine2: 'manfaatdigitalprinting@gmail.com',
  footerTransferLine1: 'Transfer No. Rek. BRI 640401012964505 /',
  footerTransferLine2: 'Rek. DANA 085736000939 A.n.',
  footerTransferLine3: 'NURMANSYAH',
  footerThanksLine1: 'Terima Kasih Banyak Atas Ordernya,',
  footerThanksLine2: 'Kami Tunggu Order Berikutnya',
  defaultAdmin: 'DESI',
  timezoneLabel: 'WIB',
  invoicePrefix: 'SO',
  paperWidthMm: 58,
  printableWidthMm: 50,
  paddingTopMm: 10,
  paddingBottomMm: 10,
  fontMode: 'sans',
  fontScale: 1,
};

export const SAMPLE_PHOTO_TRANSACTION: Transaction = {
  id: 'sample-so2612-00030',
  invoiceNo: 'SO2612-00030',
  orderDate: '2026-12-02T09:19',
  estimateDate: '2026-12-02T09:19',
  timezoneLabel: 'WIB',
  adminName: 'DESI',
  customerName: 'KHILNA',
  customerWa: '083846941940',
  items: [
    {
      id: 'item-sample-1',
      name: 'PRINT HVS A4 - WARNA',
      fileType: 'PDF',
      note: '-',
      qty: 13,
      unit: 'LBR',
      unitPrice: 750,
      subtotal: 10000,
      manualSubtotal: true,
      designFee: 0,
      otherFee: 0,
    },
  ],
  subtotalSales: 10000,
  discountPercent: 0,
  discountAmount: 0,
  totalTransaction: 10000,
  downPayment: 0,
  paidAmount: 0,
  balanceDue: -10000,
  paymentStatus: 'belum_bayar',
  createdAt: '2026-12-02T09:19:00.000Z',
  updatedAt: '2026-12-02T09:19:00.000Z',
};

export const DEFAULT_CATALOG_ITEMS: CatalogItem[] = [
  {
    id: 'cat-1',
    name: 'PRINT HVS A4 - WARNA',
    defaultFileType: 'PDF',
    defaultNote: '-',
    unit: 'LBR',
    unitPrice: 750,
    category: 'Print Dokumen',
  },
  {
    id: 'cat-2',
    name: 'PRINT HVS A4 - HITAM PUTIH',
    defaultFileType: 'PDF',
    defaultNote: '-',
    unit: 'LBR',
    unitPrice: 300,
    category: 'Print Dokumen',
  },
  {
    id: 'cat-3',
    name: 'PRINT HVS F4 - WARNA',
    defaultFileType: 'PDF',
    defaultNote: '-',
    unit: 'LBR',
    unitPrice: 1000,
    category: 'Print Dokumen',
  },
  {
    id: 'cat-4',
    name: 'CETAK FOTO 4R GLOSSY',
    defaultFileType: 'JPG',
    defaultNote: 'Kertas Foto',
    unit: 'LBR',
    unitPrice: 2500,
    category: 'Foto & Stiker',
  },
  {
    id: 'cat-5',
    name: 'PRINT ART PAPER A3+',
    defaultFileType: 'PDF',
    defaultNote: '260 gsm',
    unit: 'LBR',
    unitPrice: 5000,
    category: 'Digital A3+',
  },
  {
    id: 'cat-6',
    name: 'BANNER FLEXI 280G',
    defaultFileType: 'CDR',
    defaultNote: 'Finishing Mata Ayam',
    unit: 'M2',
    unitPrice: 20000,
    category: 'Outdoor',
  },
  {
    id: 'cat-7',
    name: 'LAMINATING A4 / F4',
    defaultFileType: 'FISIK',
    defaultNote: 'Panas',
    unit: 'LBR',
    unitPrice: 3000,
    category: 'Finishing',
  },
  {
    id: 'cat-8',
    name: 'JILID LAKBAN + COVER',
    defaultFileType: 'FISIK',
    defaultNote: 'Mika Bening',
    unit: 'PCS',
    unitPrice: 5000,
    category: 'Finishing',
  },
];

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE_TRANSACTIONS)) {
        const txStore = db.createObjectStore(STORE_TRANSACTIONS, { keyPath: 'id' });
        txStore.createIndex('invoiceNo', 'invoiceNo', { unique: false });
        txStore.createIndex('orderDate', 'orderDate', { unique: false });
        txStore.createIndex('customerName', 'customerName', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORE_CATALOG)) {
        db.createObjectStore(STORE_CATALOG, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error('Gagal membuka database lokal IndexedDB.'));
    };
  });

  return dbPromise;
}

function requestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Operasi database gagal.'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Transaksi database gagal.'));
    tx.onabort = () => reject(tx.error || new Error('Transaksi database dibatalkan.'));
  });
}

export async function initializeLocalDb(): Promise<{
  transactions: Transaction[];
  settings: StoreSettings;
  catalog: CatalogItem[];
}> {
  const db = await openDb();

  // Check and seed settings
  const settingsTx = db.transaction(STORE_SETTINGS, 'readwrite');
  const settingsStore = settingsTx.objectStore(STORE_SETTINGS);
  let settings = await requestToPromise<StoreSettings | undefined>(
    settingsStore.get('default')
  );
  if (!settings) {
    settings = { ...DEFAULT_STORE_SETTINGS };
    settingsStore.put(settings);
    localStorage.setItem('manfaat_pos_margin_v2', '1');
  } else if (!localStorage.getItem('manfaat_pos_margin_v2')) {
    if ((settings.paddingTopMm ?? 2) <= 4) {
      settings = {
        ...settings,
        paddingTopMm: 10,
        paddingBottomMm: Math.max(settings.paddingBottomMm ?? 4, 10),
      };
      settingsStore.put(settings);
    }
    localStorage.setItem('manfaat_pos_margin_v2', '1');
  }
  await txDone(settingsTx);

  // Check and seed catalog
  const catalogTx = db.transaction(STORE_CATALOG, 'readwrite');
  const catalogStore = catalogTx.objectStore(STORE_CATALOG);
  let catalog = await requestToPromise<CatalogItem[]>(catalogStore.getAll());
  if (catalog.length === 0) {
    for (const item of DEFAULT_CATALOG_ITEMS) {
      catalogStore.put(item);
    }
    catalog = [...DEFAULT_CATALOG_ITEMS];
  }
  await txDone(catalogTx);

  // Check and seed initial sample receipt if transactions store is empty and not yet seeded
  const seededKey = 'manfaat_pos_seeded_v1';
  const txRead = db.transaction(STORE_TRANSACTIONS, 'readwrite');
  const txStore = txRead.objectStore(STORE_TRANSACTIONS);
  let transactions = await requestToPromise<Transaction[]>(txStore.getAll());

  if (transactions.length === 0 && !localStorage.getItem(seededKey)) {
    txStore.put(SAMPLE_PHOTO_TRANSACTION);
    transactions = [SAMPLE_PHOTO_TRANSACTION];
    localStorage.setItem(seededKey, '1');
  }
  await txDone(txRead);

  transactions.sort((a, b) => b.orderDate.localeCompare(a.orderDate) || b.createdAt.localeCompare(a.createdAt));

  return { transactions, settings, catalog };
}

export async function getAllTransactions(): Promise<Transaction[]> {
  const db = await openDb();
  const tx = db.transaction(STORE_TRANSACTIONS, 'readonly');
  const list = await requestToPromise<Transaction[]>(tx.objectStore(STORE_TRANSACTIONS).getAll());
  await txDone(tx);
  return list.sort((a, b) => b.orderDate.localeCompare(a.orderDate) || b.createdAt.localeCompare(a.createdAt));
}

export async function saveTransaction(transaction: Transaction): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_TRANSACTIONS, 'readwrite');
  tx.objectStore(STORE_TRANSACTIONS).put(transaction);
  await txDone(tx);
}

export async function deleteTransaction(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_TRANSACTIONS, 'readwrite');
  tx.objectStore(STORE_TRANSACTIONS).delete(id);
  await txDone(tx);
}

export async function saveStoreSettings(settings: StoreSettings): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_SETTINGS, 'readwrite');
  tx.objectStore(STORE_SETTINGS).put({ ...settings, id: 'default' });
  await txDone(tx);
}

export async function saveCatalogItem(item: CatalogItem): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_CATALOG, 'readwrite');
  tx.objectStore(STORE_CATALOG).put(item);
  await txDone(tx);
}

export async function deleteCatalogItem(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_CATALOG, 'readwrite');
  tx.objectStore(STORE_CATALOG).delete(id);
  await txDone(tx);
}

export async function exportAllDatabaseJson(): Promise<string> {
  const db = await openDb();
  const tx = db.transaction([STORE_TRANSACTIONS, STORE_SETTINGS, STORE_CATALOG], 'readonly');
  const [transactions, settingsArr, catalog] = await Promise.all([
    requestToPromise<Transaction[]>(tx.objectStore(STORE_TRANSACTIONS).getAll()),
    requestToPromise<StoreSettings[]>(tx.objectStore(STORE_SETTINGS).getAll()),
    requestToPromise<CatalogItem[]>(tx.objectStore(STORE_CATALOG).getAll()),
  ]);
  await txDone(tx);

  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      version: 1,
      settings: settingsArr[0] || DEFAULT_STORE_SETTINGS,
      catalog,
      transactions,
    },
    null,
    2
  );
}

export async function importDatabaseJson(jsonStr: string): Promise<{
  importedTransactions: number;
  importedCatalog: number;
}> {
  const parsed = JSON.parse(jsonStr);
  const db = await openDb();

  let importedTransactions = 0;
  let importedCatalog = 0;

  const tx = db.transaction([STORE_TRANSACTIONS, STORE_SETTINGS, STORE_CATALOG], 'readwrite');

  if (parsed.settings && typeof parsed.settings === 'object') {
    tx.objectStore(STORE_SETTINGS).put({
      ...DEFAULT_STORE_SETTINGS,
      ...parsed.settings,
      id: 'default',
    });
  }

  if (Array.isArray(parsed.catalog)) {
    const catStore = tx.objectStore(STORE_CATALOG);
    for (const item of parsed.catalog) {
      if (item && item.id && item.name) {
        catStore.put(item);
        importedCatalog++;
      }
    }
  }

  if (Array.isArray(parsed.transactions)) {
    const trStore = tx.objectStore(STORE_TRANSACTIONS);
    for (const tr of parsed.transactions) {
      if (tr && tr.id && tr.invoiceNo) {
        trStore.put(tr);
        importedTransactions++;
      }
    }
  }

  await txDone(tx);
  return { importedTransactions, importedCatalog };
}
