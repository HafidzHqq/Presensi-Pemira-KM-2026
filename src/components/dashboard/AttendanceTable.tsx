"use client";

import React, { useState } from "react";
import { Users, Trash2, Loader2 } from "lucide-react";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableEmpty,
} from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { getProdiFromNim, getAngkatanFromNim } from "@/lib/nim-utils";

export interface AttendanceItem {
  id: string;
  session_id: string;
  nim: string;
  name: string;
  scanned_at: string;
  prodi?: string | null;
  angkatan?: string | null;
  fakultas?: string | null;
}

export interface AttendanceTableProps {
  attendances: AttendanceItem[];
  sessionId?: string;
  isClosed?: boolean;
  pendingNims?: Set<string>;
  onDeleteAttendance: (nim: string, name: string) => Promise<void>;
}

export function AttendanceTable({
  attendances,
  isClosed = false,
  pendingNims,
  onDeleteAttendance,
}: AttendanceTableProps) {
  const [selectedToDelete, setSelectedToDelete] = useState<{
    nim: string;
    name: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleConfirmDelete = () => {
    if (!selectedToDelete) return;
    const { nim, name } = selectedToDelete;
    // 0ms Optimistic: tutup modal seketika tanpa menunggu server
    setSelectedToDelete(null);
    onDeleteAttendance(nim, name);
  };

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
              <TableHead className="text-[11px] font-bold tracking-widest uppercase text-stone-500">
                Waktu Presensi
              </TableHead>
              <TableHead className="text-center text-[11px] font-bold tracking-widest uppercase text-stone-500">
                Aksi
              </TableHead>
            </tr>
          </TableHeader>
          <TableBody className="text-sm font-medium text-stone-800">
            {attendances.length === 0 ? (
              <TableEmpty
                colSpan={7}
                icon={<Users className="w-8 h-8 text-stone-400" />}
                title="Belum ada data kehadiran pada sesi ini"
                description="Buka sesi untuk mencatat presensi peserta."
              />
            ) : (
              attendances.map((att, index) => (
                <TableRow
                  key={att.id || att.nim}
                  className="hover:bg-amber-50/50 transition-colors text-sm font-medium text-slate-900"
                >
                  <TableCell className="text-center font-mono text-xs tabular-nums text-stone-400">
                    {index + 1}
                  </TableCell>
                  <TableCell className="font-mono text-sm tabular-nums font-semibold text-red-900">
                    {att.nim}
                  </TableCell>
                  <TableCell className="text-sm font-medium text-stone-900">
                    {att.name}
                  </TableCell>
                  <TableCell className="text-stone-600 text-xs">
                    {att.prodi || getProdiFromNim(att.nim)}
                  </TableCell>
                  <TableCell className="text-stone-600">
                    <span className="px-2.5 py-0.5 rounded-md bg-white/45 border border-white/60 font-semibold text-xs text-stone-700">
                      {att.angkatan || getAngkatanFromNim(att.nim)}
                    </span>
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums text-stone-500">
                    {att.scanned_at
                      ? att.scanned_at.split(" ")[1] || att.scanned_at
                      : "-"}
                  </TableCell>
                  <TableCell className="text-center">
                    {!isClosed && (() => {
                      const isPending = pendingNims?.has(att.nim) ?? false;
                      return (
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedToDelete({ nim: att.nim, name: att.name })
                          }
                          disabled={isPending}
                          title="Batalkan presensi ini"
                          className="p-1.5 bg-white border-2 border-slate-900 shadow-[1px_1px_0px_0px_rgba(15,23,42,1)] rounded-md text-red-600 hover:bg-red-50 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer disabled:opacity-50 disabled:cursor-wait"
                        >
                          {isPending ? (
                            <Loader2 className="w-4 h-4 animate-spin stroke-[2.5]" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      );
                    })()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!selectedToDelete}
        onClose={() => {
          if (!deleting) setSelectedToDelete(null);
        }}
        title="Batalkan Presensi Mahasiswa"
        description="Batalkan pencatatan kehadiran mahasiswa dari sesi aktif ini?"
        size="sm"
      >
        {selectedToDelete && (
          <div className="p-6 space-y-4">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-xs">
              <div className="font-bold text-slate-900">
                {selectedToDelete.name}
              </div>
              <div className="font-mono text-slate-500">
                NIM: {selectedToDelete.nim}
              </div>
            </div>

            <div className="flex gap-2.5 pt-2 justify-end">
              <Button
                type="button"
                variant="secondary"
                disabled={deleting}
                onClick={() => setSelectedToDelete(null)}
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={deleting}
                onClick={handleConfirmDelete}
              >
                {deleting ? "Menghapus..." : "Batalkan Kehadiran"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
