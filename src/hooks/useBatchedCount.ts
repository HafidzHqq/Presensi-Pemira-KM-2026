"use client";

import { useEffect, useRef, useState } from "react";

export interface BatchedCount {
  /** Angka yang ditampilkan di papan. */
  display: number;
  /** Ganti `key` papan = tampilkan angka tanpa animasi (remount). */
  boardKey: number;
  /** true sekejap setiap kali papan membalik ke angka yang lebih besar. */
  pulse: boolean;
  /** false sampai angka pertama dari server sudah diterima. */
  ready: boolean;
}

/**
 * Menyatukan kenaikan angka yang datang berdekatan menjadi SATU animasi.
 *
 * - Kenaikan pertama langsung ditampilkan (papan membalik).
 * - Kenaikan berikutnya dalam `windowMs` setelah balikan terakhir ditahan,
 *   lalu ditampilkan sekali ke angka terbaru saat jeda habis.
 * - Angka turun (presensi dibatalkan) atau sesi berganti: langsung tampil
 *   tanpa animasi (lewat `boardKey`), antrean dibatalkan.
 */
export function useBatchedCount(
  value: number,
  sessionId: string | undefined,
  loaded: boolean,
  windowMs = 8000
): BatchedCount {
  const [display, setDisplay] = useState(value);
  const [boardKey, setBoardKey] = useState(0);
  const [pulse, setPulse] = useState(false);
  const [ready, setReady] = useState(false);

  const displayRef = useRef(value);
  const latestRef = useRef(value);
  const sessionRef = useRef<string | undefined>("__uninitialized__");
  const lastFlipRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

  latestRef.current = value;

  useEffect(() => {
    if (!loaded) return;

    const clearPending = () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = null;
    };

    const showInstantly = (next: number) => {
      clearPending();
      displayRef.current = next;
      setDisplay(next);
      setBoardKey((k) => k + 1);
    };

    const flipTo = (next: number) => {
      lastFlipRef.current = Date.now();
      displayRef.current = next;
      setDisplay(next);
      setPulse(true);
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = window.setTimeout(() => setPulse(false), 1200);
    };

    // Data pertama / sesi berganti: tampil langsung.
    if (sessionRef.current !== sessionId) {
      sessionRef.current = sessionId;
      lastFlipRef.current = 0;
      showInstantly(value);
      setReady(true);
      return;
    }

    if (value === displayRef.current) {
      clearPending();
      return;
    }

    if (value < displayRef.current) {
      showInstantly(value);
      return;
    }

    // Naik: balik sekarang kalau jeda sudah lewat, kalau tidak tunggu & gabungkan.
    const wait = lastFlipRef.current + windowMs - Date.now();
    if (wait <= 0) {
      clearPending();
      flipTo(value);
    } else if (!timerRef.current) {
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        if (latestRef.current > displayRef.current) flipTo(latestRef.current);
      }, wait);
    }
  }, [value, sessionId, loaded, windowMs]);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    },
    []
  );

  return { display, boardKey, pulse, ready };
}
