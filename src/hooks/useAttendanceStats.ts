"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { MonitorStats, AngkatanStat, RecentAttendee, Session } from "@/types";

export interface UseAttendanceStatsOptions {
  sessionId?: string;
  intervalMs?: number;
  /** false = belum mulai polling (mis. sesi terpilih belum diketahui). */
  enabled?: boolean;
}

export function useAttendanceStats(options: UseAttendanceStatsOptions = {}) {
  const { sessionId = "", intervalMs = 5000, enabled = true } = options;

  const [stats, setStats] = useState<MonitorStats>({
    totalHadir: 0,
    totalDpt: 0,
    persentase: 0,
    belumHadir: 0,
  });
  const [session, setSession] = useState<Session | null>(null);
  const [allSessions, setAllSessions] = useState<Session[]>([]);
  const [angkatan, setAngkatan] = useState<AngkatanStat[]>([]);
  const [recentAttendees, setRecentAttendees] = useState<RecentAttendee[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isReconnecting, setIsReconnecting] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [hasNewAttendee, setHasNewAttendee] = useState<boolean>(false);

  const prevHadirRef = useRef<number>(0);
  const prevSessionIdRef = useRef<string | undefined>(undefined);
  const reqIdRef = useRef<number>(0);
  const isMountedRef = useRef<boolean>(true);

  const fetchData = useCallback(async () => {
    const reqId = ++reqIdRef.current;
    try {
      const url = sessionId
        ? `/api/monitor?sessionId=${encodeURIComponent(sessionId)}`
        : `/api/monitor`;
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`HTTP error ${res.status}`);
      }
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || "Gagal memuat data");
      }

      if (!isMountedRef.current || reqId !== reqIdRef.current) return;

      const resolvedSessionId: string | undefined = data.session?.id;
      const sameSession =
        prevSessionIdRef.current !== undefined &&
        prevSessionIdRef.current === resolvedSessionId;

      if (
        sameSession &&
        prevHadirRef.current > 0 &&
        data.stats.totalHadir > prevHadirRef.current
      ) {
        setHasNewAttendee(true);
        setTimeout(() => {
          if (isMountedRef.current) setHasNewAttendee(false);
        }, 1500);
      }
      prevSessionIdRef.current = resolvedSessionId;
      prevHadirRef.current = data.stats.totalHadir;

      setStats(data.stats);
      setSession(data.session);
      setAllSessions(data.allSessions || []);
      setAngkatan(data.angkatan || []);
      setRecentAttendees(data.recentAttendees || []);
      setLastUpdated(new Date());
      setIsReconnecting(false);
      setLoading(false);
    } catch {
      // Retain last valid data on error, toggle reconnecting indicator
      if (isMountedRef.current) {
        setIsReconnecting(true);
        setLoading(false);
      }
    }
  }, [sessionId]);

  useEffect(() => {
    isMountedRef.current = true;
    // Ganti sesi: jangan anggap selisih angka sebagai "peserta baru".
    prevHadirRef.current = 0;
    if (!enabled) return;

    if (!document.hidden) {
      fetchData();
    }

    const timer = setInterval(() => {
      if (!document.hidden) {
        fetchData();
      }
    }, intervalMs);

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchData();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      isMountedRef.current = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchData, intervalMs, enabled]);

  return {
    stats,
    session,
    allSessions,
    angkatan,
    recentAttendees,
    loading,
    isReconnecting,
    lastUpdated,
    hasNewAttendee,
    refetch: fetchData,
  };
}
