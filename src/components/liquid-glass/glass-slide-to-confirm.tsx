import React, { useRef, useState } from 'react';
import { ChevronRight, Check, Loader2 } from 'lucide-react';

export type GlassSlideState = 'idle' | 'pending' | 'success';
export type GlassSlideSize = 'sm' | 'md' | 'lg';

export interface GlassSlideToConfirmProps {
  size?: GlassSlideSize;
  fillClassName?: string;
  pendingLabel?: string;
  successLabel?: string;
  onConfirm?: () => void | Promise<void>;
  children?: React.ReactNode;
}

export const GlassSlideToConfirm: React.FC<GlassSlideToConfirmProps> = ({
  size = 'md',
  fillClassName = 'bg-emerald-600 text-white',
  pendingLabel = 'Confirming…',
  successLabel = 'Confirmed',
  onConfirm,
  children = 'Slide to confirm',
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [state, setState] = useState<GlassSlideState>('idle');

  const heightCls = size === 'sm' ? 'h-9' : size === 'lg' ? 'h-12' : 'h-11';
  const thumbSize = size === 'sm' ? 32 : size === 'lg' ? 44 : 40;

  const triggerConfirm = async () => {
    setState('pending');
    setProgress(1);
    try {
      await onConfirm?.();
      setState('success');
    } catch {
      setState('idle');
      setProgress(0);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (state !== 'idle') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || state !== 'idle' || !trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const maxTravel = Math.max(1, rect.width - thumbSize - 4);
    const rel = e.clientX - rect.left - thumbSize / 2 - 2;
    const next = Math.max(0, Math.min(1, rel / maxTravel));
    setProgress(next);
  };

  const handlePointerUp = () => {
    if (!dragging || state !== 'idle') return;
    setDragging(false);
    if (progress >= 0.78) {
      void triggerConfirm();
    } else {
      setProgress(0);
    }
  };

  const maxOffset = trackRef.current ? Math.max(0, trackRef.current.clientWidth - thumbSize - 4) : 0;

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label={typeof children === 'string' ? children : 'Slide to confirm'}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && state === 'idle') {
          e.preventDefault();
          void triggerConfirm();
        }
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative w-full ${heightCls} rounded-full overflow-hidden select-none cursor-grab active:cursor-grabbing flex items-center justify-center bg-[var(--bg-inset)]`}
    >
      <div
        className={`absolute inset-y-0 left-0 rounded-full transition-[width] ${
          dragging ? 'duration-0' : 'duration-200'
        } ${fillClassName}`}
        style={{ width: `${Math.max(progress * 100, progress > 0 ? 14 : 0)}%` }}
      />
      <span
        className={`relative z-10 text-[12.5px] font-semibold tracking-tight transition-opacity ${
          progress > 0.45 ? 'text-white' : 'text-[var(--label-2)]'
        }`}
      >
        {state === 'pending' ? pendingLabel : state === 'success' ? successLabel : children}
      </span>
      <div
        style={{
          width: thumbSize,
          height: thumbSize,
          transform: `translate3d(${Math.round(progress * maxOffset)}px, 0, 0)`,
        }}
        className={`absolute left-0.5 top-0.5 z-20 rounded-full bg-white text-slate-900 shadow-sm flex items-center justify-center ${
          dragging ? '' : 'transition-transform duration-200'
        }`}
      >
        {state === 'pending' ? (
          <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
        ) : state === 'success' ? (
          <Check className="w-4 h-4 text-emerald-600" />
        ) : (
          <ChevronRight className="w-4 h-4" />
        )}
      </div>
    </div>
  );
};
