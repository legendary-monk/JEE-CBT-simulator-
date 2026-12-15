import React from 'react';
import { X } from 'lucide-react';

export interface GlassInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange'> {
  size?: 'sm' | 'md' | 'lg';
  material?: 'tinted' | 'clear';
  clearable?: boolean;
  start?: React.ReactNode;
  end?: React.ReactNode;
  value?: string;
  onValueChange?: (value: string) => void;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
}

const INPUT_SIZE = {
  sm: 'h-8 text-[12.5px] px-2.5',
  md: 'h-9 text-[13px] px-3',
  lg: 'h-10 text-[14px] px-3.5',
};

export const GlassInput = React.forwardRef<HTMLInputElement, GlassInputProps>(function GlassInput(
  {
    size = 'md',
    material: _material,
    clearable = false,
    start,
    end,
    value,
    onValueChange,
    onChange,
    className = '',
    ...rest
  },
  ref
) {
  const hasValue = typeof value === 'string' && value.length > 0;

  return (
    <div
      className={`opt-glass-input relative inline-flex items-center gap-2 rounded-xl w-full transition-[border-color,box-shadow,background-color] duration-150 ${INPUT_SIZE[size]} ${className}`}
    >
      {start ? <span className="inline-flex shrink-0 [&_svg]:w-4 [&_svg]:h-4">{start}</span> : null}
      <input
        ref={ref}
        value={value}
        onChange={(e) => {
          onChange?.(e);
          onValueChange?.(e.target.value);
        }}
        className="flex-1 min-w-0 bg-transparent text-[var(--label)] placeholder:text-[var(--placeholder)] outline-none"
        {...rest}
      />
      {clearable && hasValue ? (
        <button
          type="button"
          aria-label="Clear input"
          onClick={() => onValueChange?.('')}
          className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[var(--label-3)] hover:text-[var(--label)] hover:bg-[var(--fill-2)] transition-colors cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      ) : null}
      {end ? <span className="inline-flex shrink-0">{end}</span> : null}
    </div>
  );
});

export const GlassInputError: React.FC<{ children?: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  if (!children) return null;
  return <p className={`text-[12px] text-[var(--red)] font-medium mt-1 ${className}`}>{children}</p>;
};
