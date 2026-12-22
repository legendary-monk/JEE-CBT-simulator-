/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Attempt,
  DifficultyLevel,
  ErrorTag,
  ExamPreset,
  MarkingScheme,
  Question,
  QuestionResponse,
  TelemetryEvent,
  Test,
} from '../types';
import {
  JEE_2026_CANDIDATE_POOL,
  JEE_2026_JAN_PERCENTILE_TABLE,
  JEE_2026_SUBJECT_CURVES,
  QUIZRR_CBT_BENCHMARKS,
  evaluateNonJeeBenchmark,
  NonJeeBenchmarkResult,
} from '../data/jeeAtlasData';

export type AttemptQuadrant =
  | 'perfect' // Correct & within ideal time
  | 'overtime_correct' // Correct & over ideal time
  | 'wasted' // Incorrect & fast/rushed
  | 'overtime_incorrect' // Incorrect & over ideal time (time trap)
  | 'confused' // Unattempted & spent significant time (>= 30s)
  | 'skipped_fast'; // Unattempted & < 30s (or unvisited)

export interface QuestionAnalyticsRow {
  questionId: string;
  questionNumber: number;
  subject: string;
  topic: string;
  section: string;
  answerType: Question['answerType'];
  difficulty: DifficultyLevel;
  status: 'correct' | 'incorrect' | 'unattempted' | 'pending';
  isAttempted: boolean;
  isCommitted: boolean;
  earnedMarks: number;
  maxMarks: number;
  penaltyMarks: number;
  activeTimeMs: number;
  activeTimeSeconds: number;
  idealTimeSeconds: number;
  visitCount: number;
  answerChangeCount: number;
  quadrant: AttemptQuadrant;
  isPainful: boolean; // Easy question missed or wrong
  isOutlier: boolean;
  errorTag: ErrorTag | null;
  errorNote: string;
  userAnswer: string;
  correctAnswerDisplay: string;
}

export interface SubjectAnalytics {
  subject: string;
  totalQuestions: number;
  attempted: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  positiveScore: number;
  marksLost: number;
  score: number;
  maxScore: number;
  accuracy: number;
  activeTimeSeconds: number;
  avgTimePerAttempted: number;
  predictedSubjectPercentile: number | null; // JEE Main only
  quadrants: Record<AttemptQuadrant, number>;
}

export interface IntervalStaminaBucket {
  index: number;
  label: string; // e.g., "0–30m"
  startMinute: number;
  endMinute: number;
  attempted: number;
  correct: number;
  incorrect: number;
  accuracy: number;
  activeTimeSeconds: number;
  topperCorrect: number;
  medianCorrect: number;
}

export interface SubjectMovementBlock {
  order: number;
  subject: string;
  startMinute: number;
  endMinute: number;
  durationSeconds: number;
  questionsVisited: number;
  questionsAttempted: number;
  correct: number;
  incorrect: number;
  netMarks: number;
}

export interface DifficultyBucket {
  level: DifficultyLevel;
  label: string;
  total: number;
  attempted: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  accuracy: number;
  killRate: number; // correct / total * 100
  positiveMarks: number;
  marksLost: number;
  netMarks: number;
  maxMarks: number;
  totalTimeSeconds: number;
  avgTimeSeconds: number;
}

export interface JeePercentileEstimate {
  scaledScore300: number;
  meanPercentile: number;
  toughestShiftPercentile: number; // higher percentile for same marks (tough shift like 22S2)
  easiestShiftPercentile: number; // lower percentile for same marks (easy shift like 21S2)
  bandDisplay: string; // e.g. "96.0 to 97.1"
  estimatedAir: number;
  airRangeDisplay: string;
  admissionBenchmark: string;
  clearsGeneralCutoff: boolean;
  aprMeanPercentile: number;
}

export interface DerivedAttemptAnalytics {
  attemptId: string;
  testId: string;
  testName: string;
  candidateName: string;
  examType: ExamPreset;
  examLabel: string;
  durationMinutes: number;

  // Core 100% reconciled metrics
  totalQuestions: number;
  attempted: number;
  evaluatedAttempted: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  pendingSubjective: number;

  positiveScore: number;
  marksLost: number; // positive integer representing negative marks deducted
  totalScore: number; // strictly positiveScore - marksLost
  maxScore: number;
  scorePercentage: number;
  accuracy: number; // 0-100 with 2 decimal precision

  // Time reconciliation
  totalActiveTimeMs: number;
  totalActiveTimeSeconds: number;
  totalWallClockSeconds: number;
  avgTimePerAttemptedSeconds: number;
  avgTimePerQuestionSeconds: number;
  moderateIdealTimeSeconds: number;
  timeOnCorrectSeconds: number;
  timeOnIncorrectSeconds: number;
  timeOnUnattemptedSeconds: number;
  timeBudgetPct: {
    correct: number;
    incorrect: number;
    unattempted: number;
  };

  // Answer changes & review stats
  totalAnswerChanges: number;
  markedForReviewCount: number;
  markedCorrectCount: number;
  tabSwitchCount: number;

  // Benchmarks (JEE vs Non-JEE honest adaptation)
  jeeProjection: JeePercentileEstimate | null;
  nonJeeProjection: NonJeeBenchmarkResult | null;

  // Granular breakdowns
  questions: QuestionAnalyticsRow[];
  subjects: SubjectAnalytics[];
  topics: {
    topic: string;
    subject: string;
    total: number;
    attempted: number;
    correct: number;
    incorrect: number;
    accuracy: number;
    netMarks: number;
    totalTimeSeconds: number;
  }[];
  quadrants: Record<AttemptQuadrant, number>;
  painfulQuestions: QuestionAnalyticsRow[];
  errorTagCounts: Record<ErrorTag | 'untagged', number>;
  intervals: IntervalStaminaBucket[];
  difficultyBuckets: DifficultyBucket[];
  subjectMovement: SubjectMovementBlock[];
  subjectSwitchCount: number;
}

export function getQuestionMaxMarks(q: Question, scheme: MarkingScheme): number {
  if (q.isBonus && scheme.bonusPositive !== undefined) return scheme.bonusPositive;
  if (q.marks !== null && q.marks !== undefined) return q.marks;
  if (q.answerType === 'mcq') return scheme.mcqPositive;
  if (q.answerType === 'numerical') return scheme.numericalPositive;
  return scheme.subjectivePositive;
}

