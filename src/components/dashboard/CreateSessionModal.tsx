"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { getTodayWibDateString } from "@/lib/date-utils";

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
  const [date, setDate] = useState(getTodayWibDateString);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setTitle("");
      setDate(getTodayWibDateString());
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
          <div className="p-3 bg-red-100 border-2 border-slate-900 text-red-900 text-xs rounded-md font-bold shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-bold text-slate-900 mb-1">
            Nama / Judul Acara
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Debat Publik Calon Ketua BEM"
            className="w-full px-3.5 py-2.5 bg-white border-2 border-slate-900 rounded-md text-base md:text-sm font-medium focus:shadow-[inset_2px_2px_0px_0px_rgba(15,23,42,1)] focus:outline-none focus:ring-0 transition-shadow"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-900 mb-1">
            Tanggal Pelaksanaan
          </label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white border-2 border-slate-900 rounded-md text-base md:text-sm font-medium focus:shadow-[inset_2px_2px_0px_0px_rgba(15,23,42,1)] focus:outline-none focus:ring-0 transition-shadow"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-900 mb-1">
            Catatan Lokasi / Keterangan (Opsional)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Contoh: Gedung Kuliah Umum (GKU) Lantai 3"
            className="w-full px-3.5 py-2.5 bg-white border-2 border-slate-900 rounded-md text-base md:text-sm font-medium focus:shadow-[inset_2px_2px_0px_0px_rgba(15,23,42,1)] focus:outline-none focus:ring-0 transition-shadow"
          />
        </div>

        <div className="flex gap-2.5 pt-4 border-t-2 border-slate-900 justify-end">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-stone-100 text-slate-900 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] rounded-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none cursor-pointer text-sm"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={loading || !title.trim()}
            className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] rounded-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:translate-y-1 active:translate-x-1 active:shadow-none cursor-pointer text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Menyimpan..." : "Buat Sesi"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
