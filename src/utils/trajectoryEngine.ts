/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Attempt, Test } from '../types';
import { deriveAttemptAnalytics, DerivedAttemptAnalytics } from './analyticsEngine';

export interface AttemptOrdinalMeta {
  attemptId: string;
  testId: string;
  attemptNumber: number; // 1-based chronological order for this specific testId
  totalAttemptsForTest: number;
  isRepeatAttempt: boolean;
  previousAttemptId: string | null;
}

export interface TrajectoryPoint {
  attemptId: string;
  testId: string;
  testName: string;
  shortLabel: string;
  examLabel: string;
  startTime: number;
  dateLabel: string;
  globalOrder: number; // 1-based across all submitted attempts
  attemptNumber: number; // 1-based for this specific paper
  totalAttemptsForTest: number;
  totalScore: number;
  maxScore: number;
  scorePct: number;
  accuracy: number;
  attempted: number;
  totalQuestions: number;
  correct: number;
  incorrect: number;
  activeTimeSeconds: number;
  unattemptedTimePct: number;
  /** Deltas compared to the previous attempt of the SAME paper (null on Attempt #1) */
  samePaperScoreDelta: number | null;
  samePaperScorePctDelta: number | null;
  samePaperAccuracyDelta: number | null;
  samePaperTimeDeltaSeconds: number | null;
}

export interface SamePaperComparisonGroup {
  testId: string;
  testName: string;
  examLabel: string;
  attemptCount: number;
  attempts: TrajectoryPoint[]; // chronological: Attempt #1 -> #2 -> ...
  bestScore: number;
  maxScore: number;
  latestVsFirstScoreDelta: number;
  latestVsFirstAccuracyDelta: number;
  latestAttemptTime: number;
}

export interface PaperAttemptSummary {
  testId: string;
  attemptCount: number;
  bestScore: number;
  maxScore: number;
  latestAttemptId: string;
  latestAttemptTime: number;
}

