/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ExamConfig, ExamPreset, MarkingScheme } from '../types';

/**
 * Quantitative Ground Truth directly extracted from:
 * "MathonGo JEE 2027 Master Data Atlas — Anup Gupta" (13,770 Qs · 162 Shifts · 2026 Jan & Apr Sessions)
 */

export interface PercentileCurveRow {
  percentile: number;
  janMeanMarks: number;
  janMinMarks: number; // toughest shift
  janMaxMarks: number; // easiest shift
  shifts: Record<string, number>;
  air2026: number;
  airRangeLabel: string;
  admissionBenchmark: string;
}

export const JEE_2026_CANDIDATE_POOL = {
  uniqueRegistered: 1600000,
  uniqueAppeared: 1538000,
  janAppeared: 1300000,
  aprAppeared: 1034000,
  jan99Mean: 161.7,
  jan99Range: [155, 171] as [number, number],
  apr99Mean: 183.0,
  apr99Range: [165, 195] as [number, number],
  combined99Mean: 172.5,
  difficultyJan2026: 2.0,
  difficultyApr2026: 2.05,
};

export const JEE_2026_CATEGORY_CUTOFFS = [
  { category: 'General (UR-ALL)', cutoff2026: 93.4124, cutoff2025: 93.1023, safeTarget: 94.0, pool: '~97,000' },
  { category: 'Gen-EWS', cutoff2026: 82.4165, cutoff2025: 80.383, safeTarget: 83.0, pool: '~25,000' },
  { category: 'OBC-NCL', cutoff2026: 80.9233, cutoff2025: 79.4314, safeTarget: 81.5, pool: '~67,500' },
  { category: 'SC', cutoff2026: 63.9173, cutoff2025: 61.1527, safeTarget: 65.0, pool: '~37,500' },
  { category: 'ST', cutoff2026: 52.02, cutoff2025: 47.9, safeTarget: 54.0, pool: '~18,750' },
];

export const JEE_2026_JAN_SHIFTS = [
  '21S1', '21S2', '22S1', '22S2', '23S1', '23S2', '24S1', '24S2', '28S1', '28S2',
] as const;

/**
 * Complete JEE Main 2026 January Session Marks vs Percentile Matrix (Page 9 & Page 10 of Data Atlas)
 * Ordered descending by percentile.
 */
