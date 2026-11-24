"use client";

import React from "react";
import { Modal } from "@/components/ui";

export interface ManualRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  registerNim: string;
  setRegisterNim: (val: string) => void;
  registerName: string;
  setRegisterName: (val: string) => void;
  registerError: string;
  registering: boolean;
}

export function ManualRegisterModal({
  isOpen,
  onClose,
  onSubmit,
  registerNim,
  setRegisterNim,
  registerName,
  setRegisterName,
  registerError,
  registering,
}: ManualRegisterModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!registering) onClose();
      }}
      title="Registrasi Cepat Mahasiswa"
      description="NIM belum terdaftar di DPT. Masukkan nama lengkap untuk mendaftarkan mahasiswa ke master data sekaligus memverifikasi kehadiran pada sesi ini."
    >
      <form
        onSubmit={onSubmit}
        className="space-y-4 pt-2"
        data-no-autofocus="true"
      >
        {registerError && (
          <div className="p-3 bg-red-100 border-2 border-slate-900 text-red-900 text-xs rounded-md font-bold shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
            {registerError}
          </div>
        )}

        <div>
          <label className="block text-sm font-bold text-slate-900 mb-1">
            Nomor Induk Mahasiswa (NIM)
          </label>
          <input
            type="text"
            required
            value={registerNim}
            onChange={(e) => setRegisterNim(e.target.value)}
            placeholder="Contoh: 121140001"
            className="w-full px-4 py-2.5 rounded-md bg-white border-2 border-slate-900 font-mono text-base md:text-sm font-bold tabular-nums focus:outline-none focus:ring-0 focus:shadow-[inset_2px_2px_0px_0px_rgba(15,23,42,1)] transition-shadow"
            data-no-autofocus="true"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-900 mb-1">
            Nama Lengkap Mahasiswa
          </label>
          <input
            type="text"
            required
            autoFocus
            value={registerName}
            onChange={(e) => setRegisterName(e.target.value)}
            placeholder="Masukkan nama lengkap sesuai KTM..."
            className="w-full px-4 py-2.5 rounded-md bg-white border-2 border-slate-900 text-base md:text-sm font-medium focus:outline-none focus:ring-0 focus:shadow-[inset_2px_2px_0px_0px_rgba(15,23,42,1)] transition-shadow"
            data-no-autofocus="true"
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-4 border-t-2 border-slate-900">
          <button
            type="button"
            disabled={registering}
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-stone-100 text-slate-900 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md text-sm transition-all cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={registering || !registerNim.trim() || !registerName.trim()}
            className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md text-sm transition-all disabled:opacity-50 cursor-pointer"
          >
            {registering ? "Menyimpan..." : "Daftarkan & Hadir"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
