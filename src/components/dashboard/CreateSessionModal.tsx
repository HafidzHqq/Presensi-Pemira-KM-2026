"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

export interface CreateSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (sessionId: string) => void;
}

export function CreateSessionModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateSessionModalProps) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setTitle("");
      setDate(new Date().toISOString().split("T")[0]);
      setNote("");
      setError(null);
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          date,
          note: note.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        onSuccess(data.data.id);
        onClose();
      } else {
        setError(data.error || "Gagal membuat sesi");
      }
    } catch {
      setError("Gagal menghubungi server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Buat Sesi Presensi Baru"
      description="Buat sesi baru untuk mencatat kehadiran pemilih atau acara Pemira."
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
            Nama / Judul Acara
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Debat Publik Calon Ketua BEM"
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-base md:text-sm focus:ring-2 focus:ring-red-600 focus:outline-hidden"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Tanggal Pelaksanaan
          </label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-base md:text-sm focus:ring-2 focus:ring-red-600 focus:outline-hidden"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Catatan Lokasi / Keterangan (Opsional)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Contoh: Gedung Kuliah Umum (GKU) Lantai 3"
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
            disabled={loading || !title.trim()}
            className="text-sm font-semibold"
          >
            {loading ? "Menyimpan..." : "Buat Sesi"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
