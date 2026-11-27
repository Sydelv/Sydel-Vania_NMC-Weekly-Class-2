# Perancangan Aplikasi Patungin

**Tugas Weekly Class #2 Web Development, GDGoC Universitas Gunadarma**
Tema: **Tech for Convenience** (Make Daily Life Easier)
Stack: **Next.js (App Router) + SQLite**

---

## 0. Latar Belakang Masalah

Makan bareng teman, pesan makanan online rame-rame, atau nongkrong di kafe hampir selalu berakhir dengan pertanyaan yang sama: *"Jadi aku bayar berapa?"*

Tagihan jarang bisa dibagi rata begitu saja:

- Tiap orang pesan menu dengan harga berbeda.
- Pajak dan service harus dibagi sesuai porsi pesanan.
- Diskon atau promo seharusnya ikut dinikmati semua orang secara adil.
- Ongkir wajar dibagi rata.
- Setelah dihitung, masih harus diingat siapa yang sudah transfer dan siapa yang belum.

**Solusi:** Patungin, web app untuk menghitung patungan secara adil dalam hitungan detik, membagikan hasilnya ke WhatsApp, dan mencatat status lunas setiap orang di database.

---

## 1. Requirement Gathering (Kebutuhan Sistem)

### Functional Requirement

| Kode | Kebutuhan |
|---|---|
| F-01 | Pengguna dapat mengisi nama acara (opsional). |
| F-02 | Pengguna dapat menambah dan menghapus peserta (minimal 2 orang). |
| F-03 | Pengguna dapat mengisi nama dan total pesanan setiap peserta. |
| F-04 | Pengguna dapat mengisi pajak (%), service (%), diskon (Rp), dan ongkir (Rp). |
| F-05 | Sistem memvalidasi input dan menampilkan pesan error merah tanpa reload halaman. |
| F-06 | Sistem menghitung jumlah bayar tiap orang secara proporsional. |
| F-07 | Pengguna dapat memilih pembulatan ke atas per Rp100. |
| F-08 | Pengguna dapat menyalin ringkasan atau mengirimnya ke WhatsApp. |
| F-09 | Pengguna dapat menyimpan hasil ke database (CREATE). |
| F-10 | Pengguna dapat melihat riwayat patungan dari database (READ). |
| F-11 | Pengguna dapat menandai peserta yang sudah lunas (UPDATE). |
| F-12 | Pengguna dapat menghapus satu atau semua riwayat (DELETE). |
| F-13 | Sistem menyediakan endpoint API `GET /api/patungan` yang mengembalikan riwayat dalam format JSON. |

### Non-Functional Requirement

| Kode | Kebutuhan |
|---|---|
| NF-01 | **Responsive**: nyaman dipakai di layar HP. |
| NF-02 | **Data permanen**: riwayat disimpan di database SQLite sehingga tidak hilang saat browser ditutup atau server dimatikan. |
| NF-03 | **Integritas data**: server memvalidasi dan menghitung ulang data sebelum disimpan, tidak percaya begitu saja pada data dari browser. Penyimpanan patungan dan pesertanya memakai transaksi database. |
| NF-04 | **Keamanan**: query memakai prepared statement (parameter `?`) untuk mencegah SQL injection; React otomatis meng-escape teks sehingga input HTML tidak dijalankan. |
| NF-05 | **Responsif terhadap aksi**: centang lunas dan hapus langsung terlihat di layar (optimistic update) sambil database diperbarui di belakang. |
| NF-06 | **Mudah diakses**: semantic HTML, label di setiap input, dan menghormati pengaturan reduced motion. |

---

## 2. Scope & Feature Definition (prinsip MVP)

### In-Scope (dikerjakan di versi ini)

1. Form input tagihan dengan daftar peserta dinamis.
2. Validasi di browser dan validasi ulang di server.
3. Perhitungan patungan proporsional dan pembulatan.
4. Kartu hasil per orang dan rincian tagihan.
5. Salin ringkasan dan kirim ke WhatsApp.
6. Penyimpanan riwayat dan status lunas di database SQLite (CRUD lengkap).
7. Endpoint API JSON untuk membaca riwayat.

### Out-of-Scope (ditunda ke versi berikutnya)

1. Scan struk otomatis dengan kamera dan AI (OCR).
2. Input per item menu (satu menu dibagi beberapa orang).
3. Login akun, sehingga setiap pengguna punya riwayat sendiri.
4. Berbagi link patungan ke teman.
5. Integrasi pembayaran (QRIS / e-wallet).
6. Deploy online dengan database cloud (misalnya Turso atau PostgreSQL).

### Keputusan Teknologi: Dynamic Website

Patungin dibuat sebagai **website dynamic** karena isi riwayatnya diambil dari database setiap kali halaman dibuka, dan bisa berubah lewat aksi pengguna (simpan, centang lunas, hapus).

