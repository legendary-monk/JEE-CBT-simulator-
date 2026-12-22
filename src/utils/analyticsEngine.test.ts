import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deriveAttemptAnalytics,
  deriveTelemetryStatsFromEvents,
  estimateJeePercentile,
  simulateScorePotential,
} from './analyticsEngine';
import { Attempt, MarkingScheme, Question, TelemetryEvent, Test } from '../types';

const JEE_SCHEME: MarkingScheme = {
  preset: 'jee-main',
  mcqPositive: 4,
  mcqNegative: -1,
  numericalPositive: 4,
  numericalNegative: -1,
  numericalNoNegative: false,
  subjectivePositive: 4,
  subjectiveNegative: 0,
};

test('telemetry derivation accurately sums revisits and excludes tab-hidden intervals', () => {
  const base = 1700000000000;
  const events: TelemetryEvent[] = [
    { type: 'exam_start', timestamp: base },
    { type: 'question_enter', timestamp: base, questionId: 'Q1', subject: 'Physics' },
    // 40s active on Q1, then tab hidden for 60s, then 20s more active on Q1 -> 60s total on visit 1
    { type: 'tab_hidden', timestamp: base + 40_000 },
    { type: 'tab_visible', timestamp: base + 100_000 },
    { type: 'question_enter', timestamp: base + 120_000, questionId: 'Q2', subject: 'Chemistry' },
    // 30s on Q2
    { type: 'answer_select', timestamp: base + 135_000, questionId: 'Q2', value: 'Q2-opt-0' },
    { type: 'answer_select', timestamp: base + 145_000, questionId: 'Q2', value: 'Q2-opt-1', previousValue: 'Q2-opt-0' },
    // Revisit Q1 for 25s -> total Q1 = 85s, visits = 2
    { type: 'question_enter', timestamp: base + 150_000, questionId: 'Q1', subject: 'Physics' },
    { type: 'exam_submit', timestamp: base + 175_000 },
  ];

  const stats = deriveTelemetryStatsFromEvents(events);
  assert.equal(stats.activeTimeMsByQuestion['Q1'], 85_000);
  assert.equal(stats.activeTimeMsByQuestion['Q2'], 30_000);
  assert.equal(stats.visitCountByQuestion['Q1'], 2);
  assert.equal(stats.visitCountByQuestion['Q2'], 1);
  assert.equal(stats.answerChangesByQuestion['Q2'], 1);
  assert.equal(stats.subjectStints.length, 3); // Physics -> Chemistry -> Physics
});

