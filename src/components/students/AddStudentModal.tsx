"use client";

import React from "react";
import { X } from "lucide-react";

export interface AddStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  formData: { nim: string; name: string };
  onFormChange: (data: { nim: string; name: string }) => void;
  isSubmitting: boolean;
}

export function AddStudentModal({
  isOpen,
  onClose,
  onSubmit,
  formData,
  onFormChange,
  isSubmitting,
}: AddStudentModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 animate-in fade-in duration-150">
      <div className="bg-white border-2 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] rounded-lg w-full max-w-md overflow-hidden p-6">
        <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4 mb-4">
          <h3 className="text-lg font-bold text-slate-900 font-serif">Tambah Mahasiswa Baru</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center justify-center w-8 h-8 bg-white border-2 border-slate-900 hover:bg-red-500 hover:text-white rounded-md transition-colors shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none cursor-pointer"
            title="Tutup modal"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-900 mb-1.5">
              Nomor Induk Mahasiswa (NIM)
            </label>
            <input
              type="text"
              value={formData.nim}
              onChange={(e) => onFormChange({ ...formData, nim: e.target.value })}
              placeholder="Contoh: 120180054"
              required
              className="w-full bg-white border-2 border-slate-900 rounded-md px-4 py-2.5 text-base text-slate-900 focus:outline-none focus:ring-0 focus:shadow-[inset_3px_3px_0px_0px_rgba(15,23,42,1)] transition-shadow font-mono tabular-nums tracking-wide"
            />
            <p className="text-xs text-slate-500 mt-1">NIM harus unik untuk setiap mahasiswa.</p>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-900 mb-1.5">
              Nama Lengkap Mahasiswa
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => onFormChange({ ...formData, name: e.target.value })}
              placeholder="Contoh: Fikri Firmansyah"
              required
              className="w-full bg-white border-2 border-slate-900 rounded-md px-4 py-2.5 text-base text-slate-900 focus:outline-none focus:ring-0 focus:shadow-[inset_3px_3px_0px_0px_rgba(15,23,42,1)] transition-shadow"
            />
          </div>

          <div className="flex justify-end gap-4 mt-8">
            <button
              type="button"
              onClick={onClose}
              className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none rounded-md px-6 py-2 transition-all cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-amber-400 text-slate-900 font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none rounded-md px-6 py-2 transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? "Menyimpan..." : "Simpan Mahasiswa"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