| Komponen | Pilihan | Alasan |
|---|---|---|
| Framework | Next.js App Router | Frontend dan backend dalam satu proyek ("restoran satu atap"), tidak perlu dua server terpisah. |
| Backend | Server Actions | Fungsi server yang bisa dipanggil langsung dari form/tombol tanpa membuat banyak endpoint. |
| Database | SQLite bawaan Node.js (`node:sqlite`) | Data tersimpan di satu file `data/patungin.db`, tanpa instal server database atau library native tambahan, tetap mendukung SQL standar. |
| API | Route Handler `GET /api/patungan` | Contoh komunikasi client dan server lewat HTTP GET dengan format JSON. |
| Tampilan | CSS murni dengan CSS variables | Tema pink konsisten dan mudah diubah dari satu tempat. |

### Arsitektur

```
 BROWSER (client)                       SERVER (Next.js)                    DATABASE
┌──────────────────────┐   panggil   ┌───────────────────────┐   SQL    ┌──────────────────┐
│ PatunginApp.jsx      │ ──────────► │ app/actions.js        │ ───────► │ data/patungin.db │
│ form, validasi,      │  Server     │ simpanPatungan        │          │  tabel patungan  │
│ hitung, riwayat      │  Actions    │ ubahLunas             │          │  tabel peserta   │
└──────────────────────┘             │ hapusPatungan         │          └──────────────────┘
          ▲                          └───────────────────────┘                   ▲
          │ HTML + data                                                          │
┌──────────────────────┐             ┌───────────────────────┐                   │
│ app/page.js          │ ──────────► │ lib/repository.js     │ ──────────────────┘
│ (Server Component)   │  getRiwayat │ query SELECT/INSERT/  │
└──────────────────────┘             │ UPDATE/DELETE         │
┌──────────────────────┐             └───────────────────────┘
│ GET /api/patungan    │ ──► JSON
└──────────────────────┘
```

### Rancangan Database

Relasi **satu ke banyak**: satu patungan punya banyak peserta. Jika patungan dihapus, pesertanya ikut terhapus (`ON DELETE CASCADE`).

**Tabel `patungan`**

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | INTEGER (Primary Key) | Nomor unik, bertambah otomatis |
| judul | TEXT | Nama acara |
| tanggal | TEXT | Waktu disimpan (format ISO) |
| pajak_persen | REAL | Persentase pajak |
| service_persen | REAL | Persentase service |
| diskon | INTEGER | Diskon dalam Rupiah |
| ongkir | INTEGER | Ongkir dalam Rupiah |
| bulatkan | INTEGER | 1 = dibulatkan per Rp100, 0 = tidak |
| subtotal | INTEGER | Total pesanan semua orang |
| total_asli | INTEGER | Total sebelum pembulatan |
| total_bayar | INTEGER | Total setelah pembulatan |

**Tabel `peserta`**

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | INTEGER (Primary Key) | Nomor unik peserta |
| patungan_id | INTEGER (Foreign Key) | Mengacu ke `patungan.id` |
| nama | TEXT | Nama peserta |
| subtotal | INTEGER | Total pesanan peserta |
| bayar | INTEGER | Jumlah yang harus dibayar |
| lunas | INTEGER | 1 = sudah bayar, 0 = belum |

### Pemetaan CRUD

| Operasi | Server Action / Route | SQL | Dipicu oleh |
|---|---|---|---|
| CREATE | `simpanPatungan()` | `INSERT INTO patungan`, `INSERT INTO peserta` (dalam 1 transaksi) | Tombol Simpan ke Riwayat |
| READ | `getRiwayat()` di `page.js` dan `GET /api/patungan` | `SELECT ... FROM patungan`, `SELECT ... FROM peserta` | Membuka halaman / endpoint API |
| UPDATE | `ubahLunas()` | `UPDATE peserta SET lunas = ?` | Checkbox nama peserta |
| DELETE | `hapusPatungan()`, `hapusSemuaPatungan()` | `DELETE FROM patungan` | Tombol Hapus / Hapus semua |

### Rumus Perhitungan

```
porsi = pesanan orang / total pesanan semua orang
bayar = pesanan + porsi x (pajak + service - diskon) + ongkir / jumlah orang
```

Jika pembulatan aktif, hasil tiap orang dibulatkan **ke atas** per Rp100 supaya total yang terkumpul tidak kurang.

---

## 3. User Flow

