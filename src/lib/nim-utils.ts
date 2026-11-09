/**
 * Client-safe utilities for parsing NIM (Nomor Induk Mahasiswa) ITERA.
 *
 * Ini adalah SATU-SATUNYA sumber kebenaran untuk parsing NIM.
 * File ini tidak boleh mengimpor apa pun dari Node/server, supaya aman
 * dipakai baik di komponen client maupun di API route (lihat `db-service.ts`).
 */

const PRODI_MAP: Record<string, string> = {
  "14": "Teknik Informatika",
  "12": "Teknik Geofisika",
  "25": "Teknik Lingkungan",
  "16": "Matematika",
  "11": "Teknik Sipil",
  "13": "Teknik Elektro",
  "15": "Teknik Geomatika",
  "17": "Fisika",
  "18": "Kimia",
  "19": "Biologi",
  "21": "Teknik Kimia",
  "22": "Teknik Industri",
  "23": "Perencanaan Wilayah & Kota",
  "24": "Arsitektur",
  "26": "Teknik Kelautan",
  "27": "Desain Komunikasi Visual",
  "28": "Sains Aktuaria",
  "29": "Rekayasa Kehutanan",
  "30": "Teknik Biomedis",
  "31": "Rekayasa Instrumentasi & Otomasi",
  "32": "Teknik Perminyakan",
  "33": "Sains Data",
  "01": "Teknik Informatika",
};

/** Angkatan yang dikenali (dua digit terakhir tahun). */
const KNOWN_YEARS = ["20", "21", "22", "23", "24", "25", "26", "27"];

export const UNKNOWN_PRODI = "Teknik & Sains";
export const UNKNOWN_ANGKATAN = "-";

/**
 * Ekstrak program studi dari NIM.
 * NIM ITERA berbentuk `1KKPPNNN` (mis. 12214001 -> kode prodi "14").
 */
export function getProdiFromNim(nim: string): string {
  const clean = (nim || "").trim();
  if (clean.length >= 5 && clean.startsWith("1")) {
    const code = clean.substring(3, 5);
    if (PRODI_MAP[code]) return PRODI_MAP[code];
  }
  return UNKNOWN_PRODI;
}

/**
 * Ekstrak angkatan (tahun, mis. "2024") dari NIM.
 *
 * Mendukung dua format yang ada di data nyata:
 * - `1KKPPNNN` -> digit ke-2 dan ke-3 adalah tahun (12214001 -> 2022)
 * - `YYxxxxxx` -> dua digit awal adalah tahun (220101001 -> 2022)
 *
 * Sebelumnya versi client dan server berbeda sehingga mahasiswa ber-NIM
 * `22xxxxxx` tampil "-" di tabel tetapi dihitung "2022" di statistik.
 */
export function getAngkatanFromNim(nim: string): string {
  const clean = (nim || "").trim();

  if (clean.startsWith("1") && clean.length >= 3) {
    return "20" + clean.substring(1, 3);
  }

  if (clean.length >= 2) {
    const prefix = clean.substring(0, 2);
    if (KNOWN_YEARS.includes(prefix)) return "20" + prefix;
  }

  return UNKNOWN_ANGKATAN;
}
