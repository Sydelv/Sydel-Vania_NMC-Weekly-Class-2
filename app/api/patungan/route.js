// =========================================================
// API endpoint: GET /api/patungan
// Mengembalikan seluruh riwayat patungan dalam format JSON.
// Contoh penerapan materi API + JSON. Coba buka di browser:
// http://localhost:3000/api/patungan
// =========================================================
import { getRiwayat } from "@/lib/repository";

export const dynamic = "force-dynamic";

export function GET() {
  const data = getRiwayat();
  return Response.json({ jumlah: data.length, data });
}
