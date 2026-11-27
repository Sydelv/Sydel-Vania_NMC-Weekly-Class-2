// =========================================================
// Logika validasi dan perhitungan patungan
// File ini dipakai di DUA tempat:
//   1. Browser (client) : untuk menampilkan hasil seketika saat klik Hitung
//   2. Server           : untuk menghitung ulang sebelum disimpan ke database,
//                         karena server tidak boleh percaya begitu saja pada data dari browser
// =========================================================

// Input kosong dianggap 0, sisanya diubah dari String ke angka
export function toNumber(value) {
  if (value === null || value === undefined) return 0;
  const text = String(value).trim();
  return text === "" ? 0 : parseFloat(text);
}

/**
 * Validasi data tagihan.
 * @returns {object} daftar error, kosong ({}) berarti data valid
 */
export function validate(data) {
  const errors = {};
  const peserta = Array.isArray(data.peserta) ? data.peserta : [];

  if (typeof data.judul === "string" && data.judul.length > 60) {
    errors.judul = "Nama acara maksimal 60 karakter.";
  }

  if (peserta.length < 2) {
    errors.peserta = "Minimal 2 orang untuk patungan.";
  } else {
    const adaYangSalah = peserta.some(
      (p) => !String(p.nama ?? "").trim() || isNaN(p.subtotal) || p.subtotal <= 0
    );
    if (adaYangSalah) {
      errors.peserta = "Setiap orang wajib punya nama dan pesanan berupa angka lebih dari 0.";
    } else {
      const names = peserta.map((p) => p.nama.trim().toLowerCase());
      if (new Set(names).size !== names.length) {
        errors.peserta = "Ada nama yang sama. Bedakan, misalnya Budi A dan Budi B.";
      } else if (peserta.some((p) => p.nama.trim().length > 30)) {
        errors.peserta = "Nama peserta maksimal 30 karakter.";
      }
    }
  }

  for (const key of ["pajakPersen", "servicePersen"]) {
    const v = data[key];
    if (isNaN(v) || v < 0 || v > 100) errors[key] = "Isi angka 0 sampai 100.";
  }

  for (const key of ["diskon", "ongkir"]) {
    const v = data[key];
    if (isNaN(v) || v < 0) errors[key] = "Tidak boleh negatif.";
  }

  if (Object.keys(errors).length === 0) {
    const subtotal = peserta.reduce((s, p) => s + p.subtotal, 0);
    const kotor = subtotal * (1 + (data.pajakPersen + data.servicePersen) / 100);
    if (data.diskon > kotor) errors.diskon = "Diskon lebih besar dari total tagihan.";
  }

  return errors;
}

/*
  Rumus per orang:
  porsi = pesanan orang / total pesanan
  bayar = pesanan + porsi x (pajak + service - diskon) + ongkir / jumlah orang
  Jika pembulatan aktif, dibulatkan KE ATAS per Rp100 supaya total tidak kurang.
*/
export function calculate(data) {
  const n = data.peserta.length;
  const subtotal = data.peserta.reduce((s, p) => s + p.subtotal, 0);
  const pajak = (subtotal * data.pajakPersen) / 100;
  const service = (subtotal * data.servicePersen) / 100;
  const ongkirPerOrang = data.ongkir / n;
  const totalAsli = subtotal + pajak + service - data.diskon + data.ongkir;

  const peserta = data.peserta.map((p) => {
    const porsi = p.subtotal / subtotal;
    let bayar = p.subtotal + porsi * (pajak + service - data.diskon) + ongkirPerOrang;
    bayar = data.bulatkan ? Math.ceil(bayar / 100) * 100 : Math.round(bayar);
    return { nama: p.nama.trim(), subtotal: p.subtotal, bayar, lunas: false };
  });

  return {
    judul: data.judul?.trim() || "Patungan tanpa judul",
    subtotal,
    pajak,
    service,
    pajakPersen: data.pajakPersen,
    servicePersen: data.servicePersen,
    diskon: data.diskon,
    ongkir: data.ongkir,
    bulatkan: Boolean(data.bulatkan),
    totalAsli: Math.round(totalAsli),
    totalBayar: peserta.reduce((s, p) => s + p.bayar, 0),
    peserta,
  };
}

export const rupiah = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