export const JEE_2026_JAN_PERCENTILE_TABLE: PercentileCurveRow[] = [
  {
    percentile: 99.99,
    janMeanMarks: 285,
    janMinMarks: 280,
    janMaxMarks: 295,
    shifts: { '21S1': 285, '21S2': 290, '22S1': 282, '22S2': 280, '23S1': 282, '23S2': 286, '24S1': 280, '24S2': 288, '28S1': 286, '28S2': 285 },
    air2026: 90,
    airRangeLabel: 'AIR 26–90',
    admissionBenchmark: 'Top 100 AIR — NIT Trichy / Surathkal / Warangal CSE',
  },
  {
    percentile: 99.9,
    janMeanMarks: 226.1,
    janMinMarks: 219,
    janMaxMarks: 234,
    shifts: { '21S1': 227, '21S2': 234, '22S1': 224, '22S2': 223, '23S1': 221, '23S2': 228, '24S1': 219, '24S2': 231, '28S1': 228, '28S2': 226 },
    air2026: 1640,
    airRangeLabel: 'AIR 1,269–1,640',
    admissionBenchmark: 'NIT Trichy / Surathkal / Warangal CSE (99.85+%ile)',
  },
  {
    percentile: 99.8,
    janMeanMarks: 208.8,
    janMinMarks: 203,
    janMaxMarks: 220,
    shifts: { '21S1': 210, '21S2': 220, '22S1': 207, '22S2': 203, '23S1': 204, '23S2': 209, '24S1': 204, '24S2': 213, '28S1': 209, '28S2': 209 },
    air2026: 3080,
    airRangeLabel: 'AIR 2,043–3,100',
    admissionBenchmark: 'Top 3 NIT ECE / IIIT Hyderabad / Allahabad CSE',
  },
  {
    percentile: 99.7,
    janMeanMarks: 197.8,
    janMinMarks: 191,
    janMaxMarks: 209,
    shifts: { '21S1': 201, '21S2': 209, '22S1': 196, '22S2': 191, '23S1': 194, '23S2': 199, '24S1': 194, '24S2': 200, '28S1': 198, '28S2': 196 },
    air2026: 4549,
    airRangeLabel: 'AIR 3,319–4,549',
    admissionBenchmark: 'Top 5 NIT CSE Border (MNNIT / MNIT / Rourkela)',
  },
  {
    percentile: 99.6,
    janMeanMarks: 189.2,
    janMinMarks: 182,
    janMaxMarks: 200,
    shifts: { '21S1': 192, '21S2': 200, '22S1': 187, '22S2': 182, '23S1': 186, '23S2': 191, '24S1': 187, '24S2': 190, '28S1': 188, '28S2': 189 },
    air2026: 6269,
    airRangeLabel: 'AIR 4,647–6,269',
    admissionBenchmark: 'MNNIT Allahabad / MNIT Jaipur / NIT Rourkela CSE',
  },
  {
    percentile: 99.5,
    janMeanMarks: 182.7,
    janMinMarks: 176,
    janMaxMarks: 193,
    shifts: { '21S1': 188, '21S2': 193, '22S1': 180, '22S2': 176, '23S1': 180, '23S2': 184, '24S1': 180, '24S2': 183, '28S1': 181, '28S2': 182 },
    air2026: 7750,
    airRangeLabel: 'AIR 6,488–7,800',
    admissionBenchmark: 'Top 5,000–7,500 Rank Zone · NIT Calicut / MNIT CSE',
  },
  {
    percentile: 99.4,
    janMeanMarks: 177.1,
    janMinMarks: 170,
    janMaxMarks: 187,
    shifts: { '21S1': 181, '21S2': 187, '22S1': 174, '22S2': 170, '23S1': 174, '23S2': 179, '24S1': 175, '24S2': 177, '28S1': 177, '28S2': 177 },
    air2026: 9300,
    airRangeLabel: 'AIR 8,000–9,300',
    admissionBenchmark: 'Under-10k AIR Threshold · Top NIT ECE/IT',
  },
  {
    percentile: 99.3,
    janMeanMarks: 172.6,
    janMinMarks: 166,
    janMaxMarks: 182,
    shifts: { '21S1': 177, '21S2': 182, '22S1': 169, '22S2': 166, '23S1': 169, '23S2': 175, '24S1': 171, '24S2': 172, '28S1': 172, '28S2': 173 },
    air2026: 10800,
    airRangeLabel: 'AIR 9,500–10,800',
    admissionBenchmark: 'VNIT Nagpur / SVNIT / NIT Calicut CSE-ECE',
  },
  {
    percentile: 99.2,
    janMeanMarks: 168.8,
    janMinMarks: 162,
    janMaxMarks: 178,
    shifts: { '21S1': 174, '21S2': 178, '22S1': 165, '22S2': 162, '23S1': 165, '23S2': 171, '24S1': 168, '24S2': 168, '28S1': 168, '28S2': 169 },
    air2026: 12400,
    airRangeLabel: 'AIR 11,000–12,400',
    admissionBenchmark: 'VNIT Nagpur / NIT Kurukshetra / SVNIT Core',
  },
  {
    percentile: 99.1,
    janMeanMarks: 165.1,
    janMinMarks: 158,
    janMaxMarks: 174,
    shifts: { '21S1': 171, '21S2': 174, '22S1': 161, '22S2': 158, '23S1': 161, '23S2': 167, '24S1': 165, '24S2': 164, '28S1': 165, '28S2': 165 },
    air2026: 14000,
    airRangeLabel: 'AIR 12,500–14,393',
    admissionBenchmark: 'Top 10 NIT ECE/EE & Tier-1 IIIT CSE',
  },
  {
    percentile: 99.0,
    janMeanMarks: 161.7,
    janMinMarks: 155,
    janMaxMarks: 171,
    shifts: { '21S1': 167, '21S2': 171, '22S1': 158, '22S2': 155, '23S1': 158, '23S2': 163, '24S1': 162, '24S2': 160, '28S1': 161, '28S2': 162 },
    air2026: 15498,
    airRangeLabel: 'AIR 15,498–16,000',
    admissionBenchmark: 'VNIT Nagpur / SVNIT / NIT Calicut / Kurukshetra',
  },
  {
    percentile: 98.5,
    janMeanMarks: 148.8,
    janMinMarks: 143,
    janMaxMarks: 157,
    shifts: { '21S1': 154, '21S2': 157, '22S1': 144, '22S2': 143, '23S1': 145, '23S2': 150, '24S1': 150, '24S2': 146, '28S1': 149, '28S2': 150 },
    air2026: 23115,
    airRangeLabel: 'AIR ~23,115',
    admissionBenchmark: 'Top 10 NIT ECE/EE & Tier-1 IIIT CSE',
  },
  {
    percentile: 98.0,
    janMeanMarks: 138.6,
    janMinMarks: 131,
    janMaxMarks: 147,
    shifts: { '21S1': 144, '21S2': 147, '22S1': 134, '22S2': 131, '23S1': 135, '23S2': 139, '24S1': 141, '24S2': 137, '28S1': 138, '28S2': 140 },
    air2026: 30687,
    airRangeLabel: 'AIR ~30,687',
    admissionBenchmark: 'NIT Raipur / Jalandhar / Hamirpur / Bhopal',
  },
  {
    percentile: 97.5,
    janMeanMarks: 131.4,
    janMinMarks: 126,
    janMaxMarks: 139,
    shifts: { '21S1': 137, '21S2': 139, '22S1': 126, '22S2': 126, '23S1': 127, '23S2': 132, '24S1': 134, '24S2': 128, '28S1': 132, '28S2': 133 },
    air2026: 38243,
    airRangeLabel: 'AIR ~38,243',
    admissionBenchmark: 'General CSE at Newer NITs / IIITs',
  },
  {
    percentile: 97.0,
    janMeanMarks: 124.9,
    janMinMarks: 120,
    janMaxMarks: 132,
    shifts: { '21S1': 130, '21S2': 132, '22S1': 120, '22S2': 120, '23S1': 121, '23S2': 126, '24S1': 127, '24S2': 121, '28S1': 126, '28S2': 126 },
    air2026: 45769,
    airRangeLabel: 'AIR ~45,769',
    admissionBenchmark: 'IIEST Shibpur / NIT Patna / Jamshedpur Core',
  },
  {
    percentile: 96.5,
    janMeanMarks: 119.9,
    janMinMarks: 115,
    janMaxMarks: 127,
    shifts: { '21S1': 124, '21S2': 127, '22S1': 115, '22S2': 115, '23S1': 116, '23S2': 120, '24S1': 123, '24S2': 115, '28S1': 121, '28S2': 123 },
    air2026: 53300,
    airRangeLabel: 'AIR ~53,300',
    admissionBenchmark: 'Mid-Tier NIT Core & Newer IIIT ECE',
  },
  {
    percentile: 96.0,
    janMeanMarks: 114.7,
    janMinMarks: 110,
    janMaxMarks: 122,
    shifts: { '21S1': 120, '21S2': 122, '22S1': 110, '22S2': 111, '23S1': 111, '23S2': 115, '24S1': 118, '24S2': 110, '28S1': 114, '28S2': 116 },
    air2026: 60829,
    airRangeLabel: 'AIR ~60,829',
    admissionBenchmark: 'NIT Durgapur / Silchar / Delhi / Goa Home-State & Core',
  },
  {
    percentile: 95.5,
    janMeanMarks: 110.4,
    janMinMarks: 104,
    janMaxMarks: 117,
    shifts: { '21S1': 115, '21S2': 117, '22S1': 106, '22S2': 107, '23S1': 107, '23S2': 111, '24S1': 113, '24S2': 104, '28S1': 112, '28S2': 112 },
    air2026: 68350,
    airRangeLabel: 'AIR ~68,350',
    admissionBenchmark: 'Newer NITs & GFTI Core Branches',
  },
  {
    percentile: 95.0,
    janMeanMarks: 106.4,
    janMinMarks: 101,
    janMaxMarks: 113,
    shifts: { '21S1': 110, '21S2': 113, '22S1': 101, '22S2': 104, '23S1': 103, '23S2': 106, '24S1': 109, '24S2': 101, '28S1': 109, '28S2': 108 },
    air2026: 75882,
    airRangeLabel: 'AIR ~75,882',
    admissionBenchmark: 'NIT Uttarakhand / Puducherry / Manipur / Mizoram',
  },
  {
    percentile: 94.0,
    janMeanMarks: 99.7,
    janMinMarks: 93,
    janMaxMarks: 106,
    shifts: { '21S1': 105, '21S2': 106, '22S1': 93, '22S2': 97, '23S1': 96, '23S2': 100, '24S1': 102, '24S2': 93, '28S1': 102, '28S2': 103 },
    air2026: 90922,
    airRangeLabel: 'AIR ~90,922',
    admissionBenchmark: 'NIT Srinagar / GFTIs · Clears General JEE Adv Cutoff (93.41%)',
  },
  {
    percentile: 93.0,
    janMeanMarks: 93.7,
    janMinMarks: 88,
    janMaxMarks: 100,
    shifts: { '21S1': 99, '21S2': 100, '22S1': 88, '22S2': 92, '23S1': 89, '23S2': 94, '24S1': 96, '24S2': 88, '28S1': 96, '28S2': 95 },
    air2026: 105947,
    airRangeLabel: 'AIR ~1,05,947',
    admissionBenchmark: 'Borderline General JEE Adv Cutoff (2026: 93.41%)',
  },
  {
    percentile: 92.0,
    janMeanMarks: 88.8,
    janMinMarks: 81,
    janMaxMarks: 94,
    shifts: { '21S1': 94, '21S2': 93, '22S1': 84, '22S2': 88, '23S1': 86, '23S2': 88, '24S1': 92, '24S2': 81, '28S1': 91, '28S2': 91 },
    air2026: 121040,
    airRangeLabel: 'AIR ~1,21,040',
    admissionBenchmark: 'State Govt Colleges / North-East NIT Lower Branches',
  },
  {
    percentile: 91.0,
    janMeanMarks: 84.1,
    janMinMarks: 77,
    janMaxMarks: 90,
    shifts: { '21S1': 90, '21S2': 89, '22S1': 79, '22S2': 84, '23S1': 81, '23S2': 83, '24S1': 86, '24S2': 77, '28S1': 86, '28S2': 86 },
    air2026: 136089,
    airRangeLabel: 'AIR ~1,36,089',
    admissionBenchmark: 'North-East NITs (Agartala / Arunachal / Sikkim)',
  },
  {
    percentile: 90.0,
    janMeanMarks: 80.0,
    janMinMarks: 73,
    janMaxMarks: 85,
    shifts: { '21S1': 85, '21S2': 84, '22S1': 74, '22S2': 81, '23S1': 77, '23S2': 79, '24S1': 80, '24S2': 73, '28S1': 82, '28S2': 85 },
    air2026: 151182,
    airRangeLabel: 'AIR ~1,51,182',
    admissionBenchmark: '90%ile Floor · Focus on 100% Formula Breadth + Easy Sweep',
  },
];

