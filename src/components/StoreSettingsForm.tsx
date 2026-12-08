import React, { useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { DEFAULT_STORE_SETTINGS, SAMPLE_PHOTO_TRANSACTION } from '../db/localDb';
import { StoreSettings } from '../types/receipt';
import { ThermalReceipt } from './ThermalReceipt';

interface StoreSettingsFormProps {
  settings: StoreSettings;
  onSave: (updated: StoreSettings) => Promise<void>;
}

export const StoreSettingsForm: React.FC<StoreSettingsFormProps> = ({
  settings,
  onSave,
}) => {
  const [form, setForm] = useState<StoreSettings>(settings);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSave(form);
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDefault = () => {
    setForm({ ...DEFAULT_STORE_SETTINGS });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h1 className="text-lg font-semibold text-slate-900">
              Pengaturan Toko & Kertas Termal 58mm
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Sesuaikan identitas header, rekening footer, dan kalibrasi lebar cetak 58mm
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetDefault}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset ke Manfaat Digital Printing
          </button>
        </div>

        {/* Store Header */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Header Nota</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Usaha / Percetakan
              </label>
              <input
                type="text"
                value={form.storeName}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                className="w-full px-3 py-2 text-sm uppercase font-semibold bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Alamat Baris 1
              </label>
              <input
                type="text"
                value={form.addressLine1}
                onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Alamat Baris 2
              </label>
              <input
                type="text"
                value={form.addressLine2}
                onChange={(e) => setForm({ ...form, addressLine2: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kontak Baris 1
              </label>
              <input
                type="text"
                value={form.contactLine1}
                onChange={(e) => setForm({ ...form, contactLine1: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kontak Baris 2 (Email)
              </label>
              <input
                type="text"
                value={form.contactLine2}
                onChange={(e) => setForm({ ...form, contactLine2: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Defaults */}
        <div className="space-y-3 pt-4 border-t border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">Default Kasir & Invoice</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Admin Default
              </label>
              <input
                type="text"
                value={form.defaultAdmin}
                onChange={(e) => setForm({ ...form, defaultAdmin: e.target.value })}
                className="w-full px-3 py-2 text-sm uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Prefix Invoice
              </label>
              <input
                type="text"
                value={form.invoicePrefix}
                onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 text-sm uppercase font-mono-tabular bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Zona Waktu
              </label>
              <select
                value={form.timezoneLabel}
                onChange={(e) => setForm({ ...form, timezoneLabel: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              >
                <option value="WIB">WIB</option>
                <option value="WITA">WITA</option>
                <option value="WIT">WIT</option>
              </select>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="space-y-3 pt-4 border-t border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">Footer Rekening & Ucapan</h2>
          <div className="grid grid-cols-1 gap-3">
            <input
              type="text"
              value={form.footerTransferLine1}
              onChange={(e) => setForm({ ...form, footerTransferLine1: e.target.value })}
              placeholder="Baris Rekening 1"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={form.footerTransferLine2}
                onChange={(e) => setForm({ ...form, footerTransferLine2: e.target.value })}
                placeholder="Baris Rekening 2"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
              <input
                type="text"
                value={form.footerTransferLine3}
                onChange={(e) => setForm({ ...form, footerTransferLine3: e.target.value })}
                placeholder="Atas Nama"
                className="w-full px-3 py-2 text-sm uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={form.footerThanksLine1}
                onChange={(e) => setForm({ ...form, footerThanksLine1: e.target.value })}
                placeholder="Ucapan Baris 1"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
              <input
                type="text"
                value={form.footerThanksLine2}
                onChange={(e) => setForm({ ...form, footerThanksLine2: e.target.value })}
                placeholder="Ucapan Baris 2"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Thermal Calibration */}
        <div className="space-y-3 pt-4 border-t border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">
            Kalibrasi Printer Termal 58mm
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Lebar Kertas (mm)
              </label>
              <input
                type="number"
                min={48}
                max={80}
                value={form.paperWidthMm}
                onChange={(e) =>
                  setForm({ ...form, paperWidthMm: parseInt(e.target.value, 10) || 58 })
                }
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Area Cetak (mm)
              </label>
              <input
                type="number"
                min={42}
                max={76}
                value={form.printableWidthMm}
                onChange={(e) =>
                  setForm({ ...form, printableWidthMm: parseInt(e.target.value, 10) || 50 })
                }
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Gaya Font
              </label>
              <select
                value={form.fontMode}
                onChange={(e) =>
                  setForm({ ...form, fontMode: e.target.value as 'sans' | 'mono' })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                <option value="sans">Sans-Serif (Identik Foto)</option>
                <option value="mono">Monospace (ESC/POS)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Skala Font
              </label>
              <select
                value={form.fontScale}
                onChange={(e) =>
                  setForm({ ...form, fontScale: parseFloat(e.target.value) || 1 })
                }
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg"
              >
                <option value={0.9}>90% (Kecil)</option>
                <option value={1}>100% (Standar)</option>
                <option value={1.1}>110% (Besar)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Margin Atas (mm)
              </label>
              <input
                type="number"
                min={0}
                max={30}
                value={form.paddingTopMm}
                onChange={(e) =>
                  setForm({ ...form, paddingTopMm: Math.max(0, parseInt(e.target.value, 10) || 0) })
                }
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Margin Bawah (mm)
              </label>
              <input
                type="number"
                min={0}
                max={30}
                value={form.paddingBottomMm}
                onChange={(e) =>
                  setForm({ ...form, paddingBottomMm: Math.max(0, parseInt(e.target.value, 10) || 0) })
                }
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            Simpan Pengaturan
          </button>
        </div>
      </form>

      {/* Live Preview of Calibration */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-slate-900 pb-3 border-b border-slate-100">
          Pratinjau Hasil Kalibrasi ({form.paperWidthMm}mm)
        </h2>
        <div className="mt-4 bg-slate-100 border border-slate-200 rounded-lg p-5 flex justify-center overflow-auto">
          <ThermalReceipt
            transaction={SAMPLE_PHOTO_TRANSACTION}
            settings={form}
            scale={1.15}
          />
        </div>
      </div>
    </div>
  );
};
