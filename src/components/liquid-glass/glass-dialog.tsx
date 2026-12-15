import React, { createContext, useContext, useEffect } from 'react';
import { createPortal } from 'react-dom';

interface DialogContextValue {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  alert?: boolean;
}

const DialogContext = createContext<DialogContextValue>({ open: false });

export const GlassDialog: React.FC<{
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  alert?: boolean;
  children: React.ReactNode;
}> = ({ open, onOpenChange, alert = false, children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !alert) onOpenChange?.(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange, alert]);

  return (
    <DialogContext.Provider value={{ open, onOpenChange, alert }}>
      {children}
    </DialogContext.Provider>
  );
};

export const GlassDialogContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...rest
}) => {
  const { open, onOpenChange, alert } = useContext(DialogContext);
  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/42 view-smooth-enter"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !alert) onOpenChange?.(false);
      }}
    >
      <div
        role={alert ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        className={`opt-glass-dialog relative flex flex-col w-full max-w-md rounded-[22px] p-6 text-[var(--label)] ${className}`}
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
