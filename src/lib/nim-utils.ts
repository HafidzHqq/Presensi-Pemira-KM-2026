/**
 * Client-safe utilities for parsing NIM (Nomor Induk Mahasiswa) ITERA.
 *
 * Ini adalah SATU-SATUNYA sumber kebenaran untuk parsing NIM.
 * File ini tidak boleh mengimpor apa pun dari Node/server, supaya aman
 * dipakai baik di komponen client maupun di API route (lihat `db-service.ts`).
 *
 * Catatan aturan Pemira KM ITERA:
 * Peserta Pemira hanya mahasiswa jenjang S1 (NIM diawali digit `1`, format `1YYPPNNNN`).
 * Mahasiswa jenjang S2 / Magister (NIM diawali digit `2`) TIDAK berhak mengikuti presensi.
 */

export interface ProdiInfo {
  prodi: string;
  fakultas:
    | "FAKULTAS SAINS"
    | "FAKULTAS TEKNOLOGI INDUSTRI"
    | "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN";
}

/**
 * Peta resmi kode program studi S1 ITERA (digit ke-4 & ke-5 pada NIM `1YYPPNNNN`)
 * berdasarkan data master DPT Pemira KM ITERA 2026.
 */
const PRODI_INFO_MAP: Record<string, ProdiInfo> = {
  "11": { prodi: "FISIKA", fakultas: "FAKULTAS SAINS" },
  "12": { prodi: "TEKNIK GEOFISIKA", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "13": { prodi: "TEKNIK ELEKTRO", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "14": { prodi: "TEKNIK INFORMATIKA", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "15": { prodi: "TEKNIK GEOLOGI", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "16": { prodi: "MATEMATIKA", fakultas: "FAKULTAS SAINS" },
  "17": { prodi: "TEKNIK MESIN", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "18": { prodi: "BIOLOGI", fakultas: "FAKULTAS SAINS" },
  "19": { prodi: "TEKNIK INDUSTRI", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "21": {
    prodi: "TEKNIK SIPIL",
    fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN",
  },
  "22": {
    prodi: "PERENCANAAN WILAYAH DAN KOTA",
    fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN",
  },
  "23": {
    prodi: "TEKNIK GEOMATIKA",
    fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN",
  },
  "24": {
    prodi: "ARSITEKTUR",
    fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN",
  },
  "25": {
    prodi: "TEKNIK LINGKUNGAN",
    fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN",
  },
  "26": { prodi: "FARMASI", fakultas: "FAKULTAS SAINS" },
  "27": { prodi: "KIMIA", fakultas: "FAKULTAS SAINS" },
  "28": { prodi: "TEKNIK KIMIA", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "29": { prodi: "SAINS ATMOSFIR DAN KEPLANETAN", fakultas: "FAKULTAS SAINS" },
  "30": {
    prodi: "TEKNIK KELAUTAN",
    fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN",
  },
  "31": { prodi: "TEKNIK BIOSISTEM", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "32": { prodi: "TEKNIK FISIKA", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "33": {
    prodi: "TEKNOLOGI INDUSTRI PERTANIAN",
    fakultas: "FAKULTAS TEKNOLOGI INDUSTRI",
  },
  "34": { prodi: "TEKNIK SISTEM ENERGI", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "35": { prodi: "TEKNOLOGI PANGAN", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "36": { prodi: "TEKNIK MATERIAL", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "37": { prodi: "TEKNIK PERTAMBANGAN", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "38": {
    prodi: "DESAIN KOMUNIKASI VISUAL",
    fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN",
  },
  "39": {
    prodi: "ARSITEKTUR LANSKAP",
    fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN",
  },
  "40": { prodi: "TEKNIK TELEKOMUNIKASI", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "41": { prodi: "SAINS AKTUARIA", fakultas: "FAKULTAS SAINS" },
  "42": { prodi: "REKAYASA KEHUTANAN", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "43": { prodi: "TEKNIK BIOMEDIS", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "44": { prodi: "SAINS LINGKUNGAN KELAUTAN", fakultas: "FAKULTAS SAINS" },
  "45": { prodi: "SAINS DATA", fakultas: "FAKULTAS SAINS" },
  "46": {
    prodi: "TEKNIK PERKERETAAPIAN",
    fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN",
  },
  "47": {
    prodi: "REKAYASA TATA KELOLA AIR TERPADU",
    fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN",
  },
  "48": { prodi: "REKAYASA MINYAK DAN GAS", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "49": {
    prodi: "REKAYASA INSTRUMENTASI DAN AUTOMASI",
    fakultas: "FAKULTAS TEKNOLOGI INDUSTRI",
  },
  "50": { prodi: "REKAYASA KOSMETIK", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "51": { prodi: "REKAYASA KEOLAHRAGAAN", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "52": {
    prodi: "PARIWISATA",
    fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN",
  },
  "01": { prodi: "TEKNIK INFORMATIKA", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
};

/** Angkatan yang dikenali (dua digit terakhir tahun). */
const KNOWN_YEARS = ["18", "19", "20", "21", "22", "23", "24", "25", "26", "27", "28"];

export const UNKNOWN_PRODI = "Teknik & Sains";
export const UNKNOWN_ANGKATAN = "-";

/**
 * True bila NIM merupakan mahasiswa jenjang S2 / Magister ITERA (diawali digit `2`,
 * mis. `225100001`, `226100001`). Mahasiswa S2 tidak berhak mengikuti Pemira KM ITERA.
 */
export function isS2Nim(nim: string): boolean {
  const clean = (nim || "").trim();
  return clean.length >= 8 && clean.startsWith("2") && KNOWN_YEARS.includes(clean.substring(1, 3));
}

function getProdiInfo(nim: string): ProdiInfo | null {
  const clean = (nim || "").trim();
  if (clean.length >= 5 && clean.startsWith("1")) {
    const code = clean.substring(3, 5);
    if (PRODI_INFO_MAP[code]) return PRODI_INFO_MAP[code];
  }
  return null;
}

/**
 * Ekstrak program studi dari NIM S1 ITERA (`1YYPPNNNN`).
 */
export function getProdiFromNim(nim: string): string {
  return getProdiInfo(nim)?.prodi ?? UNKNOWN_PRODI;
}

/**
 * Ekstrak fakultas resmi dari NIM S1 ITERA (`FAKULTAS SAINS`, `FAKULTAS TEKNOLOGI INDUSTRI`,
 * atau `FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN`), atau `null` bila kode tidak dikenali.
 */
export function getFakultasFromNim(nim: string): string | null {
  return getProdiInfo(nim)?.fakultas ?? null;
}

/**
 * Ekstrak jenjang (`S1` atau `S2`) dari digit pertama NIM ITERA.
 */
export function getJenjangFromNim(nim: string): string | null {
  const clean = (nim || "").trim();
  if (clean.length >= 5) {
    if (clean.startsWith("1")) return "S1";
    if (isS2Nim(clean)) return "S2";
  }
  return null;
}

/**
 * Ekstrak angkatan (tahun, mis. "2024") dari NIM S1 ITERA (`1YYPPNNNN`).
 */
export function getAngkatanFromNim(nim: string): string {
  const clean = (nim || "").trim();

  if (isS2Nim(clean)) {
    return UNKNOWN_ANGKATAN;
  }

  if (clean.startsWith("1") && clean.length >= 3) {
    return "20" + clean.substring(1, 3);
  }

  if (clean.length >= 2) {
    const prefix = clean.substring(0, 2);
    if (KNOWN_YEARS.includes(prefix)) return "20" + prefix;
  }

  return UNKNOWN_ANGKATAN;
}
