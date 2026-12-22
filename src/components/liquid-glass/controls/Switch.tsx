import React, { useId } from 'react';

export interface SwitchProps {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  description?: string;
  theme?: 'light' | 'dark';
  color?: string;
  size?: 'sm' | 'md' | 'lg';
  labelSide?: 'left' | 'right';
  disabled?: boolean;
  name?: string;
  ariaLabel?: string;
}

const TRACK_SIZE = {
  sm: { w: 'w-9', h: 'h-5', knob: 'w-4 h-4', tx: 'translate-x-4' },
  md: { w: 'w-11', h: 'h-6', knob: 'w-5 h-5', tx: 'translate-x-5' },
  lg: { w: 'w-12', h: 'h-7', knob: 'w-6 h-6', tx: 'translate-x-5' },
};

export const Switch: React.FC<SwitchProps> = ({
  checked = false,
  onChange,
  label,
  description,
  color = 'var(--accent-fill)',
  size = 'md',
  labelSide = 'right',
  disabled = false,
  name,
  ariaLabel,
}) => {
  const id = useId();
  const s = TRACK_SIZE[size];

  const control = (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel || label || 'Toggle switch'}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      style={{ backgroundColor: checked ? color : 'var(--fill)' }}
      className={`relative inline-flex items-center shrink-0 ${s.w} ${s.h} rounded-full p-0.5 transition-colors duration-150 cursor-pointer disabled:opacity-45 border border-black/5 dark:border-white/10`}
    >
      {name ? <input type="hidden" name={name} value={checked ? 'on' : ''} /> : null}
      <span
        className={`block ${s.knob} rounded-full bg-white shadow-sm transition-transform duration-150 ${
          checked ? s.tx : 'translate-x-0'
        }`}
      />
    </button>
  );

  if (!label && !description) return control;

  return (
    <label
      htmlFor={id}
      className={`inline-flex items-center gap-2.5 cursor-pointer select-none ${
        disabled ? 'opacity-50 pointer-events-none' : ''
      }`}
    >
      {labelSide === 'left' && (
        <span className="text-[12.5px] font-medium text-[var(--label)]">{label}</span>
      )}
      {control}
      {labelSide === 'right' && (
        <span className="text-[12.5px] font-medium text-[var(--label)]">{label}</span>
      )}
    </label>
  );
};
