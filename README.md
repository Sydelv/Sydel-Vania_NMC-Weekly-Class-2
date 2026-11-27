# Patungin 💗

Web app untuk **menghitung patungan secara adil**: pajak, service, dan diskon dibagi sesuai porsi pesanan, ongkir dibagi rata, lalu hasilnya bisa dikirim ke WhatsApp dan dicatat siapa yang sudah lunas. Riwayat disimpan di **database SQLite**.

Tugas **Weekly Class #2 Web Development, GDGoC Universitas Gunadarma**, tema **Tech for Convenience**.

Dokumen perancangan lengkap (Requirement, Scope, Rancangan Database, User Flow, Task Breakdown) ada di [PERANCANGAN.md](PERANCANGAN.md).

## Fitur

- Tambah dan hapus peserta secara dinamis
- Validasi input di browser dan validasi ulang di server
- Perhitungan proporsional pajak, service, diskon, dan ongkir
- Pembulatan ke atas per Rp100 biar gampang transfer
- Salin ringkasan atau kirim langsung ke WhatsApp
- Riwayat dan status lunas tersimpan di SQLite (CRUD lengkap lewat Server Actions)
- Endpoint API `GET /api/patungan` dalam format JSON
- Tampilan responsive, nyaman di HP

## Teknologi

- **Next.js 16** (App Router, Server Components, Server Actions)
- **React 19**
- **SQLite** bawaan Node.js (`node:sqlite`), tanpa library database tambahan
- CSS murni (tema pink)

## Cara Menjalankan

**Syarat:** Node.js versi **22.13 atau lebih baru** (disarankan versi LTS dari [nodejs.org](https://nodejs.org)). Cek dengan `node -v`.

```bash
# 1. Install dependency
npm install

# 2. Jalankan mode development
npm run dev
```

Buka **http://localhost:3000**. File database `data/patungin.db` beserta tabelnya dibuat otomatis saat halaman pertama kali dibuka.

Untuk mode production:

```bash
npm run build
npm start
```

Lihat data dalam format JSON di **http://localhost:3000/api/patungan**.

### Catatan

Saat server jalan, terminal bisa menampilkan `ExperimentalWarning: SQLite is an experimental feature`. Ini hanya peringatan dari Node.js karena modul `node:sqlite` masih berlabel eksperimental, bukan error. Aplikasi tetap berjalan normal.

## Struktur Folder

```
patungin/
├── app/
│   ├── layout.js              # kerangka HTML dan font
│   ├── page.js                # halaman utama (server), baca riwayat dari DB
│   ├── actions.js             # Server Actions: simpan, ubah lunas, hapus
│   ├── globals.css            # tampilan tema pink
│   └── api/patungan/route.js  # API GET /api/patungan (JSON)
├── components/
│   └── PatunginApp.jsx        # komponen interaktif (form, hasil, riwayat)
├── lib/
│   ├── db.js                  # koneksi SQLite dan skema tabel
│   ├── repository.js          # query SELECT / INSERT / UPDATE / DELETE
│   └── hitung.js              # validasi dan rumus patungan
├── data/                      # file database (dibuat otomatis, tidak di-commit)
├── PERANCANGAN.md
└── README.md
```

## Catatan Deploy

SQLite menyimpan data di file lokal, jadi aplikasi ini paling pas dijalankan di laptop untuk demo. Platform serverless seperti Vercel tidak menyimpan file secara permanen, sehingga untuk deploy online database perlu diganti ke layanan cloud (misalnya Turso atau PostgreSQL). Ini masuk daftar pengembangan berikutnya.
