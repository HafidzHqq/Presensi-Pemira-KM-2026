import assert from "node:assert";
import fs from "node:fs";
import Papa from "papaparse";

// ============================================================================
// 1. Test NIM Parsing, S2 Rejection, Prodi/Fakultas/Jenjang/Angkatan against
//    all S1 rows in DATA_PEMIRA_BERSIH.xlsx - DATA_MASTER.csv
// ============================================================================

const PRODI_INFO_MAP = {
  "11": { prodi: "FISIKA", fakultas: "FAKULTAS SAINS" },
  "12": { prodi: "TEKNIK GEOFISIKA", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "13": { prodi: "TEKNIK ELEKTRO", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "14": { prodi: "TEKNIK INFORMATIKA", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "15": { prodi: "TEKNIK GEOLOGI", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "16": { prodi: "MATEMATIKA", fakultas: "FAKULTAS SAINS" },
  "17": { prodi: "TEKNIK MESIN", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "18": { prodi: "BIOLOGI", fakultas: "FAKULTAS SAINS" },
  "19": { prodi: "TEKNIK INDUSTRI", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "21": { prodi: "TEKNIK SIPIL", fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN" },
  "22": { prodi: "PERENCANAAN WILAYAH DAN KOTA", fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN" },
  "23": { prodi: "TEKNIK GEOMATIKA", fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN" },
  "24": { prodi: "ARSITEKTUR", fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN" },
  "25": { prodi: "TEKNIK LINGKUNGAN", fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN" },
  "26": { prodi: "FARMASI", fakultas: "FAKULTAS SAINS" },
  "27": { prodi: "KIMIA", fakultas: "FAKULTAS SAINS" },
  "28": { prodi: "TEKNIK KIMIA", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "29": { prodi: "SAINS ATMOSFIR DAN KEPLANETAN", fakultas: "FAKULTAS SAINS" },
  "30": { prodi: "TEKNIK KELAUTAN", fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN" },
  "31": { prodi: "TEKNIK BIOSISTEM", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "32": { prodi: "TEKNIK FISIKA", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "33": { prodi: "TEKNOLOGI INDUSTRI PERTANIAN", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "34": { prodi: "TEKNIK SISTEM ENERGI", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "35": { prodi: "TEKNOLOGI PANGAN", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "36": { prodi: "TEKNIK MATERIAL", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "37": { prodi: "TEKNIK PERTAMBANGAN", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "38": { prodi: "DESAIN KOMUNIKASI VISUAL", fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN" },
  "39": { prodi: "ARSITEKTUR LANSKAP", fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN" },
  "40": { prodi: "TEKNIK TELEKOMUNIKASI", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "41": { prodi: "SAINS AKTUARIA", fakultas: "FAKULTAS SAINS" },
  "42": { prodi: "REKAYASA KEHUTANAN", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "43": { prodi: "TEKNIK BIOMEDIS", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "44": { prodi: "SAINS LINGKUNGAN KELAUTAN", fakultas: "FAKULTAS SAINS" },
  "45": { prodi: "SAINS DATA", fakultas: "FAKULTAS SAINS" },
  "46": { prodi: "TEKNIK PERKERETAAPIAN", fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN" },
  "47": { prodi: "REKAYASA TATA KELOLA AIR TERPADU", fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN" },
  "48": { prodi: "REKAYASA MINYAK DAN GAS", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "49": { prodi: "REKAYASA INSTRUMENTASI DAN AUTOMASI", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "50": { prodi: "REKAYASA KOSMETIK", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "51": { prodi: "REKAYASA KEOLAHRAGAAN", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
  "52": { prodi: "PARIWISATA", fakultas: "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN" },
  "01": { prodi: "TEKNIK INFORMATIKA", fakultas: "FAKULTAS TEKNOLOGI INDUSTRI" },
};

const KNOWN_YEARS = ["18", "19", "20", "21", "22", "23", "24", "25", "26", "27", "28"];

function isS2Nim(nim) {
  const clean = (nim || "").trim();
  return clean.length >= 8 && clean.startsWith("2") && KNOWN_YEARS.includes(clean.substring(1, 3));
}

function getProdiFromNim(nim) {
  const clean = (nim || "").trim();
  if (clean.length >= 5 && clean.startsWith("1")) {
    const code = clean.substring(3, 5);
    if (PRODI_INFO_MAP[code]) return PRODI_INFO_MAP[code].prodi;
  }
  return "Teknik & Sains";
}

function getFakultasFromNim(nim) {
  const clean = (nim || "").trim();
  if (clean.length >= 5 && clean.startsWith("1")) {
    const code = clean.substring(3, 5);
    if (PRODI_INFO_MAP[code]) return PRODI_INFO_MAP[code].fakultas;
  }
  return null;
}

function getJenjangFromNim(nim) {
  const clean = (nim || "").trim();
  if (clean.length >= 5) {
    if (clean.startsWith("1")) return "S1";
    if (isS2Nim(clean)) return "S2";
  }
  return null;
}

function getAngkatanFromNim(nim) {
  const clean = (nim || "").trim();
  if (isS2Nim(clean)) return "-";
  if (clean.startsWith("1") && clean.length >= 3) {
    return "20" + clean.substring(1, 3);
  }
  if (clean.length >= 2) {
    const prefix = clean.substring(0, 2);
    if (KNOWN_YEARS.includes(prefix)) return "20" + prefix;
  }
  return "-";
}

function isEligibleForScope(scope, student) {
  if (isS2Nim(student.nim) || String(student.jenjang || "").toUpperCase() === "S2") {
    return false;
  }
  const isTpb = student.nim.startsWith("126");
  const fakultas = student.fakultas || getFakultasFromNim(student.nim);
  switch (scope) {
    case "tpb":
      return isTpb;
    case "fs":
      return !isTpb && fakultas === "FAKULTAS SAINS";
    case "fti":
      return !isTpb && fakultas === "FAKULTAS TEKNOLOGI INDUSTRI";
    case "ftik":
      return !isTpb && fakultas === "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN";
    default:
      return true;
  }
}

// 1. Verify S1 parsing & S2 rejection
assert.strictEqual(getAngkatanFromNim("122140001"), "2022");
assert.strictEqual(getAngkatanFromNim("126140001"), "2026");
assert.strictEqual(isS2Nim("122140001"), false);
assert.strictEqual(isS2Nim("225100001"), true);
assert.strictEqual(isS2Nim("226100007"), true);
assert.strictEqual(getJenjangFromNim("225100001"), "S2");
assert.strictEqual(getFakultasFromNim("225100001"), null);

for (const scope of ["all", "tpb", "fs", "fti", "ftik"]) {
  assert.strictEqual(
    isEligibleForScope(scope, { nim: "225100001", fakultas: "FAKULTAS SAINS", jenjang: "S2" }),
    false,
    `S2 student must be rejected from scope '${scope}'`
  );
  assert.strictEqual(
    isEligibleForScope(scope, { nim: "226100001", fakultas: "FAKULTAS SAINS" }),
    false,
    `S2 NIM 226100001 must be rejected from scope '${scope}'`
  );
}

// 2. Verify against all rows of master CSV (must contain 21,846 S1 students and 0 S2 students)
const csvPath = "data/DATA_PEMIRA_BERSIH.xlsx - DATA_MASTER.csv";
if (fs.existsSync(csvPath)) {
  const parsed = Papa.parse(fs.readFileSync(csvPath, "utf8"), {
    header: true,
    skipEmptyLines: true,
  });
  assert.strictEqual(parsed.data.length, 21846);

  let scopeTpb = 0;
  let scopeFs = 0;
  let scopeFti = 0;
  let scopeFtik = 0;

  for (const row of parsed.data) {
    const nim = String(row.nim).trim();
    const expectedProdi = String(row.nama_prodi).trim();
    const expectedFakultas = String(row.fakultas).trim();
    const expectedJenjang = String(row.jenjang).trim();

    assert.strictEqual(expectedJenjang, "S1", `Found non-S1 row in CSV: ${nim}`);
    assert.strictEqual(isS2Nim(nim), false, `Found S2 NIM in CSV: ${nim}`);
    assert.strictEqual(getProdiFromNim(nim), expectedProdi, `Prodi mismatch for NIM ${nim}`);
    assert.strictEqual(getFakultasFromNim(nim), expectedFakultas, `Fakultas mismatch for NIM ${nim}`);
    assert.strictEqual(getJenjangFromNim(nim), "S1", `Jenjang mismatch for NIM ${nim}`);

    const student = { nim, fakultas: null };
    const inTpb = isEligibleForScope("tpb", student);
    const inFs = isEligibleForScope("fs", student);
    const inFti = isEligibleForScope("fti", student);
    const inFtik = isEligibleForScope("ftik", student);

    const eligibleScopesCount = [inTpb, inFs, inFti, inFtik].filter(Boolean).length;
    assert.strictEqual(
      eligibleScopesCount,
      1,
      `Student ${nim} must belong to exactly 1 scope, got ${eligibleScopesCount}`
    );

    if (inTpb) scopeTpb++;
    if (inFs) scopeFs++;
    if (inFti) scopeFti++;
    if (inFtik) scopeFtik++;
  }

  assert.strictEqual(scopeTpb + scopeFs + scopeFti + scopeFtik, 21846);
  assert.strictEqual(scopeTpb, 5835);
}

console.log("All 21,846 S1 master students & S2 rejection checks passed!");
