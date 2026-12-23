import { useCallback, useEffect, useRef, useState } from "react";

interface UseClipboardCopyOptions {
  resetDelayMs?: number;
  onCopied?: () => void;
  onError?: () => void;
}

/** Shared clipboard helper with auto-reset feedback and clean unmount timer disposal. */
export function useClipboardCopy({
  resetDelayMs = 2500,
  onCopied,
  onError,
}: UseClipboardCopyOptions = {}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const resetCopied = useCallback(() => {
    clearTimer();
    setCopied(false);
  }, [clearTimer]);

  const copy = useCallback(
    async (text: string): Promise<boolean> => {
      if (!text) return false;
      try {
        await navigator.clipboard.writeText(text);
        clearTimer();
        setCopied(true);
        onCopied?.();
        timerRef.current = window.setTimeout(() => {
          setCopied(false);
          timerRef.current = null;
        }, resetDelayMs);
        return true;
      } catch {
        onError?.();
        return false;
      }
    },
    [clearTimer, onCopied, onError, resetDelayMs],
  );

  return { copied, copy, resetCopied };
}