export interface CrossAttemptTrajectory {
  /** Chronological (oldest -> newest) list of all submitted attempts with computed metrics */
  points: TrajectoryPoint[];
  /** Lookup of ordinal metadata (Attempt #N of M) by attemptId */
  ordinalsByAttemptId: Record<string, AttemptOrdinalMeta>;
  /** Lookup of full trajectory point by attemptId */
  pointsByAttemptId: Record<string, TrajectoryPoint>;
  /** Papers attempted 2 or more times, sorted by most recently attempted */
  samePaperGroups: SamePaperComparisonGroup[];
  /** Summary per testId for Test Arena cards ("Attempted 2× · Best 184/300") */
  paperStatsByTestId: Record<string, PaperAttemptSummary>;
  totalAttempts: number;
  uniquePapersAttempted: number;
  reattemptedPaperCount: number;
  scorePctDeltaOverall: number | null;
  accuracyDeltaOverall: number | null;
  unattemptedTimePctDeltaOverall: number | null;
  averageAccuracy: number;
  averageScorePct: number;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function formatShortDate(ts: number): string {
  try {
    return new Date(ts).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

/**
 * Pure, deterministic ordinal computation for submitted attempts.
 * Groups submitted attempts by `testId` ordered chronologically (`startTime` ascending,
 * tie-breaking by `id`) so Attempt #1 is always the earliest attempt of that paper.
 */
export function assignAttemptOrdinals(
  attempts: Attempt[]
): Record<string, AttemptOrdinalMeta> {
  const submitted = attempts
    .filter((a) => a.isSubmitted)
    .sort((a, b) => a.startTime - b.startTime || a.id.localeCompare(b.id));

  const byTest = new Map<string, Attempt[]>();
  for (const att of submitted) {
    const list = byTest.get(att.testId);
    if (list) list.push(att);
    else byTest.set(att.testId, [att]);
  }

  const result: Record<string, AttemptOrdinalMeta> = {};
  for (const [testId, list] of byTest.entries()) {
    const total = list.length;
    list.forEach((att, idx) => {
      result[att.id] = {
        attemptId: att.id,
        testId,
        attemptNumber: idx + 1,
        totalAttemptsForTest: total,
        isRepeatAttempt: total > 1,
        previousAttemptId: idx > 0 ? list[idx - 1].id : null,
      };
    });
  }

  return result;
}

/**
 * Builds complete cross-attempt trajectory data, same-paper reattempt comparisons,
 * and Test Arena attempt memory stats from raw attempts and tests.
 */
export function buildCrossAttemptTrajectory(
  attempts: Attempt[],
  tests: Test[]
): CrossAttemptTrajectory {
  const testsById = new Map<string, Test>();
  for (const t of tests) {
    testsById.set(t.id, t);
  }

  const submittedChronological = attempts
    .filter((a) => a.isSubmitted && testsById.has(a.testId))
    .sort((a, b) => a.startTime - b.startTime || a.id.localeCompare(b.id));

  const ordinalsByAttemptId = assignAttemptOrdinals(submittedChronological);
  const points: TrajectoryPoint[] = [];
  const pointsByAttemptId: Record<string, TrajectoryPoint> = {};
  const groupedByTest = new Map<string, TrajectoryPoint[]>();

  submittedChronological.forEach((att, idx) => {
    const matchedTest = testsById.get(att.testId)!;
    const derived: DerivedAttemptAnalytics = deriveAttemptAnalytics(att, matchedTest);
    const ordinal = ordinalsByAttemptId[att.id];

    const prevPoint =
      ordinal.previousAttemptId && pointsByAttemptId[ordinal.previousAttemptId]
        ? pointsByAttemptId[ordinal.previousAttemptId]
        : null;

    const point: TrajectoryPoint = {
      attemptId: att.id,
      testId: att.testId,
      testName: att.testName || matchedTest.name,
      shortLabel:
        ordinal.totalAttemptsForTest > 1
          ? `#${idx + 1} (Try ${ordinal.attemptNumber})`
          : `#${idx + 1}`,
      examLabel: derived.examLabel,
      startTime: att.startTime,
      dateLabel: formatShortDate(att.startTime),
      globalOrder: idx + 1,
      attemptNumber: ordinal.attemptNumber,
      totalAttemptsForTest: ordinal.totalAttemptsForTest,
      totalScore: derived.totalScore,
      maxScore: derived.maxScore,
      scorePct: round1(derived.scorePercentage),
      accuracy: round1(derived.accuracy),
      attempted: derived.attempted,
      totalQuestions: derived.totalQuestions,
      correct: derived.correct,
      incorrect: derived.incorrect,
      activeTimeSeconds: derived.totalActiveTimeSeconds,
      unattemptedTimePct: derived.timeBudgetPct.unattempted,
      samePaperScoreDelta: prevPoint ? derived.totalScore - prevPoint.totalScore : null,
      samePaperScorePctDelta: prevPoint ? round1(round1(derived.scorePercentage) - prevPoint.scorePct) : null,
      samePaperAccuracyDelta: prevPoint ? round1(round1(derived.accuracy) - prevPoint.accuracy) : null,
      samePaperTimeDeltaSeconds: prevPoint
        ? derived.totalActiveTimeSeconds - prevPoint.activeTimeSeconds
        : null,
    };

    points.push(point);
    pointsByAttemptId[att.id] = point;

    const groupList = groupedByTest.get(att.testId);
    if (groupList) groupList.push(point);
    else groupedByTest.set(att.testId, [point]);
  });

  const samePaperGroups: SamePaperComparisonGroup[] = [];
  const paperStatsByTestId: Record<string, PaperAttemptSummary> = {};

  for (const [testId, groupPoints] of groupedByTest.entries()) {
    const first = groupPoints[0];
    const latest = groupPoints[groupPoints.length - 1];
    const bestScore = Math.max(...groupPoints.map((p) => p.totalScore));

    paperStatsByTestId[testId] = {
      testId,
      attemptCount: groupPoints.length,
      bestScore,
      maxScore: latest.maxScore,
      latestAttemptId: latest.attemptId,
      latestAttemptTime: latest.startTime,
    };

    if (groupPoints.length >= 2) {
      samePaperGroups.push({
        testId,
        testName: latest.testName,
        examLabel: latest.examLabel,
        attemptCount: groupPoints.length,
        attempts: groupPoints,
        bestScore,
        maxScore: latest.maxScore,
        latestVsFirstScoreDelta: latest.totalScore - first.totalScore,
        latestVsFirstAccuracyDelta: round1(latest.accuracy - first.accuracy),
        latestAttemptTime: latest.startTime,
      });
    }
  }

  samePaperGroups.sort((a, b) => b.latestAttemptTime - a.latestAttemptTime);

  const firstOverall = points[0];
  const latestOverall = points[points.length - 1];
  const hasMultiple = points.length >= 2;

  const averageAccuracy =
    points.length > 0
      ? round1(points.reduce((sum, p) => sum + p.accuracy, 0) / points.length)
      : 0;
  const averageScorePct =
    points.length > 0
      ? round1(points.reduce((sum, p) => sum + p.scorePct, 0) / points.length)
      : 0;

  return {
    points,
    ordinalsByAttemptId,
    pointsByAttemptId,
    samePaperGroups,
    paperStatsByTestId,
    totalAttempts: points.length,
    uniquePapersAttempted: groupedByTest.size,
    reattemptedPaperCount: samePaperGroups.length,
    scorePctDeltaOverall: hasMultiple
      ? round1(latestOverall.scorePct - firstOverall.scorePct)
      : null,
    accuracyDeltaOverall: hasMultiple
      ? round1(latestOverall.accuracy - firstOverall.accuracy)
      : null,
    unattemptedTimePctDeltaOverall: hasMultiple
      ? latestOverall.unattemptedTimePct - firstOverall.unattemptedTimePct
      : null,
    averageAccuracy,
    averageScorePct,
  };
}

/**
 * Formats an unambiguous label for the Attempt Record selector dropdown so repeated
 * attempts of the same paper are immediately distinguishable.
 */
export function formatAttemptSelectorLabel(
  attempt: Attempt,
  ordinal?: AttemptOrdinalMeta
): string {
  const shortName =
    attempt.testName.length > 15 ? `${attempt.testName.slice(0, 14)}…` : attempt.testName;
  const dateStr = formatShortDate(attempt.startTime);
  if (ordinal && ordinal.totalAttemptsForTest > 1) {
    return `#${ordinal.attemptNumber}/${ordinal.totalAttemptsForTest} · ${shortName} · ${dateStr}`;
  }
  return `${shortName} · ${dateStr}`;
}
