import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

interface ToastItem {
  id: number;
  type: 'success' | 'error';
  message: string;
}

type Listener = (items: ToastItem[]) => void;

let seq = 1;
let items: ToastItem[] = [];
const listeners = new Set<Listener>();

function emit() {
  const snap = [...items];
  listeners.forEach((fn) => fn(snap));
}

function push(type: 'success' | 'error', message: string) {
  const id = seq++;
  items = [...items.slice(-2), { id, type, message }];
  emit();
  window.setTimeout(() => {
    items = items.filter((t) => t.id !== id);
    emit();
  }, 3400);
}

export const toast = {
  success: (message: string) => push('success', message),
  error: (message: string) => push('error', message),
};

export const GlassToaster: React.FC<{ title?: string; offset?: number }> = ({
  title = 'JEE CBT Atlas',
  offset = 88,
}) => {
  const [list, setList] = useState<ToastItem[]>([]);

  useEffect(() => {
    listeners.add(setList);
    return () => {
      listeners.delete(setList);
    };
  }, []);

  if (list.length === 0) return null;

  return (
    <div
      style={{ top: offset }}
      aria-live="polite"
      className="fixed right-4 z-[110] flex flex-col gap-2 w-[min(360px,calc(100vw-2rem))] pointer-events-none"
    >
      {list.map((t) => (
        <div
          key={t.id}
          className="opt-glass-popover pointer-events-auto rounded-2xl px-3.5 py-2.5 flex items-start gap-2.5 view-smooth-enter"
        >
          {t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[var(--green)] shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-[var(--red)] shrink-0 mt-0.5" />
          )}
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-semibold text-[var(--label-3)]">{title}</div>
            <div className="text-[12.5px] font-medium text-[var(--label)] leading-snug">{t.message}</div>
          </div>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => {
              items = items.filter((item) => item.id !== t.id);
              emit();
            }}
            className="text-[var(--label-3)] hover:text-[var(--label)] cursor-pointer p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
