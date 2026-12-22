import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyClearResponse,
  applyMarkForReviewAndNext,
  applyPaletteJump,
  applySaveAndNext,
  applyVirtualNumpadKey,
  computeSectionSummary,
  createInitialResponses,
  formatMmSs,
  gradeUgeeResponses,
  partitionUgeeSections,
  visitUgeeQuestion,
} from './ugeeEngine';
import { EXAM_PRESETS } from '../data/jeeAtlasData';
import type { Question } from '../types';

function makeSampleUgeeQuestions(): Question[] {
  const supr1: Question = {
    id: 'Q1',
    subject: 'Physics',
    topic: 'Mechanics',
    section: 'SUPR',
    answerType: 'mcq',
    marks: 1,
    negativeMarks: -0.25,
    body: 'SUPR Q1',
    options: [
      { id: 'Q1-opt-0', questionId: 'Q1', text: 'A', orderIndex: 0 },
      { id: 'Q1-opt-1', questionId: 'Q1', text: 'B', orderIndex: 1 },
      { id: 'Q1-opt-2', questionId: 'Q1', text: 'C', orderIndex: 2 },
      { id: 'Q1-opt-3', questionId: 'Q1', text: 'D', orderIndex: 3 },
    ],
    correctOptionId: 'Q1-opt-1',
    correctValue: null,
    tolerance: null,
    modelAnswer: null,
    difficulty: 'easy',
  };
  const supr2: Question = {
    ...supr1,
    id: 'Q2',
    body: 'SUPR Q2',
    options: supr1.options.map((o) => ({ ...o, id: o.id.replace('Q1', 'Q2'), questionId: 'Q2' })),
    correctOptionId: 'Q2-opt-0',
  };
  const reapMcq: Question = {
    id: 'Q3',
    subject: 'REAP - Linguistics',
    topic: 'Morphology',
    section: 'REAP',
    answerType: 'mcq',
    marks: 2,
    negativeMarks: -0.5,
    passageTitle: 'Alien Script Dataset',
    passage: 'Sample dataset for split-pane rendering.',
    body: 'REAP MCQ Q3',
    options: [
      { id: 'Q3-opt-0', questionId: 'Q3', text: 'X', orderIndex: 0 },
      { id: 'Q3-opt-1', questionId: 'Q3', text: 'Y', orderIndex: 1 },
      { id: 'Q3-opt-2', questionId: 'Q3', text: 'Z', orderIndex: 2 },
      { id: 'Q3-opt-3', questionId: 'Q3', text: 'W', orderIndex: 3 },
    ],
    correctOptionId: 'Q3-opt-2',
    correctValue: null,
    tolerance: null,
    modelAnswer: null,
    difficulty: 'medium',
  };
  const reapNum: Question = {
    id: 'Q4',
    subject: 'REAP - Data Interpretation',
    topic: 'Quantitative Reasoning',
    section: 'REAP',
    answerType: 'numerical',
    marks: 2,
    negativeMarks: 0,
    body: 'REAP NAT Q4',
    options: [],
    correctOptionId: null,
    correctValue: 14.5,
    tolerance: 0.01,
    modelAnswer: null,
    difficulty: 'hard',
  };
  return [supr1, supr2, reapMcq, reapNum];
}

test('partitions UGEE paper into SUPR (60m) and REAP (120m) with configurable overrides', () => {
  const qs = makeSampleUgeeQuestions();
  const defaultPart = partitionUgeeSections(qs, EXAM_PRESETS.ugee.config);
  assert.equal(defaultPart.suprQuestions.length, 2);
  assert.equal(defaultPart.reapQuestions.length, 2);
  assert.equal(defaultPart.suprDurationSeconds, 3600);
  assert.equal(defaultPart.reapDurationSeconds, 7200);

  const overridePart = partitionUgeeSections(qs, EXAM_PRESETS.ugee.config, { supr: 5, reap: 8 });
  assert.equal(overridePart.suprDurationSeconds, 5);
  assert.equal(overridePart.reapDurationSeconds, 8);
});

test('enforces critical TCS iON rules: visit flips to NOT_ANSWERED, palette jump discards unsaved draft, Save & Next wraps around', () => {
  const qs = makeSampleUgeeQuestions();
  const { suprQuestions } = partitionUgeeSections(qs, EXAM_PRESETS.ugee.config);
  let responses = createInitialResponses(qs);

  // Opening Q1 marks it NOT_ANSWERED
  responses = visitUgeeQuestion(responses, 'Q1');
  assert.equal(responses.Q1.state, 'NOT_ANSWERED');
  assert.equal(responses.Q2.state, 'NOT_VISITED');

  // Suppose candidate clicks Option B on Q1 (draft only) then jumps directly to Q2 via palette
  const jump1 = applyPaletteJump(responses, suprQuestions, 1);
  responses = jump1.responses;
  assert.equal(responses.Q1.state, 'NOT_ANSWERED');
  assert.equal(responses.Q1.answer, '');
  assert.equal(responses.Q2.state, 'NOT_ANSWERED');
  assert.equal(jump1.nextIndex, 1);

  // Save & Next on last question (Q2) commits ANSWERED and wraps around to Q1 (index 0)
  const saved = applySaveAndNext(responses, suprQuestions, 1, 'Q2-opt-0');
  responses = saved.responses;
  assert.equal(responses.Q2.state, 'ANSWERED');
  assert.equal(responses.Q2.answer, 'Q2-opt-0');
  assert.equal(saved.nextIndex, 0);

  // Mark for Review & Next WITH draft answer commits ANSWERED_AND_MARKED_FOR_REVIEW
  const markedAns = applyMarkForReviewAndNext(responses, suprQuestions, 0, 'Q1-opt-1');
  responses = markedAns.responses;
  assert.equal(responses.Q1.state, 'ANSWERED_AND_MARKED_FOR_REVIEW');
  assert.equal(responses.Q1.answer, 'Q1-opt-1');
  assert.equal(markedAns.nextIndex, 1);

  // Clear Response resets Q1 back to NOT_ANSWERED
  const cleared = applyClearResponse(responses, 'Q1');
  responses = cleared.responses;
  assert.equal(responses.Q1.state, 'NOT_ANSWERED');
  assert.equal(responses.Q1.answer, '');
  assert.equal(responses.Q1.isMarkedForReview, false);
});

