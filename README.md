# Nota 58mm — Manfaat Digital Printing

Aplikasi kasir dan cetak nota termal **58mm** dengan penyimpanan riwayat transaksi ke database lokal (**IndexedDB**).

## Fitur Utama
- Tata letak nota termal 58mm lengkap dengan pratinjau langsung
- Tanggal & jam order otomatis mengikuti hari ini dan dapat diedit manual
- Simpan, cari, filter, edit, duplikat, dan cetak ulang riwayat transaksi di database lokal (IndexedDB)
- Cetak via printer driver 58mm, Bluetooth ESC/POS, unduh gambar PNG, atau kirim ringkasan WhatsApp
- Backup & pulihkan database lokal (JSON) serta ekspor laporan (CSV)

## Cara Upload ke GitHub & Deploy ke Vercel

### 1. Upload ke GitHub
1. Buat repository baru di [GitHub](https://github.com/new).
2. Jalankan perintah berikut di folder project ini:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Nota 58mm Manfaat Digital Printing"
   git branch -M main
   git remote add origin https://github.com/USERNAME_ANDA/NAMA_REPO_ANDA.git
   git push -u origin main
   ```

### 2. Deploy di Vercel
1. Buka [Vercel](https://vercel.com) dan login dengan akun GitHub Anda.
2. Klik **Add New... > Project**.
3. Pilih repository GitHub yang baru Anda upload.
4. Framework **Vite**, Build Command `npm run build`, dan Output Directory `dist` sudah terkonfigurasi otomatis melalui `vercel.json` (tidak perlu mengatur Environment Variable apa pun).
5. Klik **Deploy**.