/**
 * JEE Main 2026 Session 2 (April: All 9 Shifts) Matrix (Page 10 of Data Atlas)
 */
export interface AprilShiftRow {
  shift: string;
  label: string;
  overall99: number;
  overall97: number;
  overall95: number;
  overall90: number;
  phys99: number;
  chem99: number;
  math99: number;
  note: string;
}

export const JEE_2026_APR_SHIFT_TABLE: AprilShiftRow[] = [
  { shift: '2S1', label: '2 Apr Shift 1', overall99: 181, overall97: 149, overall95: 128, overall90: 104, phys99: 76, chem99: 74, math99: 50, note: 'Mid-Range Tier: Balanced paper; Chem easier (74), Maths 50' },
  { shift: '2S2', label: '2 Apr Shift 2', overall99: 174, overall97: 135, overall95: 121, overall90: 100, phys99: 72, chem99: 66, math99: 55, note: 'Tough Tier 1: Tied w/ 6S1 for 2nd toughest overall; Chem tough (66)' },
  { shift: '4S1', label: '4 Apr Shift 1', overall99: 180, overall97: 153, overall95: 125, overall90: 92, phys99: 74, chem99: 76, math99: 42, note: 'Toughest Maths & Chem Tier 1: Maths 99%ile at 42 (10.5 Qs)' },
  { shift: '4S2', label: '4 Apr Shift 2', overall99: 189, overall97: 158, overall95: 135, overall90: 111, phys99: 85, chem99: 66, math99: 56, note: 'Easiest Physics Shift: Physics 99%ile hit 85, Chem tough (66)' },
  { shift: '5S1', label: '5 Apr Shift 1', overall99: 194, overall97: 162, overall95: 128, overall90: 104, phys99: 78, chem99: 77, math99: 59, note: 'High-Scoring Anomaly: Easiest Chem (77) & Easiest Maths (59)' },
  { shift: '5S2', label: '5 Apr Shift 2', overall99: 188, overall97: 156, overall95: 124, overall90: 101, phys99: 77, chem99: 69, math99: 54, note: 'Moderate-Easy Tier: Matched 4S2 closely across all 3 subjects' },
  { shift: '6S1', label: '6 Apr Shift 1', overall99: 173, overall97: 140, overall95: 116, overall90: 96, phys99: 70, chem99: 66, math99: 54, note: 'Tough Tier 1: 2nd lowest 99%ile cutoff (173) after 8S2' },
  { shift: '6S2', label: '6 Apr Shift 2', overall99: 195, overall97: 164, overall95: 132, overall90: 105, phys99: 82, chem99: 73, math99: 56, note: 'Highest Overall Cutoff: Easiest shift overall (195 for 99%ile)' },
  { shift: '8S2', label: '8 Apr Shift 2', overall99: 165, overall97: 132, overall95: 114, overall90: 90, phys99: 67, chem99: 68, math99: 49, note: 'Toughest Overall & Physics Shift: 99%ile at 165 (Phys 67, Math 49)' },
];