test('all dashboard metrics reconcile 100% mathematically against raw attempt log', () => {
  const questions: Question[] = [
    {
      id: 'Q1', subject: 'Physics', topic: 'Electrostatics', answerType: 'mcq', marks: 4,
      body: 'Q1', options: [{ id: 'Q1-opt-0', questionId: 'Q1', text: 'A', orderIndex: 0 }],
      correctOptionId: 'Q1-opt-0', correctValue: null, tolerance: null, modelAnswer: null, difficulty: 'easy',
    },
    {
      id: 'Q2', subject: 'Chemistry', topic: 'Solutions', answerType: 'mcq', marks: 4,
      body: 'Q2', options: [{ id: 'Q2-opt-0', questionId: 'Q2', text: 'A', orderIndex: 0 }, { id: 'Q2-opt-1', questionId: 'Q2', text: 'B', orderIndex: 1 }],
      correctOptionId: 'Q2-opt-0', correctValue: null, tolerance: null, modelAnswer: null, difficulty: 'easy',
    },
    {
      id: 'Q3', subject: 'Mathematics', topic: 'Determinants', answerType: 'numerical', marks: 4,
      body: 'Q3', options: [], correctOptionId: null, correctValue: 5, tolerance: 0, modelAnswer: null, difficulty: 'hard',
    },
    {
      id: 'Q4', subject: 'Physics', topic: 'Optics', answerType: 'mcq', marks: 4,
      body: 'Q4', options: [{ id: 'Q4-opt-0', questionId: 'Q4', text: 'A', orderIndex: 0 }],
      correctOptionId: 'Q4-opt-0', correctValue: null, tolerance: null, modelAnswer: null, difficulty: 'easy',
    },
  ];

  const mockTest: Test = {
    id: 't1',
    name: 'Reconciliation Test',
    questions,
    createdAt: 1700000000000,
    examConfig: { examType: 'jee-main', examLabel: 'JEE Main 2027', durationMinutes: 180, hasBonusSection: false, bonusQuestionCount: 0 },
  };

  const base = 1700000000000;
  const attempt: Attempt = {
    id: 'a1',
    testId: 't1',
    testName: 'Reconciliation Test',
    candidateName: 'Tester',
    startTime: base,
    endTime: base + 300_000,
    timeLeftSeconds: 180 * 60 - 300,
    examEndTimestamp: base + 180 * 60_000,
    markingScheme: JEE_SCHEME,
    examConfig: mockTest.examConfig,
    isSubmitted: true,
    tabSwitchCount: 0,
    telemetryEvents: [
      { type: 'exam_start', timestamp: base },
      { type: 'question_enter', timestamp: base, questionId: 'Q1', subject: 'Physics' },
      { type: 'answer_save', timestamp: base + 50_000, questionId: 'Q1', value: 'Q1-opt-0' },
      { type: 'question_enter', timestamp: base + 50_000, questionId: 'Q2', subject: 'Chemistry' },
      { type: 'answer_save', timestamp: base + 100_000, questionId: 'Q2', value: 'Q2-opt-1' },
      { type: 'question_enter', timestamp: base + 100_000, questionId: 'Q3', subject: 'Mathematics' },
      { type: 'answer_save', timestamp: base + 260_000, questionId: 'Q3', value: '5' },
      { type: 'question_enter', timestamp: base + 260_000, questionId: 'Q4', subject: 'Physics' },
      { type: 'exam_submit', timestamp: base + 300_000 },
    ],
    responses: {
      Q1: { questionId: 'Q1', answer: 'Q1-opt-0', timeSpentSeconds: 50, isMarkedForReview: false, isAnswered: true, state: 'ANSWERED', isCorrect: true, earnedMarks: 4, selfAssessment: null },
      Q2: { questionId: 'Q2', answer: 'Q2-opt-1', timeSpentSeconds: 50, isMarkedForReview: false, isAnswered: true, state: 'ANSWERED', isCorrect: false, earnedMarks: -1, selfAssessment: null, errorTag: 'calculation_error' },
      Q3: { questionId: 'Q3', answer: '5', timeSpentSeconds: 160, isMarkedForReview: false, isAnswered: true, state: 'ANSWERED', isCorrect: true, earnedMarks: 4, selfAssessment: null },
      // Q4 has uncommitted draft text (NOT_ANSWERED) -> must NOT count as attempted!
      Q4: { questionId: 'Q4', answer: '', timeSpentSeconds: 40, isMarkedForReview: false, isAnswered: false, state: 'NOT_ANSWERED', isCorrect: false, earnedMarks: 0, selfAssessment: null },
    },
  };

  const analytics = deriveAttemptAnalytics(attempt, mockTest);

  // Strict reconciliation assertions
  assert.equal(analytics.totalQuestions, 4);
  assert.equal(analytics.attempted, 3);
  assert.equal(analytics.unattempted, 1);
  assert.equal(analytics.attempted + analytics.unattempted, analytics.totalQuestions);
  assert.equal(analytics.correct, 2);
  assert.equal(analytics.incorrect, 1);
  assert.equal(analytics.correct + analytics.incorrect, analytics.attempted);

  assert.equal(analytics.positiveScore, 8);
  assert.equal(analytics.marksLost, 1);
  assert.equal(analytics.totalScore, 7);
  assert.equal(analytics.positiveScore - analytics.marksLost, analytics.totalScore);
  assert.equal(analytics.accuracy, 66.67);

  // Active time reconciliation
  assert.equal(analytics.totalActiveTimeSeconds, 300);
  assert.equal(analytics.timeOnCorrectSeconds + analytics.timeOnIncorrectSeconds + analytics.timeOnUnattemptedSeconds, 300);

  // Quadrants
  assert.equal(analytics.quadrants.perfect, 2); // Q1 (50s <= 75s), Q3 (160s <= 210s)
  assert.equal(analytics.quadrants.wasted, 1); // Q2 (50s <= 75s, wrong)
  assert.equal(analytics.quadrants.confused, 1); // Q4 (40s >= 30s, unattempted)

  // Score potential simulation: fixing 100% errors adds +5 (4+1), sweeping 100% easy skipped adds +4 -> 7 + 9 = 16
  const sim = simulateScorePotential(analytics, {
    fixErrorsPct: 100,
    avoidOvertimeWrong: false,
    sweepSkippedEasyPct: 100,
  });
  assert.equal(sim.projectedScore, 16);
  assert.equal(sim.marksGain, 9);
});

