"use client";
import { useCallback } from "react";
import { setEventPinned } from "../lib/events/services/eventPinService";
export function useEventPinning(siteId: string | null, onPinned: (id: string, pinned: boolean) => void) {
  return useCallback(async (id: string, pinned: boolean) => {
    await setEventPinned(id, siteId, pinned);
    onPinned(id, pinned);
  }, [siteId, onPinned]);
}
