import test from 'node:test';
import assert from 'node:assert/strict';
import { filterCommands, type CommandItem } from './commandPalette';

const SAMPLE_ITEMS: CommandItem[] = [
  { id: 'nav-analytics', group: 'Navigation', title: 'Test Analysis', subtitle: 'Overview & telemetry', keywords: ['dashboard'] },
  { id: 'nav-arena', group: 'Navigation', title: 'Test Arena', subtitle: 'Papers & LaTeX compiler', keywords: ['upload'] },
  { id: 'paper-bitsat', group: 'Past Papers', title: 'BITSAT 2024 — Session 1', subtitle: '142 Qs · 180 min', keywords: ['bitsat', 'bonus'] },
  { id: 'paper-jee', group: 'Past Papers', title: 'JEE Main 2024 — Jan 27 Shift 1', subtitle: '75 Qs · 180 min', keywords: ['jee-main', 'physics'] },
];

test('filterCommands returns all items when query is empty', () => {
  const res = filterCommands(SAMPLE_ITEMS, '   ');
  assert.equal(res.length, SAMPLE_ITEMS.length);
});

test('filterCommands ranks prefix title matches ahead of keyword/subtitle matches', () => {
  const res = filterCommands(SAMPLE_ITEMS, 'bitsat');
  assert.equal(res.length, 1);
  assert.equal(res[0].id, 'paper-bitsat');

  const multi = filterCommands(SAMPLE_ITEMS, 'test');
  assert.equal(multi.length, 2);
  assert.equal(multi[0].id, 'nav-analytics');
});

test('filterCommands supports multi-term queries across title and keywords', () => {
  const res = filterCommands(SAMPLE_ITEMS, 'jee physics');
  assert.equal(res.length, 1);
  assert.equal(res[0].id, 'paper-jee');
});
