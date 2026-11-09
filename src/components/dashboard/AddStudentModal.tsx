"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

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
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Nomor Induk Mahasiswa (NIM)
          </label>
          <input
            type="text"
            required
            value={nim}
            onChange={(e) => setNim(e.target.value)}
            placeholder="Contoh: 121140089"
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-base md:text-sm font-mono tabular-nums focus:ring-2 focus:ring-red-600 focus:outline-hidden"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Nama Lengkap Mahasiswa
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Budi Santoso"
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-base md:text-sm focus:ring-2 focus:ring-red-600 focus:outline-hidden"
          />
        </div>

        <div className="flex gap-2.5 pt-3 border-t border-slate-100 justify-end">
          <Button
            type="button"
            variant="secondary"
            disabled={loading}
            onClick={onClose}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={loading || !nim.trim() || !name.trim()}
            className="text-sm font-semibold"
          >
            {loading ? "Menyimpan..." : "Simpan Mahasiswa"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
