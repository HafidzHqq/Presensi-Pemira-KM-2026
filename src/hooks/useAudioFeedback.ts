"use client";

import { useState, useEffect, useCallback } from "react";
import { playSuccessSound, playWarningSound, playErrorSound } from "@/lib/sound";

const STORAGE_KEY = "pemira_audio_muted";

export function useAudioFeedback() {
  const [muted, setMuted] = useState<boolean>(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored !== null) {
        setMuted(stored === "true");
      }
    } catch {
      // Storage unavailable fallback
    }
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Storage unavailable
      }
      return next;
    });
  }, []);

  const playSuccess = useCallback(() => {
    if (!muted) {
      playSuccessSound();
    }
  }, [muted]);

  const playWarning = useCallback(() => {
    if (!muted) {
      playWarningSound();
    }
  }, [muted]);

  const playError = useCallback(() => {
    if (!muted) {
      playErrorSound();
    }
  }, [muted]);

  return {
    muted,
    toggleMute,
    playSuccess,
    playWarning,
    playError,
  };
}
