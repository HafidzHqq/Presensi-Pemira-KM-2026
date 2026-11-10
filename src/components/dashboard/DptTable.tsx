"use client";

import React from "react";
import { Users, Check, RefreshCw } from "lucide-react";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableEmpty,
} from "@/components/ui/DataTable";
import { getProdiFromNim, getAngkatanFromNim } from "@/lib/nim-utils";

export interface StudentItem {
  id?: string;
  nim: string;
  name: string;
}

export interface DptTableProps {
  students: StudentItem[];
  attendedNims: Set<string>;
  currentSessionStatus?: "active" | "closed";
  loading?: boolean;
  onMarkAttended: (nim: string) => Promise<void>;
  onCancelAttendance: (nim: string, name: string) => Promise<void>;
}

export function DptTable({
  students,
  attendedNims,
  currentSessionStatus,
  loading = false,
  onMarkAttended,
  onCancelAttendance,
}: DptTableProps) {
  return (
    <div className="w-full">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-white/45 backdrop-blur-md border-b border-white/50">
            <tr>
              <TableHead className="w-12 text-center text-[11px] font-bold tracking-widest uppercase text-stone-500">
                No
              </TableHead>
              <TableHead className="text-[11px] font-bold tracking-widest uppercase text-stone-500">
                NIM
              </TableHead>
              <TableHead className="text-[11px] font-bold tracking-widest uppercase text-stone-500">
                Nama Mahasiswa
              </TableHead>
              <TableHead className="text-[11px] font-bold tracking-widest uppercase text-stone-500">
                Program Studi
              </TableHead>
              <TableHead className="text-[11px] font-bold tracking-widest uppercase text-stone-500">
                Angkatan
              </TableHead>
              <TableHead className="text-center text-[11px] font-bold tracking-widest uppercase text-stone-500">
                Status Sesi Aktif
              </TableHead>
              <TableHead className="text-center text-[11px] font-bold tracking-widest uppercase text-stone-500">
                Aksi
              </TableHead>
            </tr>
          </TableHeader>
          <TableBody className="text-sm font-medium text-stone-800">
            {loading ? (
              <TableEmpty
                colSpan={7}
                icon={<RefreshCw className="w-6 h-6 animate-spin text-red-900" />}
                title="Memuat master data mahasiswa..."
              />
            ) : students.length === 0 ? (
              <TableEmpty
                colSpan={7}
                icon={<Users className="w-8 h-8 text-stone-400" />}
                title="Tidak ada data mahasiswa"
                description="Coba cari dengan kata kunci lain atau periksa data DPT."
              />
            ) : (
              students.map((st, index) => {
                const isAttended = attendedNims.has(st.nim);
                return (
                  <TableRow
                    key={st.id || st.nim}
                    className="hover:bg-white/45 transition-colors text-sm font-medium text-stone-800"
                  >
                    <TableCell className="text-center font-mono text-xs tabular-nums text-stone-400">
                      {index + 1}
                    </TableCell>
                    <TableCell className="font-mono text-sm tabular-nums font-semibold text-stone-900">
                      {st.nim}
                    </TableCell>
                    <TableCell className="text-sm font-medium text-stone-900">
                      {st.name}
                    </TableCell>
                    <TableCell className="text-stone-600 text-xs">
                      {getProdiFromNim(st.nim)}
                    </TableCell>
                    <TableCell className="text-stone-600">
                      <span className="px-2.5 py-0.5 rounded-md bg-white/45 border border-white/60 font-semibold text-xs text-stone-700">
                        {getAngkatanFromNim(st.nim)}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      {isAttended ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                          <Check className="w-3 h-3" /> Hadir
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/55 border border-white/70 text-stone-500">
                          Belum
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {!isAttended && currentSessionStatus === "active" ? (
                        <button
                          type="button"
                          onClick={() => onMarkAttended(st.nim)}
                          className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-900 hover:text-white text-red-900 text-xs font-semibold transition-all cursor-pointer"
                        >
                          Tandai Hadir
                        </button>
                      ) : isAttended && currentSessionStatus === "active" ? (
                        <button
                          type="button"
                          onClick={() => onCancelAttendance(st.nim, st.name)}
                          className="px-2.5 py-1 rounded-lg text-rose-700 hover:bg-rose-50 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Batalkan
                        </button>
                      ) : (
                        <span className="text-stone-400 text-xs">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}