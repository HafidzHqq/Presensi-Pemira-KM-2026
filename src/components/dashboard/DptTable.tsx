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
          <TableHeader className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200">
            <tr>
              <TableHead className="w-12 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">
                No
              </TableHead>
              <TableHead className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                NIM
              </TableHead>
              <TableHead className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Nama Mahasiswa
              </TableHead>
              <TableHead className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Program Studi
              </TableHead>
              <TableHead className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Angkatan
              </TableHead>
              <TableHead className="text-center text-xs font-bold text-slate-500 uppercase tracking-wider">
                Status Sesi Aktif
              </TableHead>
              <TableHead className="text-center text-xs font-bold text-slate-500 uppercase tracking-wider">
                Aksi
              </TableHead>
            </tr>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableEmpty
                colSpan={7}
                icon={<RefreshCw className="w-6 h-6 animate-spin text-red-700" />}
                title="Memuat master data mahasiswa..."
              />
            ) : students.length === 0 ? (
              <TableEmpty
                colSpan={7}
                icon={<Users className="w-8 h-8 text-slate-400" />}
                title="Tidak ada data mahasiswa"
                description="Coba cari dengan kata kunci lain atau periksa data DPT."
              />
            ) : (
              students.map((st, index) => {
                const isAttended = attendedNims.has(st.nim);
                return (
                  <TableRow
                    key={st.id || st.nim}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <TableCell className="text-center font-mono font-bold text-slate-400 text-xs">
                      {index + 1}
                    </TableCell>
                    <TableCell className="font-mono font-bold text-slate-900">
                      {st.nim}
                    </TableCell>
                    <TableCell className="font-semibold text-slate-900">
                      {st.name}
                    </TableCell>
                    <TableCell className="text-slate-600 text-xs">
                      {getProdiFromNim(st.nim)}
                    </TableCell>
                    <TableCell className="text-slate-600">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold text-[11px] text-slate-700">
                        {getAngkatanFromNim(st.nim)}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      {isAttended ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                          <Check className="w-3 h-3" /> Hadir
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-500">
                          Belum
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {!isAttended && currentSessionStatus === "active" ? (
                        <button
                          type="button"
                          onClick={() => onMarkAttended(st.nim)}
                          className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-700 hover:text-white text-red-700 text-xs font-bold transition-all cursor-pointer"
                        >
                          Tandai Hadir
                        </button>
                      ) : isAttended && currentSessionStatus === "active" ? (
                        <button
                          type="button"
                          onClick={() => onCancelAttendance(st.nim, st.name)}
                          className="px-2.5 py-1 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-bold transition-colors cursor-pointer"
                        >
                          Batalkan
                        </button>
                      ) : (
                        <span className="text-slate-400 text-xs">-</span>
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