import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronRight, Check, Loader2 } from 'lucide-react';
import {
  SLIDE_TRACK_PADDING,
  computeGrabOffsetX,
  computeMaxThumbTravel,
  computeSlideProgress,
  shouldConfirmOnDrag,
  shouldConfirmOnRelease,
} from '../../utils/slideConfirmMath';

export type GlassSlideState = 'idle' | 'pending' | 'success';
export type GlassSlideSize = 'sm' | 'md' | 'lg';

const KEYBOARD_SLIDE_STEP = 0.25;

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
  const [trackWidth, setTrackWidth] = useState(0);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [state, setState] = useState<GlassSlideState>('idle');

  const progressRef = useRef(0);
  const trackWidthRef = useRef(0);
  const draggingRef = useRef(false);
  const stateRef = useRef<GlassSlideState>('idle');
  const activePointerIdRef = useRef<number | null>(null);
  const grabOffsetXRef = useRef(0);
  const onConfirmRef = useRef(onConfirm);
  onConfirmRef.current = onConfirm;

  const syncTrackWidth = useCallback((nextWidth: number) => {
    if (nextWidth > 0 && nextWidth !== trackWidthRef.current) {
      trackWidthRef.current = nextWidth;
      setTrackWidth(nextWidth);
    }
  }, []);

  const heightCls = size === 'sm' ? 'h-9' : size === 'lg' ? 'h-12' : 'h-11';
  const thumbSize = size === 'sm' ? 32 : size === 'lg' ? 44 : 40;

  // Measure track width immediately and on resize so thumb travel is accurate from frame 1
  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => {
      syncTrackWidth(el.getBoundingClientRect().width);
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [syncTrackWidth]);

  const updateProgress = useCallback((next: number) => {
    progressRef.current = next;
    setProgress(next);
  }, []);

  const triggerConfirm = useCallback(async () => {
    if (stateRef.current !== 'idle') return;
    stateRef.current = 'pending';
    draggingRef.current = false;
    activePointerIdRef.current = null;
    setDragging(false);
    setState('pending');
    updateProgress(1);

    try {
      await onConfirmRef.current?.();
      stateRef.current = 'success';
      setState('success');
    } catch {
      stateRef.current = 'idle';
      setState('idle');
      updateProgress(0);
    }
  }, [updateProgress]);

  const computeProgressFromClientX = useCallback(
    (clientX: number): number => {
      const el = trackRef.current;
      if (!el) return progressRef.current;
      const rect = el.getBoundingClientRect();
      syncTrackWidth(rect.width);
      return computeSlideProgress({
        clientX,
        trackLeft: rect.left,
        trackWidth: rect.width,
        thumbSize,
        grabOffsetX: grabOffsetXRef.current,
      });
    },
    [thumbSize, syncTrackWidth]
  );

  // Attach global window listeners while dragging so touch/mouse drags never stall or drop
  useEffect(() => {
    if (!dragging) return;

    const handleWindowMove = (e: PointerEvent) => {
      if (!draggingRef.current || stateRef.current !== 'idle') return;
      if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) return;
      const next = computeProgressFromClientX(e.clientX);
      updateProgress(next);
      if (shouldConfirmOnDrag(next)) {
        void triggerConfirm();
      }
    };

    const handleWindowEnd = (e: PointerEvent) => {
      if (!draggingRef.current || stateRef.current !== 'idle') return;
      if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) return;
      const finalProgress =
        e.type === 'pointerup'
          ? Math.max(progressRef.current, computeProgressFromClientX(e.clientX))
          : progressRef.current;

      draggingRef.current = false;
      activePointerIdRef.current = null;
      setDragging(false);

      if (shouldConfirmOnRelease(finalProgress)) {
        void triggerConfirm();
      } else {
        updateProgress(0);
      }
    };

    const cancelDrag = () => {
      if (!draggingRef.current || stateRef.current !== 'idle') return;
      draggingRef.current = false;
      activePointerIdRef.current = null;
      setDragging(false);
      updateProgress(0);
    };

    const handleLostPointerCapture = (e: PointerEvent) => {
      if (!draggingRef.current || stateRef.current !== 'idle') return;
      if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) return;
      cancelDrag();
    };

    // Prevent browser scroll/swipe-back interception on touchscreens during active slide
    const preventTouchScroll = (e: TouchEvent) => {
      if (draggingRef.current && e.cancelable) {
        e.preventDefault();
      }
    };

    window.addEventListener('pointermove', handleWindowMove);
    window.addEventListener('pointerup', handleWindowEnd);
    window.addEventListener('pointercancel', handleWindowEnd);
    window.addEventListener('blur', cancelDrag);
    window.addEventListener('lostpointercapture', handleLostPointerCapture);
    window.addEventListener('touchmove', preventTouchScroll, { passive: false });

    return () => {
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowEnd);
      window.removeEventListener('pointercancel', handleWindowEnd);
      window.removeEventListener('blur', cancelDrag);
      window.removeEventListener('lostpointercapture', handleLostPointerCapture);
      window.removeEventListener('touchmove', preventTouchScroll);
    };
  }, [dragging, computeProgressFromClientX, triggerConfirm, updateProgress]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stateRef.current !== 'idle') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    syncTrackWidth(rect.width);

    const maxTravel = computeMaxThumbTravel(rect.width, thumbSize);
    const currentThumbOffset = progressRef.current * maxTravel;
    grabOffsetXRef.current = computeGrabOffsetX(
      e.clientX,
      rect.left,
      currentThumbOffset,
      thumbSize
    );

    activePointerIdRef.current = e.pointerId;
    draggingRef.current = true;
    setDragging(true);

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Fallback window listeners remain active if pointer capture is unavailable
    }

    const initialNext = computeSlideProgress({
      clientX: e.clientX,
      trackLeft: rect.left,
      trackWidth: rect.width,
      thumbSize,
      grabOffsetX: grabOffsetXRef.current,
    });
    updateProgress(initialNext);
  };

  const maxOffset = computeMaxThumbTravel(trackWidth, thumbSize);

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
        if (stateRef.current !== 'idle') return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          void triggerConfirm();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          const next = Math.min(1, progressRef.current + KEYBOARD_SLIDE_STEP);
          updateProgress(next);
          if (shouldConfirmOnRelease(next)) {
            void triggerConfirm();
          }
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          const next = Math.max(0, progressRef.current - KEYBOARD_SLIDE_STEP);
          updateProgress(next);
        }
      }}
      onPointerDown={handlePointerDown}
      style={{ touchAction: 'none' }}
      className={`relative w-full ${heightCls} rounded-full overflow-hidden select-none touch-none cursor-grab active:cursor-grabbing flex items-center justify-center bg-[var(--bg-inset)]`}
    >
      <div
        className={`absolute inset-y-0 left-0 rounded-full pointer-events-none transition-[width] ${
          dragging ? 'duration-0' : 'duration-200'
        } ${fillClassName}`}
        style={{ width: `${Math.max(progress * 100, progress > 0 ? 14 : 0)}%` }}
      />
      <span
        className={`relative z-10 pointer-events-none text-[12.5px] font-semibold tracking-tight transition-colors ${
          progress > 0.45 ? 'text-white' : 'text-[var(--label-2)]'
        }`}
      >
        {state === 'pending' ? pendingLabel : state === 'success' ? successLabel : children}
      </span>
      <div
        data-testid="slide-confirm-thumb"
        style={{
          width: thumbSize,
          height: thumbSize,
          left: SLIDE_TRACK_PADDING / 2,
          top: '50%',
          transform: `translate3d(${Math.round(progress * maxOffset)}px, -50%, 0)`,
          touchAction: 'none',
        }}
        className={`absolute z-20 rounded-full bg-white text-slate-900 shadow-sm flex items-center justify-center touch-none ${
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
