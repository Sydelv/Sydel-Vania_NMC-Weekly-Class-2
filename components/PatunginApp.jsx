"use client";
// =========================================================
// Komponen interaktif Patungin (berjalan di browser)
// Konsep Weekly 2 yang dipakai:
//   - Event handling : onSubmit, onClick, onChange
//   - Form input     : event.preventDefault(), konversi String ke angka
//   - Validation     : validate() sebelum menghitung, error tampil merah
//   - Server Actions : simpanPatungan, ubahLunas, hapusPatungan (CRUD ke SQLite)
// =========================================================
import { useOptimistic, useRef, useState, useTransition } from "react";
import { validate, calculate, toNumber, rupiah } from "@/lib/hitung";
import { simpanPatungan, ubahLunas, hapusPatungan, hapusSemuaPatungan } from "@/app/actions";

export default function PatunginApp({ riwayat: riwayatServer }) {
  // Optimistic UI: tampilan langsung berubah, database menyusul di belakang
  const [riwayat, ubahRiwayatOptimis] = useOptimistic(riwayatServer, (state, aksi) => {
    if (aksi.type === "lunas") {
      return state.map((b) => ({
        ...b,
        peserta: b.peserta.map((p) => (p.id === aksi.pesertaId ? { ...p, lunas: aksi.lunas } : p)),
      }));
    }
    if (aksi.type === "hapus") return state.filter((b) => b.id !== aksi.id);
    if (aksi.type === "hapusSemua") return [];
    return state;
  });
  const nextKey = useRef(3);
  const [judul, setJudul] = useState("");
  const [peserta, setPeserta] = useState([
    { key: 1, nama: "", subtotal: "" },
    { key: 2, nama: "", subtotal: "" },
  ]);
  const [biaya, setBiaya] = useState({ pajak: "", service: "", diskon: "", ongkir: "" });
  const [bulatkan, setBulatkan] = useState(true);

  const [errors, setErrors] = useState({});
  const [invalidRows, setInvalidRows] = useState({});
  const [hasil, setHasil] = useState(null); // tagihan yang sedang ditampilkan
  const [payload, setPayload] = useState(null); // data mentah untuk dikirim ke server
  const [tersimpan, setTersimpan] = useState(false);
  const [toast, setToast] = useState("");
  const [isPending, startTransition] = useTransition();
  const toastTimer = useRef(null);

  function showToast(message) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2200);
  }

  // ---------- Peserta ----------
  function tambahOrang() {
    setPeserta((list) => [...list, { key: nextKey.current++, nama: "", subtotal: "" }]);
  }

  function hapusOrang(key) {
    if (peserta.length <= 2) {
      showToast("Minimal 2 orang untuk patungan");
      return;
    }
    setPeserta((list) => list.filter((p) => p.key !== key));
  }

  function ubahPeserta(key, field, value) {
    setPeserta((list) => list.map((p) => (p.key === key ? { ...p, [field]: value } : p)));
  }

  // ---------- Submit form: hitung di browser ----------
  function handleSubmit(event) {
    event.preventDefault(); // cegah reload halaman

    // Ambil data input lalu ubah teks menjadi angka
    const data = {
      judul: judul.trim(),
      peserta: peserta.map((p) => ({ nama: p.nama.trim(), subtotal: toNumber(p.subtotal) })),
      pajakPersen: toNumber(biaya.pajak),
      servicePersen: toNumber(biaya.service),
      diskon: toNumber(biaya.diskon),
      ongkir: toNumber(biaya.ongkir),
      bulatkan,
    };

    const errs = validate(data);
    const rows = {};
    if (errs.peserta) {
      peserta.forEach((p, i) => {
        const d = data.peserta[i];
        rows[p.key] = { nama: !d.nama, subtotal: isNaN(d.subtotal) || d.subtotal <= 0 };
      });
    }
    setErrors(errs);
    setInvalidRows(rows);

    if (Object.keys(errs).length > 0) {
      showToast("Cek lagi isian yang berwarna merah");
      return;
    }

    setPayload(data);
    setHasil(calculate(data));
    setTersimpan(false);

    if (window.innerWidth <= 860) {
      document.getElementById("hasil")?.scrollIntoView({ behavior: "smooth" });
    }
  }

  function handleReset() {
    setJudul("");
    setPeserta([
      { key: nextKey.current++, nama: "", subtotal: "" },
      { key: nextKey.current++, nama: "", subtotal: "" },
    ]);
    setBiaya({ pajak: "", service: "", diskon: "", ongkir: "" });
    setBulatkan(true);
    setErrors({});
    setInvalidRows({});
    setHasil(null);
    setPayload(null);
    setTersimpan(false);
  }

  // ---------- CREATE: simpan ke database lewat Server Action ----------
  function handleSimpan() {
    if (!payload || tersimpan) return;
    startTransition(async () => {
      const res = await simpanPatungan(payload);
      if (res.ok) {
        setTersimpan(true);
        showToast("Tersimpan ke database");
      } else {
        setErrors(res.errors ?? {});
        showToast("Server menolak data, cek lagi isiannya");
      }
    });
  }

  // ---------- UPDATE: centang lunas ----------
  function handleLunas(p, checked) {
    startTransition(async () => {
      ubahRiwayatOptimis({ type: "lunas", pesertaId: p.id, lunas: checked });
      await ubahLunas(p.id, checked);
    });
  }

  // ---------- DELETE ----------
  function handleHapus(id) {
    if (!confirm("Hapus patungan ini dari riwayat?")) return;
    startTransition(async () => {
      ubahRiwayatOptimis({ type: "hapus", id });
      await hapusPatungan(id);
      if (hasil?.id === id) setHasil(null);
      showToast("Riwayat dihapus");
    });
  }

  function handleHapusSemua() {
    if (!confirm("Hapus semua riwayat patungan? Tindakan ini tidak bisa dibatalkan.")) return;
    startTransition(async () => {
      ubahRiwayatOptimis({ type: "hapusSemua" });
      await hapusSemuaPatungan();
      if (hasil?.id) setHasil(null);
      showToast("Semua riwayat dihapus");
    });
  }

  function handleLihat(bill) {
    setHasil(bill);
    setPayload(null);
    setTersimpan(true);
    document.getElementById("hasil")?.scrollIntoView({ behavior: "smooth" });
  }

  // ---------- Ringkasan untuk chat ----------
  function buildSummary(bill) {
    const lines = [`*${bill.judul}*`, `Total: ${rupiah(bill.totalBayar)}`, ""];
    bill.peserta.forEach((p) => lines.push(`• ${p.nama}: ${rupiah(p.bayar)}`));
    lines.push("", "Dihitung pakai Patungin");
    return lines.join("\n");
  }

  async function handleSalin() {
    if (!hasil) return;
    const text = buildSummary(hasil);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    showToast("Ringkasan disalin, tinggal tempel di grup");
  }

  // Tampilkan data riwayat terbaru dari server jika yang dilihat adalah item riwayat
  const hasilTampil = hasil?.id ? riwayat.find((b) => b.id === hasil.id) ?? hasil : hasil;
  const selisih = hasilTampil ? hasilTampil.totalBayar - hasilTampil.totalAsli : 0;

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <div className="brand">
            <span className="brand-logo" aria-hidden="true">%</span>
            <div>
              <h1 className="brand-name">Patungin</h1>
              <p className="brand-tagline">Hitung patungan adil, tanpa debat di grup.</p>
            </div>
          </div>
          <nav className="header-nav" aria-label="Navigasi utama">
            <a href="#hitung">Hitung</a>
            <a href="#riwayat">Riwayat</a>
          </nav>
        </div>
      </header>

      <main className="container layout">
        {/* ============ FORM INPUT ============ */}
        <section id="hitung" className="card" aria-labelledby="judul-form">
          <h2 id="judul-form" className="card-title">Detail Tagihan</h2>
          <p className="card-sub">
            Isi pesanan tiap orang. Pajak, service, dan diskon dibagi sesuai porsi pesanan. Ongkir dibagi rata.
          </p>

          <form onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="judul">Nama acara</label>
              <input
                type="text"
                id="judul"
                placeholder="Contoh: Makan siang di Warteg Bahari"
                maxLength={60}
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
              />
              <small className="error">{errors.judul}</small>
            </div>

            <fieldset className="people">
              <legend>Peserta dan pesanannya</legend>
              <div className="people-list">
                {peserta.map((p) => (
                  <div className="person-row" key={p.key}>
                    <input
                      type="text"
                      className={`person-name ${invalidRows[p.key]?.nama ? "invalid" : ""}`}
                      placeholder="Nama"
                      maxLength={30}
                      aria-label="Nama peserta"
                      value={p.nama}
                      onChange={(e) => ubahPeserta(p.key, "nama", e.target.value)}
                    />
                    <input
                      type="number"
                      className={`person-amount ${invalidRows[p.key]?.subtotal ? "invalid" : ""}`}
                      placeholder="Pesanan, Rp"
                      min="0"
                      step="100"
                      aria-label="Total pesanan dalam rupiah"
                      value={p.subtotal}
                      onChange={(e) => ubahPeserta(p.key, "subtotal", e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn-icon remove-person"
                      aria-label="Hapus orang ini"
                      onClick={() => hapusOrang(p.key)}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <button type="button" className="btn btn-ghost" onClick={tambahOrang}>
                + Tambah orang
              </button>
              <small className="error">{errors.peserta}</small>
            </fieldset>

            <div className="grid-2">
              {[
                ["pajak", "Pajak (%)", "pajakPersen", "0.1", "100"],
                ["service", "Service (%)", "servicePersen", "0.1", "100"],
                ["diskon", "Diskon (Rp)", "diskon", "100"],
                ["ongkir", "Ongkir (Rp)", "ongkir", "100"],
              ].map(([id, label, errKey, step, max]) => (
                <div className="field" key={id}>
                  <label htmlFor={id}>{label}</label>
                  <input
                    type="number"
                    id={id}
                    min="0"
                    max={max}
                    step={step}
                    placeholder="0"
                    className={errors[errKey] ? "invalid" : ""}
                    value={biaya[id]}
                    onChange={(e) => setBiaya((b) => ({ ...b, [id]: e.target.value }))}
                  />
                  <small className="error">{errors[errKey]}</small>
                </div>
              ))}
            </div>

            <label className="check">
              <input type="checkbox" checked={bulatkan} onChange={(e) => setBulatkan(e.target.checked)} />
              <span>Bulatkan ke atas per Rp100 biar gampang transfer</span>
            </label>

            <div className="actions">
              <button type="submit" className="btn btn-primary">
                Hitung Patungan
              </button>
              <button type="button" className="btn btn-ghost" onClick={handleReset}>
                Reset
              </button>
            </div>
          </form>
        </section>

        {/* ============ HASIL ============ */}
        <section id="hasil" className="card result" aria-labelledby="judul-hasil" aria-live="polite">
          <h2 id="judul-hasil" className="card-title">Hasil Patungan</h2>

          {!hasilTampil ? (
            <div className="empty">
              <div className="empty-icon" aria-hidden="true">🧾</div>
              <p>
                Hasil akan muncul di sini setelah kamu klik <strong>Hitung Patungan</strong>.
              </p>
            </div>
          ) : (
            <div>
              <div className="summary">
                <div>
                  <p className="summary-label">{hasilTampil.judul}</p>
                  <p className="summary-total">{rupiah(hasilTampil.totalBayar)}</p>
                </div>
                <span className="badge">{hasilTampil.peserta.length} orang</span>
              </div>

              <ul className="breakdown">
                <li><span>Subtotal pesanan</span><span>{rupiah(hasilTampil.subtotal)}</span></li>
                {hasilTampil.pajak > 0 && (
                  <li><span>Pajak {hasilTampil.pajakPersen}%</span><span>{rupiah(hasilTampil.pajak)}</span></li>
                )}
                {hasilTampil.service > 0 && (
                  <li><span>Service {hasilTampil.servicePersen}%</span><span>{rupiah(hasilTampil.service)}</span></li>
                )}
                {hasilTampil.diskon > 0 && (
                  <li><span>Diskon</span><span>- {rupiah(hasilTampil.diskon)}</span></li>
                )}
                {hasilTampil.ongkir > 0 && (
                  <li><span>Ongkir (dibagi rata)</span><span>{rupiah(hasilTampil.ongkir)}</span></li>
                )}
              </ul>

              <ul className="share-list">
                {hasilTampil.peserta.map((p) => (
                  <li className="share-item" key={p.id ?? p.nama}>
                    <div>
                      <div className="share-name">{p.nama}</div>
                      <div className="share-detail">Pesanan {rupiah(p.subtotal)}</div>
                    </div>
                    <div className="share-amount">{rupiah(p.bayar)}</div>
                  </li>
                ))}
              </ul>

              {hasilTampil.bulatkan && selisih > 0 && (
                <p className="note">
                  Total asli {rupiah(hasilTampil.totalAsli)}. Lebih {rupiah(selisih)} karena pembulatan, bisa jadi
                  uang kembalian atau tip.
                </p>
              )}

              <div className="actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSimpan}
                  disabled={tersimpan || isPending}
                >
                  {tersimpan ? "Tersimpan ✓" : isPending ? "Menyimpan..." : "Simpan ke Riwayat"}
                </button>
                <button type="button" className="btn btn-ghost" onClick={handleSalin}>
                  Salin Ringkasan
                </button>
                <a
                  className="btn btn-ghost"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={"https://wa.me/?text=" + encodeURIComponent(buildSummary(hasilTampil))}
                >
                  Kirim ke WhatsApp
                </a>
              </div>
            </div>
          )}
        </section>

        {/* ============ RIWAYAT ============ */}
        <section id="riwayat" className="card history" aria-labelledby="judul-riwayat">
          <div className="history-head">
            <h2 id="judul-riwayat" className="card-title">Riwayat Patungan</h2>
            {riwayat.length > 0 && (
              <button type="button" className="btn btn-text" onClick={handleHapusSemua} disabled={isPending}>
                Hapus semua
              </button>
            )}
          </div>
          <p className="card-sub">
            Tersimpan di database SQLite. Centang nama yang sudah bayar supaya kamu tahu siapa yang belum lunas.
          </p>
          <span className="db-badge">Terhubung ke database · {riwayat.length} patungan</span>

          {riwayat.length === 0 ? (
            <div className="empty small">Belum ada riwayat. Hitung lalu simpan patungan pertamamu.</div>
          ) : (
            <ul className="history-list">
              {riwayat.map((bill) => {
                const lunasCount = bill.peserta.filter((p) => p.lunas).length;
                const percent = Math.round((lunasCount / bill.peserta.length) * 100);
                const tanggal = new Date(bill.tanggal).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                });
                return (
                  <li className="history-item" key={bill.id}>
                    <div className="history-top">
                      <div>
                        <p className="history-title">{bill.judul}</p>
                        <p className="history-date">
                          {tanggal} · {bill.peserta.length} orang
                        </p>
                      </div>
                      <span className="history-total">{rupiah(bill.totalBayar)}</span>
                    </div>
                    <div className="progress">
                      <div className="progress-bar" style={{ width: `${percent}%` }} />
                    </div>
                    <p className="progress-text">
                      {lunasCount === bill.peserta.length
                        ? "Semua sudah lunas 🎉"
                        : `${lunasCount} dari ${bill.peserta.length} orang sudah bayar`}
                    </p>
                    <ul className="pay-list">
                      {bill.peserta.map((p) => (
                        <li key={p.id}>
                          <label>
                            <span className="who">
                              <input
                                type="checkbox"
                                checked={p.lunas}
                                onChange={(e) => handleLunas(p, e.target.checked)}
                              />
                              <span className={p.lunas ? "paid" : ""}>{p.nama}</span>
                            </span>
                            <span>{rupiah(p.bayar)}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                    <div className="history-actions">
                      <button type="button" className="btn btn-ghost" onClick={() => handleLihat(bill)}>
                        Lihat
                      </button>
                      <button type="button" className="btn btn-text" onClick={() => handleHapus(bill.id)}>
                        Hapus
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>

      <footer className="site-footer">
        <div className="container">
          <p>Patungin · Tugas Weekly Class #2 Web Development · GDGoC Universitas Gunadarma</p>
        </div>
      </footer>

      <div className={`toast ${toast ? "show" : ""}`} role="status" aria-live="polite">
        {toast}
      </div>
    </>
  );
}
