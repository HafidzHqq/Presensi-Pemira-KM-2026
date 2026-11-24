const WIB_FORMATTER = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

/**
 * Menghasilkan timestamp WIB (`Asia/Jakarta`) persis berformat `YYYY-MM-DD HH:MM:SS`,
 * tidak bergantung pada zona waktu OS server.
 */
export function getNowWibString(date: Date = new Date()): string {
  return WIB_FORMATTER.format(date).replace(" 24:", " 00:");
}

/**
 * Menghasilkan tanggal WIB (`Asia/Jakarta`) berformat `YYYY-MM-DD`.
 */
export function getTodayWibDateString(date: Date = new Date()): string {
  return getNowWibString(date).slice(0, 10);
}

/**
 * Mengambil bagian jam `HH:mm` dari string `YYYY-MM-DD HH:MM:SS` WIB.
 */
export function formatWibTimeHHmm(wibDateTime?: string | null): string {
  if (!wibDateTime) return "--:--";
  const timePart = wibDateTime.split(" ")[1] || "";
  return timePart.length >= 5 ? timePart.slice(0, 5) : "--:--";
}