export function getQuestionPenaltyMagnitude(q: Question, scheme: MarkingScheme): number {
  if (q.isBonus && scheme.bonusNegative !== undefined) return Math.abs(scheme.bonusNegative);
  if (q.negativeMarks !== null && q.negativeMarks !== undefined) return Math.abs(q.negativeMarks);
  if (q.answerType === 'mcq') return Math.abs(scheme.mcqNegative);
  if (q.answerType === 'numerical') return scheme.numericalNoNegative ? 0 : Math.abs(scheme.numericalNegative);
  return Math.abs(scheme.subjectiveNegative);
}

/**
 * Returns exam-calibrated ideal time per difficulty level (seconds).
 * JEE Main uses exact MathonGo 2026 Atlas Deck 9C ground truth (75s / 135s / 210s).
 * Non-JEE exams calibrate honestly to their real time-per-question density.
 */
export function getIdealTimeByDifficulty(
  examType: ExamPreset,
  durationMinutes: number,
  totalQuestions: number
): Record<DifficultyLevel, number> {
  if (examType === 'jee-main') {
    return { ...QUIZRR_CBT_BENCHMARKS.hardRules.idealTimeByDifficultySec };
  }
  if (examType === 'bitsat') {
    return { easy: 45, medium: 80, hard: 120 };
  }
  if (examType === 'kcet') {
    return { easy: 45, medium: 75, hard: 110 };
  }
  if (examType === 'jee-advanced') {
    return { easy: 110, medium: 190, hard: 280 };
  }
  if (examType === 'ugee') {
    return { easy: 75, medium: 120, hard: 180 };
  }
  const avgSec = Math.max(30, Math.round((durationMinutes * 60) / Math.max(1, totalQuestions)));
  return {
    easy: Math.max(20, Math.round(avgSec * 0.55)),
    medium: avgSec,
    hard: Math.round(avgSec * 1.5),
  };
}

/**
 * Pure derivation of per-question active time (ms), visit counts, answer changes,
 * active-elapsed answer timestamps, and active-duration subject stints from raw telemetry events.
 * Properly pauses accumulation during `tab_hidden` -> `tab_visible` and `session_pause` -> `session_resume` intervals,
 * and prevents double-counting on `subject_switch` or accidental duplicate `question_enter` events.
 */