/**
 * Subject-Wise Marks vs Percentile (Jan 2026 Mean, out of 100) — Page 9 of Data Atlas
 */
export const JEE_2026_SUBJECT_CURVES: Record<'physics' | 'chemistry' | 'mathematics', { percentile: number; meanMarks: number; minMarks: number; maxMarks: number }[]> = {
  physics: [
    { percentile: 99.5, meanMarks: 78.0, minMarks: 70, maxMarks: 84 },
    { percentile: 99.0, meanMarks: 68.5, minMarks: 59, maxMarks: 74 },
    { percentile: 98.0, meanMarks: 62.1, minMarks: 52, maxMarks: 70 },
    { percentile: 97.0, meanMarks: 56.9, minMarks: 45, maxMarks: 63 },
    { percentile: 95.0, meanMarks: 49.3, minMarks: 38, maxMarks: 56 },
    { percentile: 90.0, meanMarks: 37.1, minMarks: 30, maxMarks: 43 },
    { percentile: 80.0, meanMarks: 25.0, minMarks: 20, maxMarks: 30 },
    { percentile: 50.0, meanMarks: 10.0, minMarks: 7, maxMarks: 13 },
  ],
  chemistry: [
    { percentile: 99.5, meanMarks: 72.0, minMarks: 65, maxMarks: 78 },
    { percentile: 99.0, meanMarks: 63.2, minMarks: 56, maxMarks: 69 },
    { percentile: 98.0, meanMarks: 56.3, minMarks: 50, maxMarks: 64 },
    { percentile: 97.0, meanMarks: 50.7, minMarks: 43, maxMarks: 59 },
    { percentile: 95.0, meanMarks: 43.4, minMarks: 37, maxMarks: 50 },
    { percentile: 90.0, meanMarks: 33.3, minMarks: 27, maxMarks: 41 },
    { percentile: 80.0, meanMarks: 22.0, minMarks: 17, maxMarks: 27 },
    { percentile: 50.0, meanMarks: 9.0, minMarks: 6, maxMarks: 12 },
  ],
  mathematics: [
    { percentile: 99.5, meanMarks: 54.0, minMarks: 45, maxMarks: 62 },
    { percentile: 99.0, meanMarks: 43.6, minMarks: 36, maxMarks: 50 },
    { percentile: 98.0, meanMarks: 35.1, minMarks: 31, maxMarks: 40 },
    { percentile: 97.0, meanMarks: 30.6, minMarks: 26, maxMarks: 36 },
    { percentile: 95.0, meanMarks: 25.1, minMarks: 22, maxMarks: 30 },
    { percentile: 90.0, meanMarks: 18.6, minMarks: 16, maxMarks: 22 },
    { percentile: 80.0, meanMarks: 11.0, minMarks: 8, maxMarks: 14 },
    { percentile: 50.0, meanMarks: 4.0, minMarks: 2, maxMarks: 6 },
  ],
};

