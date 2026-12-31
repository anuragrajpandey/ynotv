/** Visual settings switched on together for weak hardware. */
export const LOW_END_SETTINGS = {
  disableThemeBackdropBlur: true,
  reduceEffectsWhileScrolling: true,
  flatChrome: true,
  disableEpgTransitions: true,
  epgReduceGpuLayers: true,
  epgDisableChannelFade: true,
} as const;

/** 4 or fewer logical processors, or 4 GB of RAM or less. */
export function isLowEndDevice(
  nav: { hardwareConcurrency?: number; deviceMemory?: number } | undefined =
    typeof navigator === 'undefined' ? undefined : (navigator as any),
): boolean {
  if (!nav) return false;
  const cores = nav.hardwareConcurrency;
  const memory = nav.deviceMemory;
  return (!!cores && cores <= 4) || (!!memory && memory <= 4);
}
