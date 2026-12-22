/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';

export type SystemAppearance = 'light' | 'dark';

function getSystemAppearance(): SystemAppearance {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'dark';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Synchronizes the document appearance strictly with the OS `prefers-color-scheme`
 * media query, following Apple HIG Dark Mode best practices (no manual dark toggle).
 * Updates `document.documentElement.classList` so both Apple semantic CSS variables
 * and Liquid Glass components switch seamlessly together.
 */
export function useSystemAppearance(): SystemAppearance {
  const [appearance, setAppearance] = useState<SystemAppearance>(getSystemAppearance);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');

    let rafId: number | null = null;

    const apply = (isDark: boolean, isLiveChange = false) => {
      const root = document.documentElement;
      if (isLiveChange) {
        root.classList.add('appearance-switching');
      }
      root.classList.toggle('dark', isDark);
      if (isLiveChange) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
        }
        void root.offsetHeight;
        rafId = window.requestAnimationFrame(() => {
          rafId = null;
          root.classList.remove('appearance-switching');
        });
      }
      setAppearance(isDark ? 'dark' : 'light');
    };

    apply(mq.matches, false);

    const onChange = (e: MediaQueryListEvent) => apply(e.matches, true);
    mq.addEventListener('change', onChange);
    return () => {
      mq.removeEventListener('change', onChange);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      document.documentElement.classList.remove('appearance-switching');
    };
  }, []);

  return appearance;
}
