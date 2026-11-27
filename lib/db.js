// =========================================================
// Koneksi database SQLite
// Data disimpan di satu file lokal: data/patungin.db
// File dan tabel dibuat otomatis saat aplikasi pertama kali jalan.
// =========================================================
import { DatabaseSync } from "node:sqlite"; // SQLite bawaan Node.js, tanpa install tambahan
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "patungin.db");

function createConnection() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);

  db.exec("PRAGMA journal_mode = WAL;"); // lebih aman saat baca dan tulis bersamaan
  db.exec("PRAGMA foreign_keys = ON;"); // aktifkan relasi antar tabel

  // Skema tabel (lihat PERANCANGAN.md bagian Rancangan Database)
  db.exec(`
    CREATE TABLE IF NOT EXISTS patungan (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      judul          TEXT    NOT NULL,
      tanggal        TEXT    NOT NULL,
      pajak_persen   REAL    NOT NULL DEFAULT 0,
      service_persen REAL    NOT NULL DEFAULT 0,
      diskon         INTEGER NOT NULL DEFAULT 0,
      ongkir         INTEGER NOT NULL DEFAULT 0,
      bulatkan       INTEGER NOT NULL DEFAULT 1,
      subtotal       INTEGER NOT NULL,
      total_asli     INTEGER NOT NULL,
      total_bayar    INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS peserta (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      patungan_id  INTEGER NOT NULL REFERENCES patungan(id) ON DELETE CASCADE,
      nama         TEXT    NOT NULL,
      subtotal     INTEGER NOT NULL,
      bayar        INTEGER NOT NULL,
      lunas        INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_peserta_patungan ON peserta(patungan_id);
  `);

  return db;
}

// Simpan koneksi di globalThis supaya tidak dibuka berulang kali saat hot reload (npm run dev)
const globalForDb = globalThis;
export const db = globalForDb.__patunginDb ?? createConnection();
if (process.env.NODE_ENV !== "production") globalForDb.__patunginDb = db;
