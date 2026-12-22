/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ExamConfig, MarkingScheme, Question, QuestionResponse, QuestionState } from '../types';
import { isNumericalMatch } from './latexParser';
import { getQuestionMaxMarks, getQuestionPenaltyMagnitude } from './analyticsEngine';

export type UgeePhase =
  | 'general_instructions'
  | 'paper_instructions'
  | 'supr'
  | 'supr_summary'
  | 'reap'
  | 'final_summary'
  | 'feedback';

export type UgeeSectionId = 'SUPR' | 'REAP';

export interface UgeeSectionSummary {
  sectionId: UgeeSectionId;
  total: number;
  answered: number;
  notAnswered: number;
  markedForReview: number;
  answeredAndMarkedForReview: number;
  notVisited: number;
}

export interface UgeePartitionedPaper {
  suprQuestions: Question[];
  reapQuestions: Question[];
  suprDurationSeconds: number;
  reapDurationSeconds: number;
}

export function createEmptyResponse(questionId: string): QuestionResponse {
  return {
    questionId,
    answer: '',
    timeSpentSeconds: 0,
    activeTimeMs: 0,
    visitCount: 0,
    answerChangeCount: 0,
    isMarkedForReview: false,
    isAnswered: false,
    state: 'NOT_VISITED',
    isCorrect: null,
    earnedMarks: null,
    selfAssessment: null,
  };
}

export function createInitialResponses(questions: Question[]): Record<string, QuestionResponse> {
  const map: Record<string, QuestionResponse> = {};
  for (const q of questions) {
    map[q.id] = createEmptyResponse(q.id);
  }
  return map;
}

/**
 * Splits a UGEE test into SUPR and REAP sections and resolves configurable durations.
 */
export function partitionUgeeSections(
  questions: Question[],
  examConfig?: ExamConfig,
  overrideSeconds?: { supr?: number; reap?: number }
): UgeePartitionedPaper {
  const explicitSupr = questions.filter((q) => (q.section || '').toUpperCase().includes('SUPR'));
  const explicitReap = questions.filter((q) => (q.section || '').toUpperCase().includes('REAP'));

  let suprQuestions: Question[];
  let reapQuestions: Question[];

  if (explicitSupr.length > 0 || explicitReap.length > 0) {
    suprQuestions = explicitSupr;
    reapQuestions = explicitReap;
    // Any untagged questions fall into SUPR if SUPR is empty, otherwise REAP
    const taggedIds = new Set([...suprQuestions, ...reapQuestions].map((q) => q.id));
    const untagged = questions.filter((q) => !taggedIds.has(q.id));
    if (untagged.length > 0) {
      if (suprQuestions.length === 0) suprQuestions = untagged;
      else reapQuestions = [...reapQuestions, ...untagged];
    }
  } else {
    const splitAt = Math.min(40, Math.ceil(questions.length * 0.45));
    suprQuestions = questions.slice(0, splitAt);
    reapQuestions = questions.slice(splitAt);
  }

  const suprCfg = examConfig?.sectionTimings?.find((s) => s.id.toUpperCase() === 'SUPR');
  const reapCfg = examConfig?.sectionTimings?.find((s) => s.id.toUpperCase() === 'REAP');

  const suprDurationSeconds =
    overrideSeconds?.supr !== undefined && overrideSeconds.supr > 0
      ? Math.round(overrideSeconds.supr)
      : (suprCfg?.durationMinutes ?? 60) * 60;

  const reapDurationSeconds =
    overrideSeconds?.reap !== undefined && overrideSeconds.reap > 0
      ? Math.round(overrideSeconds.reap)
      : (reapCfg?.durationMinutes ?? 120) * 60;

  return {
    suprQuestions,
    reapQuestions,
    suprDurationSeconds,
    reapDurationSeconds,
  };
}

/**
 * Opening a NOT_VISITED question immediately flips it to NOT_ANSWERED (red)
 * so leaving it without saving preserves TCS iON's exact palette behavior.
 */
export function visitUgeeQuestion(
  responses: Record<string, QuestionResponse>,
  questionId: string
): Record<string, QuestionResponse> {
  const current = responses[questionId] || createEmptyResponse(questionId);
  if (current.state !== 'NOT_VISITED') {
    return responses;
  }
  return {
    ...responses,
    [questionId]: {
      ...current,
      state: 'NOT_ANSWERED',
    },
  };
}

export interface UgeeStepTransition {
  responses: Record<string, QuestionResponse>;
  nextIndex: number;
  nextDraftAnswer: string;
  committedChanged: boolean;
  previousCommitted: string;
  newCommitted: string;
}

