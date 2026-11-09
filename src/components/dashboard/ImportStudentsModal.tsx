"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

export interface ImportStudentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (count: number) => void;
}

export function ImportStudentsModal({
  isOpen,
  onClose,
  onSuccess,
}: ImportStudentsModalProps) {
  const [importText, setImportText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setImportText("");
      setError(null);
    }
  }, [isOpen]);

  const handleBulkImport = async () => {
    if (!importText.trim()) return;
    setLoading(true);
    setError(null);

    try {
      // Parse format "NIM,Nama" or tab-delimited
      const lines = importText.split("\n");
      const studentsList: Array<{ nim: string; name: string }> = [];

      for (const line of lines) {
        const parts = line.includes("\t") ? line.split("\t") : line.split(",");
        if (parts.length >= 2) {
          const nim = parts[0].trim();
          const name = parts[1].trim();
          if (nim && name && !nim.toLowerCase().includes("nim")) {
            studentsList.push({ nim, name });
          }
        }
      }

      if (studentsList.length === 0) {
        setError("Format data tidak terbaca. Pastikan format: NIM,Nama per baris.");
        setLoading(false);
        return;
      }

      const res = await fetch("/api/students/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ students: studentsList }),
      });
      const data = await res.json();

      if (data.success) {
        onSuccess(studentsList.length);
        onClose();
      } else {
        setError(data.error || "Gagal import mahasiswa");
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
      title="Import Data DPT Mahasiswa"
      description="Tempelkan data mahasiswa secara massal dari Excel atau CSV."
      size="lg"
    >
      <div className="p-6 space-y-4">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium">
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">
            Data Format (NIM, Nama)
          </label>
          <p className="text-xs text-slate-500">
            Tempelkan data mahasiswa dengan format <strong>NIM,Nama</strong> per baris (atau salin langsung kolom dari spreadsheet Excel):
          </p>
          <textarea
            rows={8}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder={"121140001,Ahmad Fauzi\n121140002,Bambang Pamungkas\n122140015,Citra Lestari"}
            className="w-full p-3 font-mono text-base md:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-red-600 focus:outline-hidden"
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
            type="button"
            variant="primary"
            disabled={loading || !importText.trim()}
            onClick={handleBulkImport}
            className="text-sm font-semibold"
          >
            {loading ? "Mengimpor..." : "Proses Import"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
