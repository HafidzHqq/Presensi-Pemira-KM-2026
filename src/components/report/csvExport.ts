import Papa from "papaparse";

export interface SessionExportInfo {
  title: string;
  date: string;
}

export interface AttendanceExportItem {
  nim: string;
  name: string;
  scanned_at: string;
}

export interface StudentExportItem {
  nim: string;
  name: string;
}

export function exportPresentCsv(
  session: SessionExportInfo,
  attendances: AttendanceExportItem[]
): void {
  const data = attendances.map((att, index) => ({
    No: index + 1,
    NIM: att.nim,
    Nama: att.name,
    "Waktu Presensi": att.scanned_at,
    Status: "Hadir",
  }));

  const csv = Papa.unparse(data);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const sanitizedTitle = session.title.replace(/[^a-zA-Z0-9]/g, "_");
  link.setAttribute("download", `Rekap_Presensi_${sanitizedTitle}_${session.date}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportFullCsv(
  session: SessionExportInfo,
  attendances: AttendanceExportItem[],
  allStudents: StudentExportItem[]
): void {
  const presentMap = new Map<string, string>();
  attendances.forEach((a) => presentMap.set(a.nim, a.scanned_at));

  const data = allStudents.map((s, index) => {
    const isPresent = presentMap.has(s.nim);
    return {
      No: index + 1,
      NIM: s.nim,
      Nama: s.name,
      Status: isPresent ? "Hadir" : "Tidak Hadir",
      "Waktu Presensi": isPresent ? presentMap.get(s.nim) : "-",
    };
  });

  const csv = Papa.unparse(data);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const sanitizedTitle = session.title.replace(/[^a-zA-Z0-9]/g, "_");
  link.setAttribute("download", `Laporan_Lengkap_${sanitizedTitle}_${session.date}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
