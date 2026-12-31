/**
 * Keep an absolute seek target at or after the start. mpv reads a negative
 * absolute position as "this far from the END", so skipping back near 0:00
 * would otherwise jump to the end of the film.
 */
export function clampSeek(seconds: number): number {
  return Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
}