/**
 * Quizrr CBT Telemetry: Topper (239/300, 99.87%ile) vs. Median Aspirant (113/300) — Page 8 Deck 9C
 */
export const QUIZRR_CBT_BENCHMARKS = {
  topper: {
    label: '99.87%ile Topper',
    score: 239,
    maxScore: 300,
    percentile: 99.87,
    accuracy: 90.5,
    timeBudgetPct: { correct: 67, wrong: 11, unattempted: 22 },
    timeBudgetMins: { correct: 121, wrong: 20, unattempted: 39 },
    stamina30MinCorrect: [12, 11, 10, 9, 11, 10], // 0-30, 30-60, 60-90, 90-120, 120-150, 150-180
    hour3Correct: 21,
    hour3Accuracy: 90,
    perfectAttempts: 33,
    easyKillRate: 87.5, // 21/24
    easyUnattemptedPct: 8.3, // 2/24
    painfulQuestions: 4,
  },
  median: {
    label: 'Median Aspirant',
    score: 113,
    maxScore: 300,
    percentile: 95.5,
    accuracy: 68.0,
    timeBudgetPct: { correct: 52, wrong: 22, unattempted: 26 },
    timeBudgetMins: { correct: 94, wrong: 40, unattempted: 46 },
    stamina30MinCorrect: [7, 8, 6, 5, 5, 2],
    hour3Correct: 7,
    hour3Accuracy: 50,
    perfectAttempts: 10,
    easyKillRate: 41.7, // 10/24
    easyUnattemptedPct: 41.7, // 10/24
    painfulQuestions: 8,
    errorBreakdown: {
      calculation_error: 38,
      concept_gap: 17,
      forgot_formula: 16,
      silly_mistake: 15,
      misread_question: 8,
      time_pressure: 6,
    },
  },
  hardRules: {
    maxUnattemptedTimePct: 25,
    idealTimeByDifficultySec: {
      easy: 75,
      medium: 135,
      hard: 210,
    },
    asymmetric99Target: {
      physics: 80,
      chemistry: 70,
      mathematics: 50,
      total: 200,
    },
  },
};

