// =========================================================
// Halaman utama (Server Component)
// Berjalan di server: membaca riwayat dari SQLite (READ),
// lalu mengirim datanya ke komponen interaktif di browser.
// =========================================================
import { getRiwayat } from "@/lib/repository";
import PatunginApp from "@/components/PatunginApp";

// Selalu ambil data terbaru dari database setiap halaman dibuka
export const dynamic = "force-dynamic";

export default function Home() {
  const riwayat = getRiwayat();
  return <PatunginApp riwayat={riwayat} />;
}