export function deriveTelemetryStatsFromEvents(
  events: TelemetryEvent[] | undefined,
  examEndTimeFallback?: number | null
): {
  activeTimeMsByQuestion: Record<string, number>;
  visitCountByQuestion: Record<string, number>;
  answerChangesByQuestion: Record<string, number>;
  lastAnsweredAtByQuestion: Record<string, number>;
  lastAnsweredActiveElapsedMsByQuestion: Record<string, number>;
  totalPausedMs: number;
  subjectStints: {
    subject: string;
    startTs: number;
    endTs: number;
    activeStartMs: number;
    activeEndMs: number;
    activeDurationMs: number;
    questionIds: Set<string>;
  }[];
} {
  const activeTimeMsByQuestion: Record<string, number> = {};
  const visitCountByQuestion: Record<string, number> = {};
  const answerChangesByQuestion: Record<string, number> = {};
  const lastAnsweredAtByQuestion: Record<string, number> = {};
  const lastAnsweredActiveElapsedMsByQuestion: Record<string, number> = {};
  const subjectStints: {
    subject: string;
    startTs: number;
    endTs: number;
    activeStartMs: number;
    activeEndMs: number;
    activeDurationMs: number;
    questionIds: Set<string>;
  }[] = [];

  if (!events || events.length === 0) {
    return {
      activeTimeMsByQuestion,
      visitCountByQuestion,
      answerChangesByQuestion,
      lastAnsweredAtByQuestion,
      lastAnsweredActiveElapsedMsByQuestion,
      totalPausedMs: 0,
      subjectStints,
    };
  }

  // Stable sort by timestamp preserving original insertion order for equal timestamps
  const sorted = events
    .map((ev, idx) => ({ ev, idx }))
    .sort((a, b) => a.ev.timestamp - b.ev.timestamp || a.idx - b.idx)
    .map((item) => item.ev);

  let activeQ: string | null = null;
  let activeSubject: string | null = null;
  let segmentStartTs: number | null = null;
  let isTabHidden = false;
  let isSessionPaused = false;
  let pausedSinceTs: number | null = null;
  let totalPausedMs = 0;
  let cumulativeActiveMs = 0;
  let lastEnterQ: string | null = null;
  let lastEnterTs = -1;

  let currentStint: {
    subject: string;
    startTs: number;
    endTs: number;
    activeStartMs: number;
    activeEndMs: number;
    activeDurationMs: number;
    questionIds: Set<string>;
  } | null = null;

  const isClockRunning = () => !isTabHidden && !isSessionPaused;

  const creditActiveSegment = (endTs: number) => {
    if (activeQ && segmentStartTs !== null && isClockRunning() && endTs > segmentStartTs) {
      const delta = endTs - segmentStartTs;
      activeTimeMsByQuestion[activeQ] = (activeTimeMsByQuestion[activeQ] || 0) + delta;
      cumulativeActiveMs += delta;
      if (currentStint) {
        currentStint.activeDurationMs += delta;
        currentStint.activeEndMs = cumulativeActiveMs;
        if (endTs > currentStint.endTs) currentStint.endTs = endTs;
      }
    }
    // Critical anti-double-count guard: always advance segmentStartTs after crediting
    if (activeQ && isClockRunning() && segmentStartTs !== null && endTs >= segmentStartTs) {
      segmentStartTs = endTs;
    }
  };

  for (const ev of sorted) {
    const ts = ev.timestamp;
    switch (ev.type) {
      case 'exam_start': {
        isSessionPaused = false;
        isTabHidden = false;
        pausedSinceTs = null;
        break;
      }
      case 'question_enter': {
        // Guard against accidental duplicate StrictMode enter for the exact same question within 50ms
        if (
          ev.questionId &&
          ev.questionId === activeQ &&
          ev.questionId === lastEnterQ &&
          Math.abs(ts - lastEnterTs) < 50
        ) {
          break;
        }
        creditActiveSegment(ts);
        if (isSessionPaused) {
          if (pausedSinceTs !== null && ts > pausedSinceTs) {
            totalPausedMs += ts - pausedSinceTs;
          }
          isSessionPaused = false;
          pausedSinceTs = isTabHidden ? ts : null;
        }
        activeQ = ev.questionId || null;
        segmentStartTs = isClockRunning() ? ts : null;
        lastEnterQ = activeQ;
        lastEnterTs = ts;
        if (activeQ) {
          visitCountByQuestion[activeQ] = (visitCountByQuestion[activeQ] || 0) + 1;
        }
        const subj = ev.subject || activeSubject;
        if (subj) {
          if (!currentStint || currentStint.subject !== subj) {
            if (currentStint) {
              currentStint.endTs = Math.max(currentStint.endTs, ts);
              currentStint.activeEndMs = cumulativeActiveMs;
            }
            currentStint = {
              subject: subj,
              startTs: ts,
              endTs: ts,
              activeStartMs: cumulativeActiveMs,
              activeEndMs: cumulativeActiveMs,
              activeDurationMs: 0,
              questionIds: new Set(activeQ ? [activeQ] : []),
            };
            subjectStints.push(currentStint);
          } else if (activeQ) {
            currentStint.questionIds.add(activeQ);
            currentStint.endTs = Math.max(currentStint.endTs, ts);
            currentStint.activeEndMs = cumulativeActiveMs;
          }
          activeSubject = subj;
        }
        break;
      }
      case 'question_leave': {
        creditActiveSegment(ts);
        if (!ev.questionId || ev.questionId === activeQ) {
          activeQ = null;
          segmentStartTs = null;
        }
        break;
      }
      case 'subject_switch': {
        creditActiveSegment(ts);
        if (ev.subject && (!currentStint || currentStint.subject !== ev.subject)) {
          if (currentStint) {
            currentStint.endTs = Math.max(currentStint.endTs, ts);
            currentStint.activeEndMs = cumulativeActiveMs;
          }
          currentStint = {
            subject: ev.subject,
            startTs: ts,
            endTs: ts,
            activeStartMs: cumulativeActiveMs,
            activeEndMs: cumulativeActiveMs,
            activeDurationMs: 0,
            questionIds: new Set(),
          };
          subjectStints.push(currentStint);
          activeSubject = ev.subject;
        }
        break;
      }
      case 'tab_hidden': {
        creditActiveSegment(ts);
        if (!isTabHidden && !isSessionPaused) {
          pausedSinceTs = ts;
        }
        isTabHidden = true;
        segmentStartTs = null;
        break;
      }
      case 'tab_visible': {
        if (isTabHidden && !isSessionPaused && pausedSinceTs !== null && ts > pausedSinceTs) {
          totalPausedMs += ts - pausedSinceTs;
          pausedSinceTs = null;
        }
        isTabHidden = false;
        if (activeQ && isClockRunning()) {
          segmentStartTs = ts;
        }
        break;
      }
      case 'session_pause': {
        creditActiveSegment(ts);
        if (!isSessionPaused && !isTabHidden) {
          pausedSinceTs = ts;
        }
        isSessionPaused = true;
        segmentStartTs = null;
        break;
      }
      case 'session_resume': {
        if (isSessionPaused && !isTabHidden && pausedSinceTs !== null && ts > pausedSinceTs) {
          totalPausedMs += ts - pausedSinceTs;
          pausedSinceTs = null;
        }
        isSessionPaused = false;
        if (ev.questionId) {
          activeQ = ev.questionId;
        }
        if (activeQ && isClockRunning()) {
          segmentStartTs = ts;
        }
        break;
      }
      case 'answer_select':
      case 'answer_save': {
        creditActiveSegment(ts);
        if (ev.questionId) {
          if (ev.previousValue && ev.value && ev.previousValue !== ev.value) {
            answerChangesByQuestion[ev.questionId] = (answerChangesByQuestion[ev.questionId] || 0) + 1;
          }
          if (ev.value && ev.value.trim() !== '') {
            lastAnsweredAtByQuestion[ev.questionId] = ts;
            lastAnsweredActiveElapsedMsByQuestion[ev.questionId] = cumulativeActiveMs;
          }
        }
        break;
      }
      case 'answer_clear': {
        creditActiveSegment(ts);
        if (ev.questionId) {
          if (ev.previousValue && ev.previousValue.trim() !== '') {
            answerChangesByQuestion[ev.questionId] = (answerChangesByQuestion[ev.questionId] || 0) + 1;
          }
          delete lastAnsweredAtByQuestion[ev.questionId];
          delete lastAnsweredActiveElapsedMsByQuestion[ev.questionId];
        }
        break;
      }
      case 'exam_submit': {
        creditActiveSegment(ts);
        activeQ = null;
        segmentStartTs = null;
        isSessionPaused = false;
        isTabHidden = false;
        break;
      }
    }
  }

  // Close trailing open segment if exam ended without explicit submit/leave event
  if (
    activeQ &&
    segmentStartTs !== null &&
    isClockRunning() &&
    examEndTimeFallback &&
    examEndTimeFallback > segmentStartTs
  ) {
    creditActiveSegment(examEndTimeFallback);
  }

  return {
    activeTimeMsByQuestion,
    visitCountByQuestion,
    answerChangesByQuestion,
    lastAnsweredAtByQuestion,
    lastAnsweredActiveElapsedMsByQuestion,
    totalPausedMs,
    subjectStints,
  };
}

/**
 * Piecewise linear interpolation on descending (marks -> percentile) table.
 */
function interpolatePercentileFromCurve(
  marks: number,
  points: { marks: number; percentile: number }[]
): number {
  if (points.length === 0) return 0;
  // Points are ordered highest marks first
  if (marks >= points[0].marks) {
    const excess = marks - points[0].marks;
    return Math.min(99.99, Number((points[0].percentile + Math.min(0.09, excess * 0.002)).toFixed(2)));
  }

  for (let i = 0; i < points.length - 1; i++) {
    const high = points[i];
    const low = points[i + 1];
    if (marks <= high.marks && marks >= low.marks) {
      const span = high.marks - low.marks;
      if (span <= 0) return high.percentile;
      const t = (marks - low.marks) / span;
      return Number((low.percentile + t * (high.percentile - low.percentile)).toFixed(2));
    }
  }

  // Below lowest anchor (90%ile = ~80 marks in Jan 2026) -> continuous monotonic decay down to 1.0
  const floor = points[points.length - 1];
  const zeroBaseline = Math.min(12.0, floor.percentile);
  if (marks <= 0) {
    return Number(Math.max(1.0, zeroBaseline + marks * 0.2).toFixed(2));
  }
  const ratio = marks / Math.max(1, floor.marks);
  const est = zeroBaseline + (floor.percentile - zeroBaseline) * Math.pow(ratio, 0.65);
  return Number(Math.max(zeroBaseline, Math.min(floor.percentile, est)).toFixed(2));
}

/**
 * Predict JEE Main 2026/2027 Percentile, Shift Range & CRL AIR using exact MathonGo Atlas PDF curves.
 */
