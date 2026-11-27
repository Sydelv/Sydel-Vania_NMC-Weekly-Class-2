"use server";
// =========================================================
// Server Actions: fungsi backend yang berjalan di server
// dan bisa dipanggil langsung dari komponen di browser.
// Setiap action mengubah database lalu memanggil revalidatePath("/")
// supaya halaman menampilkan data terbaru.
// =========================================================
import { revalidatePath } from "next/cache";
import { validate, calculate, toNumber } from "@/lib/hitung";
import { insertPatungan, updateLunas, deletePatungan, deleteSemua } from "@/lib/repository";

// CREATE: simpan patungan baru
export async function simpanPatungan(input) {
  // Data dari browser dirapikan dan diubah ke angka lagi di server
  const data = {
    judul: String(input?.judul ?? "").slice(0, 60),
    peserta: (Array.isArray(input?.peserta) ? input.peserta : []).slice(0, 50).map((p) => ({
      nama: String(p?.nama ?? ""),
      subtotal: toNumber(p?.subtotal),
    })),
    pajakPersen: toNumber(input?.pajakPersen),
    servicePersen: toNumber(input?.servicePersen),
    diskon: toNumber(input?.diskon),
    ongkir: toNumber(input?.ongkir),
    bulatkan: Boolean(input?.bulatkan),
  };

  // Validasi ulang di server, jangan hanya percaya validasi di browser
  const errors = validate(data);
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  // Hitung ulang di server lalu simpan hasilnya
  const bill = calculate(data);
  const id = insertPatungan(bill);
  revalidatePath("/");
  return { ok: true, id };
}

// UPDATE: tandai peserta lunas / belum
export async function ubahLunas(pesertaId, lunas) {
  const id = Number(pesertaId);
  if (!Number.isInteger(id)) return { ok: false };
  updateLunas(id, Boolean(lunas));
  revalidatePath("/");
  return { ok: true };
}

// DELETE: hapus satu patungan
export async function hapusPatungan(patunganId) {
  const id = Number(patunganId);
  if (!Number.isInteger(id)) return { ok: false };
  deletePatungan(id);
  revalidatePath("/");
  return { ok: true };
}

// DELETE: hapus semua riwayat
export async function hapusSemuaPatungan() {
  deleteSemua();
  revalidatePath("/");
  return { ok: true };
}
