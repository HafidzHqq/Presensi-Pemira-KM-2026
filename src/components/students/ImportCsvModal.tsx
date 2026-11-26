"use client";

import React, { useRef } from "react";
import { X, FileText, Upload } from "lucide-react";

export interface ImportPreviewItem {
  nim: string;
  name: string;
  email?: string;
  prodi?: string;
  fakultas?: string;
  jenjang?: string;
  status_pemeriksaan?: string;
}

export interface ImportCsvModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmImport: () => void;
  importPreview: ImportPreviewItem[];
  isImporting: boolean;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDownloadTemplate: () => void;
}

export function ImportCsvModal({
  isOpen,
  onClose,
  onConfirmImport,
  importPreview,
  isImporting,
  onFileChange,
  onDownloadTemplate,
}: ImportCsvModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 animate-in fade-in duration-150">
      <div className="bg-white rounded-lg max-w-xl w-full p-6 border-2 border-slate-900 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)]">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900 font-serif">Import Mahasiswa dari CSV</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-900 p-1 cursor-pointer"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="p-3.5 bg-stone-50 border-2 border-slate-900 rounded-md text-xs text-slate-900 flex items-start justify-between gap-3 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
            <div>
              <p className="font-bold mb-1">Format File CSV yang didukung:</p>
              <p className="text-slate-700">
                Header kolom:{" "}
                <code className="bg-stone-200 border border-slate-400 px-1 py-0.5 rounded font-mono">
                  nim,nama
                </code>{" "}
                (atau{" "}
                <code className="bg-stone-200 border border-slate-400 px-1 py-0.5 rounded font-mono">
                  NIM,Nama
                </code>
                ).
              </p>
            </div>
            <button
              type="button"
              onClick={onDownloadTemplate}
              className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] rounded-md text-slate-900 font-bold hover:bg-stone-100 transition-all cursor-pointer text-xs"
            >
              <FileText className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Download Template</span>
            </button>
          </div>

          {/* Upload Dropzone */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-900 hover:border-red-600 rounded-lg p-6 text-center cursor-pointer transition-colors bg-stone-50 hover:bg-stone-100"
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={onFileChange}
              accept=".csv"
              className="hidden"
            />
            <Upload className="w-8 h-8 text-slate-500 mx-auto mb-2 stroke-[2]" />
            <p className="text-sm font-bold text-slate-900">
              Klik untuk memilih file CSV
            </p>
            <p className="text-xs text-slate-500 mt-1">Mendukung ekstensi .csv (maksimal 5MB)</p>
          </div>

          {/* Preview Rows */}
          {importPreview.length > 0 && (
            <div className="border-2 border-slate-900 rounded-md p-3 bg-stone-50 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
              <div className="flex items-center justify-between text-xs font-bold text-slate-900 mb-2">
                <span>Pratinjau Data: {importPreview.length} mahasiswa terdeteksi</span>
              </div>
              <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1 text-xs font-mono">
                {importPreview.slice(0, 10).map((row, i) => (
                  <div key={i} className="flex justify-between py-1.5 px-2.5 bg-white rounded border border-slate-300">
                    <span className="text-red-900 font-bold">{row.nim}</span>
                    <span className="text-slate-900 font-sans font-medium">{row.name}</span>
                  </div>
                ))}
                {importPreview.length > 10 && (
                  <div className="text-center text-[11px] text-slate-500 font-sans py-1">
                    ...dan {importPreview.length - 10} data lainnya
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md text-sm transition-all cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={onConfirmImport}
              disabled={importPreview.length === 0 || isImporting}
              className="px-4 py-2 bg-red-600 text-white font-bold border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md text-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              {isImporting ? "Mengimpor Data..." : `Proses Import (${importPreview.length})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
