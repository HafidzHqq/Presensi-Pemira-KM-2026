"use client";

import React from "react";
import { Edit2, Trash2, FileSpreadsheet } from "lucide-react";
import { Student } from "@/types";
import {
  getProdiFromNim,
  getFakultasFromNim,
  getAngkatanFromNim,
  UNKNOWN_PRODI,
  UNKNOWN_ANGKATAN,
} from "@/lib/nim-utils";

export interface StudentsTableProps {
  students: Student[];
  loading: boolean;
  search: string;
  totalStudents: number;
  onEdit: (student: Student) => void;
  onDelete: (student: Student) => void;
  onLoadMore?: () => void;
}

export function StudentsTable({
  students,
  loading,
  search,
  totalStudents,
  onEdit,
  onDelete,
  onLoadMore,
}: StudentsTableProps) {
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-50 border-b-2 border-slate-900 text-xs font-bold uppercase text-slate-700 tracking-wider">
            <tr>
              <th className="px-6 py-3.5 w-16 text-center">No</th>
              <th className="px-6 py-3.5">NIM Mahasiswa</th>
              <th className="px-6 py-3.5">Nama Lengkap</th>
              <th className="px-6 py-3.5">Program Studi</th>
              <th className="px-6 py-3.5">Fakultas</th>
              <th className="px-6 py-3.5">Angkatan</th>
              <th className="px-6 py-3.5">Status</th>
              <th className="px-6 py-3.5">Terdaftar Sejak</th>
              <th className="px-6 py-3.5 text-right w-28">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading ? (
              <tr>
                <td colSpan={9} className="px-6 py-12 text-center text-slate-500 font-semibold">
                  <div className="w-6 h-6 border-2 border-slate-900 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  Memuat data mahasiswa...
                </td>
              </tr>
            ) : students.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-6 py-12 text-center text-slate-600">
                  <FileSpreadsheet className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                  <p className="font-bold text-slate-900">Tidak ada data mahasiswa</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {search
                      ? "Tidak ditemukan mahasiswa dengan kata kunci tersebut."
                      : "Silakan tambah mahasiswa baru atau import dari file CSV."}
                  </p>
                </td>
              </tr>
            ) : (
              students.map((student, idx) => (
                <tr key={student.id} className="border-b border-slate-300 hover:bg-stone-50 transition-colors">
                  <td className="px-6 py-4 text-xs font-mono font-medium text-slate-500 text-center">{idx + 1}</td>
                  <td className="px-6 py-4 font-mono tabular-nums text-sm font-bold text-red-900">
                    {student.nim}
                  </td>
                  <td className="px-6 py-4 font-semibold text-slate-900 text-sm">
                    {student.name}
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-700">
                    {student.prodi ||
                      (getProdiFromNim(student.nim) !== UNKNOWN_PRODI
                        ? getProdiFromNim(student.nim)
                        : "-")}
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-600">
                    {student.fakultas || getFakultasFromNim(student.nim) || "-"}
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-600">
                    {student.angkatan ||
                      (getAngkatanFromNim(student.nim) !== UNKNOWN_ANGKATAN
                        ? getAngkatanFromNim(student.nim)
                        : "-")}
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-600">
                    {student.status_pemeriksaan || "-"}
                  </td>
                  <td className="px-6 py-4 font-mono tabular-nums text-xs text-slate-600">
                    {student.created_at ? student.created_at.slice(0, 16) : "-"}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(student)}
                        title="Edit Mahasiswa"
                        className="p-1.5 bg-white border-2 border-slate-900 shadow-[1px_1px_0px_0px_rgba(15,23,42,1)] text-slate-700 hover:bg-amber-100 rounded-md transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(student)}
                        title="Hapus Mahasiswa"
                        className="p-1.5 bg-white border-2 border-slate-900 shadow-[1px_1px_0px_0px_rgba(15,23,42,1)] text-red-600 hover:bg-red-50 rounded-md transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Load More */}
      {onLoadMore && students.length < totalStudents && (
        <div className="flex justify-center p-6 border-t-2 border-slate-900 bg-stone-50">
          <button
            type="button"
            onClick={onLoadMore}
            disabled={loading}
            className="bg-white text-slate-900 font-bold border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:-translate-y-1 hover:shadow-[5px_5px_0px_0px_rgba(15,23,42,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none rounded-md px-6 py-2.5 text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none cursor-pointer"
          >
            {loading ? "Memuat..." : `Muat lebih banyak (${totalStudents - students.length} lagi)`}
          </button>
        </div>
      )}
    </div>
  );
}
