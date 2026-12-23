# Kala - Ruang Kerja Mahasiswa

**Kala** adalah aplikasi web produktivitas mahasiswa (*Progressive Web App*) dengan logo buku 3D interaktif, kustomisasi avatar karakter *real-time* berbasis DiceBear, pengingat tenggat & lampiran tugas, catatan kuliah berbasis blok ala Notion, jadwal kelas & kalender bulanan, patungan kelompok dengan rekap WhatsApp, serta pod fokus mengambang (*floating Pomodoro*).

## Fitur Utama

- **Ringkasan Beranda (*Warm Editorial*)**: Sapaan kontekstual dengan 1 fakta paling mendesak hari ini, *inline quick-capture* (`"Laporan Algo besok 23:59 !penting"`), buku besar 4 metrik inti, strip interaktif 7 hari *Pekan ini*, dan pratinjau pengingat terjadwal.
- **Tugas & Lampiran**: Tampilan **Daftar** bebas kartu bertumpuk + **Papan Kanban** yang mendukung *drag-and-drop*, sub-tugas (*checklist*), banyak tautan lampiran (Google Drive, Docs, GitHub, LMS), dan panel detail responsif (*slide-over* di desktop, *bottom sheet* yang bisa ditarik jari di ponsel).
- **Catatan Blok ala Notion**: Mendukung blok Paragraf, Judul, Subjudul, Checklist, Sorotan Penting, Kode Program, Rumus, dan Garis Pembatas. Ketik `/` di awal baris untuk memilih blok, `Enter` untuk blok baru, serta ekspor langsung ke `.md` (Markdown).
- **Kalender & Jadwal Kuliah**: Mode **Kalender Bulan** dan **Jadwal Kuliah Mingguan** (Senin–Sabtu) lengkap dengan form tambah/hapus sesi kelas sesuai KRS.
- **Patungan Kelompok**: Pembagian **Bagi Rata Otomatis** atau **Nominal Berbeda per Orang**, salin cepat rekening/e-wallet bendahara, *toggle* status Lunas/Belum, dan 1-klik **Salin Rekap WhatsApp**.
- **Command Palette Instan (`Ctrl+K` / `⌘K`)**: Navigasi 0ms tanpa jeda animasi, cari apa saja, buat tugas cepat, atau ganti tema Kertas Terang / Meja Malam (*Dark Mode*).
- **PWA & Offline-First**: Tersimpan otomatis di `localStorage` (`0ms` delay), mendukung ekspor/impor file `.json`, Web Notification API, dan siap di-*install* ke layar utama ponsel atau desktop.

## Cara Menjalankan

```bash
npm install
npm run dev
```

Untuk membuat versi produksi siap *deploy* (Vercel / Netlify / Cloudflare Pages):

```bash
npm run build
npm run preview
```
