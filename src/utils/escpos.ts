import { StoreSettings, Transaction } from '../types/receipt';
import {
  formatDiscountPercent,
  formatNumberComma,
  formatReceiptDateTime,
} from './format';

const LINE_WIDTH = 32; // Standard 58mm thermal printer Font A width (32 chars)
const DASHES = '-'.repeat(LINE_WIDTH);

function padRight(text: string, len: number): string {
  if (text.length >= len) return text.slice(0, len);
  return text + ' '.repeat(len - text.length);
}

function twoCol(left: string, right: string, width: number = LINE_WIDTH): string {
  const cleanLeft = left.trimEnd();
  const cleanRight = right.trim();
  const space = width - cleanLeft.length - cleanRight.length;
  if (space >= 1) {
    return cleanLeft + ' '.repeat(space) + cleanRight;
  }
  const maxLeft = Math.max(1, width - cleanRight.length - 1);
  return cleanLeft.slice(0, maxLeft) + ' ' + cleanRight;
}

function wrapText(text: string, width: number = LINE_WIDTH): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= width) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

export function buildEscPosPayload(
  transaction: Transaction,
  settings: StoreSettings
): Uint8Array {
  const bytes: number[] = [];
  const encoder = new TextEncoder();

  const pushCmd = (...cmd: number[]) => bytes.push(...cmd);
  const pushText = (str: string) => {
    const encoded = encoder.encode(str + '\n');
    for (let i = 0; i < encoded.length; i++) {
      bytes.push(encoded[i]);
    }
  };

  const ESC = 0x1b;
  const GS = 0x1d;

  // Initialize printer
  pushCmd(ESC, 0x40);
  // Left align
  pushCmd(ESC, 0x61, 0x00);

  // Top margin feed so header doesn't clip on thermal tear bar
  const topLines = Math.max(1, Math.round((settings.paddingTopMm ?? 10) / 5));
  for (let i = 0; i < topLines; i++) {
    pushText('');
  }

  // Store Name Bold + slightly emphasized
  pushCmd(ESC, 0x45, 0x01);
  for (const line of wrapText(settings.storeName.toUpperCase(), LINE_WIDTH)) {
    pushText(line);
  }
  pushCmd(ESC, 0x45, 0x00);

  // Address & Contact
  for (const rawLine of [
    settings.addressLine1,
    settings.addressLine2,
    settings.contactLine1,
    settings.contactLine2,
  ]) {
    if (rawLine) {
      for (const l of wrapText(rawLine, LINE_WIDTH)) {
        pushText(l);
      }
    }
  }

  pushText(DASHES);

  // Invoice (Bold)
  pushCmd(ESC, 0x45, 0x01);
  pushText(`${padRight('INVOICE', 12)} ${transaction.invoiceNo}`);
  pushCmd(ESC, 0x45, 0x00);

  const orderDt = formatReceiptDateTime(transaction.orderDate);
  const estDt = formatReceiptDateTime(transaction.estimateDate);
  const tz = transaction.timezoneLabel || settings.timezoneLabel || 'WIB';

  pushText(`${padRight('Tgl.Order', 11)}:${orderDt.dateStr} ${orderDt.timeStr} ${tz}`);
  pushText(`${padRight('Tgl.Est', 11)}:${estDt.dateStr} ${estDt.timeStr} ${tz}`);
  pushText('');
  pushText(`${padRight('Admin', 11)}:${(transaction.adminName || '-').toUpperCase()}`);
  pushText(`${padRight('Customer', 11)}:${(transaction.customerName || '-').toUpperCase()}`);
  pushText(`${padRight('No. WA', 11)}:${transaction.customerWa || '-'}`);
  pushText('');

  // Items
  transaction.items.forEach((item, idx) => {
    const lineBase = item.manualSubtotal
      ? item.subtotal
      : Math.round(item.qty * item.unitPrice);

    for (const l of wrapText(`${idx + 1} ${item.name.toUpperCase()}`, LINE_WIDTH)) {
      pushText(l);
    }
    if (item.fileType) {
      pushCmd(ESC, 0x45, 0x01);
      pushText(`  ${item.fileType.toUpperCase()}`);
      pushCmd(ESC, 0x45, 0x00);
    }
    if (item.note) {
      pushText(`  ${item.note}`);
    }
    pushText('');
    pushText(
      twoCol(
        `  ${item.qty} ${item.unit} x ${formatNumberComma(item.unitPrice)} :`,
        formatNumberComma(lineBase)
      )
    );
    pushText(twoCol('  Jasa Desain', formatNumberComma(item.designFee || 0)));
    pushText(twoCol('  Biaya Lain-lain', formatNumberComma(item.otherFee || 0)));
  });

  pushText(DASHES);
  pushText(twoCol('     Jml. Jual', formatNumberComma(transaction.subtotalSales)));
  pushText(
    twoCol(
      `     Diskon  ${formatDiscountPercent(transaction.discountPercent)}`,
      formatNumberComma(transaction.discountAmount)
    )
  );
  pushText(DASHES);

  // Total Transaksi Bold
  pushCmd(ESC, 0x45, 0x01);
  pushText(twoCol('   Total Transaksi', formatNumberComma(transaction.totalTransaction)));
  pushCmd(ESC, 0x45, 0x00);

  pushText(DASHES);
  pushText(twoCol('     Uang DP', formatNumberComma(transaction.downPayment)));
  pushText(twoCol('     Jml. Bayar', formatNumberComma(transaction.paidAmount)));
  pushText(twoCol('     Sisa / Kurang', formatNumberComma(transaction.balanceDue)));
  pushText(DASHES);

  // Center footer
  pushCmd(ESC, 0x61, 0x01);
  for (const line of [
    settings.footerTransferLine1,
    settings.footerTransferLine2,
    settings.footerTransferLine3,
    settings.footerThanksLine1,
    settings.footerThanksLine2,
  ]) {
    if (line) {
      for (const wrapped of wrapText(line, LINE_WIDTH)) {
        pushText(wrapped);
      }
    }
  }

  // Feed 4 lines & partial cut (if supported)
  pushText('');
  pushText('');
  pushText('');
  pushCmd(GS, 0x56, 0x42, 0x00);

  return new Uint8Array(bytes);
}

