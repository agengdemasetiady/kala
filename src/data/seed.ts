import { DEFAULT_DICEBEAR_CONFIG } from '../lib/dicebear';
import { addDaysIso, formatShortDateId, getTodayIso } from '../lib/format';
import type { UserProfile, WorkspaceState } from '../types';

/**
 * Clean, completely empty workspace for newly registered users.
 * Zero pre-filled demo tasks, zero demo patungan, zero demo class sessions!
 */
export function createEmptyWorkspaceState(profilePatch?: Partial<UserProfile>): WorkspaceState {
  const name = profilePatch?.name?.trim() || 'Mahasiswa';
  return {
    profile: {
      name,
      semester: 'Semester 1',
      major: profilePatch?.major?.trim() || 'Mahasiswa',
      email: profilePatch?.email,
      isLoggedIn: Boolean(profilePatch?.isLoggedIn),
      dicebear: profilePatch?.dicebear || {
        ...DEFAULT_DICEBEAR_CONFIG,
        style: 'adventurer',
        seed: name,
        backgroundColor: 'e3f2ee',
        shape: 'circle'
      }
    },
    courses: [
      {
        id: 'umum',
        name: 'Umum',
        short: 'Umum',
        color: '#6366F1',
        sks: 2
      }
    ],
    schedule: [],
    tasks: [],
    notes: [],
    patungan: [],
    notifPrefs: {
      h24: true,
      h2: true,
      morning: true,
      sound: true
    }
  };
}