export function estimateJeePercentile(score: number, maxScore: number): JeePercentileEstimate {
  const scaledScore300 = maxScore > 0 ? (score / maxScore) * 300 : 0;

  const meanCurve = JEE_2026_JAN_PERCENTILE_TABLE.map((r) => ({ marks: r.janMeanMarks, percentile: r.percentile }));
  const toughCurve = JEE_2026_JAN_PERCENTILE_TABLE.map((r) => ({ marks: r.janMinMarks, percentile: r.percentile }));
  const easyCurve = JEE_2026_JAN_PERCENTILE_TABLE.map((r) => ({ marks: r.janMaxMarks, percentile: r.percentile }));
  // April 2026 mean is ~+21.3 marks higher at 99%ile (183 vs 161.7), tapering to ~+12 marks at 90%ile
  const aprCurve = JEE_2026_JAN_PERCENTILE_TABLE.map((r) => {
    const aprilOffset = r.percentile >= 99 ? 21.3 : r.percentile >= 95 ? 16.0 : 12.0;
    return { marks: Math.min(300, r.janMeanMarks + aprilOffset), percentile: r.percentile };
  });

  const meanPercentile = interpolatePercentileFromCurve(scaledScore300, meanCurve);
  const toughestShiftPercentile = interpolatePercentileFromCurve(scaledScore300, toughCurve);
  const easiestShiftPercentile = interpolatePercentileFromCurve(scaledScore300, easyCurve);
  const aprMeanPercentile = interpolatePercentileFromCurve(scaledScore300, aprCurve);

  // Compute AIR using 15.38 Lakh unique candidates (2026 pool from PDF Page 1 & 10)
  const estimatedAir = Math.max(
    1,
    Math.round(((100 - meanPercentile) / 100) * JEE_2026_CANDIDATE_POOL.uniqueAppeared)
  );
  const bestAir = Math.max(
    1,
    Math.round(((100 - toughestShiftPercentile) / 100) * JEE_2026_CANDIDATE_POOL.uniqueAppeared)
  );
  const worstAir = Math.max(
    bestAir,
    Math.round(((100 - easiestShiftPercentile) / 100) * JEE_2026_CANDIDATE_POOL.uniqueAppeared)
  );

  // Find closest admission tier from Page 10 matrix
  const matchedTier =
    JEE_2026_JAN_PERCENTILE_TABLE.find((row) => meanPercentile >= row.percentile) ||
    JEE_2026_JAN_PERCENTILE_TABLE[JEE_2026_JAN_PERCENTILE_TABLE.length - 1];

  const admissionBenchmark =
    meanPercentile < 90
      ? 'Below 90%ile · Focus on sweeping Easy Qs (Round 1) & cutting negative drag'
      : matchedTier.admissionBenchmark;

  const lowBand = Math.min(easiestShiftPercentile, meanPercentile);
  const highBand = Math.max(toughestShiftPercentile, meanPercentile);
  const fmt = (v: number) => (v >= 99 ? v.toFixed(2) : v.toFixed(1));
  const bandDisplay = `${fmt(lowBand)} to ${fmt(highBand)}`;

  return {
    scaledScore300: Number(scaledScore300.toFixed(1)),
    meanPercentile,
    toughestShiftPercentile,
    easiestShiftPercentile,
    bandDisplay,
    estimatedAir,
    airRangeDisplay:
      bestAir === worstAir
        ? `AIR ~${estimatedAir.toLocaleString('en-IN')}`
        : `AIR ${bestAir.toLocaleString('en-IN')} – ${worstAir.toLocaleString('en-IN')}`,
    admissionBenchmark,
    clearsGeneralCutoff: meanPercentile >= 93.4124,
    aprMeanPercentile,
  };
}

export function estimateJeeSubjectPercentile(
  subjectName: string,
  score: number,
  maxScore: number
): number | null {
  if (maxScore <= 0) return null;
  const s = subjectName.toLowerCase();
  const key = s.includes('phys')
    ? 'physics'
    : s.includes('chem')
      ? 'chemistry'
      : s.includes('math')
        ? 'mathematics'
        : null;
  if (!key) return null;
  const scaled100 = (score / maxScore) * 100;
  const curve = JEE_2026_SUBJECT_CURVES[key].map((pt) => ({
    marks: pt.meanMarks,
    percentile: pt.percentile,
  }));
  return interpolatePercentileFromCurve(scaled100, curve);
}

/**
 * Determine whether a response counts as an official evaluated attempt under CBT rules.
 * Fixes the legacy bug where dirty unselected drafts were counted differently between grading & analytics.
 */
export function isResponseCommittedAttempt(resp: QuestionResponse | undefined): boolean {
  if (!resp) return false;
  const hasAnswer = resp.answer.trim() !== '';
  if (!hasAnswer) return false;
  // Committed if state is ANSWERED or ANSWERED_AND_MARKED_FOR_REVIEW, or if grading already assigned earnedMarks / isCorrect
  if (resp.state === 'ANSWERED' || resp.state === 'ANSWERED_AND_MARKED_FOR_REVIEW') return true;
  if (resp.isAnswered) return true;
  return false;
}

/**
 * Master reconciliation function: derives every single dashboard metric from raw attempt + test data.
 * Invariants guaranteed:
 *   - attempted + unattempted === totalQuestions
 *   - correct + incorrect + pendingSubjective === attempted
 *   - positiveScore - marksLost === totalScore
 *   - accuracy === (correct / evaluatedAttempted) * 100
 */
