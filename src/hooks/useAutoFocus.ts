"use client";

import { useEffect, useRef, useCallback } from "react";

interface UseAutoFocusOptions {
  isModalOpen?: boolean;
  disabled?: boolean;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export function useAutoFocus(options: UseAutoFocusOptions = {}) {
  const { isModalOpen = false, disabled = false, inputRef: externalRef } = options;
  const internalRef = useRef<HTMLInputElement | null>(null);
  const inputRef = externalRef || internalRef;
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const shouldRefocus = useCallback(() => {
    if (disabled || isModalOpen) return false;
    if (typeof document === "undefined") return false;

    const active = document.activeElement;
    if (!active) return true;

    // Do not refocus if active element is the target input itself
    if (active === inputRef.current) return false;

    // Do not refocus if user is intentionally focusing another form control
    const tagName = active.tagName.toLowerCase();
    if (tagName === "input" || tagName === "textarea" || tagName === "select") {
      return false;
    }

    // Do not refocus if active element or parent has contenteditable or data-no-autofocus
    if ((active as HTMLElement).isContentEditable) {
      return false;
    }

    if (active.closest && active.closest("[data-no-autofocus]")) {
      return false;
    }

    return true;
  }, [disabled, isModalOpen, inputRef]);

  const focusInput = useCallback(() => {
    if (shouldRefocus() && inputRef.current) {
      inputRef.current.focus();
    }
  }, [shouldRefocus, inputRef]);

  // Handle blur on target input: refocus after 100ms unless conditions prevent it
  const handleBlur = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      focusInput();
    }, 100);
  }, [focusInput]);

  // Window focus listener
  useEffect(() => {
    const handleWindowFocus = () => {
      // Small tick to let browser establish activeElement
      setTimeout(focusInput, 50);
    };

    window.addEventListener("focus", handleWindowFocus);
    return () => {
      window.removeEventListener("focus", handleWindowFocus);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [focusInput]);

  // Trigger focus when modal closes or disabled state becomes false
  useEffect(() => {
    if (!isModalOpen && !disabled) {
      focusInput();
    }
  }, [isModalOpen, disabled, focusInput]);

  return {
    inputRef,
    focusInput,
    handleBlur,
  };
}