/**
 * Multi-Exam Presets (Exam-Agnostic Architecture)
 */
export interface ExamPresetDefinition {
  id: ExamPreset;
  label: string;
  shortLabel: string;
  tagline: string;
  config: ExamConfig;
  markingScheme: MarkingScheme;
  subjectsHint: string;
}

export const EXAM_PRESETS: Record<ExamPreset, ExamPresetDefinition> = {
  'jee-main': {
    id: 'jee-main',
    label: 'JEE Main 2027',
    shortLabel: 'JEE Main',
    tagline: '75 Qs · 300 Marks · +4 / −1 (Sec A MCQ + Sec B Mandatory Numerical)',
    subjectsHint: 'Physics, Chemistry, Mathematics',
    config: {
      examType: 'jee-main',
      examLabel: 'JEE Main 2027',
      durationMinutes: 180,
      hasBonusSection: false,
      bonusQuestionCount: 0,
      allowSkipSectionB: false,
      sectionalRulesNote: 'Section A (20 MCQs) + Section B (5 Mandatory Numericals, −1 negative marking).',
    },
    markingScheme: {
      preset: 'jee-main',
      mcqPositive: 4,
      mcqNegative: -1,
      numericalPositive: 4,
      numericalNegative: -1,
      numericalNoNegative: false,
      subjectivePositive: 4,
      subjectiveNegative: 0,
    },
  },
  bitsat: {
    id: 'bitsat',
    label: 'BITSAT 2027',
    shortLabel: 'BITSAT',
    tagline: '130 Qs (+12 Bonus) · 390 Marks · +3 / −1 · 180 min',
    subjectsHint: 'Physics, Chemistry, English & Logical Reasoning, Mathematics',
    config: {
      examType: 'bitsat',
      examLabel: 'BITSAT 2027',
      durationMinutes: 180,
      hasBonusSection: true,
      bonusQuestionCount: 12,
      sectionalRulesNote: 'Attempt all main questions (without skipping) to unlock the 12 Bonus Questions (+3 / −1).',
    },
    markingScheme: {
      preset: 'bitsat',
      mcqPositive: 3,
      mcqNegative: -1,
      numericalPositive: 3,
      numericalNegative: -1,
      numericalNoNegative: false,
      subjectivePositive: 3,
      subjectiveNegative: 0,
      bonusPositive: 3,
      bonusNegative: -1,
    },
  },
  kcet: {
    id: 'kcet',
    label: 'KCET 2027',
    shortLabel: 'KCET',
    tagline: '180 Qs · 180 Marks · +1 / 0 (No Negative Marking) · 240 min',
    subjectsHint: 'Physics, Chemistry, Mathematics',
    config: {
      examType: 'kcet',
      examLabel: 'KCET 2027',
      durationMinutes: 240,
      hasBonusSection: false,
      bonusQuestionCount: 0,
      sectionalRulesNote: 'Zero negative marking (+1 per correct MCQ). High speed & 100% attempt rate rewarded.',
    },
    markingScheme: {
      preset: 'kcet',
      mcqPositive: 1,
      mcqNegative: 0,
      numericalPositive: 1,
      numericalNegative: 0,
      numericalNoNegative: true,
      subjectivePositive: 1,
      subjectiveNegative: 0,
    },
  },
  'jee-advanced': {
    id: 'jee-advanced',
    label: 'JEE Advanced',
    shortLabel: 'JEE Adv',
    tagline: '54 Qs · 180 Marks · +3 / −1 MCQ, +3 / 0 NAT · 180 min',
    subjectsHint: 'Physics, Chemistry, Mathematics',
    config: {
      examType: 'jee-advanced',
      examLabel: 'JEE Advanced',
      durationMinutes: 180,
      hasBonusSection: false,
      bonusQuestionCount: 0,
      sectionalRulesNote: 'Paper 1/2 style: MCQ (+3/−1) and Numerical Value (+3/0, no negative).',
    },
    markingScheme: {
      preset: 'jee-advanced',
      mcqPositive: 3,
      mcqNegative: -1,
      numericalPositive: 3,
      numericalNegative: 0,
      numericalNoNegative: true,
      subjectivePositive: 4,
      subjectiveNegative: 0,
    },
  },
  ugee: {
    id: 'ugee',
    label: 'IIITH UGEE',
    shortLabel: 'UGEE',
    tagline: '90 Qs (40 SUPR + 50 REAP) · 140 Marks · 60m + 120m Locked Sections',
    subjectsHint: 'SUPR (Physics, Chemistry, Mathematics) & REAP (Linguistics, Logic, Science Comprehension, Data Interpretation)',
    config: {
      examType: 'ugee',
      examLabel: 'IIITH UGEE',
      durationMinutes: 180,
      hasBonusSection: false,
      bonusQuestionCount: 0,
      strictTcsIonMode: true,
      sectionTimings: [
        { id: 'SUPR', label: 'SUPR', durationMinutes: 60, strictLock: true, noEarlySubmit: true },
        { id: 'REAP', label: 'REAP', durationMinutes: 120, strictLock: true, noEarlySubmit: true },
      ],
      sectionalRulesNote:
        'TCS iON CBT Mode: SUPR (60m, +1/-0.25) auto-locks and transitions to REAP (120m, +2/-0.5 MCQ, +2/0 Numerical). No early submit or return to SUPR.',
    },
    markingScheme: {
      preset: 'ugee',
      mcqPositive: 1,
      mcqNegative: -0.25,
      numericalPositive: 2,
      numericalNegative: 0,
      numericalNoNegative: true,
      subjectivePositive: 2,
      subjectiveNegative: 0,
    },
  },
  custom: {
    id: 'custom',
    label: 'Custom Exam',
    shortLabel: 'Custom',
    tagline: 'Fully editable timer, marking rules, and negative penalties',
    subjectsHint: 'Any subjects',
    config: {
      examType: 'custom',
      examLabel: 'Custom Mock Test',
      durationMinutes: 180,
      hasBonusSection: false,
      bonusQuestionCount: 0,
      sectionalRulesNote: 'Custom user-defined test rules.',
    },
    markingScheme: {
      preset: 'custom',
      mcqPositive: 4,
      mcqNegative: -1,
      numericalPositive: 4,
      numericalNegative: -1,
      numericalNoNegative: false,
      subjectivePositive: 4,
      subjectiveNegative: 0,
    },
  },
};

