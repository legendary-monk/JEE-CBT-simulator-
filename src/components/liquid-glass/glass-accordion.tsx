import React, { createContext, useContext, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';

interface AccordionCtx {
  active: string | null;
  setActive: (v: string | null) => void;
  items: string[];
  register: (v: string) => void;
}

const AccordionContext = createContext<AccordionCtx | null>(null);
const ItemContext = createContext<string>('');

export const GlassAccordion: React.FC<{
  variant?: 'pills' | 'list';
  className?: string;
  children: React.ReactNode;
}> = ({ className = '', children }) => {
  const [active, setActive] = useState<string | null>('easy-sweep');
  const [items, setItems] = useState<string[]>([]);

  const register = (v: string) => {
    setItems((prev) => (prev.includes(v) ? prev : [...prev, v]));
  };

  return (
    <AccordionContext.Provider value={{ active, setActive, items, register }}>
      <div className={className}>{children}</div>
    </AccordionContext.Provider>
  );
};

export const GlassAccordionList: React.FC<{
  className?: string;
  children: React.ReactNode;
}> = ({ className = '', children }) => (
  <div className={`space-y-2 ${className}`}>{children}</div>
);

export const GlassAccordionItem: React.FC<{
  value: string;
  children: React.ReactNode;
}> = ({ value, children }) => {
  const ctx = useContext(AccordionContext)!;
  React.useEffect(() => {
    ctx.register(value);
  }, [value]);

  const isOpen = ctx.active === value;
  return (
    <ItemContext.Provider value={value}>
      <div
        className={`rounded-xl border transition-[border-color,background-color] duration-150 ${
          isOpen
            ? 'bg-[var(--bg-cell)] border-[var(--accent-border)]'
            : 'bg-[var(--bg-inset)] border-[var(--separator)]'
        }`}
      >
        {children}
      </div>
    </ItemContext.Provider>
  );
};

export const GlassAccordionTrigger: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ctx = useContext(AccordionContext)!;
  const value = useContext(ItemContext);
  const isOpen = ctx.active === value;

  return (
    <button
      type="button"
      aria-expanded={isOpen}
      onClick={() => ctx.setActive(isOpen ? null : value)}
      className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left text-[13.5px] font-semibold text-[var(--label)] cursor-pointer select-none"
    >
      <span>{children}</span>
      <ChevronDown
        className={`w-4 h-4 text-[var(--label-2)] shrink-0 transition-transform duration-150 ${
          isOpen ? 'rotate-180 text-[var(--accent-text)]' : ''
        }`}
      />
    </button>
  );
};

export const GlassAccordionContent: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ctx = useContext(AccordionContext)!;
  const value = useContext(ItemContext);
  if (ctx.active !== value) return null;
  return <div className="px-4 pb-3.5 pt-0.5 view-smooth-enter">{children}</div>;
};

export const GlassAccordionPrevious: React.FC = () => {
  const ctx = useContext(AccordionContext)!;
  return (
    <button
      type="button"
      aria-label="Previous diagnostic item"
      onClick={() => {
        if (ctx.items.length === 0) return;
        const idx = ctx.active ? ctx.items.indexOf(ctx.active) : 0;
        const nextIdx = (idx - 1 + ctx.items.length) % ctx.items.length;
        ctx.setActive(ctx.items[nextIdx]);
      }}
      className="opt-glass-btn h-8 w-8 rounded-full bg-[var(--glass-btn-surface)] text-[var(--label)] inline-flex items-center justify-center cursor-pointer"
    >
      <ChevronLeft className="w-4 h-4" />
    </button>
  );
};

export const GlassAccordionNext: React.FC = () => {
  const ctx = useContext(AccordionContext)!;
  return (
    <button
      type="button"
      aria-label="Next diagnostic item"
      onClick={() => {
        if (ctx.items.length === 0) return;
        const idx = ctx.active ? ctx.items.indexOf(ctx.active) : -1;
        const nextIdx = (idx + 1) % ctx.items.length;
        ctx.setActive(ctx.items[nextIdx]);
      }}
      className="opt-glass-btn h-8 w-8 rounded-full bg-[var(--glass-btn-surface)] text-[var(--label)] inline-flex items-center justify-center cursor-pointer"
    >
      <ChevronRight className="w-4 h-4" />
    </button>
  );
};

export const GlassAccordionClose: React.FC = () => {
  const ctx = useContext(AccordionContext)!;
  return (
    <button
      type="button"
      aria-label="Collapse diagnostic item"
      onClick={() => ctx.setActive(null)}
      className="opt-glass-btn h-8 w-8 rounded-full bg-[var(--glass-btn-surface)] text-[var(--label)] inline-flex items-center justify-center cursor-pointer"
    >
      <X className="w-4 h-4" />
    </button>
  );
};
