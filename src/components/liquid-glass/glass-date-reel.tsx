import React from 'react';

export interface GlassDateReelProps {
  mode?: 'date' | 'time' | 'datetime';
  minuteStep?: number;
  value?: string;
  onValueChange?: (next: string) => void;
  'aria-label'?: string;
}

export const GlassDateReel: React.FC<GlassDateReelProps> = ({
  mode = 'datetime',
  minuteStep = 15,
  value = '',
  onValueChange,
  'aria-label': ariaLabel = 'Select date and time',
}) => {
  const inputType = mode === 'date' ? 'date' : mode === 'time' ? 'time' : 'datetime-local';
  const stepSec = minuteStep * 60;

  return (
    <div className="w-full">
      <input
        type={inputType}
        step={mode === 'date' ? undefined : stepSec}
        value={value}
        aria-label={ariaLabel}
        onChange={(e) => onValueChange?.(e.target.value)}
        className="opt-glass-input w-full h-10 px-3.5 rounded-xl font-mono text-[13px] tabular-nums text-[var(--label)] outline-none cursor-pointer"
      />
    </div>
  );
};
