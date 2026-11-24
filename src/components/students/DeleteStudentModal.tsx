"use client";

import React from "react";
import { AlertCircle, X } from "lucide-react";
import { Student } from "@/types";

export interface DeleteStudentModalProps {
  isOpen: boolean;
  student: Student | null;
  onClose: () => void;
  onConfirm: () => void;
  isDeleting: boolean;
}

export function DeleteStudentModal({
  isOpen,
  student,
  onClose,
  onConfirm,
  isDeleting,
}: DeleteStudentModalProps) {
  if (!isOpen || !student) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 animate-in fade-in duration-150">
      <div className="bg-white border-2 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] rounded-lg w-full max-w-md overflow-hidden p-6">
        <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3 mb-4">
          <div className="flex items-center gap-2 text-rose-600">
            <AlertCircle className="w-5 h-5 stroke-[2.5]" />
            <h3 className="text-lg font-bold text-slate-900 font-serif">Hapus Data Mahasiswa</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center justify-center w-8 h-8 bg-white border-2 border-slate-900 hover:bg-red-500 hover:text-white rounded-md transition-colors shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none cursor-pointer"
            title="Tutup modal"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        <div className="space-y-4">
          <p className="text-sm text-slate-700 leading-relaxed">
            Apakah Anda yakin ingin menghapus data mahasiswa berikut?
          </p>

          <div className="p-3.5 bg-stone-50 border-2 border-slate-900 rounded-md shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
            <div className="text-xs font-bold uppercase text-slate-500 mb-1">Identitas Mahasiswa</div>
            <div className="font-bold text-slate-900 text-base">{student.name}</div>
            <div className="font-mono text-sm font-bold text-red-900 mt-0.5">NIM: {student.nim}</div>
            {student.prodi && (
              <div className="text-xs text-slate-600 mt-1">Prodi: {student.prodi}</div>
            )}
          </div>

          <p className="text-xs text-rose-600 font-semibold">
            Perhatian: Data presensi terkait mahasiswa ini mungkin ikut terhapus dari sistem. Tindakan ini tidak dapat dibatalkan.
          </p>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-5 py-2 text-sm transition-all cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isDeleting}
              className="bg-red-600 text-white font-bold border-2 border-slate-900 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-5 py-2 text-sm transition-all cursor-pointer disabled:opacity-50"
            >
              {isDeleting ? "Menghapus..." : "Ya, Hapus Data"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