/**
 * TCS iON "Save & Next" action:
 * - Commits non-empty draft as ANSWERED (green upward shield).
 * - Leaves empty draft as NOT_ANSWERED (red downward shield).
 * - Advances sequentially and wraps around to Q1 of the current section on the last question.
 */
export function applySaveAndNext(
  responses: Record<string, QuestionResponse>,
  sectionQuestions: Question[],
  currentIndex: number,
  draftAnswer: string
): UgeeStepTransition {
  const currentQ = sectionQuestions[currentIndex];
  if (!currentQ) {
    return {
      responses,
      nextIndex: 0,
      nextDraftAnswer: '',
      committedChanged: false,
      previousCommitted: '',
      newCommitted: '',
    };
  }
  const prevResp = responses[currentQ.id] || createEmptyResponse(currentQ.id);
  const trimmed = draftAnswer.trim();

  const nextState: QuestionState = trimmed !== '' ? 'ANSWERED' : 'NOT_ANSWERED';
  const updatedCurrent: QuestionResponse = {
    ...prevResp,
    answer: trimmed,
    isAnswered: trimmed !== '',
    isMarkedForReview: false,
    state: nextState,
  };

  let nextMap: Record<string, QuestionResponse> = {
    ...responses,
    [currentQ.id]: updatedCurrent,
  };

  const nextIndex = sectionQuestions.length > 0 ? (currentIndex + 1) % sectionQuestions.length : 0;
  const nextQ = sectionQuestions[nextIndex];
  if (nextQ) {
    nextMap = visitUgeeQuestion(nextMap, nextQ.id);
  }

  return {
    responses: nextMap,
    nextIndex,
    nextDraftAnswer: nextQ ? nextMap[nextQ.id]?.answer || '' : '',
    committedChanged: prevResp.answer !== trimmed,
    previousCommitted: prevResp.answer,
    newCommitted: trimmed,
  };
}

/**
 * TCS iON "Mark for Review & Next" action:
 * - With a draft answer: commits as ANSWERED_AND_MARKED_FOR_REVIEW (purple circle + green dot; GRADED).
 * - Without a draft answer: sets MARKED_FOR_REVIEW (purple circle; NOT GRADED).
 * - Wraps around to Q1 of the current section on the last question.
 */
export function applyMarkForReviewAndNext(
  responses: Record<string, QuestionResponse>,
  sectionQuestions: Question[],
  currentIndex: number,
  draftAnswer: string
): UgeeStepTransition {
  const currentQ = sectionQuestions[currentIndex];
  if (!currentQ) {
    return {
      responses,
      nextIndex: 0,
      nextDraftAnswer: '',
      committedChanged: false,
      previousCommitted: '',
      newCommitted: '',
    };
  }
  const prevResp = responses[currentQ.id] || createEmptyResponse(currentQ.id);
  const trimmed = draftAnswer.trim();

  const hasAnswer = trimmed !== '';
  const nextState: QuestionState = hasAnswer
    ? 'ANSWERED_AND_MARKED_FOR_REVIEW'
    : 'MARKED_FOR_REVIEW';

  const updatedCurrent: QuestionResponse = {
    ...prevResp,
    answer: trimmed,
    isAnswered: hasAnswer,
    isMarkedForReview: true,
    state: nextState,
  };

  let nextMap: Record<string, QuestionResponse> = {
    ...responses,
    [currentQ.id]: updatedCurrent,
  };

  const nextIndex = sectionQuestions.length > 0 ? (currentIndex + 1) % sectionQuestions.length : 0;
  const nextQ = sectionQuestions[nextIndex];
  if (nextQ) {
    nextMap = visitUgeeQuestion(nextMap, nextQ.id);
  }

  return {
    responses: nextMap,
    nextIndex,
    nextDraftAnswer: nextQ ? nextMap[nextQ.id]?.answer || '' : '',
    committedChanged: prevResp.answer !== trimmed,
    previousCommitted: prevResp.answer,
    newCommitted: trimmed,
  };
}

/**
 * TCS iON "Clear Response" action:
 * Clears both draft and saved response and reverts the question state to NOT_ANSWERED.
 */
export function applyClearResponse(
  responses: Record<string, QuestionResponse>,
  questionId: string
): { responses: Record<string, QuestionResponse>; previousCommitted: string } {
  const prevResp = responses[questionId] || createEmptyResponse(questionId);
  return {
    previousCommitted: prevResp.answer,
    responses: {
      ...responses,
      [questionId]: {
        ...prevResp,
        answer: '',
        isAnswered: false,
        isMarkedForReview: false,
        state: 'NOT_ANSWERED',
      },
    },
  };
}

/**
 * Critical TCS iON Palette Jump Rule:
 * Clicking another question number directly in the palette DISCARDS any unsaved
 * draft selection on the current question. Only previously saved answers remain.
 */
