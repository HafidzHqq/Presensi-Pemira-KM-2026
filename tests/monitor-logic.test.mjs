import assert from "node:assert";

// Self-check: Batch breakdown 2022-2025 filling & percentage calculation
function formatBatchBreakdown(rawStats) {
  const defaultYears = ["2022", "2023", "2024", "2025"];
  return defaultYears.map((year) => {
    const found = rawStats.find((d) => d.year === year);
    const hadir = found?.hadir || 0;
    const total = found?.total || 0;
    const pct = total > 0 ? Math.round((hadir / total) * 100) : 0;
    return {
      year,
      hadir,
      total,
      persentase: Math.min(100, Math.max(0, pct)),
    };
  });
}

// 1. Check with complete data
const sample = [
  { year: "2022", hadir: 40, total: 100 },
  { year: "2023", hadir: 80, total: 100 },
  { year: "2024", hadir: 10, total: 50 },
  { year: "2025", hadir: 0, total: 100 },
];
const formatted = formatBatchBreakdown(sample);
assert.strictEqual(formatted.length, 4);
assert.strictEqual(formatted[0].persentase, 40);
assert.strictEqual(formatted[1].persentase, 80);
assert.strictEqual(formatted[2].persentase, 20);
assert.strictEqual(formatted[3].persentase, 0);

// 2. Check with missing years in raw input (defaults to 0%)
const partial = [{ year: "2023", hadir: 15, total: 30 }];
const formattedPartial = formatBatchBreakdown(partial);
assert.strictEqual(formattedPartial.length, 4);
assert.strictEqual(formattedPartial[0].year, "2022");
assert.strictEqual(formattedPartial[0].hadir, 0);
assert.strictEqual(formattedPartial[1].year, "2023");
assert.strictEqual(formattedPartial[1].persentase, 50);

console.log("Monitor logic self-checks passed!");