test('JEE Main 2026 Atlas percentile estimator matches PDF ground truth curves', () => {
  // Jan 2026 mean 99.0%ile = 161.7 marks -> AIR ~15,380 (PDF: 15,498-16,000)
  const p99 = estimateJeePercentile(161.7, 300);
  assert.ok(Math.abs(p99.meanPercentile - 99.0) < 0.05, `Expected ~99.0, got ${p99.meanPercentile}`);
  assert.equal(p99.clearsGeneralCutoff, true);

  // Jan 2026 mean 99.9%ile = 226.1 marks
  const p999 = estimateJeePercentile(226.1, 300);
  assert.ok(Math.abs(p999.meanPercentile - 99.9) < 0.05, `Expected ~99.9, got ${p999.meanPercentile}`);

  // Jan 2026 mean 95.0%ile = 106.4 marks
  const p95 = estimateJeePercentile(106.4, 300);
  assert.ok(Math.abs(p95.meanPercentile - 95.0) < 0.1, `Expected ~95.0, got ${p95.meanPercentile}`);

  // 140/300 (Screenshot benchmark!) -> ~98.1%ile in 2026 Jan mean, ~96.5-97.5%ile in April
  const p140 = estimateJeePercentile(140, 300);
  assert.ok(p140.meanPercentile > 97.5 && p140.meanPercentile < 98.5);
});

test('telemetry isolates session_pause/session_resume and prevents double-counting on subject_switch and StrictMode duplicate enters', () => {
  const base = 1700000000000;
  const events: TelemetryEvent[] = [
    { type: 'exam_start', timestamp: base },
    // Simulate React StrictMode duplicate question_enter 15ms apart
    { type: 'question_enter', timestamp: base, questionId: 'Q1', subject: 'Physics' },
    { type: 'question_enter', timestamp: base + 15, questionId: 'Q1', subject: 'Physics' },
    // Spend 12s on Q1, then pause for 2 full hours (7,200,000ms)
    { type: 'question_leave', timestamp: base + 12_000, questionId: 'Q1', subject: 'Physics' },
    { type: 'session_pause', timestamp: base + 12_000, questionId: 'Q1', subject: 'Physics' },
    { type: 'session_resume', timestamp: base + 7_212_000, questionId: 'Q1', subject: 'Physics' },
    { type: 'question_enter', timestamp: base + 7_212_000, questionId: 'Q1', subject: 'Physics' },
    // Spend 8s more on Q1 after resume -> Q1 total must be exactly 20,000ms (NOT 7,220,000ms!)
    { type: 'subject_switch', timestamp: base + 7_220_000, questionId: 'Q2', subject: 'Chemistry' },
    { type: 'question_leave', timestamp: base + 7_220_000, questionId: 'Q1', subject: 'Physics' },
    { type: 'question_enter', timestamp: base + 7_220_000, questionId: 'Q2', subject: 'Chemistry' },
    // Spend 15s on Q2, save answer at active elapsed 35s
    { type: 'answer_save', timestamp: base + 7_235_000, questionId: 'Q2', value: 'Q2-opt-0' },
    { type: 'question_leave', timestamp: base + 7_235_000, questionId: 'Q2', subject: 'Chemistry' },
    { type: 'exam_submit', timestamp: base + 7_235_000 },
  ];

  const stats = deriveTelemetryStatsFromEvents(events);
  assert.equal(stats.activeTimeMsByQuestion['Q1'], 20_000);
  assert.equal(stats.activeTimeMsByQuestion['Q2'], 15_000);
  // StrictMode duplicate enter must NOT inflate visit count
  assert.equal(stats.visitCountByQuestion['Q1'], 2); // initial visit + post-resume visit
  assert.equal(stats.visitCountByQuestion['Q2'], 1);
  // Active elapsed time at Q2 answer save must exclude the 2-hour pause (20s + 15s = 35s)
  assert.equal(stats.lastAnsweredActiveElapsedMsByQuestion['Q2'], 35_000);
  // Subject stints must exclude the 2-hour pause gap
  assert.equal(stats.subjectStints.length, 2);
  assert.equal(stats.subjectStints[0].subject, 'Physics');
  assert.equal(stats.subjectStints[0].activeDurationMs, 20_000);
  assert.equal(stats.subjectStints[1].subject, 'Chemistry');
  assert.equal(stats.subjectStints[1].activeDurationMs, 15_000);
});

