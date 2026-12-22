import React, { useId } from 'react';

export interface RangeSliderProps {
  value?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  name?: string;
  theme?: 'light' | 'dark';
  color?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showValue?: boolean;
  ariaLabel?: string;
}

export const RangeSlider: React.FC<RangeSliderProps> = ({
  value = 50,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  label,
  name,
  color = 'var(--accent-fill)',
  showValue = true,
  ariaLabel,
}) => {
  const id = useId();
  const pct = max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0;

  return (
    <div className="w-full space-y-1.5">
      {(label || showValue) && (
        <div className="flex items-center justify-between text-[12.5px]">
          {label ? (
            <label htmlFor={id} className="font-medium text-[var(--label)]">
              {label}
            </label>
          ) : (
            <span />
          )}
          {showValue && (
            <span className="font-mono font-semibold tabular-nums text-[var(--label-2)]">{value}</span>
          )}
        </div>
      )}
      <div className="relative flex items-center h-6">
        <div className="w-full h-1.5 rounded-full bg-[var(--fill)] overflow-hidden pointer-events-none">
          <div
            className="h-full rounded-full"
            style={{ width: `${pct}%`, backgroundColor: color }}
          />
        </div>
        <input
          id={id}
          name={name}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={ariaLabel || label || 'Range slider'}
          onChange={(e) => onChange?.(Number(e.target.value))}
          className="opt-range-input absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
        />
        <div
          aria-hidden="true"
          style={{ left: `calc(${pct}% - 10px)` }}
          className="pointer-events-none absolute w-5 h-5 rounded-full bg-white border border-black/15 shadow-md transition-transform duration-75"
        />
      </div>
    </div>
  );
};
