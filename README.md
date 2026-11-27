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
