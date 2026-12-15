/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const RESET_SKIP_DEMO_ATTEMPT_KEY = 'jee_cbt_reset_clean';
export const JUST_RESET_NOTICE_KEY = 'jee_cbt_just_reset';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
}

export interface FullResetDependencies {
  clearDatabase: () => Promise<void>;
  localStorage: StorageLike;
  sessionStorage: StorageLike;
  clearCaches?: () => Promise<void>;
  relaunch: () => void;
}

/**
 * Returns true if the user explicitly performed a full reset and the synthetic sample
 * demo attempt should NOT be re-seeded on boot (while built-in past papers ARE restored).
 */
export function shouldSkipDemoAttemptSeeding(storage: Pick<StorageLike, 'getItem'>): boolean {
  return storage.getItem(RESET_SKIP_DEMO_ATTEMPT_KEY) === 'true';
}

/**
 * Consumes the one-time post-reset notice flag set right before relaunch.
 */
export function consumeJustResetNotice(
  storage: Pick<StorageLike, 'getItem' | 'removeItem'>
): boolean {
  if (storage.getItem(JUST_RESET_NOTICE_KEY) === 'true') {
    storage.removeItem(JUST_RESET_NOTICE_KEY);
    return true;
  }
  return false;
}

/**
 * Wipes all IndexedDB stores, localStorage, sessionStorage, and optional Cache Storage,
 * preserves only the clean-reset sentinel so fake demo history does not resurrect while
 * built-in papers reload cleanly on boot, and relaunches the application.
 */
export async function executeFullWorkspaceReset(
  deps: FullResetDependencies
): Promise<void> {
  await deps.clearDatabase();

  if (deps.clearCaches) {
    try {
      await deps.clearCaches();
    } catch {
      // Ignore optional cache storage failures in restricted contexts
    }
  }

  deps.localStorage.clear();
  deps.sessionStorage.clear();

  // Keep user attempt history genuinely empty on relaunch; built-in papers still seed cleanly
  deps.localStorage.setItem(RESET_SKIP_DEMO_ATTEMPT_KEY, 'true');
  deps.sessionStorage.setItem(JUST_RESET_NOTICE_KEY, 'true');

  deps.relaunch();
}