export function deriveAttemptAnalytics(attempt: Attempt, test: Test): DerivedAttemptAnalytics {
  const scheme = attempt.markingScheme;
  const examType: ExamPreset =
    attempt.examConfig?.examType ||
    test.examConfig?.examType ||
    (scheme.preset === 'no-negative' ? 'custom' : (scheme.preset as ExamPreset)) ||
    'jee-main';
  const examLabel =
    attempt.examConfig?.examLabel ||
    test.examConfig?.examLabel ||
    (examType === 'jee-main'
      ? 'JEE Main 2027'
      : examType === 'bitsat'
        ? 'BITSAT 2027'
        : examType === 'kcet'
          ? 'KCET 2027'
          : examType === 'jee-advanced'
            ? 'JEE Advanced'
            : examType === 'ugee'
              ? 'IIITH UGEE'
              : 'Custom Exam');
  const durationMinutes = attempt.examConfig?.durationMinutes || test.examConfig?.durationMinutes || 180;

  const telemetry = deriveTelemetryStatsFromEvents(attempt.telemetryEvents, attempt.endTime);
  const hasEventTimes = Object.keys(telemetry.activeTimeMsByQuestion).length > 0;
  const idealTimeByDifficulty = getIdealTimeByDifficulty(examType, durationMinutes, test.questions.length);

  let attempted = 0;
  let evaluatedAttempted = 0;
  let correct = 0;
  let incorrect = 0;
  let unattempted = 0;
  let pendingSubjective = 0;

  let positiveScore = 0;
  let marksLost = 0;
  let maxScore = 0;

  let totalActiveTimeMs = 0;
  let totalActiveTimeSeconds = 0;
  let timeOnCorrectSeconds = 0;
  let timeOnIncorrectSeconds = 0;
  let timeOnUnattemptedSeconds = 0;

  let totalAnswerChanges = 0;
  let markedForReviewCount = 0;
  let markedCorrectCount = 0;

  const quadrants: Record<AttemptQuadrant, number> = {
    perfect: 0,
    overtime_correct: 0,
    wasted: 0,
    overtime_incorrect: 0,
    confused: 0,
    skipped_fast: 0,
  };

  const errorTagCounts: Record<ErrorTag | 'untagged', number> = {
    calculation_error: 0,
    concept_gap: 0,
    forgot_formula: 0,
    silly_mistake: 0,
    misread_question: 0,
    time_pressure: 0,
    guessed: 0,
    untagged: 0,
  };

  const subjectMap: Record<
    string,
    {
      totalQuestions: number;
      attempted: number;
      evaluated: number;
      correct: number;
      incorrect: number;
      unattempted: number;
      positiveScore: number;
      marksLost: number;
      maxScore: number;
      activeTimeSeconds: number;
      attemptedActiveTimeSeconds: number;
      quadrants: Record<AttemptQuadrant, number>;
    }
  > = {};

  const topicMap: Record<
    string,
    {
      topic: string;
      subject: string;
      total: number;
      attempted: number;
      evaluated: number;
      correct: number;
      incorrect: number;
      netMarks: number;
      totalTimeSeconds: number;
    }
  > = {};

  const diffMap: Record<
    DifficultyLevel,
    {
      total: number;
      attempted: number;
      evaluated: number;
      correct: number;
      incorrect: number;
      unattempted: number;
      positiveMarks: number;
      marksLost: number;
      maxMarks: number;
      totalTimeSeconds: number;
    }
  > = {
    easy: { total: 0, attempted: 0, evaluated: 0, correct: 0, incorrect: 0, unattempted: 0, positiveMarks: 0, marksLost: 0, maxMarks: 0, totalTimeSeconds: 0 },
    medium: { total: 0, attempted: 0, evaluated: 0, correct: 0, incorrect: 0, unattempted: 0, positiveMarks: 0, marksLost: 0, maxMarks: 0, totalTimeSeconds: 0 },
    hard: { total: 0, attempted: 0, evaluated: 0, correct: 0, incorrect: 0, unattempted: 0, positiveMarks: 0, marksLost: 0, maxMarks: 0, totalTimeSeconds: 0 },
  };

  const questionRows: QuestionAnalyticsRow[] = [];

  test.questions.forEach((q, idx) => {
    const resp = attempt.responses[q.id];
    const qMax = getQuestionMaxMarks(q, scheme);
    const qPenalty = getQuestionPenaltyMagnitude(q, scheme);
    const difficulty: DifficultyLevel = q.difficulty || 'medium';
    const idealTimeSeconds = idealTimeByDifficulty[difficulty];

    maxScore += qMax;

    if (!subjectMap[q.subject]) {
      subjectMap[q.subject] = {
        totalQuestions: 0,
        attempted: 0,
        evaluated: 0,
        correct: 0,
        incorrect: 0,
        unattempted: 0,
        positiveScore: 0,
        marksLost: 0,
        maxScore: 0,
        activeTimeSeconds: 0,
        attemptedActiveTimeSeconds: 0,
        quadrants: {
          perfect: 0,
          overtime_correct: 0,
          wasted: 0,
          overtime_incorrect: 0,
          confused: 0,
          skipped_fast: 0,
        },
      };
    }
    subjectMap[q.subject].totalQuestions++;
    subjectMap[q.subject].maxScore += qMax;

    const topicKey = `${q.subject}::${q.topic}`;
    if (!topicMap[topicKey]) {
      topicMap[topicKey] = {
        topic: q.topic,
        subject: q.subject,
        total: 0,
        attempted: 0,
        evaluated: 0,
        correct: 0,
        incorrect: 0,
        netMarks: 0,
        totalTimeSeconds: 0,
      };
    }
    topicMap[topicKey].total++;

    diffMap[difficulty].total++;
    diffMap[difficulty].maxMarks += qMax;

    // Active time reconciliation: prefer raw telemetry event sum if available, fallback to stored activeTimeMs/timeSpentSeconds
    const eventMs = telemetry.activeTimeMsByQuestion[q.id];
    const activeTimeMs =
      hasEventTimes && eventMs !== undefined
        ? Math.max(0, Math.round(eventMs))
        : resp?.activeTimeMs !== undefined
          ? Math.max(0, Math.round(resp.activeTimeMs))
          : Math.max(0, Math.round((resp?.timeSpentSeconds || 0) * 1000));
    const activeTimeSeconds = Math.round(activeTimeMs / 1000);

    const visitCount = telemetry.visitCountByQuestion[q.id] ?? resp?.visitCount ?? (activeTimeMs > 0 ? 1 : 0);
    const answerChangeCount = telemetry.answerChangesByQuestion[q.id] ?? resp?.answerChangeCount ?? 0;

    totalActiveTimeMs += activeTimeMs;
    totalActiveTimeSeconds += activeTimeSeconds;
    totalAnswerChanges += answerChangeCount;
    subjectMap[q.subject].activeTimeSeconds += activeTimeSeconds;
    topicMap[topicKey].totalTimeSeconds += activeTimeSeconds;
    diffMap[difficulty].totalTimeSeconds += activeTimeSeconds;

    const isCommitted = isResponseCommittedAttempt(resp);
    let status: QuestionAnalyticsRow['status'] = 'unattempted';
    let earnedMarks = 0;
    let penaltyMarks = 0;
    let quadrant: AttemptQuadrant = activeTimeSeconds >= 30 ? 'confused' : 'skipped_fast';

    if (resp?.isMarkedForReview) {
      markedForReviewCount++;
    }

    if (isCommitted && resp) {
      attempted++;
      subjectMap[q.subject].attempted++;
      topicMap[topicKey].attempted++;
      diffMap[difficulty].attempted++;

      if (q.answerType === 'subjective' && resp.isCorrect === null) {
        status = 'pending';
        pendingSubjective++;
        timeOnUnattemptedSeconds += activeTimeSeconds;
      } else if (resp.isCorrect === true) {
        status = 'correct';
        evaluatedAttempted++;
        correct++;
        if (resp.isMarkedForReview) markedCorrectCount++;

        earnedMarks = resp.earnedMarks !== null ? resp.earnedMarks : qMax;
        positiveScore += earnedMarks;
        timeOnCorrectSeconds += activeTimeSeconds;

        subjectMap[q.subject].evaluated++;
        subjectMap[q.subject].correct++;
        subjectMap[q.subject].positiveScore += earnedMarks;
        subjectMap[q.subject].attemptedActiveTimeSeconds += activeTimeSeconds;

        topicMap[topicKey].evaluated++;
        topicMap[topicKey].correct++;
        topicMap[topicKey].netMarks += earnedMarks;

        diffMap[difficulty].evaluated++;
        diffMap[difficulty].correct++;
        diffMap[difficulty].positiveMarks += earnedMarks;

        quadrant = activeTimeSeconds <= idealTimeSeconds ? 'perfect' : 'overtime_correct';
      } else {
        status = 'incorrect';
        evaluatedAttempted++;
        incorrect++;

        const actualEarned = resp.earnedMarks !== null ? resp.earnedMarks : -qPenalty;
        earnedMarks = actualEarned;
        const partialPositive = actualEarned > 0 ? actualEarned : 0;
        penaltyMarks = actualEarned < 0 ? Math.abs(actualEarned) : 0;
        positiveScore += partialPositive;
        marksLost += penaltyMarks;
        timeOnIncorrectSeconds += activeTimeSeconds;

        subjectMap[q.subject].evaluated++;
        subjectMap[q.subject].incorrect++;
        subjectMap[q.subject].positiveScore += partialPositive;
        subjectMap[q.subject].marksLost += penaltyMarks;
        subjectMap[q.subject].attemptedActiveTimeSeconds += activeTimeSeconds;

        topicMap[topicKey].evaluated++;
        topicMap[topicKey].incorrect++;
        topicMap[topicKey].netMarks += earnedMarks;

        diffMap[difficulty].evaluated++;
        diffMap[difficulty].incorrect++;
        diffMap[difficulty].positiveMarks += partialPositive;
        diffMap[difficulty].marksLost += penaltyMarks;

        quadrant = activeTimeSeconds <= idealTimeSeconds ? 'wasted' : 'overtime_incorrect';

        const tag = resp.errorTag || null;
        if (tag) errorTagCounts[tag]++;
        else errorTagCounts.untagged++;
      }
    } else {
      unattempted++;
      subjectMap[q.subject].unattempted++;
      diffMap[difficulty].unattempted++;
      timeOnUnattemptedSeconds += activeTimeSeconds;
      quadrant = activeTimeSeconds >= 30 ? 'confused' : 'skipped_fast';
    }

    quadrants[quadrant]++;
    subjectMap[q.subject].quadrants[quadrant]++;

    const isPainful = difficulty === 'easy' && (status === 'incorrect' || (status === 'unattempted' && activeTimeSeconds >= 20));
    const isOutlier = activeTimeSeconds > idealTimeSeconds * 1.5 && activeTimeSeconds > 60;

    let correctAnswerDisplay = '—';
    if (q.answerType === 'mcq') {
      const optIdx = q.options.findIndex((o) => o.id === q.correctOptionId);
      correctAnswerDisplay = optIdx >= 0 ? `Option ${String.fromCharCode(65 + optIdx)}` : '—';
    } else if (q.answerType === 'numerical') {
      correctAnswerDisplay = q.correctValue !== null ? String(q.correctValue) : '—';
    } else {
      correctAnswerDisplay = 'Model Solution';
    }

    questionRows.push({
      questionId: q.id,
      questionNumber: idx + 1,
      subject: q.subject,
      topic: q.topic,
      section: q.section || (q.isBonus ? 'Bonus' : q.answerType === 'numerical' ? 'Section B' : 'Section A'),
      answerType: q.answerType,
      difficulty,
      status,
      isAttempted: isCommitted,
      isCommitted,
      earnedMarks,
      maxMarks: qMax,
      penaltyMarks,
      activeTimeMs,
      activeTimeSeconds,
      idealTimeSeconds,
      visitCount,
      answerChangeCount,
      quadrant,
      isPainful,
      isOutlier,
      errorTag: resp?.errorTag || null,
      errorNote: resp?.errorNote || '',
      userAnswer: resp?.answer || '',
      correctAnswerDisplay,
    });
  });

  // Strict reconciliation invariant: totalScore === positiveScore - marksLost
  positiveScore = Number(positiveScore.toFixed(2));
  marksLost = Number(marksLost.toFixed(2));
  const totalScore = Number((positiveScore - marksLost).toFixed(2));
  const scorePercentage = maxScore > 0 ? Number(((totalScore / maxScore) * 100).toFixed(2)) : 0;
  const accuracy = evaluatedAttempted > 0 ? Number(((correct / evaluatedAttempted) * 100).toFixed(2)) : 0;

  const totalWallClockSeconds =
    attempt.endTime && attempt.startTime
      ? Math.max(totalActiveTimeSeconds, Math.round((attempt.endTime - attempt.startTime) / 1000))
      : Math.max(totalActiveTimeSeconds, durationMinutes * 60 - attempt.timeLeftSeconds);

  const avgTimePerAttemptedSeconds = evaluatedAttempted > 0 ? Math.round((timeOnCorrectSeconds + timeOnIncorrectSeconds) / evaluatedAttempted) : 0;
  const avgTimePerQuestionSeconds = test.questions.length > 0 ? Math.round(totalActiveTimeSeconds / test.questions.length) : 0;

  const denomTime = Math.max(1, totalActiveTimeSeconds);
  const pctCorrectTime = Math.round((timeOnCorrectSeconds / denomTime) * 100);
  const pctIncorrectTime = Math.round((timeOnIncorrectSeconds / denomTime) * 100);
  const pctUnattTime = totalActiveTimeSeconds > 0 ? Math.max(0, 100 - pctCorrectTime - pctIncorrectTime) : 0;

  // Subjects list
  const subjects: SubjectAnalytics[] = Object.entries(subjectMap).map(([subject, s]) => {
    const cleanPos = Number(s.positiveScore.toFixed(2));
    const cleanLost = Number(s.marksLost.toFixed(2));
    const subScore = Number((cleanPos - cleanLost).toFixed(2));
    const subAcc = s.evaluated > 0 ? Number(((s.correct / s.evaluated) * 100).toFixed(2)) : 0;
    return {
      subject,
      totalQuestions: s.totalQuestions,
      attempted: s.attempted,
      correct: s.correct,
      incorrect: s.incorrect,
      unattempted: s.unattempted,
      positiveScore: cleanPos,
      marksLost: cleanLost,
      score: subScore,
      maxScore: s.maxScore,
      accuracy: subAcc,
      activeTimeSeconds: s.activeTimeSeconds,
      avgTimePerAttempted: s.evaluated > 0 ? Math.round(s.attemptedActiveTimeSeconds / s.evaluated) : 0,
      predictedSubjectPercentile:
        examType === 'jee-main' ? estimateJeeSubjectPercentile(subject, subScore, s.maxScore) : null,
      quadrants: s.quadrants,
    };
  });

  // Topics list
  const topics = Object.values(topicMap).map((t) => ({
    topic: t.topic,
    subject: t.subject,
    total: t.total,
    attempted: t.attempted,
    correct: t.correct,
    incorrect: t.incorrect,
    accuracy: t.evaluated > 0 ? Math.round((t.correct / t.evaluated) * 100) : 0,
    netMarks: t.netMarks,
    totalTimeSeconds: t.totalTimeSeconds,
  }));

  // Difficulty buckets
  const difficultyBuckets: DifficultyBucket[] = (['easy', 'medium', 'hard'] as DifficultyLevel[]).map((lvl) => {
    const d = diffMap[lvl];
    return {
      level: lvl,
      label: lvl === 'easy' ? 'Easy' : lvl === 'medium' ? 'Moderate' : 'Tough',
      total: d.total,
      attempted: d.attempted,
      correct: d.correct,
      incorrect: d.incorrect,
      unattempted: d.unattempted,
      accuracy: d.evaluated > 0 ? Number(((d.correct / d.evaluated) * 100).toFixed(1)) : 0,
      killRate: d.total > 0 ? Number(((d.correct / d.total) * 100).toFixed(1)) : 0,
      positiveMarks: d.positiveMarks,
      marksLost: d.marksLost,
      netMarks: Number((d.positiveMarks - d.marksLost).toFixed(2)),
      maxMarks: d.maxMarks,
      totalTimeSeconds: d.totalTimeSeconds,
      avgTimeSeconds: d.total > 0 ? Math.round(d.totalTimeSeconds / d.total) : 0,
    };
  });

  // 30-Minute Interval Stamina Curve (derived from telemetry timestamps or evenly mapped fallback)
  const intervalCount = Math.max(1, Math.min(8, Math.ceil(durationMinutes / 30)));
  const intervals: IntervalStaminaBucket[] = Array.from({ length: intervalCount }, (_, i) => ({
    index: i,
    label: `${i * 30}–${(i + 1) * 30}m`,
    startMinute: i * 30,
    endMinute: (i + 1) * 30,
    attempted: 0,
    correct: 0,
    incorrect: 0,
    accuracy: 0,
    activeTimeSeconds: 0,
    topperCorrect: QUIZRR_CBT_BENCHMARKS.topper.stamina30MinCorrect[i] ?? 9,
    medianCorrect: QUIZRR_CBT_BENCHMARKS.median.stamina30MinCorrect[i] ?? 4,
  }));

  const rowById = new Map(questionRows.map((r) => [r.questionId, r]));
  const hasActiveElapsedTimestamps =
    Object.keys(telemetry.lastAnsweredActiveElapsedMsByQuestion).length > 0;
  const hasTimestamps = Object.keys(telemetry.lastAnsweredAtByQuestion).length > 0;

  if (hasActiveElapsedTimestamps || hasTimestamps) {
    questionRows.forEach((row) => {
      if (!row.isAttempted) return;
      const activeElapsedMs = telemetry.lastAnsweredActiveElapsedMsByQuestion[row.questionId];
      const ansTs = telemetry.lastAnsweredAtByQuestion[row.questionId];
      const elapsedMin =
        activeElapsedMs !== undefined
          ? Math.max(0, activeElapsedMs / 60000)
          : ansTs
            ? Math.max(0, (ansTs - attempt.startTime) / 60000)
            : 0;
      const bucketIdx = Math.min(intervalCount - 1, Math.floor(elapsedMin / 30));
      const b = intervals[bucketIdx];
      b.attempted++;
      if (row.status === 'correct') b.correct++;
      else if (row.status === 'incorrect') b.incorrect++;
      b.activeTimeSeconds += row.activeTimeSeconds;
    });
  } else {
    // Graceful chronological cumulative-time placement for legacy attempts without event log
    let cumSec = 0;
    questionRows.forEach((row) => {
      const midSec = cumSec + row.activeTimeSeconds / 2;
      cumSec += row.activeTimeSeconds;
      const bucketIdx = Math.min(intervalCount - 1, Math.floor(midSec / 1800));
      const b = intervals[bucketIdx];
      b.activeTimeSeconds += row.activeTimeSeconds;
      if (row.isAttempted) {
        b.attempted++;
        if (row.status === 'correct') b.correct++;
        else if (row.status === 'incorrect') b.incorrect++;
      }
    });
  }

  intervals.forEach((b) => {
    const evalCount = b.correct + b.incorrect;
    b.accuracy = evalCount > 0 ? Math.round((b.correct / evalCount) * 100) : 0;
  });

  // Chronological Subject Movement blocks (active-time anchored so paused/hidden gaps never distort durations)
  const subjectMovement: SubjectMovementBlock[] = [];
  if (telemetry.subjectStints.length > 0) {
    const attributedQuestionIds = new Set<string>();
    const blocksReverse: SubjectMovementBlock[] = [];
    for (let idx = telemetry.subjectStints.length - 1; idx >= 0; idx--) {
      const stint = telemetry.subjectStints[idx];
      const startMinute = Math.max(0, Number((stint.activeStartMs / 60000).toFixed(2)));
      const endMinute = Math.max(startMinute, Number((stint.activeEndMs / 60000).toFixed(2)));
      let qAttempted = 0;
      let qCorrect = 0;
      let qIncorrect = 0;
      let netMarks = 0;

      stint.questionIds.forEach((qId) => {
        if (attributedQuestionIds.has(qId)) return;
        const row = rowById.get(qId);
        if (!row) return;
        attributedQuestionIds.add(qId);
        if (row.isAttempted) {
          qAttempted++;
          if (row.status === 'correct') qCorrect++;
          else if (row.status === 'incorrect') qIncorrect++;
          netMarks += row.earnedMarks;
        }
      });

      const activeDurSec = Math.max(0, Math.round(stint.activeDurationMs / 1000));
      blocksReverse.push({
        order: idx + 1,
        subject: stint.subject,
        startMinute,
        endMinute,
        durationSeconds: activeDurSec,
        questionsVisited: stint.questionIds.size,
        questionsAttempted: qAttempted,
        correct: qCorrect,
        incorrect: qIncorrect,
        netMarks: Number(netMarks.toFixed(2)),
      });
    }
    subjectMovement.push(...blocksReverse.reverse());
  } else {
    // Fallback for legacy attempts: sequential subject blocks based on activeTimeSeconds
    let cursorMin = 0;
    subjects.forEach((sub, idx) => {
      const durMin = Number((sub.activeTimeSeconds / 60).toFixed(1));
      subjectMovement.push({
        order: idx + 1,
        subject: sub.subject,
        startMinute: Number(cursorMin.toFixed(1)),
        endMinute: Number((cursorMin + durMin).toFixed(1)),
        durationSeconds: sub.activeTimeSeconds,
        questionsVisited: sub.attempted,
        questionsAttempted: sub.attempted,
        correct: sub.correct,
        incorrect: sub.incorrect,
        netMarks: sub.score,
      });
      cursorMin += durMin;
    });
  }

  // Benchmarks: JEE Main uses exact 2026 Atlas PDF data; non-JEE uses honest exam-native models
  const jeeProjection = examType === 'jee-main' ? estimateJeePercentile(totalScore, maxScore) : null;
  const nonJeeProjection =
    examType !== 'jee-main' ? evaluateNonJeeBenchmark(examType, totalScore, maxScore, accuracy) : null;

  return {
    attemptId: attempt.id,
    testId: attempt.testId,
    testName: attempt.testName,
    candidateName: attempt.candidateName,
    examType,
    examLabel,
    durationMinutes,

    totalQuestions: test.questions.length,
    attempted,
    evaluatedAttempted,
    correct,
    incorrect,
    unattempted,
    pendingSubjective,

    positiveScore,
    marksLost,
    totalScore,
    maxScore,
    scorePercentage,
    accuracy,

    totalActiveTimeMs,
    totalActiveTimeSeconds,
    totalWallClockSeconds,
    avgTimePerAttemptedSeconds,
    avgTimePerQuestionSeconds,
    moderateIdealTimeSeconds: idealTimeByDifficulty.medium,
    timeOnCorrectSeconds,
    timeOnIncorrectSeconds,
    timeOnUnattemptedSeconds,
    timeBudgetPct: {
      correct: pctCorrectTime,
      incorrect: pctIncorrectTime,
      unattempted: pctUnattTime,
    },

    totalAnswerChanges,
    markedForReviewCount,
    markedCorrectCount,
    tabSwitchCount: attempt.tabSwitchCount,

    jeeProjection,
    nonJeeProjection,

    questions: questionRows,
    subjects,
    topics,
    quadrants,
    painfulQuestions: questionRows.filter((q) => q.isPainful),
    errorTagCounts,
    intervals,
    difficultyBuckets,
    subjectMovement,
    subjectSwitchCount: Math.max(0, subjectMovement.length - 1),
  };
}