export function createSeedState(): WorkspaceState {
  const today = getTodayIso();

  return {
    profile: {
      name: 'Mahasiswa',
      semester: 'Semester 1',
      major: 'Informatika - Semester 1',
      dicebear: {
        ...DEFAULT_DICEBEAR_CONFIG,
        style: 'adventurer',
        seed: 'KalaMahasiswa',
        backgroundColor: 'e3f2ee',
        shape: 'circle'
      }
    },
    courses: [
      {
        id: 'algo',
        name: 'Algoritma & Pemrograman',
        short: 'Algoritma',
        color: '#146C5E',
        sks: 4,
        lecturer: 'Dr. Hendra Pratama'
      },
      {
        id: 'kalkulus',
        name: 'Kalkulus I',
        short: 'Kalkulus I',
        color: '#4B6B3C',
        sks: 3,
        lecturer: 'Prof. Ratna Sari'
      },
      {
        id: 'pti',
        name: 'Pengantar Teknologi Informasi',
        short: 'Pengantar TI',
        color: '#3B5B8C',
        sks: 3,
        lecturer: 'Ir. Bagus Santoso'
      },
      {
        id: 'inggris',
        name: 'Bahasa Inggris Akademik',
        short: 'B. Inggris',
        color: '#8C583A',
        sks: 2,
        lecturer: 'Nadia Kusuma, M.Hum.'
      },
      {
        id: 'pancasila',
        name: 'Pendidikan Pancasila',
        short: 'Pancasila',
        color: '#63537A',
        sks: 2,
        lecturer: 'Drs. Arif Wibowo'
      }
    ],
    schedule: [
      {
        id: 's1',
        day: 0,
        startTime: '08:00',
        endTime: '10:30',
        courseId: 'algo',
        room: 'Lab Komputer 2',
        type: 'Praktikum'
      },
      {
        id: 's2',
        day: 0,
        startTime: '13:00',
        endTime: '14:40',
        courseId: 'pancasila',
        room: 'Gedung B · R.204',
        type: 'Kuliah'
      },
      {
        id: 's3',
        day: 1,
        startTime: '09:30',
        endTime: '11:10',
        courseId: 'kalkulus',
        room: 'Gedung A · R.102',
        type: 'Kuliah'
      },
      {
        id: 's4',
        day: 2,
        startTime: '08:00',
        endTime: '09:40',
        courseId: 'pti',
        room: 'Gedung C · R.301',
        type: 'Kuliah'
      },
      {
        id: 's5',
        day: 2,
        startTime: '13:30',
        endTime: '15:10',
        courseId: 'inggris',
        room: 'Gedung B · R.108',
        type: 'Kuliah'
      },
      {
        id: 's6',
        day: 3,
        startTime: '10:00',
        endTime: '12:00',
        courseId: 'algo',
        room: 'Gedung C · R.205',
        type: 'Kuliah'
      },
      {
        id: 's7',
        day: 4,
        startTime: '08:30',
        endTime: '10:10',
        courseId: 'kalkulus',
        room: 'Gedung A · R.102',
        type: 'Diskusi'
      },
      {
        id: 's8',
        day: 5,
        startTime: '09:00',
        endTime: '11:00',
        courseId: 'pti',
        room: 'Perpustakaan Lt. 2',
        type: 'Diskusi'
      }
    ],
    tasks: [
      {
        id: 't1',
        title: 'Laporan Praktikum Modul 4: Perulangan & Array',
        courseId: 'algo',
        dueDate: addDaysIso(today, 1),
        dueTime: '23:59',
        status: 'progress',
        priority: 'high',
        attachments: [
          {
            id: 'a1',
            label: 'Folder Drive Laporan',
            url: 'https://drive.google.com/drive/folders/laporan-algo-4',
            kind: 'drive'
          },
          {
            id: 'a2',
            label: 'Kode Sumber GitHub',
            url: 'https://github.com/mahasiswa/praktikum-algo-modul4',
            kind: 'github'
          }
        ],
        subtasks: [
          { id: 'st1', title: 'Uji program array 2 dimensi di terminal', done: true },
          { id: 'st2', title: 'Ambil tangkapan layar output 3 kasus uji', done: true },
          { id: 'st3', title: 'Tulis analisis kompleksitas & ekspor PDF (<5 MB)', done: false }
        ],
        notes: 'Format nama file: NIM_Nama_Modul4.pdf. Unggah ke portal praktikum sebelum tengah malam.'
      },
      {
        id: 't2',
        title: 'Latihan Soal Turunan Fungsi Implisit (No. 1–15)',
        courseId: 'kalkulus',
        dueDate: addDaysIso(today, 2),
        dueTime: '18:00',
        status: 'todo',
        priority: 'high',
        attachments: [],
        subtasks: [
          { id: 'st4', title: 'Kerjakan nomor 1–8 di kertas folio bergaris', done: false },
          { id: 'st5', title: 'Kerjakan nomor 9–15 & periksa aturan rantai', done: false },
          { id: 'st6', title: 'Scan bersih ke satu file PDF', done: false }
        ],
        notes: 'Tulis tangan rapi di kertas folio bergaris lalu pindai ke PDF.'
      },
      {
        id: 't3',
        title: 'Slide Presentasi Arsitektur Komputer Modern',
        courseId: 'pti',
        dueDate: addDaysIso(today, 4),
        dueTime: '12:00',
        status: 'progress',
        priority: 'normal',
        attachments: [
          {
            id: 'a3',
            label: 'Google Slides Kelompok 3',
            url: 'https://docs.google.com/presentation/d/pti-kelompok-3',
            kind: 'docs'
          }
        ],
        subtasks: [
          { id: 'st7', title: 'Susun diagram perbandingan CPU vs GPU', done: true },
          { id: 'st8', title: 'Tambahkan catatan pembicara 3 menit', done: false }
        ],
        notes: 'Bagian saya: perbandingan CPU, GPU, dan NPU untuk beban kerja AI modern.'
      },
      {
        id: 't4',
        title: 'Ringkasan Artikel Jurnal Teknologi Pendidikan',
        courseId: 'inggris',
        dueDate: addDaysIso(today, 7),
        dueTime: '21:00',
        status: 'todo',
        priority: 'normal',
        attachments: [],
        subtasks: [
          { id: 'st9', title: 'Pilih 1 jurnal open-access tahun 2024–2026', done: false },
          { id: 'st10', title: 'Tulis abstract summary 400 kata + daftar kosakata', done: false }
        ],
        notes: 'Minimal 400 kata dalam Bahasa Inggris akademik, cantumkan sitasi APA edisi ke-7.'
      },
      {
        id: 't5',
        title: 'Esai Refleksi Nilai Pancasila di Lingkungan Kampus',
        courseId: 'pancasila',
        dueDate: addDaysIso(today, -2),
        dueTime: '23:59',
        status: 'done',
        priority: 'normal',
        attachments: [
          {
            id: 'a4',
            label: 'Bukti Unggah LMS #4412',
            url: 'https://lms.kampus.ac.id/submission/4412',
            kind: 'lms'
          }
        ],
        subtasks: [
          { id: 'st11', title: 'Finalisasi esai 1.000 kata', done: true },
          { id: 'st12', title: 'Unggah ke LMS kampus', done: true }
        ],
        notes: 'Sudah diunggah ke LMS, bukti pengumpulan tersimpan.'
      },
      {
        id: 't6',
        title: 'Kuis Pra-Praktikum Struktur Kontrol Dasar',
        courseId: 'algo',
        dueDate: addDaysIso(today, -4),
        dueTime: '17:00',
        status: 'done',
        priority: 'low',
        attachments: [],
        subtasks: [],
        notes: 'Nilai keluar: 92/100.'
      }
    ],
    notes: [
      {
        id: 'n1',
        title: 'Rencana Kerja Pekan UAS Semester 1',
        courseId: 'algo',
        pinned: true,
        updatedAt: 'Diubah hari ini, 20:15',
        blocks: [
          {
            id: 'b1',
            type: 'callout',
            text: 'Prioritas utama: bereskan Laporan Praktikum Algoritma sebelum besok malam pukul 23:59.'
          },
          { id: 'b2', type: 'h2', text: 'Urutan belajar akhir pekan' },
          {
            id: 'b3',
            type: 'todo',
            done: true,
            text: 'Rapikan kode perulangan bersarang dan uji 3 kasus uji'
          },
          {
            id: 'b4',
            type: 'todo',
            done: false,
            text: 'Ambil tangkapan layar terminal dan susun bab analisis'
          },
          {
            id: 'b5',
            type: 'todo',
            done: false,
            text: 'Kerjakan soal nomor 1 sampai 8 Kalkulus I'
          },
          {
            id: 'b6',
            type: 'code',
            text: 'for (int i = 0; i < n; i++) {\n  total += nilai[i];\n}\ndouble rataRata = (double) total / n;'
          },
          {
            id: 'b7',
            type: 'text',
            text: 'Catatan: ruang diskusi perpustakaan lantai 2 buka sampai pukul 17:00 pada hari Sabtu.'
          }
        ]
      },
      {
        id: 'n2',
        title: 'Ringkasan Turunan & Aturan Rantai',
        courseId: 'kalkulus',
        pinned: true,
        updatedAt: `Diubah ${formatShortDateId(addDaysIso(today, -1))}, 16:40`,
        blocks: [
          { id: 'b8', type: 'h2', text: 'Rumus inti yang sering keluar di kuis' },
          {
            id: 'b9',
            type: 'formula',
            text: "y = f(g(x))  ⇒  dy/dx = f'(g(x)) · g'(x)"
          },
          {
            id: 'b10',
            type: 'text',
            text: 'Selalu identifikasi fungsi luar dan fungsi dalam terlebih dahulu sebelum menurunkan fungsi implisit terhadap variabel x.'
          },
          {
            id: 'b11',
            type: 'todo',
            done: false,
            text: 'Ulangi contoh soal 4.3 dan 4.5 dari catatan papan tulis dosen'
          }
        ]
      },
      {
        id: 'n3',
        title: 'Pembagian Tugas Kelompok Pengantar TI',
        courseId: 'pti',
        pinned: false,
        updatedAt: `Diubah ${formatShortDateId(addDaysIso(today, -2))}, 11:20`,
        blocks: [
          {
            id: 'b12',
            type: 'text',
            text: 'Kelompok 3: Adi (CPU vs GPU), Bima (Memori & Cache), Citra (Penyimpanan NVMe SSD), Dimas (Studi kasus chip mobile).'
          },
          {
            id: 'b13',
            type: 'todo',
            done: true,
            text: 'Buat kerangka 10 slide bersama di Google Slides'
          },
          {
            id: 'b14',
            type: 'todo',
            done: false,
            text: 'Latihan presentasi 10 menit sebelum kelas dimulai'
          }
        ]
      }
    ],
    patungan: [
      {
        id: 'p1',
        title: 'Cetak & Jilid Makalah Pengantar TI',
        courseId: 'pti',
        holder: 'Citra',
        paymentMethod: 'BCA 7140882319 a.n. Citra',
        createdAt: formatShortDateId(addDaysIso(today, -1)),
        splitMode: 'equal',
        members: [
          { id: 'm1', name: 'Adi', share: 15000, paid: true },
          { id: 'm2', name: 'Bima', share: 15000, paid: true },
          { id: 'm3', name: 'Citra', share: 15000, paid: true },
          { id: 'm4', name: 'Dimas', share: 15000, paid: false }
        ]
      },
      {
        id: 'p2',
        title: 'Kopi & Camilan Kerja Kelompok Kalkulus',
        courseId: 'kalkulus',
        holder: 'Adi',
        paymentMethod: 'GoPay / QRIS 0812-8890-4411',
        createdAt: formatShortDateId(today),
        splitMode: 'equal',
        members: [
          { id: 'm5', name: 'Adi', share: 22500, paid: true },
          { id: 'm6', name: 'Fajar', share: 22500, paid: false },
          { id: 'm7', name: 'Gita', share: 22500, paid: true },
          { id: 'm8', name: 'Hana', share: 22500, paid: false }
        ]
      }
    ],
    notifPrefs: {
      h24: true,
      h2: true,
      morning: true,
      sound: true
    }
  };
}