export interface NonJeeBenchmarkResult {
  headlineValue: string;
  headlineLabel: string;
  subtext: string;
  secondaryRankLabel: string;
  secondaryRankValue: string;
  tierDescription: string;
}

/**
 * Honest exam-specific benchmark projections for non-JEE exams (never forces JEE percentiles).
 */
export function evaluateNonJeeBenchmark(
  examType: ExamPreset,
  score: number,
  maxScore: number,
  accuracy: number
): NonJeeBenchmarkResult {
  const rawPct = maxScore > 0 ? (score / maxScore) * 100 : 0;
  const pct = Math.max(0, Math.min(100, rawPct));

  if (examType === 'bitsat') {
    const normalized390 = maxScore > 0 ? Math.round((score / maxScore) * 390) : 0;
    let band = 'Below 200 Band';
    let campus = 'Target 240+ for Dual Degrees & Core Branches';
    if (normalized390 >= 325) {
      band = '325+ / 390';
      campus = 'BITS Pilani CSE / ECE Competitive Zone';
    } else if (normalized390 >= 290) {
      band = '290–324 / 390';
      campus = 'BITS Goa / Hyderabad CSE & Pilani EEE/ENI Zone';
    } else if (normalized390 >= 255) {
      band = '255–289 / 390';
      campus = 'BITS Pilani Core / Goa & Hyderabad ECE-EEE Zone';
    } else if (normalized390 >= 215) {
      band = '215–254 / 390';
      campus = 'BITS Dual Degree (M.Sc.) & Hyderabad Core Zone';
    }
    return {
      headlineValue: `${normalized390} / 390`,
      headlineLabel: 'Scaled BITSAT Score',
      subtext: `Projected from ${rawPct.toFixed(1)}% score efficiency using BITSAT (+3/−1) admission bands.`,
      secondaryRankLabel: 'CAMPUS BAND',
      secondaryRankValue: band,
      tierDescription: campus,
    };
  }

  if (examType === 'kcet') {
    const normalized180 = maxScore > 0 ? Math.round((score / maxScore) * 180) : 0;
    let rankBand = '45,000+';
    let college = 'Focus on 100% attempt rate (zero negative marking)';
    if (normalized180 >= 150) {
      rankBand = 'Under 500';
      college = 'RVCE / BMSCE / MSRIT CSE Top Tier';
    } else if (normalized180 >= 130) {
      rankBand = '500 – 2,500';
      college = 'RVCE ECE / BMSCE & PESU CSE Zone';
    } else if (normalized180 >= 110) {
      rankBand = '2,500 – 8,000';
      college = 'MSRIT / DSCE / UVCE Core & Circuit Branches';
    } else if (normalized180 >= 85) {
      rankBand = '8,000 – 25,000';
      college = 'Top Bengaluru Private Engineering Colleges';
    }
    return {
      headlineValue: rankBand,
      headlineLabel: 'Estimated KCET Rank Band',
      subtext: `Normalized to ${normalized180}/180 PCM marks (zero negative marking exam model).`,
      secondaryRankLabel: 'NORM. PCM SCORE',
      secondaryRankValue: `${normalized180}/180`,
      tierDescription: college,
    };
  }

  if (examType === 'jee-advanced') {
    let tier = 'Building Foundation (<25%)';
    let airBand = 'Outside Rank List';
    if (pct >= 65) {
      tier = 'Top 500–1,500 AIR Zone (Old IIT CSE/EE)';
      airBand = 'AIR < 1,500';
    } else if (pct >= 50) {
      tier = 'Top 2,500–5,000 AIR Zone (Old IIT Core / New IIT CSE)';
      airBand = 'AIR 2.5k–5k';
    } else if (pct >= 38) {
      tier = 'Top 6,000–12,000 AIR Zone (IIT Seat Safe Band)';
      airBand = 'AIR 6k–12k';
    } else if (pct >= 28) {
      tier = 'Qualifying CRL Borderline (~28–35% marks)';
      airBand = 'AIR 15k–25k';
    }
    return {
      headlineValue: `${pct.toFixed(1)}%`,
      headlineLabel: 'JEE Advanced Score %',
      subtext: 'JEE Advanced ranks depend strictly on percentage marks (not NTA percentiles).',
      secondaryRankLabel: 'EST. ADV BAND',
      secondaryRankValue: airBand,
      tierDescription: tier,
    };
  }

  if (examType === 'ugee') {
    const normalized140 = maxScore > 0 ? Number(((score / maxScore) * 140).toFixed(2)) : 0;
    let band = 'Below Cutoff Band';
    let outcome = 'Clear both SUPR qualifying threshold and REAP shortlist cutoff for IIITH interviews.';
    if (normalized140 >= 102) {
      band = 'Top Interview Shortlist';
      outcome = 'Strong IIIT Hyderabad Dual-Degree (CND/CLD/CSD/CHD) Interview Shortlist Zone';
    } else if (normalized140 >= 84) {
      band = 'Competitive Shortlist';
      outcome = 'Solid Interview Shortlist Range (subject to clearing individual SUPR + REAP cutoffs)';
    } else if (normalized140 >= 66) {
      band = 'Borderline Cutoff';
      outcome = 'Near Historical SUPR + REAP Cutoff Boundary · Push REAP accuracy above 75%';
    }
    return {
      headlineValue: `${normalized140} / 140`,
      headlineLabel: 'Scaled UGEE Total',
      subtext: `Scaled from ${rawPct.toFixed(1)}% score efficiency (SUPR 40 + REAP 100 = 140 marks). IIITH evaluates SUPR and REAP cutoffs separately.`,
      secondaryRankLabel: 'INTERVIEW BAND',
      secondaryRankValue: band,
      tierDescription: outcome,
    };
  }

  // Custom Exam
  let mastery = 'Developing';
  if (pct >= 80 && accuracy >= 85) mastery = 'Elite Mastery';
  else if (pct >= 65) mastery = 'Strong Proficiency';
  else if (pct >= 45) mastery = 'Competitive Baseline';
  return {
    headlineValue: `${pct.toFixed(1)}%`,
    headlineLabel: 'Score Efficiency Index',
    subtext: `Custom exam scoring (${score}/${maxScore}) with ${accuracy.toFixed(1)}% accuracy. No synthetic percentiles applied.`,
    secondaryRankLabel: 'MASTERY TIER',
    secondaryRankValue: mastery,
    tierDescription: `Target 75%+ score efficiency with >85% accuracy on your custom marking rules.`,
  };
}