test('grades SUPR (+1/-0.25), REAP MCQ (+2/-0.5), REAP Numerical (+2/0), and evaluates ANSWERED_AND_MARKED_FOR_REVIEW while ignoring unanswered MARKED_FOR_REVIEW', () => {
  const qs = makeSampleUgeeQuestions();
  let responses = createInitialResponses(qs);

  // Q1 (SUPR): wrong ANSWERED -> -0.25
  responses.Q1 = { ...responses.Q1, answer: 'Q1-opt-0', isAnswered: true, state: 'ANSWERED' };
  // Q2 (SUPR): right ANSWERED_AND_MARKED_FOR_REVIEW -> +1
  responses.Q2 = {
    ...responses.Q2,
    answer: 'Q2-opt-0',
    isAnswered: true,
    isMarkedForReview: true,
    state: 'ANSWERED_AND_MARKED_FOR_REVIEW',
  };
  // Q3 (REAP MCQ): wrong ANSWERED -> -0.5
  responses.Q3 = { ...responses.Q3, answer: 'Q3-opt-0', isAnswered: true, state: 'ANSWERED' };
  // Q4 (REAP NAT): wrong ANSWERED -> 0 (no negative marking on REAP numericals)
  responses.Q4 = { ...responses.Q4, answer: '99', isAnswered: true, state: 'ANSWERED' };

  const graded = gradeUgeeResponses(qs, responses, EXAM_PRESETS.ugee.markingScheme);
  assert.equal(graded.Q1.earnedMarks, -0.25);
  assert.equal(graded.Q2.earnedMarks, 1);
  assert.equal(graded.Q3.earnedMarks, -0.5);
  assert.equal(graded.Q4.earnedMarks, 0);

  // Verify correct REAP NAT gives +2 and unanswered MARKED_FOR_REVIEW gives 0
  responses.Q3 = {
    ...responses.Q3,
    answer: '',
    isAnswered: false,
    isMarkedForReview: true,
    state: 'MARKED_FOR_REVIEW',
  };
  responses.Q4 = { ...responses.Q4, answer: '14.5', isAnswered: true, state: 'ANSWERED' };

  const graded2 = gradeUgeeResponses(qs, responses, EXAM_PRESETS.ugee.markingScheme);
  assert.equal(graded2.Q3.earnedMarks, 0);
  assert.equal(graded2.Q3.isCorrect, null);
  assert.equal(graded2.Q4.earnedMarks, 2);
  assert.equal(graded2.Q4.isCorrect, true);

  const reapSummary = computeSectionSummary('REAP', qs.slice(2), responses);
  assert.equal(reapSummary.answered, 1);
  assert.equal(reapSummary.markedForReview, 1);
  assert.equal(reapSummary.total, 2);
});

test('virtual numpad handles digits, single decimal point, negative toggle, backspace, and clear all', () => {
  let val = '';
  val = applyVirtualNumpadKey(val, '1');
  val = applyVirtualNumpadKey(val, '4');
  val = applyVirtualNumpadKey(val, '.');
  val = applyVirtualNumpadKey(val, '.'); // duplicate decimal ignored
  val = applyVirtualNumpadKey(val, '5');
  assert.equal(val, '14.5');

  val = applyVirtualNumpadKey(val, '-');
  assert.equal(val, '-14.5');
  val = applyVirtualNumpadKey(val, '-');
  assert.equal(val, '14.5');
  val = applyVirtualNumpadKey(val, 'Backspace');
  assert.equal(val, '14.');
  val = applyVirtualNumpadKey(val, 'Clear All');
  assert.equal(val, '');
  assert.equal(formatMmSs(3599), '59:59');
  assert.equal(formatMmSs(7200), '120:00');
});

test('CORE-15/16: guards missing current question in navigation transitions and non-finite formatMmSs values', () => {
  const emptySave = applySaveAndNext({}, [], 0, 'foo');
  assert.equal(emptySave.nextIndex, 0);
  assert.equal(emptySave.nextDraftAnswer, '');
  assert.equal(emptySave.committedChanged, false);
  assert.deepEqual(emptySave.responses, {});

  const emptyMark = applyMarkForReviewAndNext({}, [], 2, 'bar');
  assert.equal(emptyMark.nextIndex, 0);
  assert.equal(emptyMark.nextDraftAnswer, '');
  assert.equal(emptyMark.committedChanged, false);
  assert.deepEqual(emptyMark.responses, {});

  assert.equal(formatMmSs(NaN), '00:00');
  assert.equal(formatMmSs(Infinity), '00:00');
  assert.equal(formatMmSs(-Infinity), '00:00');
  assert.equal(formatMmSs(-5), '00:00');
});

