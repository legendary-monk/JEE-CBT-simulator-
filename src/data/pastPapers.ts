/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Test } from '../types';
import { JEE_MAIN_2024_TEST } from './papers/jeeMain2024';
import { JEE_MAIN_2023_TEST } from './papers/jeeMain2023';
import { BITSAT_2024_TEST } from './papers/bitsat2024';
import { BITSAT_2023_TEST } from './papers/bitsat2023';
import { KCET_2024_TEST } from './papers/kcet2024Math';
import { KCET_2023_TEST } from './papers/kcet2023Math';
import { JEE_ADV_2024_TEST } from './papers/jeeAdv2024';
import { JEE_ADV_2023_TEST } from './papers/jeeAdv2023';
import { UGEE_2024_TEST } from './papers/ugee2024';
import { UGEE_2025_TEST } from './papers/ugee2025';
import { serializeTestToTex } from './papers/paperBuilder';

export { serializeTestToTex };

/**
 * Ten full-length official-pattern real past papers — two per exam (1,076 total questions):
 * - JEE Main (2 × 75 Qs = 150 Qs): 2024 27 Jan S1, 2023 6 Apr S1
 * - BITSAT (2 × 142 Qs = 284 Qs, 130 + 12 Bonus each): 2024 Session 1, 2023 Session 1
 * - KCET (2 × 180 Qs = 360 Qs, 60 Phy + 60 Chem + 60 Math each): 2024 Official, 2023 Official
 * - JEE Advanced (2 × 51 Qs = 102 Qs, Paper 1 pattern): 2024 Paper 1, 2023 Paper 1
 * - IIITH UGEE (2 × 90 Qs = 180 Qs, 40 SUPR + 50 REAP each): 2025 Full Paper, 2024 Full Paper
 */
export const FULL_PAST_PAPERS: Test[] = [
  JEE_MAIN_2024_TEST,
  JEE_MAIN_2023_TEST,
  BITSAT_2024_TEST,
  BITSAT_2023_TEST,
  KCET_2024_TEST,
  KCET_2023_TEST,
  JEE_ADV_2024_TEST,
  JEE_ADV_2023_TEST,
  UGEE_2025_TEST,
  UGEE_2024_TEST,
];

/**
 * Returns fresh Test clones for instantaneous IndexedDB seeding (<15ms, zero main-thread KaTeX blocking).
 */
export function buildRealPastPaperTests(): Test[] {
  return FULL_PAST_PAPERS.map((paper) => ({
    ...paper,
    questions: paper.questions.map((q) => ({
      ...q,
      options: q.options.map((o) => ({ ...o })),
    })),
  }));
}
