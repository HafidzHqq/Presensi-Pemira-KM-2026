"use client";

import React, { useState } from "react";
import { Users, Trash2 } from "lucide-react";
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
}

export interface AttendanceTableProps {
  attendances: AttendanceItem[];
  sessionId?: string;
  isClosed?: boolean;
  onDeleteAttendance: (nim: string, name: string) => Promise<void>;
}

export function AttendanceTable({
  attendances,
  isClosed = false,
  onDeleteAttendance,
}: AttendanceTableProps) {
  const [selectedToDelete, setSelectedToDelete] = useState<{
    nim: string;
    name: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    if (!selectedToDelete) return;
    setDeleting(true);
    try {
      await onDeleteAttendance(selectedToDelete.nim, selectedToDelete.name);
      setSelectedToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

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
              <TableHead className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Waktu Presensi
              </TableHead>
              <TableHead className="text-center text-xs font-bold text-slate-500 uppercase tracking-wider">
                Aksi
              </TableHead>
            </tr>
          </TableHeader>
          <TableBody>
            {attendances.length === 0 ? (
              <TableEmpty
                colSpan={7}
                icon={<Users className="w-8 h-8 text-slate-400" />}
                title="Belum ada data kehadiran pada sesi ini"
                description="Buka Workstation untuk melakukan scan barcode atau catat presensi pemilih."
              />
            ) : (
              attendances.map((att, index) => (
                <TableRow
                  key={att.id || att.nim}
                  className="hover:bg-slate-50/80 transition-colors"
                >
                  <TableCell className="text-center font-mono font-bold text-slate-400 text-xs">
                    {index + 1}
                  </TableCell>
                  <TableCell className="font-mono font-bold text-red-700">
                    {att.nim}
                  </TableCell>
                  <TableCell className="font-semibold text-slate-900">
                    {att.name}
                  </TableCell>
                  <TableCell className="text-slate-600 text-xs">
                    {getProdiFromNim(att.nim)}
                  </TableCell>
                  <TableCell className="text-slate-600">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold text-[11px] text-slate-700">
                      {getAngkatanFromNim(att.nim)}
                    </span>
                  </TableCell>
                  <TableCell className="text-slate-500 font-mono text-xs">
                    {att.scanned_at
                      ? att.scanned_at.split(" ")[1] || att.scanned_at
                      : "-"}
                  </TableCell>
                  <TableCell className="text-center">
                    {!isClosed && (
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedToDelete({ nim: att.nim, name: att.name })
                        }
                        title="Batalkan presensi ini"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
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
