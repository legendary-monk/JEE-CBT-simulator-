import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';

interface PopoverCtx {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

const PopoverContext = createContext<PopoverCtx | null>(null);

export const GlassPopover: React.FC<{
  children: React.ReactNode;
  from?: 'top' | 'bottom';
}> = ({ children }) => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  return (
    <PopoverContext.Provider value={{ open, setOpen, triggerRef }}>
      {children}
    </PopoverContext.Provider>
  );
};

export const GlassPopoverTrigger: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({
  children,
  className = '',
  onClick,
  ...rest
}) => {
  const ctx = useContext(PopoverContext)!;
  return (
    <button
      ref={ctx.triggerRef}
      type="button"
      aria-expanded={ctx.open}
      onClick={(e) => {
        onClick?.(e);
        ctx.setOpen((o) => !o);
      }}
      className={`opt-glass-btn h-9 px-3.5 rounded-full inline-flex items-center justify-center gap-1.5 text-[13px] font-semibold bg-[var(--glass-btn-surface)] text-[var(--label)] cursor-pointer whitespace-nowrap [&_svg]:w-4 [&_svg]:h-4 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};

export const GlassPopoverContent: React.FC<
  React.HTMLAttributes<HTMLDivElement> & {
    over?: 'edge' | 'center';
    side?: 'top' | 'bottom';
    align?: 'start' | 'center' | 'end';
  }
> = ({ children, className = '', align = 'end', side = 'bottom', ...rest }) => {
  const ctx = useContext(PopoverContext)!;
  const contentRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useEffect(() => {
    if (!ctx.open) return;
    const update = () => {
      const rect = ctx.triggerRef.current?.getBoundingClientRect();
      const box = contentRef.current?.getBoundingClientRect();
      if (!rect) return;
      const w = box?.width || 300;
      const h = box?.height || 220;
      let left = rect.left;
      if (align === 'end') left = rect.right - w;
      else if (align === 'center') left = rect.left + rect.width / 2 - w / 2;
      left = Math.max(12, Math.min(left, window.innerWidth - w - 12));
      let top = side === 'top' ? rect.top - h - 8 : rect.bottom + 8;
      if (top + h > window.innerHeight - 12) top = Math.max(12, rect.top - h - 8);
      setPos({ top, left });
    };
    update();
    const raf = requestAnimationFrame(update);
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (ctx.triggerRef.current?.contains(t) || contentRef.current?.contains(t)) return;
      ctx.setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') ctx.setOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [ctx.open, align, side, ctx.triggerRef]);

  if (!ctx.open) return null;

  return createPortal(
    <div
      ref={contentRef}
      role="dialog"
      style={{ top: pos.top, left: pos.left }}
      className={`opt-glass-popover fixed z-[95] rounded-2xl p-4 space-y-2.5 text-[var(--label)] view-smooth-enter ${className}`}
      {...rest}
    >
      {children}
    </div>,
    document.body
  );
};

export const GlassPopoverTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({
  children,
  className = '',
  ...rest
}) => (
  <h4 className={`text-[14px] font-bold text-[var(--label)] leading-snug ${className}`} {...rest}>
    {children}
  </h4>
);

export const GlassPopoverDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({
  children,
  className = '',
  ...rest
}) => (
  <p className={`text-[12.5px] text-[var(--label-2)] leading-relaxed ${className}`} {...rest}>
    {children}
  </p>
);

export const GlassPopoverClose: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'quiet' | 'solid' }
> = ({ variant = 'quiet', className = '', onClick, children, ...rest }) => {
  const ctx = useContext(PopoverContext)!;
  const variantCls =
    variant === 'solid'
      ? 'bg-[var(--accent-fill)] text-white hover:brightness-110'
      : 'bg-[var(--glass-btn-surface)] text-[var(--label)] hover:bg-[var(--bg-cell-hover)]';

  return (
    <button
      type="button"
      onClick={(e) => {
        onClick?.(e);
        ctx.setOpen(false);
      }}
      className={`opt-glass-btn h-8 px-3.5 rounded-full text-[12.5px] font-semibold cursor-pointer ${variantCls} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};
