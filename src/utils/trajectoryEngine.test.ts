/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { Attempt, MarkingScheme, Question, Test } from '../types';
import {
  assignAttemptOrdinals,
  buildCrossAttemptTrajectory,
  formatAttemptSelectorLabel,
} from './trajectoryEngine';

const defaultScheme: MarkingScheme = {
  preset: 'jee-main',
  mcqPositive: 4,
  mcqNegative: -1,
  numericalPositive: 4,
  numericalNegative: -1,
  numericalNoNegative: false,
  subjectivePositive: 4,
  subjectiveNegative: 0,
};

function makeQuestions(testId: string): Question[] {
  return [
    {
      id: `${testId}-q1`,
      subject: 'Physics',
      topic: 'Kinematics',
      section: 'Section A',
      answerType: 'mcq',
      marks: 4,
      negativeMarks: -1,
      body: 'Q1 body',
      options: [
        { id: 'a', questionId: `${testId}-q1`, text: 'A', orderIndex: 0 },
        { id: 'b', questionId: `${testId}-q1`, text: 'B', orderIndex: 1 },
      ],
      correctOptionId: 'a',
      correctValue: null,
      tolerance: null,
      modelAnswer: null,
      difficulty: 'easy',
    },
    {
      id: `${testId}-q2`,
      subject: 'Mathematics',
      topic: 'Calculus',
      section: 'Section A',
      answerType: 'mcq',
      marks: 4,
      negativeMarks: -1,
      body: 'Q2 body',
      options: [
        { id: 'a', questionId: `${testId}-q2`, text: 'A', orderIndex: 0 },
        { id: 'b', questionId: `${testId}-q2`, text: 'B', orderIndex: 1 },
      ],
      correctOptionId: 'b',
      correctValue: null,
      tolerance: null,
      modelAnswer: null,
      difficulty: 'medium',
    },
  ];
}

function makeTest(id: string, name: string): Test {
  return {
    id,
    name,
    questions: makeQuestions(id),
    createdAt: 1700000000000,
    examConfig: {
      examType: 'jee-main',
      examLabel: 'JEE Main',
      durationMinutes: 180,
      hasBonusSection: false,
      bonusQuestionCount: 0,
    },
    defaultMarkingScheme: defaultScheme,
  };
}

function makeAttempt(
  id: string,
  testObj: Test,
  startTime: number,
  q1Ans: string,
  q2Ans: string,
  isSubmitted = true
): Attempt {
  const q1 = testObj.questions[0];
  const q2 = testObj.questions[1];
  const q1Correct = q1Ans === '' ? null : q1Ans === q1.correctOptionId;
  const q2Correct = q2Ans === '' ? null : q2Ans === q2.correctOptionId;

  return {
    id,
    testId: testObj.id,
    testName: testObj.name,
    candidateName: 'Aarav',
    startTime,
    endTime: startTime + 60000,
    timeLeftSeconds: 10000,
    examEndTimestamp: startTime + 180 * 60 * 1000,
    tabSwitchCount: 0,
    responses: {
      [q1.id]: {
        questionId: q1.id,
        answer: q1Ans,
        timeSpentSeconds: 30,
        activeTimeMs: 30000,
        isMarkedForReview: false,
        isAnswered: q1Ans !== '',
        state: q1Ans !== '' ? 'ANSWERED' : 'NOT_ANSWERED',
        isCorrect: q1Correct,
        earnedMarks: q1Correct === true ? 4 : q1Correct === false ? -1 : 0,
        selfAssessment: null,
      },
      [q2.id]: {
        questionId: q2.id,
        answer: q2Ans,
        timeSpentSeconds: 40,
        activeTimeMs: 40000,
        isMarkedForReview: false,
        isAnswered: q2Ans !== '',
        state: q2Ans !== '' ? 'ANSWERED' : 'NOT_ANSWERED',
        isCorrect: q2Correct,
        earnedMarks: q2Correct === true ? 4 : q2Correct === false ? -1 : 0,
        selfAssessment: null,
      },
    },
    markingScheme: defaultScheme,
    examConfig: testObj.examConfig,
    isSubmitted,
  };
}

