import { useRef, useEffect, useCallback } from 'react';
import {
  useMultiview,
  type LayoutMode,
  type MultiviewEngineMode,
  type ViewerSlot,
  type MainSlot,
} from './useMultiview';

// Re-export SavedLayoutState for convenience
export type { LayoutMode } from './useMultiview';
export type { MultiviewEngineMode } from './useMultiview';

interface UseLayoutPersistenceOptions {
  onLoadMainChannel?: (channelName: string, channelUrl: string, sourceName?: string | null) => void;
}

/** useMultiview plus tracking of the main stream, so slots can be swapped with it. */
export function useLayoutPersistence(options: UseLayoutPersistenceOptions) {
  const { onLoadMainChannel } = options;
  const multiview = useMultiview();
  const {
    slots,
    switchLayout,
    sendToSlot,
    swapWithMain: baseSwapWithMain,
    stopSlot,
    notifyMainLoaded: baseNotifyMainLoaded,
    setEngineMode: baseSetEngineMode,
    engineMode,
  } = multiview;
  const isRestoring = false;

  const mainSlotRef = useRef<MainSlot>({ channelName: null, channelUrl: null, sourceName: null });
  const slotsRef = useRef(slots);
  useEffect(() => {
    slotsRef.current = slots;
  }, [slots]);

  const notifyMainLoaded = useCallback(
    (channelName: string, channelUrl: string, sourceName?: string | null) => {
      baseNotifyMainLoaded(channelName, channelUrl, sourceName);
      mainSlotRef.current = { channelName, channelUrl, sourceName: sourceName || null };
    },
    [baseNotifyMainLoaded]
  );

  const swapWithMain = useCallback(
    async (slotId: 2 | 3 | 4, currentSlots: ViewerSlot[]) => {
      const slot = currentSlots.find((s) => s.id === slotId);
      if (slot?.channelUrl) {
        mainSlotRef.current = {
          channelName: slot.channelName,
          channelUrl: slot.channelUrl,
          sourceName: slot.sourceName,
        };
        onLoadMainChannel?.(slot.channelName || '', slot.channelUrl, slot.sourceName);
      }
      await baseSwapWithMain(slotId, currentSlots);
    },
    [baseSwapWithMain, onLoadMainChannel]
  );

  /** Changing engine reloads the streams that are already playing in slots. */
  const setEngineMode = useCallback(
    async (mode: MultiviewEngineMode) => {
      const prev = engineMode;
      await baseSetEngineMode(mode);
      if (prev === mode) return;
      setTimeout(async () => {
        for (const slot of slotsRef.current.filter((s) => s.active && s.channelUrl)) {
          await sendToSlot(slot.id, slot.channelName || '', slot.channelUrl || '', slot.sourceName || null);
          await new Promise((resolve) => setTimeout(resolve, mode === 'hls' ? 50 : 300));
        }
      }, 300);
    },
    [baseSetEngineMode, engineMode, sendToSlot]
  );

  return {
    ...multiview,
    switchLayout,
    sendToSlot,
    swapWithMain,
    stopSlot,
    notifyMainLoaded,
    mainChannel: mainSlotRef.current,
    isRestoring,
    setEngineMode,
  };
}
