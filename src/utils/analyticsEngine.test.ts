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

