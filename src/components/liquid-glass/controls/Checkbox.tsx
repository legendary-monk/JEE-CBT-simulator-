import React, { useId } from 'react';
import { Check } from 'lucide-react';

export interface CheckboxProps {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  description?: string;
  theme?: 'light' | 'dark';
  color?: string;
  shape?: 'rounded' | 'circle';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  name?: string;
}

const BOX_SIZE = {
  sm: 'w-4 h-4 [&_svg]:w-3 [&_svg]:h-3',
  md: 'w-[18px] h-[18px] [&_svg]:w-3.5 [&_svg]:h-3.5',
  lg: 'w-5 h-5 [&_svg]:w-3.5 [&_svg]:h-3.5',
};

export const Checkbox: React.FC<CheckboxProps> = ({
  checked = false,
  onChange,
  label,
  color = 'var(--accent-fill)',
  shape = 'rounded',
  size = 'md',
  disabled = false,
  name,
}) => {
  const id = useId();

  return (
    <label
      htmlFor={id}
      className={`inline-flex items-center gap-2 cursor-pointer select-none ${
        disabled ? 'opacity-50 pointer-events-none' : ''
      }`}
    >
      <button
        id={id}
        type="button"
        role="checkbox"
        aria-checked={checked}
        aria-label={label || 'Checkbox'}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        style={checked ? { backgroundColor: color, borderColor: color } : undefined}
        className={`inline-flex items-center justify-center shrink-0 border transition-[background-color,border-color,transform] duration-150 active:scale-95 ${
          BOX_SIZE[size]
        } ${shape === 'circle' ? 'rounded-full' : 'rounded-[5px]'} ${
          checked
            ? 'text-white shadow-xs'
            : 'bg-[var(--bg-inset)] border-[var(--separator-strong)] text-transparent'
        }`}
      >
        {name ? <input type="hidden" name={name} value={checked ? 'on' : ''} /> : null}
        <Check strokeWidth={3} />
      </button>
      {label ? <span className="text-[12.5px] font-medium text-[var(--label)]">{label}</span> : null}
    </label>
  );
};
