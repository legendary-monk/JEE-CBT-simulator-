/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { Question, QuestionResponse } from '../types';
import { evaluateQuestionInspection } from './questionInspector';

const sampleMcq: Question = {
  id: 'q1',
  subject: 'Physics',
  topic: 'Units & Dimensions',
  section: 'Section A',
  answerType: 'mcq',
  marks: 4,
  negativeMarks: -1,
  body: 'What is the SI unit of force?',
  options: [
    { id: 'opt-a', questionId: 'q1', text: 'Joule', orderIndex: 0 },
    { id: 'opt-b', questionId: 'q1', text: 'Newton', orderIndex: 1 },
    { id: 'opt-c', questionId: 'q1', text: 'Watt', orderIndex: 2 },
    { id: 'opt-d', questionId: 'q1', text: 'Pascal', orderIndex: 3 },
  ],
  correctOptionId: 'opt-b',
  correctValue: null,
  tolerance: null,
  modelAnswer: null,
  difficulty: 'easy',
};

function makeResponse(overrides: Partial<QuestionResponse>): QuestionResponse {
  return {
    questionId: 'q1',
    answer: '',
    timeSpentSeconds: 15,
    isMarkedForReview: false,
    isAnswered: false,
    state: 'NOT_VISITED',
    isCorrect: null,
    earnedMarks: 0,
    selfAssessment: null,
    ...overrides,
  };
}

test('correct MCQ answer highlights only right option green and displays Right!! with right option', () => {
  const res = evaluateQuestionInspection(
    sampleMcq,
    makeResponse({
      answer: 'opt-b',
      isAnswered: true,
      state: 'ANSWERED',
      isCorrect: true,
      earnedMarks: 4,
    })
  );

  assert.equal(res.verdict, 'right');
  assert.equal(res.verdictTitle, 'Right!!');
  assert.equal(res.verdictDetail, 'Right option: Option B');
  assert.deepEqual(
    res.options.map((o) => o.tone),
    ['neutral', 'correct', 'neutral', 'neutral']
  );
  assert.equal(res.options.some((o) => o.tone === 'wrong'), false);
});

test('wrong MCQ answer highlights chosen option red and right option green with Answered incorrectly', () => {
  const res = evaluateQuestionInspection(
    sampleMcq,
    makeResponse({
      answer: 'opt-a',
      isAnswered: true,
      state: 'ANSWERED',
      isCorrect: false,
      earnedMarks: -1,
    })
  );

  assert.equal(res.verdict, 'incorrect');
  assert.equal(res.verdictTitle, 'Answered incorrectly');
  assert.equal(res.verdictDetail, 'Your choice: Option A · Right option: Option B');
  assert.deepEqual(
    res.options.map((o) => o.tone),
    ['wrong', 'correct', 'neutral', 'neutral']
  );
});

test('unattempted MCQ highlights right option green with no red and displays Not attempted', () => {
  const res = evaluateQuestionInspection(
    sampleMcq,
    makeResponse({
      answer: '',
      isAnswered: false,
      state: 'NOT_ANSWERED',
      isCorrect: null,
    })
  );

  assert.equal(res.verdict, 'unattempted');
  assert.equal(res.verdictTitle, 'Not attempted');
  assert.deepEqual(
    res.options.map((o) => o.tone),
    ['neutral', 'correct', 'neutral', 'neutral']
  );
  assert.equal(res.options.some((o) => o.isUserChoice), false);
});

test('marked-for-review without answer displays Unmarked (Not attempted) and highlights right option green', () => {
  const res = evaluateQuestionInspection(
    sampleMcq,
    makeResponse({
      answer: '',
      isAnswered: false,
      isMarkedForReview: true,
      state: 'MARKED_FOR_REVIEW',
    })
  );

  assert.equal(res.verdict, 'unattempted');
  assert.equal(res.verdictTitle, 'Unmarked (Not attempted)');
  assert.deepEqual(
    res.options.map((o) => o.tone),
    ['neutral', 'correct', 'neutral', 'neutral']
  );
});

test('numerical question handles right, wrong, and unattempted states cleanly', () => {
  const numQ: Question = {
    ...sampleMcq,
    id: 'q2',
    answerType: 'numerical',
    options: [],
    correctOptionId: null,
    correctValue: 42,
  };

  const right = evaluateQuestionInspection(
    numQ,
    makeResponse({ questionId: 'q2', answer: '42', isAnswered: true, state: 'ANSWERED', isCorrect: true })
  );
  assert.equal(right.verdict, 'right');
  assert.equal(right.verdictTitle, 'Right!!');
  assert.equal(right.rightAnswerDisplay, '42');

  const wrong = evaluateQuestionInspection(
    numQ,
    makeResponse({ questionId: 'q2', answer: '19', isAnswered: true, state: 'ANSWERED', isCorrect: false })
  );
  assert.equal(wrong.verdict, 'incorrect');
  assert.equal(wrong.verdictTitle, 'Answered incorrectly');
  assert.equal(wrong.userAnswerDisplay, '19');
  assert.equal(wrong.rightAnswerDisplay, '42');

  const skipped = evaluateQuestionInspection(
    numQ,
    makeResponse({ questionId: 'q2', answer: '', isAnswered: false, state: 'NOT_VISITED' })
  );
  assert.equal(skipped.verdict, 'unattempted');
  assert.equal(skipped.verdictTitle, 'Not attempted');
});
