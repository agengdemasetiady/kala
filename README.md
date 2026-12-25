# Kala - Ruang Kerja Mahasiswa

**Kala** adalah aplikasi ruang kerja mahasiswa (*Progressive Web App*) untuk mengatur tenggat tugas beserta lampiran file, menyusun catatan kuliah berbasis blok ala Notion, mengelola jadwal KRS & kalender bulanan, hingga mencatat cicilan patungan kelompok lengkap dengan rekap WhatsApp yang rapi.

Live Web App: **https://kala.agengdemasetiady.workers.dev**

---

## Fitur Utama

- **Beranda Interaktif**: Sapaan dinamis, *quick-capture* tugas berbahasa alami (`"Laporan Algo besok 23:59 !penting"`), ringkasan metrik semester, karusel mata kuliah KRS, dan agenda 7 hari *Pekan ini*.
- **Tugas, Lampiran File, & Pod Fokus 25m**: Mode **Daftar** dan **Papan Kanban** (*drag-and-drop*), sub-tugas (*checklist*), tautan eksternal (Google Drive, Docs, GitHub, LMS), unggah file lampiran (PDF, gambar, dokumen), serta *floating Pomodoro timer* yang bisa digeser bebas.
- **Catatan Kuliah Berbasis Blok**: Ketik `/` di baris baru untuk membuat Judul, Subjudul, Checklist, Sorotan Penting, Kode Program, Rumus, atau Garis Pembatas, lengkap dengan ekspor langsung ke `.md` (Markdown).
- **Kalender & Jadwal Kuliah (KRS)**: Tampilan bulanan bergaya native di ponsel (indikator titik warna mata kuliah + agenda harian) dan sel penuh di desktop, ditambah mode **Jadwal Kuliah Mingguan**.
- **Patungan Kelompok & Cicilan Bertahap**: Hitung bagi rata atau nominal berbeda tiap anggota, catat pembayaran sebagian (*cicil 50%*), salin info rekening/QRIS 1-klik, dan salin rekap WhatsApp bersih tanpa tanda kurung kotak.
- **Navigasi Mobile Bergaya iOS & Desktop Resizable Sidebar**: Dock bawah mengambang transparan (*floating translucent capsule*) di ponsel, serta sidebar desktop ala Gemini yang bisa dilipat/ditarik halus beserta klik kanan **Sematkan**.
- **Notifikasi Tenggat ke Perangkat**: Pengingat otomatis H-1 (*besok deadline*), 2 jam sebelum batas kumpul, dan rekap pagi melalui Service Worker Notification API.
- **Akun & Mode Demo**: Sesi akun tersinkronisasi lintas perangkat, dilengkapi **Mode Demo** sementara tanpa menyimpan data permanen bagi pengunjung yang ingin mencoba terlebih dahulu.

---

## Struktur Kode Proyek

```text
kala/
├── migrations/
│   └── 0001_init.sql               # Skema database SQLite (Cloudflare D1)
├── public/
│   ├── favicon.svg                 # Ikon buku 3D Kala
│   ├── pwa-192.svg / pwa-512.svg   # Ikon manifest Progressive Web App
│   ├── push-sw.js                  # Service Worker handler untuk Push & Notification Click
│   ├── _headers                    # Security headers aset statis
│   └── robots.txt / sitemap.xml    # Konfigurasi perayap mesin pencari
├── src/
│   ├── components/
│   │   ├── kala/KalaLogo.tsx       # Komponen animasi logo buku 3D Kala
│   │   ├── AuthModal.tsx           # Modal Masuk, Daftar Akun, & Mode Demo
│   │   ├── CommandPalette.tsx      # Pencarian & perintah kilat (Ctrl+K)
│   │   ├── CustomDateTimePicker.tsx# Pemilih tanggal & jam kustom
│   │   ├── CustomSelect.tsx        # Dropdown kustom responsif
│   │   ├── FocusTimer.tsx          # Pod timer fokus 25 menit yang bisa digeser
│   │   ├── MobileNav.tsx           # Top bar kaca & floating bottom dock ala iOS
│   │   ├── ResponsiveSheet.tsx     # Bottom sheet sentuh (HP) & slide-over/modal (PC)
│   │   ├── Sidebar.tsx             # Sidebar desktop resizable + folder mata kuliah KRS
│   │   ├── TaskInspector.tsx       # Panel detail tugas, sub-tugas, & upload file
│   │   └── UserProfileCard.tsx     # Studio kustomisasi avatar karakter (DiceBear)
│   ├── data/
│   │   └── seed.ts                 # Data contoh Semester 1 untuk Mode Demo
│   ├── hooks/
│   │   ├── useTheme.ts             # Tema gelap/terang & aksen warna
│   │   └── useWorkspaceStore.ts    # State ruang kerja & manajemen CRUD
│   ├── lib/
│   │   ├── api.ts                  # Client HTTP ke endpoint Worker (/api/*)
│   │   ├── dicebear.ts             # Generator & preset avatar DiceBear
│   │   ├── format.ts               # Parser bahasa alami, tanggal ID, & rekap WA
│   │   └── notifications.ts        # Mesin pengingat tenggat & Service Worker push
│   ├── views/
│   │   ├── LandingSite.tsx         # Halaman depan publik (Beranda, Fitur, Panduan, Kontak)
│   │   ├── HomeView.tsx            # Dashboard ringkasan ruang kerja
│   │   ├── TasksView.tsx           # Daftar tugas & papan Kanban
│   │   ├── NotesView.tsx           # Editor catatan blok ala Notion
│   │   ├── CalendarView.tsx        # Kalender bulanan & jadwal KRS mingguan
│   │   └── PatunganView.tsx        # Manajemen patungan & cicilan anggota
│   ├── App.tsx                     # Routing utama, sinkronisasi sesi, & pintasan global
│   └── index.css                   # Design tokens & baseline mobile-native CSS
├── worker/
│   ├── index.ts                    # Hono API router (/api/auth, /api/workspace, /api/files, /api/contact)
│   ├── auth.ts                     # Konfigurasi Better Auth + Drizzle D1 adapter
│   ├── crypto.ts                   # Web Crypto PBKDF2-SHA256 & Cloudflare Turnstile siteverify
│   ├── schema.ts                   # Skema tabel Drizzle ORM
│   └── env.ts                      # Tipe binding Cloudflare Worker (D1, R2, Assets, Secrets)
├── vite.config.ts                  # Konfigurasi build Vite & PWA Workbox
└── wrangler.jsonc                  # Konfigurasi deployment Cloudflare Workers
```

---

## Arsitektur Teknis

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Motion, Lucide Icons, Sonner, DiceBear, `vite-plugin-pwa`.
- **Backend Edge**: Cloudflare Workers + Hono (`/api/*` satu origin dengan SPA statis).
- **Autentikasi & Proteksi Bot**: Better Auth (`PBKDF2-HMAC-SHA256` Web Crypto) + Cloudflare Turnstile.
- **Database & File Storage**: Cloudflare D1 (`SQLite`) untuk akun, sesi, snapshot ruang kerja, dan pesan masukan; Cloudflare R2 untuk penyimpanan file lampiran tugas.

---

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Pemeriksaan tipe & *build* produksi:

```bash
npm run typecheck:worker
npm run build
npm run build:worker
```

Deploy ke Cloudflare Workers:

```bash
npx wrangler deploy
```