test('assignAttemptOrdinals numbers repeated attempts chronologically per paper and skips drafts', () => {
  const t1 = makeTest('t1', 'BITSAT 2023 Session 1');
  const t2 = makeTest('t2', 'JEE Main 2025 Shift 1');

  const attempts = [
    makeAttempt('a-t1-second', t1, 2000, 'a', 'b'),
    makeAttempt('a-t1-first', t1, 1000, 'a', 'a'),
    makeAttempt('a-t2-only', t2, 1500, 'a', ''),
    makeAttempt('a-t1-draft', t1, 3000, '', '', false),
  ];

  const ordinals = assignAttemptOrdinals(attempts);
  assert.equal(ordinals['a-t1-first'].attemptNumber, 1);
  assert.equal(ordinals['a-t1-first'].totalAttemptsForTest, 2);
  assert.equal(ordinals['a-t1-first'].isRepeatAttempt, true);
  assert.equal(ordinals['a-t1-first'].previousAttemptId, null);

  assert.equal(ordinals['a-t1-second'].attemptNumber, 2);
  assert.equal(ordinals['a-t1-second'].totalAttemptsForTest, 2);
  assert.equal(ordinals['a-t1-second'].previousAttemptId, 'a-t1-first');

  assert.equal(ordinals['a-t2-only'].attemptNumber, 1);
  assert.equal(ordinals['a-t2-only'].totalAttemptsForTest, 1);
  assert.equal(ordinals['a-t2-only'].isRepeatAttempt, false);

  assert.equal(ordinals['a-t1-draft'], undefined);
});

test('buildCrossAttemptTrajectory computes same-paper deltas, comparison groups, and Test Arena memory stats', () => {
  const t1 = makeTest('t1', 'BITSAT 2023 Session 1');
  const t2 = makeTest('t2', 'JEE Main 2025 Shift 1');

  // Attempt 1 on t1: Q1 right (+4), Q2 wrong (-1) => score 3/8, acc 50%
  const a1 = makeAttempt('a1', t1, 1700001000000, 'a', 'a');
  // Attempt 1 on t2: Q1 right (+4), Q2 skipped (0) => score 4/8, acc 100%
  const a2 = makeAttempt('a2', t2, 1700002000000, 'a', '');
  // Attempt 2 on t1: Q1 right (+4), Q2 right (+4) => score 8/8, acc 100%
  const a3 = makeAttempt('a3', t1, 1700003000000, 'a', 'b');

  const traj = buildCrossAttemptTrajectory([a3, a1, a2], [t1, t2]);

  assert.equal(traj.totalAttempts, 3);
  assert.equal(traj.uniquePapersAttempted, 2);
  assert.equal(traj.reattemptedPaperCount, 1);

  // Chronological order: a1 -> a2 -> a3
  assert.deepEqual(
    traj.points.map((p) => p.attemptId),
    ['a1', 'a2', 'a3']
  );

  // Same-paper delta on a3 vs a1
  const p3 = traj.pointsByAttemptId['a3'];
  assert.equal(p3.attemptNumber, 2);
  assert.equal(p3.totalAttemptsForTest, 2);
  assert.equal(p3.samePaperScoreDelta, 5); // 8 - 3
  assert.equal(p3.samePaperAccuracyDelta, 50); // 100 - 50

  // Comparison group for t1
  assert.equal(traj.samePaperGroups.length, 1);
  assert.equal(traj.samePaperGroups[0].testId, 't1');
  assert.equal(traj.samePaperGroups[0].attemptCount, 2);
  assert.equal(traj.samePaperGroups[0].bestScore, 8);
  assert.equal(traj.samePaperGroups[0].latestVsFirstScoreDelta, 5);

  // Test Arena memory summary
  assert.equal(traj.paperStatsByTestId['t1'].attemptCount, 2);
  assert.equal(traj.paperStatsByTestId['t1'].bestScore, 8);
  assert.equal(traj.paperStatsByTestId['t2'].attemptCount, 1);
  assert.equal(traj.paperStatsByTestId['t2'].bestScore, 4);
});