```
[Buka Patungin]
      ↓
[Server membaca riwayat dari SQLite, halaman tampil]
      ↓
[Isi nama acara, nama dan pesanan tiap orang]  ←→  [+ Tambah orang / × Hapus orang]
      ↓
[Isi pajak, service, diskon, ongkir]
      ↓
[Klik "Hitung Patungan"]
      ↓
[Validasi di browser]
   ├── (Data salah) → Kolom bermasalah merah + pesan error → kembali isi form
   └── (Data benar) → Hitung di browser → Tampilkan total, rincian, kartu tiap orang
      ↓
[Pilih aksi]
   ├── [Salin Ringkasan] / [Kirim ke WhatsApp]
   └── [Simpan ke Riwayat]
          ↓
       [Server Action: validasi ulang + hitung ulang di server]
          ├── (Ditolak) → tampilkan pesan error
          └── (Valid)   → INSERT ke SQLite → halaman otomatis menampilkan riwayat terbaru
      ↓
[Centang nama yang sudah bayar] → UPDATE ke SQLite → progres lunas ter-update
      ↓ (opsional)
[Lihat untuk membuka ulang / Hapus untuk DELETE dari SQLite]
```

---

## 4. Task Breakdown

### 1. Architecture (Pondasi)
- [x] Setup proyek Next.js App Router (`package.json`, `next.config.mjs`, `jsconfig.json`).
- [x] Buat koneksi SQLite dan skema tabel `patungan` dan `peserta` (`lib/db.js`).
- [x] Tentukan rumus perhitungan dan validasi bersama (`lib/hitung.js`).

### 2. Backend / Server Logic
- [x] Query database di `lib/repository.js`: `getRiwayat`, `insertPatungan` (transaksi), `updateLunas`, `deletePatungan`, `deleteSemua`.
- [x] Server Actions di `app/actions.js`: `simpanPatungan` (validasi dan hitung ulang di server), `ubahLunas`, `hapusPatungan`, `hapusSemuaPatungan`.
- [x] API `GET /api/patungan` yang mengembalikan JSON (`app/api/patungan/route.js`).

### 3. Frontend / UI
- [x] Halaman server `app/page.js` yang membaca riwayat dari database.
- [x] Komponen `PatunginApp.jsx`: form dengan peserta dinamis, validasi, kartu hasil, riwayat dengan progress bar dan checkbox lunas.
- [x] Optimistic update agar centang lunas dan hapus terasa instan.
- [x] Tema pink dan tampilan responsive (`app/globals.css`).

### 4. Integrasi & Testing
- [x] Tes validasi: form kosong dan pajak 150% memunculkan error merah.
- [x] Tes perhitungan: contoh "makan racha" menghasilkan Rp338.900, sama dengan hitungan manual.
- [x] Tes CRUD: simpan 2 patungan, centang lunas, refresh, status tetap sama.
- [x] Tes database: server dimatikan dan dinyalakan lagi, data tetap ada di `data/patungin.db`.
- [x] Tes API: `GET /api/patungan` mengembalikan JSON berisi 2 patungan.
- [x] Tes tampilan HP (lebar 390px).

---

## 5. Alur Prompting AI (Vibe Coding)

Aplikasi dibangun bertahap bersama AI coding assistant, mengikuti prinsip *prompt chaining* di materi Weekly 2. Setiap tahap dites di browser dulu sebelum lanjut.

| Tahap | Isi prompt (ringkas) |
|---|---|
| 1. Architecture | Role: developer Next.js App Router + SQLite. Buat setup proyek dan skema tabel `patungan` dan `peserta` saja, belum ada UI. |
| 2. Form Input | Buat form tagihan dengan peserta dinamis, validasi angka, dan Server Action untuk menyimpan ke SQLite. Validasi harus diulang di server. |
| 3. Hasil | Buat fungsi hitung proporsional dan tampilan kartu hasil per orang, plus tombol salin dan kirim ke WhatsApp. |
| 4. Riwayat & Aksi | Buat daftar riwayat dari database, checkbox lunas (UPDATE), dan tombol hapus (DELETE). Jangan ubah bagian form. |

---

## 6. Pemetaan ke Materi Weekly 2

| Konsep | Penerapan di Patungin |
|---|---|
| **DOM & Event Handling** | React menangani event `onSubmit`, `onClick`, `onChange` lalu memperbarui DOM. |
| **Form Input & Submit** | `event.preventDefault()` agar tidak reload; `parseFloat()` untuk mengubah teks jadi angka. |
| **Validation** | Validasi di browser (cepat) dan di server (aman), memakai fungsi `validate()` yang sama. |
| **API & HTTP Method** | `GET /api/patungan` untuk membaca data; Server Actions dikirim sebagai `POST` ke server. |
| **JSON** | Endpoint API mengembalikan data dalam format JSON. |
| **Static vs Dynamic** | Dynamic: isi riwayat disusun dari database setiap halaman dibuka. |
| **Next.js + SQLite** | Struktur fullstack satu proyek dengan Server Actions dan database file lokal, sama seperti studi kasus Expense Tracker. |
