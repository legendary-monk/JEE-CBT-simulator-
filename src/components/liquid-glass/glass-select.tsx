import React, { useState, useRef, useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';

export interface GlassSelectOption {
  value: string;
  label: string;
}

export interface GlassSelectProps {
  label?: React.ReactNode;
  options: GlassSelectOption[];
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export const GlassSelect: React.FC<GlassSelectProps> = ({
  label,
  options,
  value,
  onValueChange,
  placeholder = 'Select…',
  className = '',
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; width: number }>({ top: 0, left: 0, width: 180 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const id = useId();

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const updatePos = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const maxH = 260;
      const spaceBelow = window.innerHeight - rect.bottom;
      const top = spaceBelow < 160 && rect.top > maxH ? Math.max(8, rect.top - Math.min(maxH, options.length * 36 + 12) - 6) : rect.bottom + 6;
      const width = Math.max(rect.width, 168);
      const left = Math.min(rect.left, window.innerWidth - width - 12);
      setPos({ top, left: Math.max(8, left), width });
    };
    updatePos();
    const onPointerDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || listRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', updatePos, true);
    window.addEventListener('resize', updatePos);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', updatePos, true);
      window.removeEventListener('resize', updatePos);
    };
  }, [open, options.length]);

  return (
    <div className={`inline-flex flex-col gap-1 ${className}`}>
      {label ? (
        <label htmlFor={id} className="block">
          {label}
        </label>
      ) : null}
      <button
        id={id}
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className="opt-glass-input h-9 px-3 rounded-xl inline-flex items-center justify-between gap-2 text-[13px] font-medium text-[var(--label)] w-full cursor-pointer select-none disabled:opacity-45"
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[var(--label-2)] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      {open &&
        createPortal(
          <div
            ref={listRef}
            role="listbox"
            style={{ top: pos.top, left: pos.left, minWidth: pos.width }}
            className="opt-glass-popover fixed z-[90] max-h-[260px] overflow-y-auto p-1 rounded-2xl view-smooth-enter"
          >
            {options.map((opt) => {
              const active = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onValueChange?.(opt.value);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-[13px] text-left cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--accent-tint)] text-[var(--accent-text)] font-semibold'
                      : 'text-[var(--label)] hover:bg-[var(--fill-2)]'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {active ? <Check className="w-3.5 h-3.5 shrink-0" /> : null}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
};
