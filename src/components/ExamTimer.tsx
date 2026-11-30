/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useRef } from 'react';
import { Clock } from 'lucide-react';

interface ExamTimerProps {
  examEndTimestamp: number;
  paused?: boolean;
  onTimeUp: () => void;
  onTickSyncRef?: React.MutableRefObject<number>;
}

function formatHHMMSS(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Isolated high-frequency timer component.
 * Ticking every second re-renders ONLY this compact badge — preventing the CBT question body,
 * KaTeX formulas, and 75-button question palette from re-rendering every second.
 */
export const ExamTimer: React.FC<ExamTimerProps> = React.memo(
  ({ examEndTimestamp, paused = false, onTimeUp, onTickSyncRef }) => {
    const computeRemaining = (deadline: number) =>
      Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    const [remaining, setRemaining] = useState<number>(() => computeRemaining(examEndTimestamp));
    const firedRef = useRef(false);
    const onTimeUpRef = useRef(onTimeUp);
    onTimeUpRef.current = onTimeUp;

    useEffect(() => {
      if (examEndTimestamp > Date.now()) {
        firedRef.current = false;
      }
    }, [examEndTimestamp]);

    useEffect(() => {
      if (paused || examEndTimestamp <= 0) return;

      const update = () => {
        const secs = computeRemaining(examEndTimestamp);
        if (onTickSyncRef) onTickSyncRef.current = secs;
        setRemaining(secs);
        if (secs <= 0 && !firedRef.current) {
          firedRef.current = true;
          onTimeUpRef.current();
        }
      };

      update();
      const id = window.setInterval(update, 500);
      const onVis = () => {
        if (document.visibilityState === 'visible') update();
      };
      document.addEventListener('visibilitychange', onVis);

      return () => {
        window.clearInterval(id);
        document.removeEventListener('visibilitychange', onVis);
      };
    }, [examEndTimestamp, paused, onTickSyncRef]);

    const isCritical = remaining <= 300; // <= 5 mins
    const isWarning = remaining <= 900 && !isCritical; // <= 15 mins

    return (
      <div
        className={`px-3 py-1.5 rounded-md border font-mono text-xs font-bold tabular-nums flex items-center gap-2 shrink-0 whitespace-nowrap ${
          isCritical
            ? 'bg-red-50 border-red-300 text-red-700'
            : isWarning
              ? 'bg-amber-50 border-amber-300 text-amber-800'
              : 'bg-white border-slate-200 text-slate-900'
        }`}
        aria-label="Exam countdown timer"
      >
        <Clock className={`w-3.5 h-3.5 ${isCritical ? 'text-red-600' : 'text-slate-500'}`} />
        <span>Time Left: {formatHHMMSS(remaining)}</span>
      </div>
    );
  }
);

export default ExamTimer;
