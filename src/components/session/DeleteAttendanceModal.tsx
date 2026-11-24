"use client";

import React from "react";
import { Modal } from "@/components/ui";
import { Attendance } from "@/types";

export interface DeleteAttendanceModalProps {
  isOpen: boolean;
  attendance: Attendance | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  isDeleting: boolean;
}

export function DeleteAttendanceModal({
  isOpen,
  attendance,
  onClose,
  onConfirm,
  isDeleting,
}: DeleteAttendanceModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isDeleting) onClose();
      }}
      title="Batalkan Kehadiran Mahasiswa"
      description="Apakah Anda yakin ingin membatalkan status presensi mahasiswa ini dari sesi?"
    >
      {attendance && (
        <div className="space-y-4 pt-2">
          <div className="p-3.5 bg-stone-50 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] rounded-md space-y-1 text-sm">
            <div className="text-xs font-bold text-slate-500 uppercase">Mahasiswa:</div>
            <div className="font-bold text-slate-900 text-base">{attendance.name}</div>
            <div className="font-mono text-xs font-bold text-red-900">NIM: {attendance.nim}</div>
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t-2 border-slate-900">
            <button
              type="button"
              disabled={isDeleting}
              onClick={onClose}
              className="px-4 py-2 bg-white hover:bg-stone-100 text-slate-900 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md text-sm transition-all cursor-pointer"
            >
              Kembali
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={onConfirm}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md text-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              {isDeleting ? "Menghapus..." : "Batalkan Presensi"}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
