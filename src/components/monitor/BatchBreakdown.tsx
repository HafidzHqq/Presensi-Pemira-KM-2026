"use client";

import { AngkatanStat } from "@/types";

interface BatchBreakdownProps {
  data: AngkatanStat[];
}

export default function BatchBreakdown({ data }: BatchBreakdownProps) {
  // Ensure angkatan 2022-2025 ordering
  const defaultYears = ["2022", "2023", "2024", "2025"];
  const displayBatches = defaultYears.map((year) => {
    const found = data.find((d) => d.year === year);
    return (
      found || {
        year,
        label: `Angkatan ${year}`,
        hadir: 0,
        total: 0,
        persentase: 0,
      }
    );
  });

  return (
    <div className="bg-white border border-slate-200/80 rounded-3xl p-6 lg:p-8 shadow-xs">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl lg:text-2xl font-black tracking-tight text-slate-900 uppercase">
          Partisipasi Angkatan
        </h2>
        <span className="text-sm lg:text-base font-semibold text-slate-500">
          2022 - 2025
        </span>
      </div>

      <div className="space-y-5">
        {displayBatches.map((batch) => {
          const pct = Math.min(100, Math.max(0, batch.persentase));
          return (
            <div key={batch.year} className="space-y-2">
              <div className="flex items-baseline justify-between text-xl font-mono">
                <span className="font-extrabold text-slate-800">
                  {batch.year}
                </span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {batch.hadir}
                  <span className="text-slate-400 font-normal mx-1">/</span>
                  <span className="text-slate-500">{batch.total}</span>
                  <span className="text-red-700 ml-2 font-black">
                    ({pct}%)
                  </span>
                </span>
              </div>

              {/* Bar mini h-2.5 berwarna red-700 di atas slate-100 */}
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-red-700 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