/**
 * Score Potential What-If Simulator (used in the Score Potential dashboard view).
 */
export interface ScorePotentialSimulationInput {
  fixErrorsPct: number; // 0..100 (% of incorrect answers turned into correct instead of wrong)
  avoidOvertimeWrong: boolean; // Convert overtime_incorrect to skipped (saves negative penalty)
  sweepSkippedEasyPct: number; // 0..100 (% of unattempted easy questions solved correctly)
  fixCalculationErrorsOnly?: boolean;
}

export interface ScorePotentialResult {
  currentScore: number;
  projectedScore: number;
  marksGain: number;
  fromErrorReduction: number;
  fromPenaltyAvoidance: number;
  fromEasySweep: number;
  projectedJee: JeePercentileEstimate | null;
  projectedNonJee: NonJeeBenchmarkResult | null;
}

export function simulateScorePotential(
  analytics: DerivedAttemptAnalytics,
  input: ScorePotentialSimulationInput
): ScorePotentialResult {
  const incorrectRows = analytics.questions.filter((q) => q.status === 'incorrect');
  const overtimeWrongRows = incorrectRows.filter((q) => q.quadrant === 'overtime_incorrect');
  const remainingWrongRows = input.avoidOvertimeWrong
    ? incorrectRows.filter((q) => q.quadrant !== 'overtime_incorrect')
    : incorrectRows;

  // 1. Avoiding overtime wrong answers recovers their penalty
  const fromPenaltyAvoidance = input.avoidOvertimeWrong
    ? Number(overtimeWrongRows.reduce((acc, r) => acc + r.penaltyMarks, 0).toFixed(2))
    : 0;

  // 2. Converting a % of incorrect answers to correct gains (maxMarks + penaltyMarks) each
  const eligibleErrors = input.fixCalculationErrorsOnly
    ? remainingWrongRows.filter((r) => r.errorTag === 'calculation_error' || r.errorTag === 'silly_mistake' || r.errorTag === 'misread_question')
    : remainingWrongRows;

  const avgSwingPerError =
    eligibleErrors.length > 0
      ? eligibleErrors.reduce((acc, r) => acc + r.maxMarks + r.penaltyMarks, 0) / eligibleErrors.length
      : 0;
  const fixedCount = Math.round((eligibleErrors.length * input.fixErrorsPct) / 100);
  const fromErrorReduction = Math.round(fixedCount * avgSwingPerError);

  // 3. Sweeping unattempted Easy questions
  const skippedEasyRows = analytics.questions.filter(
    (q) => q.difficulty === 'easy' && q.status === 'unattempted'
  );
  const avgEasyMarks =
    skippedEasyRows.length > 0
      ? skippedEasyRows.reduce((acc, r) => acc + r.maxMarks, 0) / skippedEasyRows.length
      : 0;
  const easyCaptured = Math.round((skippedEasyRows.length * input.sweepSkippedEasyPct) / 100);
  const fromEasySweep = Math.round(easyCaptured * avgEasyMarks);

  const rawGain = fromErrorReduction + fromPenaltyAvoidance + fromEasySweep;
  const projectedScore = Math.min(analytics.maxScore, Number((analytics.totalScore + rawGain).toFixed(2)));
  const marksGain = Number((projectedScore - analytics.totalScore).toFixed(2));

  const projectedJee =
    analytics.examType === 'jee-main' ? estimateJeePercentile(projectedScore, analytics.maxScore) : null;
  const projectedAccuracy =
    input.fixErrorsPct > 0 || input.avoidOvertimeWrong
      ? Math.min(99, analytics.accuracy + 10)
      : analytics.accuracy;
  const projectedNonJee =
    analytics.examType !== 'jee-main'
      ? evaluateNonJeeBenchmark(analytics.examType, projectedScore, analytics.maxScore, projectedAccuracy)
      : null;

  return {
    currentScore: analytics.totalScore,
    projectedScore,
    marksGain,
    fromErrorReduction,
    fromPenaltyAvoidance,
    fromEasySweep,
    projectedJee,
    projectedNonJee,
  };
}
