// =========================================================
// Query database (dipanggil hanya dari server)
// =========================================================
import "server-only";
import { db } from "./db";

// Ambil semua riwayat beserta pesertanya, terbaru di atas
export function getRiwayat() {
  const daftar = db.prepare("SELECT * FROM patungan ORDER BY id DESC").all();
  const ambilPeserta = db.prepare(
    "SELECT id, nama, subtotal, bayar, lunas FROM peserta WHERE patungan_id = ? ORDER BY id"
  );

  return daftar.map((row) => ({
    id: row.id,
    judul: row.judul,
    tanggal: row.tanggal,
    pajakPersen: row.pajak_persen,
    servicePersen: row.service_persen,
    pajak: (row.subtotal * row.pajak_persen) / 100,
    service: (row.subtotal * row.service_persen) / 100,
    diskon: row.diskon,
    ongkir: row.ongkir,
    bulatkan: row.bulatkan === 1,
    subtotal: row.subtotal,
    totalAsli: row.total_asli,
    totalBayar: row.total_bayar,
    peserta: ambilPeserta.all(row.id).map((p) => ({
      id: p.id,
      nama: p.nama,
      subtotal: p.subtotal,
      bayar: p.bayar,
      lunas: p.lunas === 1,
    })),
  }));
}

// Simpan patungan + semua peserta dalam satu transaksi (semua tersimpan atau tidak sama sekali)
export function insertPatungan(bill) {
  db.exec("BEGIN");
  try {
    const id = insertPatunganTanpaTransaksi(bill);
    db.exec("COMMIT");
    return id;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function insertPatunganTanpaTransaksi(bill) {
  const info = db
    .prepare(
      `INSERT INTO patungan
        (judul, tanggal, pajak_persen, service_persen, diskon, ongkir, bulatkan, subtotal, total_asli, total_bayar)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      bill.judul,
      new Date().toISOString(),
      bill.pajakPersen,
      bill.servicePersen,
      Math.round(bill.diskon),
      Math.round(bill.ongkir),
      bill.bulatkan ? 1 : 0,
      Math.round(bill.subtotal),
      bill.totalAsli,
      bill.totalBayar
    );

  const patunganId = info.lastInsertRowid;
  const insertPeserta = db.prepare(
    "INSERT INTO peserta (patungan_id, nama, subtotal, bayar) VALUES (?, ?, ?, ?)"
  );
  for (const p of bill.peserta) {
    insertPeserta.run(patunganId, p.nama, Math.round(p.subtotal), p.bayar);
  }
  return Number(patunganId);
}

export function updateLunas(pesertaId, lunas) {
  return Number(db.prepare("UPDATE peserta SET lunas = ? WHERE id = ?").run(lunas ? 1 : 0, pesertaId).changes);
}

export function deletePatungan(id) {
  // Peserta ikut terhapus otomatis karena ON DELETE CASCADE
  return Number(db.prepare("DELETE FROM patungan WHERE id = ?").run(id).changes);
}

export function deleteSemua() {
  return Number(db.prepare("DELETE FROM patungan").run().changes);
}
