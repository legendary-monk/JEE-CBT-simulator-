import React from 'react';

export interface GlassTabOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface GlassTabsProps<T extends string = string> {
  value: T;
  onValueChange: (value: T) => void;
  options: GlassTabOption<T>[];
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  highlightClassName?: string;
  'aria-label'?: string;
}

const TAB_SIZE = {
  sm: 'h-7 px-2.5 text-[12px] gap-1.5 [&_svg]:w-3.5 [&_svg]:h-3.5',
  md: 'h-8 px-3 text-[12.5px] gap-1.5 [&_svg]:w-3.5 [&_svg]:h-3.5',
  lg: 'h-9 px-3.5 text-[13px] gap-2 [&_svg]:w-4 [&_svg]:h-4',
};

export function GlassTabs<T extends string = string>({
  value,
  onValueChange,
  options,
  size = 'md',
  className = '',
  highlightClassName = '',
  'aria-label': ariaLabel,
}: GlassTabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`opt-glass-tabs inline-flex items-center p-[3px] rounded-full gap-0.5 ${className}`}
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={opt.disabled}
            onClick={() => {
              if (!opt.disabled && opt.value !== value) onValueChange(opt.value);
            }}
            className={`opt-glass-tab inline-flex items-center justify-center rounded-full whitespace-nowrap shrink-0 cursor-pointer select-none font-medium transition-[background-color,color,box-shadow,transform] duration-150 ${
              TAB_SIZE[size]
            } ${
              isActive
                ? `opt-glass-tab-active text-[var(--label)] font-semibold ${highlightClassName}`
                : 'text-[var(--label-2)] hover:text-[var(--label)]'
            }`}
          >
            {opt.icon ? <span className="inline-flex shrink-0 opacity-85">{opt.icon}</span> : null}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
