import React, { useState } from 'react';
import { Edit3, Plus, Save, Trash2, X } from 'lucide-react';
import { CatalogItem } from '../types/receipt';
import { createId, formatNumberComma } from '../utils/format';

interface CatalogManagerProps {
  catalog: CatalogItem[];
  onSaveItem: (item: CatalogItem) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  onAddToReceipt: (item: CatalogItem) => void;
}

const EMPTY_FORM: Omit<CatalogItem, 'id'> = {
  name: '',
  defaultFileType: 'PDF',
  defaultNote: '-',
  unit: 'LBR',
  unitPrice: 0,
  category: 'Print Dokumen',
};

export const CatalogManager: React.FC<CatalogManagerProps> = ({
  catalog,
  onSaveItem,
  onDeleteItem,
  onAddToReceipt,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<CatalogItem, 'id'>>(EMPTY_FORM);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    await onSaveItem({
      id: editingId || createId(),
      name: form.name.trim().toUpperCase(),
      defaultFileType: form.defaultFileType.trim().toUpperCase(),
      defaultNote: form.defaultNote.trim() || '-',
      unit: form.unit.trim().toUpperCase() || 'LBR',
      unitPrice: Number(form.unitPrice) || 0,
      category: form.category.trim() || 'Umum',
    });
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleStartEdit = (item: CatalogItem) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      defaultFileType: item.defaultFileType,
      defaultNote: item.defaultNote,
      unit: item.unit,
      unitPrice: item.unitPrice,
      category: item.category,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Add / Edit Form */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? 'Edit Layanan' : 'Tambah Layanan Baru'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
              }}
              className="p-1 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 pt-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Layanan / Produk
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="PRINT HVS A4 - WARNA"
              className="w-full px-3 py-2 text-sm uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Format Default
              </label>
              <input
                type="text"
                value={form.defaultFileType}
                onChange={(e) => setForm({ ...form, defaultFileType: e.target.value })}
                placeholder="PDF"
                className="w-full px-3 py-2 text-sm uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Keterangan Default
              </label>
              <input
                type="text"
                value={form.defaultNote}
                onChange={(e) => setForm({ ...form, defaultNote: e.target.value })}
                placeholder="-"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Satuan
              </label>
              <input
                type="text"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                placeholder="LBR"
                className="w-full px-3 py-2 text-sm uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Harga Satuan (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={form.unitPrice}
                onChange={(e) =>
                  setForm({ ...form, unitPrice: parseInt(e.target.value, 10) || 0 })
                }
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kategori
            </label>
            <input
              type="text"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="Print Dokumen"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            {editingId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {editingId ? 'Simpan Perubahan' : 'Simpan ke Daftar Layanan'}
          </button>
        </form>
      </div>

      {/* Catalog Table */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5">
        <div className="pb-4 border-b border-slate-100">
          <h1 className="text-lg font-semibold text-slate-900">
            Daftar Layanan & Harga Cepat
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Klik Tambah ke Nota untuk langsung memasukkan item ke transaksi aktif
          </p>
        </div>

        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 pr-4">Nama Layanan</th>
                <th className="py-2.5 px-3">Kategori</th>
                <th className="py-2.5 px-3">Format</th>
                <th className="py-2.5 px-3 text-right">Harga</th>
                <th className="py-2.5 pl-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {catalog.map((item) => {
                const isConfirming = confirmDeleteId === item.id;
                return (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 pr-4">
                      <div className="font-medium text-slate-900 text-xs uppercase">
                        {item.name}
                      </div>
                      <div className="text-xs text-slate-500">{item.defaultNote}</div>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600">{item.category}</td>
                    <td className="py-2.5 px-3 text-xs font-semibold text-slate-700">
                      {item.defaultFileType}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-xs font-semibold text-slate-900 whitespace-nowrap">
                      {formatNumberComma(item.unitPrice)} / {item.unit}
                    </td>
                    <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                      {isConfirming ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteItem(item.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                          >
                            Hapus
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
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onAddToReceipt(item)}
                            className="px-2.5 py-1.5 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                          >
                            + Ke Nota
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartEdit(item)}
                            title="Edit Layanan"
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            title="Hapus Layanan"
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
      </div>
    </div>
  );
};
