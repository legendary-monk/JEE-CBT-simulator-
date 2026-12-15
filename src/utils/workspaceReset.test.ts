/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  JUST_RESET_NOTICE_KEY,
  RESET_SKIP_DEMO_ATTEMPT_KEY,
  StorageLike,
  consumeJustResetNotice,
  executeFullWorkspaceReset,
  shouldSkipDemoAttemptSeeding,
} from './workspaceReset';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike & {
  dump: () => Record<string, string>;
} {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
    dump() {
      return Object.fromEntries(store.entries());
    },
  };
}

test('executeFullWorkspaceReset clears DB, caches, storages, preserves built-in reseed ability, and relaunches', async () => {
  const callOrder: string[] = [];
  const local = createMemoryStorage({
    seeded_jee_atlas_v3: 'true',
    seeded_full_past_papers_v5: 'true',
    jee_cbt_scheduled_mock: '2026-12-20T09:00',
    jee_cbt_glass_tempo: 'default',
    jee_active_attempt_id: 'attempt-123',
  });
  const session = createMemoryStorage({
    draft_tab: 'analytics',
  });

  await executeFullWorkspaceReset({
    clearDatabase: async () => {
      callOrder.push('db');
    },
    clearCaches: async () => {
      callOrder.push('caches');
    },
    localStorage: local,
    sessionStorage: session,
    relaunch: () => {
      callOrder.push('relaunch');
    },
  });

  assert.deepEqual(callOrder, ['db', 'caches', 'relaunch']);
  // seeded_full_past_papers_v5 is cleared so built-in papers reload cleanly on boot,
  // while RESET_SKIP_DEMO_ATTEMPT_KEY suppresses resurrecting fake demo attempt history
  assert.equal(local.getItem('seeded_full_past_papers_v5'), null);
  assert.deepEqual(local.dump(), { [RESET_SKIP_DEMO_ATTEMPT_KEY]: 'true' });
  assert.deepEqual(session.dump(), { [JUST_RESET_NOTICE_KEY]: 'true' });
  assert.equal(shouldSkipDemoAttemptSeeding(local), true);
});

test('executeFullWorkspaceReset still succeeds if optional cache clearing throws', async () => {
  const local = createMemoryStorage({ foo: 'bar' });
  const session = createMemoryStorage({ baz: 'qux' });
  let relaunched = false;

  await executeFullWorkspaceReset({
    clearDatabase: async () => {},
    clearCaches: async () => {
      throw new Error('Cache API unavailable');
    },
    localStorage: local,
    sessionStorage: session,
    relaunch: () => {
      relaunched = true;
    },
  });

  assert.equal(relaunched, true);
  assert.equal(local.getItem('foo'), null);
  assert.equal(local.getItem(RESET_SKIP_DEMO_ATTEMPT_KEY), 'true');
});

test('consumeJustResetNotice returns true once and clears the notice flag', () => {
  const session = createMemoryStorage({ [JUST_RESET_NOTICE_KEY]: 'true' });
  assert.equal(consumeJustResetNotice(session), true);
  assert.equal(consumeJustResetNotice(session), false);
  assert.equal(session.getItem(JUST_RESET_NOTICE_KEY), null);
});

test('shouldSkipDemoAttemptSeeding is false on a fresh non-reset storage', () => {
  const local = createMemoryStorage();
  assert.equal(shouldSkipDemoAttemptSeeding(local), false);
});