// Common BLE UUIDs used by 58mm thermal printers (RPP02N, Zjiang, EPPOS, MPT-II, etc.)
const KNOWN_PRINTER_SERVICE_UUIDS = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '0000ffe0-0000-1000-8000-00805f9b34fb',
];

export interface BluetoothPrinterConnection {
  deviceName: string;
  writeData: (data: Uint8Array) => Promise<void>;
  disconnect: () => void;
}

export async function connectBluetoothThermalPrinter(): Promise<BluetoothPrinterConnection> {
  const nav = navigator as Navigator & {
    bluetooth?: {
      requestDevice: (options: Record<string, unknown>) => Promise<{
        name?: string;
        gatt?: {
          connected: boolean;
          connect: () => Promise<{
            getPrimaryServices: () => Promise<
              Array<{
                getCharacteristics: () => Promise<
                  Array<{
                    properties: { write: boolean; writeWithoutResponse: boolean };
                    writeValue: (value: BufferSource) => Promise<void>;
                    writeValueWithoutResponse?: (value: BufferSource) => Promise<void>;
                  }>
                >;
              }>
            >;
          }>;
          disconnect: () => void;
        };
      }>;
    };
  };

  if (!nav.bluetooth) {
    throw new Error(
      'Browser ini belum mendukung Web Bluetooth. Gunakan Chrome/Edge di Android atau Desktop, atau gunakan tombol "Cetak 58mm".'
    );
  }

  const device = await nav.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: KNOWN_PRINTER_SERVICE_UUIDS,
  });

  if (!device.gatt) {
    throw new Error('Perangkat Bluetooth tidak memiliki layanan GATT.');
  }

  const server = await device.gatt.connect();
  const services = await server.getPrimaryServices();

  let writableChar: {
    properties: { write: boolean; writeWithoutResponse: boolean };
    writeValue: (value: BufferSource) => Promise<void>;
    writeValueWithoutResponse?: (value: BufferSource) => Promise<void>;
  } | null = null;

  for (const service of services) {
    const chars = await service.getCharacteristics();
    for (const ch of chars) {
      if (ch.properties.writeWithoutResponse || ch.properties.write) {
        writableChar = ch;
        break;
      }
    }
    if (writableChar) break;
  }

  if (!writableChar) {
    device.gatt.disconnect();
    throw new Error('Karakteristik tulis printer ESC/POS tidak ditemukan pada perangkat ini.');
  }

  const targetChar = writableChar;

  return {
    deviceName: device.name || 'Printer Bluetooth 58mm',
    writeData: async (data: Uint8Array) => {
      const chunkSize = 100;
      for (let offset = 0; offset < data.length; offset += chunkSize) {
        const chunk = data.slice(offset, offset + chunkSize);
        if (targetChar.properties.writeWithoutResponse && targetChar.writeValueWithoutResponse) {
          await targetChar.writeValueWithoutResponse(chunk);
        } else {
          await targetChar.writeValue(chunk);
        }
        await new Promise((r) => setTimeout(r, 25));
      }
    },
    disconnect: () => {
      if (device.gatt?.connected) {
        device.gatt.disconnect();
      }
    },
  };
}
