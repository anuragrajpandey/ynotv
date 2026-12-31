import { useEffect, useState } from 'react';
import './MediaSpinner.css';

/** The ring itself; also used inside the channel loading overlay. */
export function SpinnerArt() {
  return (
    <svg className="media-spinner" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="media-spinner-fade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffc163" />
          <stop offset="0.55" stopColor="#ff8c00" />
          <stop offset="1" stopColor="#ff8c00" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle className="media-spinner-track" cx="32" cy="32" r="27" />
      <circle className="media-spinner-arc" cx="32" cy="32" r="27" stroke="url(#media-spinner-fade)" />
      <circle className="media-spinner-inner" cx="32" cy="32" r="19" />
      <path className="media-spinner-play" d="M27 23.5v17L41 32z" />
    </svg>
  );
}

/**
 * Centred spinner for a stalled video. Waits briefly before appearing so quick
 * seeks and tiny hiccups do not flash it.
 */
export function BufferingSpinner({ active, label }: { active: boolean; label: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!active) {
      setVisible(false);
      return;
    }
    const timer = setTimeout(() => setVisible(true), 400);
    return () => clearTimeout(timer);
  }, [active]);

  if (!visible) return null;
  return (
    <div className="buffering-spinner" role="status" aria-label={label}>
      <div className="buffering-spinner-disc">
        <SpinnerArt />
      </div>
    </div>
  );
}
