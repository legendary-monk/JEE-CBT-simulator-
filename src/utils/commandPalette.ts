/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface CommandItem {
  id: string;
  group: 'Navigation' | 'Analytics' | 'Past Papers' | 'Actions';
  title: string;
  subtitle?: string;
  keywords?: string[];
  shortcut?: string;
}

/**
 * Deterministic sub-millisecond fuzzy scorer for the Cmd+K Command Palette.
 * Ranks exact prefix matches first, then word-boundary matches, then substring matches.
 */
export function filterCommands<T extends CommandItem>(items: readonly T[], rawQuery: string): T[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return [...items];

  const terms = query.split(/\s+/).filter(Boolean);
  const scored: { item: T; score: number }[] = [];

  for (const item of items) {
    const title = item.title.toLowerCase();
    const subtitle = (item.subtitle || '').toLowerCase();
    const haystack = `${title} ${subtitle} ${item.group.toLowerCase()} ${(item.keywords || []).join(' ').toLowerCase()}`;

    let matchedAll = true;
    let score = 0;

    for (const term of terms) {
      const idx = haystack.indexOf(term);
      if (idx === -1) {
        matchedAll = false;
        break;
      }
      if (title.startsWith(term)) score += 100;
      else if (title.includes(` ${term}`)) score += 70;
      else if (title.includes(term)) score += 50;
      else if (subtitle.includes(term)) score += 25;
      else score += 10;
    }

    if (matchedAll) {
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title));
  return scored.map((s) => s.item);
}
