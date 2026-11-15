"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";

export interface AddStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialNim?: string;
}

export function AddStudentModal({
  isOpen,
  onClose,
  onSuccess,
  initialNim = "",
}: AddStudentModalProps) {
  const [nim, setNim] = useState(initialNim);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync initialNim when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setNim(initialNim);
      setName("");
      setError(null);
    }
  }, [isOpen, initialNim]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNim = nim.trim();
    const cleanName = name.trim();
    if (!cleanNim || !cleanName) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nim: cleanNim, name: cleanName }),
      });
      const data = await res.json();
      if (data.success) {
        onSuccess();
        onClose();
      } else {
        setError(data.error || "Gagal menambahkan mahasiswa");
      }
    } catch {
      setError("Terjadi kesalahan jaringan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Tambah Mahasiswa Baru"
      description="Daftarkan mahasiswa baru secara langsung ke basis data DPT."
      size="md"
    >
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {error && (
          <div className="p-3 bg-red-100 border-2 border-slate-900 text-red-900 text-xs rounded-md font-bold shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-bold text-slate-900 mb-1.5">
            Nomor Induk Mahasiswa (NIM)
          </label>
          <input
            type="text"
            required
            value={nim}
            onChange={(e) => setNim(e.target.value)}
            placeholder="Contoh: 121140089"
            className="w-full bg-white border-2 border-slate-900 rounded-md px-4 py-2.5 text-base text-slate-900 focus:outline-none focus:ring-0 focus:shadow-[inset_3px_3px_0px_0px_rgba(15,23,42,1)] transition-shadow font-mono tabular-nums tracking-wide"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-900 mb-1.5">
            Nama Lengkap Mahasiswa
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Budi Santoso"
            className="w-full bg-white border-2 border-slate-900 rounded-md px-4 py-2.5 text-base text-slate-900 focus:outline-none focus:ring-0 focus:shadow-[inset_3px_3px_0px_0px_rgba(15,23,42,1)] transition-shadow"
          />
        </div>

        <div className="flex justify-end gap-4 mt-8">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none rounded-md px-6 py-2 transition-all cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={loading || !nim.trim() || !name.trim()}
            className="bg-amber-400 text-slate-900 font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none rounded-md px-6 py-2 transition-all cursor-pointer disabled:opacity-50"
          >
            {loading ? "Menyimpan..." : "Simpan Mahasiswa"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
