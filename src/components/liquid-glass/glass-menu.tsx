import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';

interface MenuCtx {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  triggerRef: React.RefObject<HTMLElement | null>;
}

const MenuContext = createContext<MenuCtx | null>(null);
const RadioGroupContext = createContext<{ value?: string; onValueChange?: (v: string) => void }>({});

export const GlassMenu: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLElement>(null);
  return (
    <MenuContext.Provider value={{ open, setOpen, triggerRef }}>
      {children}
    </MenuContext.Provider>
  );
};

export const GlassMenuTrigger: React.FC<{
  asChild?: boolean;
  children: React.ReactElement<any>;
}> = ({ asChild, children }) => {
  const ctx = useContext(MenuContext)!;
  if (asChild && React.isValidElement(children)) {
    const child = children as React.ReactElement<any>;
    return React.cloneElement(child, {
      ref: (node: HTMLElement | null) => {
        (ctx.triggerRef as React.MutableRefObject<HTMLElement | null>).current = node;
      },
      'aria-expanded': ctx.open,
      'aria-haspopup': 'menu',
      onClick: (e: React.MouseEvent) => {
        child.props.onClick?.(e);
        ctx.setOpen((o) => !o);
      },
    });
  }
  return (
    <button
      ref={ctx.triggerRef as React.RefObject<HTMLButtonElement>}
      type="button"
      aria-expanded={ctx.open}
      aria-haspopup="menu"
      onClick={() => ctx.setOpen((o) => !o)}
    >
      {children}
    </button>
  );
};

export const GlassMenuContent: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { align?: 'start' | 'end' }
> = ({ children, className = '', align = 'end', ...rest }) => {
  const ctx = useContext(MenuContext)!;
  const contentRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useEffect(() => {
    if (!ctx.open) return;
    const update = () => {
      const rect = ctx.triggerRef.current?.getBoundingClientRect();
      const box = contentRef.current?.getBoundingClientRect();
      if (!rect) return;
      const w = box?.width || 228;
      const left =
        align === 'end'
          ? Math.max(12, rect.right - w)
          : Math.min(rect.left, window.innerWidth - w - 12);
      setPos({ top: rect.bottom + 8, left });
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
  }, [ctx.open, align, ctx.triggerRef]);

  if (!ctx.open) return null;

  return createPortal(
    <div
      ref={contentRef}
      role="menu"
      style={{ top: pos.top, left: pos.left }}
      className={`opt-glass-popover fixed z-[95] min-w-[224px] rounded-2xl p-1.5 text-[var(--label)] view-smooth-enter ${className}`}
      {...rest}
    >
      {children}
    </div>,
    document.body
  );
};

export const GlassMenuGroup: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div role="group">{children}</div>
);

export const GlassMenuLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="px-2.5 py-1.5 text-[11px] font-semibold text-[var(--label-3)] tracking-wide">
    {children}
  </div>
);

export const GlassMenuSeparator: React.FC = () => (
  <div role="separator" className="my-1 h-px bg-[var(--separator)]" />
);

export const GlassMenuItem: React.FC<{
  children: React.ReactNode;
  onSelect?: () => void;
  destructive?: boolean;
}> = ({ children, onSelect, destructive = false }) => {
  const ctx = useContext(MenuContext)!;
  return (
    <button
      type="button"
      role="menuitem"
      onClick={() => {
        onSelect?.();
        ctx.setOpen(false);
      }}
      className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-[13px] font-medium cursor-pointer transition-colors [&_svg]:w-4 [&_svg]:h-4 [&_svg]:shrink-0 ${
        destructive
          ? 'text-[var(--red)] hover:bg-[var(--red-tint)]'
          : 'text-[var(--label)] hover:bg-[var(--fill-2)]'
      }`}
    >
      {children}
    </button>
  );
};

export const GlassMenuRadioGroup: React.FC<{
  value?: string;
  onValueChange?: (value: string) => void;
  children: React.ReactNode;
}> = ({ value, onValueChange, children }) => (
  <RadioGroupContext.Provider value={{ value, onValueChange }}>
    <div role="radiogroup">{children}</div>
  </RadioGroupContext.Provider>
);

export const GlassMenuRadioItem: React.FC<{
  value: string;
  children: React.ReactNode;
}> = ({ value, children }) => {
  const radio = useContext(RadioGroupContext);
  const checked = radio.value === value;
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={checked}
      onClick={() => radio.onValueChange?.(value)}
      className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-[13px] font-medium text-[var(--label)] hover:bg-[var(--fill-2)] cursor-pointer transition-colors"
    >
      <span>{children}</span>
      {checked ? <Check className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" /> : null}
    </button>
  );
};

export const GlassMenuCheckboxItem: React.FC<{
  value?: string;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  children: React.ReactNode;
}> = ({ checked = false, onCheckedChange, children }) => (
  <button
    type="button"
    role="menuitemcheckbox"
    aria-checked={checked}
    onClick={() => onCheckedChange?.(!checked)}
    className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[13px] font-medium text-[var(--label)] hover:bg-[var(--fill-2)] cursor-pointer transition-colors [&_svg]:w-4 [&_svg]:h-4"
  >
    <span className="inline-flex items-center gap-2">{children}</span>
    {checked ? <Check className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" /> : null}
  </button>
);