test('exam-calibrated ideal time thresholds adapt cleanly for BITSAT, KCET, and JEE Main', async () => {
  const { getIdealTimeByDifficulty } = await import('./analyticsEngine');
  assert.deepEqual(getIdealTimeByDifficulty('jee-main', 180, 75), {
    easy: 75,
    medium: 135,
    hard: 210,
  });
  assert.deepEqual(getIdealTimeByDifficulty('bitsat', 180, 130), {
    easy: 45,
    medium: 80,
    hard: 120,
  });
  assert.deepEqual(getIdealTimeByDifficulty('kcet', 180, 180), {
    easy: 45,
    medium: 75,
    hard: 110,
  });
});

test('CORE-2/19: percentile curve is continuous and monotonic below floor and capped at 300 in April curve', () => {
  const scores = [-30, -10, 0, 1, 5, 18, 35, 55, 79, 80, 120, 220, 290, 300];
  let prevMean = -Infinity;
  let prevApr = -Infinity;
  for (const s of scores) {
    const est = estimateJeePercentile(s, 300);
    assert.ok(est.meanPercentile >= prevMean, `Non-monotonic mean percentile at ${s}: ${est.meanPercentile} < ${prevMean}`);
    assert.ok(est.aprMeanPercentile >= prevApr, `Non-monotonic apr percentile at ${s}: ${est.aprMeanPercentile} < ${prevApr}`);
    prevMean = est.meanPercentile;
    prevApr = est.aprMeanPercentile;
  }
  const p0 = estimateJeePercentile(0, 300);
  const p1 = estimateJeePercentile(1, 300);
  assert.ok(p1.meanPercentile >= p0.meanPercentile, `Expected 1 mark (${p1.meanPercentile}) >= 0 marks (${p0.meanPercentile})`);
});

test('CORE-18: question_enter while paused and tab-hidden preserves pausedSinceTs for remaining hidden time', () => {
  const base = 1700000000000;
  const events: TelemetryEvent[] = [
    { type: 'exam_start', timestamp: base },
    { type: 'question_enter', timestamp: base, questionId: 'Q1', subject: 'Physics' },
    { type: 'session_pause', timestamp: base + 10_000, questionId: 'Q1', subject: 'Physics' },
    { type: 'tab_hidden', timestamp: base + 20_000 },
    // question_enter clears isSessionPaused at +30s while tab is still hidden until +80s
    { type: 'question_enter', timestamp: base + 30_000, questionId: 'Q2', subject: 'Chemistry' },
    { type: 'tab_visible', timestamp: base + 80_000 },
    { type: 'exam_submit', timestamp: base + 90_000 },
  ];
  const stats = deriveTelemetryStatsFromEvents(events);
  // Total paused/hidden span is [10s, 80s] = 70s
  assert.equal(stats.totalPausedMs, 70_000);
  assert.equal(stats.activeTimeMsByQuestion['Q1'], 10_000);
  assert.equal(stats.activeTimeMsByQuestion['Q2'], 10_000);
});