export function applyPaletteJump(
  responses: Record<string, QuestionResponse>,
  sectionQuestions: Question[],
  targetIndex: number
): { responses: Record<string, QuestionResponse>; nextIndex: number; nextDraftAnswer: string } {
  const safeIndex = Math.max(0, Math.min(sectionQuestions.length - 1, targetIndex));
  const targetQ = sectionQuestions[safeIndex];
  if (!targetQ) {
    return { responses, nextIndex: 0, nextDraftAnswer: '' };
  }
  const nextMap = visitUgeeQuestion(responses, targetQ.id);
  return {
    responses: nextMap,
    nextIndex: safeIndex,
    nextDraftAnswer: nextMap[targetQ.id]?.answer || '',
  };
}

export function computeSectionSummary(
  sectionId: UgeeSectionId,
  questions: Question[],
  responses: Record<string, QuestionResponse>
): UgeeSectionSummary {
  const summary: UgeeSectionSummary = {
    sectionId,
    total: questions.length,
    answered: 0,
    notAnswered: 0,
    markedForReview: 0,
    answeredAndMarkedForReview: 0,
    notVisited: 0,
  };

  for (const q of questions) {
    const state: QuestionState = responses[q.id]?.state || 'NOT_VISITED';
    switch (state) {
      case 'ANSWERED':
        summary.answered++;
        break;
      case 'NOT_ANSWERED':
        summary.notAnswered++;
        break;
      case 'MARKED_FOR_REVIEW':
        summary.markedForReview++;
        break;
      case 'ANSWERED_AND_MARKED_FOR_REVIEW':
        summary.answeredAndMarkedForReview++;
        break;
      case 'NOT_VISITED':
      default:
        summary.notVisited++;
        break;
    }
  }

  return summary;
}

/**
 * Evaluates all UGEE responses strictly under TCS iON rules:
 * - ANSWERED and ANSWERED_AND_MARKED_FOR_REVIEW are evaluated.
 * - MARKED_FOR_REVIEW (unanswered), NOT_ANSWERED, and NOT_VISITED receive 0 marks.
 * - Honors per-question marks and negativeMarks (SUPR +1/-0.25, REAP MCQ +2/-0.5, REAP NAT +2/0).
 */
export function gradeUgeeResponses(
  questions: Question[],
  responses: Record<string, QuestionResponse>,
  scheme: MarkingScheme
): Record<string, QuestionResponse> {
  const graded: Record<string, QuestionResponse> = {};

  for (const q of questions) {
    const base = responses[q.id] || createEmptyResponse(q.id);
    const isEvaluatedState =
      base.state === 'ANSWERED' || base.state === 'ANSWERED_AND_MARKED_FOR_REVIEW';
    const trimmed = base.answer.trim();

    if (!isEvaluatedState || trimmed === '') {
      graded[q.id] = {
        ...base,
        answer: '',
        isAnswered: false,
        isCorrect: null,
        earnedMarks: 0,
      };
      continue;
    }

    const posMarks = getQuestionMaxMarks(q, scheme);
    const negMag = getQuestionPenaltyMagnitude(q, scheme);

    if (q.answerType === 'mcq') {
      const correct = q.correctOptionId !== null && trimmed === q.correctOptionId;
      graded[q.id] = {
        ...base,
        isAnswered: true,
        isCorrect: correct,
        earnedMarks: correct ? posMarks : negMag > 0 ? -negMag : 0,
      };
    } else if (q.answerType === 'numerical') {
      const correct =
        q.correctValue !== null && isNumericalMatch(trimmed, q.correctValue, q.tolerance);
      graded[q.id] = {
        ...base,
        isAnswered: true,
        isCorrect: correct,
        earnedMarks: correct ? posMarks : negMag > 0 ? -negMag : 0,
      };
    } else {
      graded[q.id] = {
        ...base,
        isAnswered: true,
        isCorrect: null,
        earnedMarks: 0,
      };
    }
  }

  return graded;
}

export type VirtualNumpadKey =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '.'
  | '-'
  | 'Backspace'
  | 'Clear All';

export function applyVirtualNumpadKey(current: string, key: VirtualNumpadKey): string {
  if (key === 'Clear All') return '';
  if (key === 'Backspace') return current.slice(0, -1);
  if (key === '-') {
    if (current.startsWith('-')) return current.slice(1);
    return `-${current}`;
  }
  if (key === '.') {
    if (current.includes('.')) return current;
    if (current === '' || current === '-') return `${current}0.`;
    return `${current}.`;
  }
  if (current.length >= 16) return current;
  return `${current}${key}`;
}

export function formatMmSs(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds)) return '00:00';
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
