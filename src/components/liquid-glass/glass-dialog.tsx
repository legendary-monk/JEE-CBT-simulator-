import React, { createContext, useContext, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

const openDialogStack: symbol[] = [];
let savedBodyOverflow: string | null = null;
let bodyOverflowLocked = false;

function pushDialog(id: symbol) {
  if (!openDialogStack.includes(id)) {
    if (openDialogStack.length === 0 && typeof document !== 'undefined') {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      bodyOverflowLocked = true;
    }
    openDialogStack.push(id);
  }
}

function popDialog(id: symbol) {
  const idx = openDialogStack.indexOf(id);
  if (idx !== -1) {
    openDialogStack.splice(idx, 1);
  }
  if (openDialogStack.length === 0 && bodyOverflowLocked && typeof document !== 'undefined') {
    document.body.style.overflow = savedBodyOverflow ?? '';
    savedBodyOverflow = null;
    bodyOverflowLocked = false;
  }
}

function isTopDialog(id: symbol): boolean {
  return openDialogStack.length > 0 && openDialogStack[openDialogStack.length - 1] === id;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

interface DialogContextValue {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  alert?: boolean;
  contentRef: React.RefObject<HTMLDivElement | null>;
}

const DialogContext = createContext<DialogContextValue>({
  open: false,
  contentRef: { current: null },
});

export const GlassDialog: React.FC<{
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  alert?: boolean;
  children: React.ReactNode;
}> = ({ open, onOpenChange, alert = false, children }) => {
  const dialogIdRef = useRef<symbol | null>(null);
  if (!dialogIdRef.current) {
    dialogIdRef.current = Symbol('glass-dialog');
  }
  const contentRef = useRef<HTMLDivElement | null>(null);
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;
  const alertRef = useRef(alert);
  alertRef.current = alert;

  useEffect(() => {
    if (!open) return;
    const dialogId = dialogIdRef.current!;
    const previouslyFocused = document.activeElement as HTMLElement | null;

    pushDialog(dialogId);

    const rafId = window.requestAnimationFrame(() => {
      const container = contentRef.current;
      if (!container || !isTopDialog(dialogId)) return;
      if (container.contains(document.activeElement)) return;
      const focusables = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter((el) => el.offsetParent !== null);
      (focusables[0] || container).focus();
    });

    const onKey = (e: KeyboardEvent) => {
      if (!isTopDialog(dialogId)) return;
      if (e.key === 'Escape' && !alertRef.current) {
        onOpenChangeRef.current?.(false);
        return;
      }
      if (e.key === 'Tab') {
        const container = contentRef.current;
        if (!container) return;
        const focusables = Array.from(
          container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null || el === document.activeElement);
        if (focusables.length === 0) {
          e.preventDefault();
          container.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey) {
          if (!active || !container.contains(active) || active === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (!active || !container.contains(active) || active === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKey);
      const wasTop = isTopDialog(dialogId);
      popDialog(dialogId);
      if (
        wasTop &&
        previouslyFocused &&
        previouslyFocused.isConnected &&
        typeof previouslyFocused.focus === 'function'
      ) {
        previouslyFocused.focus();
      }
    };
  }, [open]);

  return (
    <DialogContext.Provider value={{ open, onOpenChange, alert, contentRef }}>
      {children}
    </DialogContext.Provider>
  );
};

export const GlassDialogContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  tabIndex = -1,
  ...rest
}) => {
  const { open, onOpenChange, alert, contentRef } = useContext(DialogContext);
  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/42 view-smooth-enter"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !alert) onOpenChange?.(false);
      }}
    >
      <div
        ref={contentRef}
        role={alert ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        tabIndex={tabIndex}
        className={`opt-glass-dialog relative flex flex-col w-full max-w-md rounded-[22px] p-6 text-[var(--label)] outline-none ${className}`}
        {...rest}
      >
        {children}
      </div>
    </div>,
    document.body
  );
};

export const GlassDialogIcon: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...rest
}) => (
  <div
    className={`w-11 h-11 rounded-full bg-[var(--fill-2)] border border-[var(--glass-hairline)] flex items-center justify-center mb-3 [&_svg]:w-5 [&_svg]:h-5 ${className}`}
    {...rest}
  >
    {children}
  </div>
);

export const GlassDialogTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({
  children,
  className = '',
  ...rest
}) => (
  <h2
    className={`text-[17px] font-bold tracking-[-0.02em] text-[var(--label)] leading-snug ${className}`}
    {...rest}
  >
    {children}
  </h2>
);

export const GlassDialogDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({
  children,
  className = '',
  ...rest
}) => (
  <p className={`text-[13px] text-[var(--label-2)] leading-relaxed mt-1 ${className}`} {...rest}>
    {children}
  </p>
);

export const GlassDialogFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...rest
}) => (
  <div className={`flex items-center justify-end gap-2 mt-5 pt-3 border-t border-[var(--separator)] ${className}`} {...rest}>
    {children}
  </div>
);

export const GlassDialogClose: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'quiet' | 'solid' | 'destructive';
  }
> = ({ variant = 'quiet', className = '', onClick, children, ...rest }) => {
  const { onOpenChange } = useContext(DialogContext);
  const variantCls =
    variant === 'destructive'
      ? 'bg-[var(--red-fill)] text-white hover:brightness-110'
      : variant === 'solid'
        ? 'bg-[var(--accent-fill)] text-white hover:brightness-110'
        : 'bg-[var(--glass-btn-surface)] text-[var(--label)] hover:bg-[var(--bg-cell-hover)]';

  return (
    <button
      type="button"
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) onOpenChange?.(false);
      }}
      className={`opt-glass-btn h-9 px-4 rounded-full text-[13px] font-semibold cursor-pointer whitespace-nowrap ${variantCls} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};
