/**
 * Client-safe utilities for parsing NIM (Nomor Induk Mahasiswa) ITERA
 */

export function getProdiFromNim(nim: string): string {
  const clean = (nim || "").trim();
  if (clean.length >= 5 && clean.startsWith("1")) {
    const code = clean.substring(3, 5);
    const prodiMap: Record<string, string> = {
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
      "23": "PWK",
      "24": "Arsitektur",
      "26": "Teknik Kelautan",
      "27": "DKV",
      "28": "Sains Aktuaria",
      "29": "Rekayasa Kehutanan",
      "30": "Teknik Biomedis",
      "31": "Rekayasa Instrumentasi",
      "32": "Teknik Perminyakan",
      "33": "Sains Data",
    };
    if (prodiMap[code]) return prodiMap[code];
  }
  return "Teknik & Sains";
}

export function getAngkatanFromNim(nim: string): string {
  const clean = (nim || "").trim();
  if (clean.startsWith("1") && clean.length >= 3) {
    return "20" + clean.substring(1, 3);
  }
  return "-";
}
