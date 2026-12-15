import React from 'react';

export type GlassButtonGroupSize = 'sm' | 'md' | 'lg';
export type GlassButtonGroupOrientation = 'horizontal' | 'vertical';

export interface GlassButtonGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: GlassButtonGroupSize;
  material?: 'tinted' | 'clear';
  orientation?: GlassButtonGroupOrientation;
}

export interface GlassButtonGroupItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  reveal?: string;
}

const GROUP_SIZE: Record<GlassButtonGroupSize, string> = {
  sm: 'h-8 text-[12px] [&_svg]:w-3.5 [&_svg]:h-3.5',
  md: 'h-9 text-[12.5px] [&_svg]:w-4 [&_svg]:h-4',
  lg: 'h-10 text-[13px] [&_svg]:w-4 [&_svg]:h-4',
};

export const GlassButtonGroup = React.forwardRef<HTMLDivElement, GlassButtonGroupProps>(
  function GlassButtonGroup(
    { size = 'md', material: _material, orientation = 'horizontal', className = '', children, ...rest },
    ref
  ) {
    return (
      <div
        ref={ref}
        role="group"
        className={`opt-glass-group inline-flex items-center rounded-full p-[2px] ${
          orientation === 'vertical' ? 'flex-col' : 'flex-row'
        } ${GROUP_SIZE[size]} ${className}`}
        {...rest}
      >
        {children}
      </div>
    );
  }
);

export const GlassButtonGroupItem = React.forwardRef<HTMLButtonElement, GlassButtonGroupItemProps>(
  function GlassButtonGroupItem(
    { reveal, className = '', children, type = 'button', title, ...rest },
    ref
  ) {
    return (
      <button
        ref={ref}
        type={type}
        title={title ?? reveal}
        className={`opt-glass-group-item group/item inline-flex items-center justify-center gap-1.5 h-full px-2.5 rounded-full font-semibold whitespace-nowrap shrink-0 cursor-pointer select-none disabled:opacity-45 disabled:pointer-events-none ${className}`}
        {...rest}
      >
        {children}
        {reveal ? (
          <span className="hidden xl:inline text-[12px] font-medium opacity-85 group-hover/item:opacity-100">
            {reveal}
          </span>
        ) : null}
      </button>
    );
  }
);

export const GlassButtonGroupSeparator: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    aria-hidden="true"
    className={`w-px h-4 mx-0.5 bg-[var(--separator)] shrink-0 ${className}`}
  />
);