test('CORE-5/8/9/10/11: partial credit, avgTimePerAttempted, stint deduplication, and Score Potential clamping', () => {
  const questions: Question[] = [
    {
      id: 'Q1', subject: 'Physics', topic: 'Mechanics', answerType: 'mcq', marks: 4, negativeMarks: -1,
      body: 'Q1', options: [{ id: 'a', questionId: 'Q1', text: 'A', orderIndex: 0 }],
      correctOptionId: 'a', correctValue: null, tolerance: null, modelAnswer: null, difficulty: 'easy',
    },
    {
      id: 'Q2', subject: 'Physics', topic: 'Optics', answerType: 'mcq', marks: 4, negativeMarks: -1,
      body: 'Q2', options: [{ id: 'a', questionId: 'Q2', text: 'A', orderIndex: 0 }],
      correctOptionId: 'a', correctValue: null, tolerance: null, modelAnswer: null, difficulty: 'medium',
    },
    {
      id: 'Q3', subject: 'Chemistry', topic: 'Bonding', answerType: 'subjective', marks: 4, negativeMarks: 0,
      body: 'Q3', options: [], correctOptionId: null, correctValue: null, tolerance: null, modelAnswer: 'Ans', difficulty: 'hard',
    },
  ];
  const testObj: Test = {
    id: 't-adv',
    name: 'Edge Case Test',
    questions,
    createdAt: 1700000000000,
    examConfig: { examType: 'jee-advanced', examLabel: 'JEE Advanced', durationMinutes: 180, hasBonusSection: false, bonusQuestionCount: 0 },
  };
  const base = 1700000000000;
  const attempt: Attempt = {
    id: 'a-adv',
    testId: 't-adv',
    testName: 'Edge Case Test',
    candidateName: 'Tester',
    startTime: base,
    endTime: base + 300_000,
    timeLeftSeconds: 180 * 60 - 300,
    examEndTimestamp: base + 180 * 60_000,
    markingScheme: JEE_SCHEME,
    examConfig: testObj.examConfig,
    isSubmitted: true,
    tabSwitchCount: 0,
    telemetryEvents: [
      { type: 'exam_start', timestamp: base },
      // Stint 1 (Physics): visit Q1 for 40s
      { type: 'question_enter', timestamp: base, questionId: 'Q1', subject: 'Physics' },
      { type: 'answer_save', timestamp: base + 40_000, questionId: 'Q1', value: 'b' },
      // Stint 2 (Chemistry): visit Q3 for 100s
      { type: 'question_enter', timestamp: base + 40_000, questionId: 'Q3', subject: 'Chemistry' },
      { type: 'answer_save', timestamp: base + 140_000, questionId: 'Q3', value: 'draft' },
      // Stint 3 (Physics): revisit Q1 for 20s and Q2 (unattempted) for 140s
      { type: 'question_enter', timestamp: base + 140_000, questionId: 'Q1', subject: 'Physics' },
      { type: 'question_enter', timestamp: base + 160_000, questionId: 'Q2', subject: 'Physics' },
      { type: 'exam_submit', timestamp: base + 300_000 },
    ],
    responses: {
      // Partial credit (+2) on a question marked isCorrect: false
      Q1: { questionId: 'Q1', answer: 'b', timeSpentSeconds: 60, isMarkedForReview: false, isAnswered: true, state: 'ANSWERED', isCorrect: false, earnedMarks: 2, selfAssessment: null },
      // Unattempted Q2 with 140s spent must not inflate avgTimePerAttempted
      Q2: { questionId: 'Q2', answer: '', timeSpentSeconds: 140, isMarkedForReview: false, isAnswered: false, state: 'NOT_ANSWERED', isCorrect: null, earnedMarks: 0, selfAssessment: null },
      // Pending subjective Q3 with 100s spent must not dilute avgTimePerAttemptedSeconds
      Q3: { questionId: 'Q3', answer: 'draft', timeSpentSeconds: 100, isMarkedForReview: false, isAnswered: true, state: 'ANSWERED', isCorrect: null, earnedMarks: 0, selfAssessment: null },
    },
  };

  const analytics = deriveAttemptAnalytics(attempt, testObj);
  // CORE-8: partial credit reflected in positiveScore and reconciles
  assert.equal(analytics.positiveScore, 2);
  assert.equal(analytics.marksLost, 0);
  assert.equal(analytics.totalScore, 2);
  assert.equal(analytics.subjects.find((s) => s.subject === 'Physics')?.positiveScore, 2);
  assert.equal(analytics.difficultyBuckets.find((d) => d.level === 'easy')?.positiveMarks, 2);

  // CORE-9 & CORE-5: only evaluated Q1 (60s) enters avg time per attempted
  assert.equal(analytics.avgTimePerAttemptedSeconds, 60);
  assert.equal(analytics.subjects.find((s) => s.subject === 'Physics')?.avgTimePerAttempted, 60);

  // CORE-10: Q1 is attributed only to its last stint (Stint 3), not double-counted in Stint 1
  assert.equal(analytics.subjectMovement.length, 3);
  assert.equal(analytics.subjectMovement[0].questionsAttempted, 0);
  assert.equal(analytics.subjectMovement[0].netMarks, 0);
  assert.equal(analytics.subjectMovement[2].questionsAttempted, 1);
  assert.equal(analytics.subjectMovement[2].netMarks, 2);

  // CORE-11: non-JEE accuracy stays unchanged when fixErrorsPct === 0 && !avoidOvertimeWrong
  const simNoFix = simulateScorePotential(analytics, {
    fixErrorsPct: 0,
    avoidOvertimeWrong: false,
    sweepSkippedEasyPct: 0,
  });
  assert.equal(simNoFix.marksGain, 0);
  assert.equal(simNoFix.projectedScore, 2);
  const simCapped = simulateScorePotential(analytics, {
    fixErrorsPct: 100,
    avoidOvertimeWrong: false,
    sweepSkippedEasyPct: 100,
  });
  assert.equal(simCapped.marksGain, Number((simCapped.projectedScore - analytics.totalScore).toFixed(2)));
});
