import React from 'react';
import type { GlassTempo } from './index';

export type GlassButtonSize = 'sm' | 'md' | 'lg';

export interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: GlassButtonSize;
  material?: 'tinted' | 'clear';
  tempo?: GlassTempo;
  icon?: React.ReactNode;
  iconPosition?: 'start' | 'end';
}

const SIZE_CLASSES: Record<GlassButtonSize, string> = {
  sm: 'h-8 px-3 text-[12.5px] gap-1.5 [&_svg]:w-3.5 [&_svg]:h-3.5',
  md: 'h-9 px-3.5 text-[13px] gap-2 [&_svg]:w-4 [&_svg]:h-4',
  lg: 'h-10 px-4 text-[13.5px] gap-2 [&_svg]:w-4 [&_svg]:h-4',
};

const ICON_ONLY_CLASSES: Record<GlassButtonSize, string> = {
  sm: 'h-8 w-8 px-0 [&_svg]:w-3.5 [&_svg]:h-3.5',
  md: 'h-9 w-9 px-0 [&_svg]:w-4 [&_svg]:h-4',
  lg: 'h-10 w-10 px-0 [&_svg]:w-4 [&_svg]:h-4',
};

export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(function GlassButton(
  {
    size = 'md',
    material: _material,
    tempo: _tempo,
    icon,
    iconPosition = 'end',
    children,
    className = '',
    type = 'button',
    disabled,
    ...rest
  },
  ref
) {
  const isIconOnly = Boolean(icon) && (children === undefined || children === null || children === '');
  const sizeCls = isIconOnly ? ICON_ONLY_CLASSES[size] : SIZE_CLASSES[size];

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      className={`opt-glass-btn inline-flex items-center justify-center rounded-full font-semibold whitespace-nowrap shrink-0 select-none cursor-pointer disabled:opacity-45 disabled:pointer-events-none ${sizeCls} ${className}`}
      {...rest}
    >
      {icon && iconPosition === 'start' ? <span className="inline-flex shrink-0">{icon}</span> : null}
      {children}
      {icon && iconPosition === 'end' ? <span className="inline-flex shrink-0">{icon}</span> : null}
    </button>
  );
});