test('formatAttemptSelectorLabel adds clear #N/M prefix when a paper is attempted multiple times', () => {
  const t1 = makeTest('t1', 'BITSAT 2023 Session 1');
  const a1 = makeAttempt('a1', t1, 1700001000000, 'a', 'a');
  const a2 = makeAttempt('a2', t1, 1700002000000, 'a', 'b');
  const ordinals = assignAttemptOrdinals([a1, a2]);

  const l1 = formatAttemptSelectorLabel(a1, ordinals['a1']);
  const l2 = formatAttemptSelectorLabel(a2, ordinals['a2']);

  assert.equal(l1.startsWith('#1/2 · '), true);
  assert.equal(l2.startsWith('#2/2 · '), true);
  assert.notEqual(l1, l2);
});

test('CORE-14: same-paper pct and accuracy deltas match rounded point values without ±0.1 drift', () => {
  const t3: Test = {
    id: 't3',
    name: 'Rounding Check',
    questions: [0, 1, 2].map((i) => ({
      id: `t3-q${i}`,
      subject: 'Physics',
      topic: 'Optics',
      section: 'Section A',
      answerType: 'mcq' as const,
      marks: 4,
      negativeMarks: -1,
      body: `Q${i}`,
      options: [
        { id: 'a', questionId: `t3-q${i}`, text: 'A', orderIndex: 0 },
        { id: 'b', questionId: `t3-q${i}`, text: 'B', orderIndex: 1 },
      ],
      correctOptionId: 'a',
      correctValue: null,
      tolerance: null,
      modelAnswer: null,
      difficulty: 'easy' as const,
    })),
    createdAt: 1700000000000,
    examConfig: {
      examType: 'jee-main',
      examLabel: 'JEE Main',
      durationMinutes: 180,
      hasBonusSection: false,
      bonusQuestionCount: 0,
    },
    defaultMarkingScheme: defaultScheme,
  };

  const make3QAttempt = (id: string, startTime: number, answers: string[]): Attempt => ({
    id,
    testId: t3.id,
    testName: t3.name,
    candidateName: 'Aarav',
    startTime,
    endTime: startTime + 60000,
    timeLeftSeconds: 10000,
    examEndTimestamp: startTime + 180 * 60 * 1000,
    tabSwitchCount: 0,
    responses: Object.fromEntries(
      t3.questions.map((q, i) => {
        const ans = answers[i];
        const ok = ans === '' ? null : ans === 'a';
        return [
          q.id,
          {
            questionId: q.id,
            answer: ans,
            timeSpentSeconds: 10,
            activeTimeMs: 10000,
            isMarkedForReview: false,
            isAnswered: ans !== '',
            state: ans !== '' ? 'ANSWERED' : 'NOT_ANSWERED',
            isCorrect: ok,
            earnedMarks: ok === true ? 4 : ok === false ? -1 : 0,
            selfAssessment: null,
          },
        ];
      })
    ),
    markingScheme: defaultScheme,
    examConfig: t3.examConfig,
    isSubmitted: true,
  });

  // 1/3 correct = 33.33% -> round1 = 33.3; 2/3 correct = 66.67% -> round1 = 66.7
  // Note: 66.67 - 33.33 = 33.34 -> round1 = 33.3, whereas 66.7 - 33.3 = 33.4!
  const a1 = make3QAttempt('r1', 1000, ['a', 'b', 'b']); // 1/3 evaluated = 33.33%
  const a2 = make3QAttempt('r2', 2000, ['a', 'a', 'b']); // 2/3 evaluated = 66.67%
  const traj = buildCrossAttemptTrajectory([a1, a2], [t3]);
  const p1 = traj.pointsByAttemptId['r1'];
  const p2 = traj.pointsByAttemptId['r2'];
  assert.equal(p2.samePaperAccuracyDelta, Number((p2.accuracy - p1.accuracy).toFixed(1)));
  assert.equal(p2.samePaperScorePctDelta, Number((p2.scorePct - p1.scorePct).toFixed(1)));
});

