"use client";

import React from "react";
import { Users, Check, RefreshCw, Loader2 } from "lucide-react";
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
  prodi?: string | null;
  angkatan?: string | null;
  fakultas?: string | null;
}

export interface DptTableProps {
  students: StudentItem[];
  attendedNims: Set<string>;
  currentSessionStatus?: "active" | "closed";
  loading?: boolean;
  pendingNims?: Set<string>;
  onMarkAttended: (nim: string) => Promise<void>;
  onCancelAttendance: (nim: string, name: string) => Promise<void>;
}

interface DptTableRowProps {
  st: StudentItem;
  index: number;
  isAttended: boolean;
  isPending: boolean;
  currentSessionStatus?: "active" | "closed";
  onMarkAttended: (nim: string) => Promise<void> | void;
  onCancelAttendance: (nim: string, name: string) => Promise<void> | void;
}

const DptTableRow = React.memo(function DptTableRow({
  st,
  index,
  isAttended,
  isPending,
  currentSessionStatus,
  onMarkAttended,
  onCancelAttendance,
}: DptTableRowProps) {
  return (
    <TableRow className="hover:bg-amber-50/50 transition-colors text-sm font-medium text-slate-900">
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
        {st.prodi || getProdiFromNim(st.nim)}
      </TableCell>
      <TableCell className="text-stone-600">
        <span className="px-2.5 py-0.5 rounded-md bg-stone-100 border-2 border-slate-400 font-bold text-xs text-slate-700">
          {st.angkatan || getAngkatanFromNim(st.nim)}
        </span>
      </TableCell>
      <TableCell className="w-[150px] min-w-[150px] text-center">
        {isAttended ? (
          <span className="inline-flex items-center justify-center w-24 h-8 gap-1.5 bg-green-400 text-slate-900 border-2 border-slate-900 font-bold rounded-md text-xs whitespace-nowrap">
            <Check className="w-3.5 h-3.5 stroke-[2.5]" /> Hadir
          </span>
        ) : (
          <span className="inline-flex items-center justify-center w-24 h-8 bg-stone-200 text-slate-700 border-2 border-slate-500 font-bold rounded-md text-xs whitespace-nowrap">
            Belum
          </span>
        )}
      </TableCell>
      <TableCell className="w-[160px] min-w-[160px] text-center">
        {!isAttended && currentSessionStatus === "active" ? (
          <button
            type="button"
            onClick={() => onMarkAttended(st.nim)}
            disabled={isPending}
            className="inline-flex items-center justify-center w-32 h-9 whitespace-nowrap bg-amber-400 text-slate-900 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md text-xs transition-all cursor-pointer gap-1.5 disabled:opacity-60 disabled:cursor-wait"
          >
            {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin stroke-[2.5]" />}
            <span>Tandai Hadir</span>
          </button>
        ) : isAttended && currentSessionStatus === "active" ? (
          <button
            type="button"
            onClick={() => onCancelAttendance(st.nim, st.name)}
            disabled={isPending}
            className="inline-flex items-center justify-center w-32 h-9 whitespace-nowrap bg-white text-red-600 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:bg-red-50 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md text-xs transition-all cursor-pointer gap-1.5 disabled:opacity-60 disabled:cursor-wait"
          >
            {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin stroke-[2.5]" />}
            <span>Batalkan</span>
          </button>
        ) : (
          <span className="inline-flex items-center justify-center w-32 h-9 text-stone-400 text-xs font-bold">-</span>
        )}
      </TableCell>
    </TableRow>
  );
});

export const DptTable = React.memo(function DptTable({
  students,
  attendedNims,
  currentSessionStatus,
  loading = false,
  pendingNims,
  onMarkAttended,
  onCancelAttendance,
}: DptTableProps) {
  return (
    <div className="w-full">
      <div className="overflow-x-auto rounded-b-lg">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-stone-100 border-b-2 border-slate-900">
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
              <TableHead className="w-[150px] min-w-[150px] text-center text-[11px] font-bold tracking-widest uppercase text-stone-500">
                Status Sesi Aktif
              </TableHead>
              <TableHead className="w-[160px] min-w-[160px] text-center text-[11px] font-bold tracking-widest uppercase text-stone-500">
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
              students.map((st, index) => (
                <DptTableRow
                  key={st.id || st.nim}
                  st={st}
                  index={index}
                  isAttended={attendedNims.has(st.nim)}
                  isPending={pendingNims?.has(st.nim) ?? false}
                  currentSessionStatus={currentSessionStatus}
                  onMarkAttended={onMarkAttended}
                  onCancelAttendance={onCancelAttendance}
                />
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
});