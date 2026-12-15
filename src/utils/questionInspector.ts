/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Option, Question, QuestionResponse } from '../types';
import { isResponseCommittedAttempt } from './analyticsEngine';

export type QuestionInspectionVerdict = 'right' | 'incorrect' | 'unattempted' | 'pending';
export type OptionVisualTone = 'correct' | 'wrong' | 'neutral';

export interface InspectedOptionView {
  option: Option;
  letter: string;
  tone: OptionVisualTone;
  isUserChoice: boolean;
  isRightAnswer: boolean;
}

export interface QuestionInspectionResult {
  verdict: QuestionInspectionVerdict;
  verdictTitle: string;
  verdictDetail: string;
  selectedOptionLetter: string | null;
  rightOptionLetter: string | null;
  rightOptionText: string | null;
  userAnswerDisplay: string | null;
  rightAnswerDisplay: string | null;
  options: InspectedOptionView[];
}

export function optionIndexToLetter(index: number): string {
  return String.fromCharCode(65 + index);
}

/**
 * Computes the complete visual highlight model and verdict banner for inspecting a question
 * in Performance Analysis:
 * - Right answer: only the right option highlighted green; footer says "Right!!" with the right option.
 * - Wrong answer: wrong selected option highlighted red + right option highlighted green; footer says "Answered incorrectly".
 * - Unattempted / unmarked: right option highlighted green (no red); footer says "Not attempted" or "Unmarked".
 */
export function evaluateQuestionInspection(
  question: Question,
  response: QuestionResponse | undefined
): QuestionInspectionResult {
  const committed = isResponseCommittedAttempt(response);
  const selectedRaw = committed && response ? response.answer.trim() : '';

  // Map MCQ options with letters and highlight tones
  let selectedOptionLetter: string | null = null;
  let rightOptionLetter: string | null = null;
  let rightOptionText: string | null = null;

  const options: InspectedOptionView[] = question.options.map((opt, idx) => {
    const letter = optionIndexToLetter(idx);
    const isRightAnswer = question.correctOptionId === opt.id;
    const isUserChoice = committed && selectedRaw === opt.id;

    if (isRightAnswer) {
      rightOptionLetter = letter;
      rightOptionText = opt.text;
    }
    if (isUserChoice) {
      selectedOptionLetter = letter;
    }

    let tone: OptionVisualTone = 'neutral';
    if (isRightAnswer) {
      tone = 'correct';
    } else if (isUserChoice) {
      tone = 'wrong';
    }

    return {
      option: opt,
      letter,
      tone,
      isUserChoice,
      isRightAnswer,
    };
  });

  const rightAnswerDisplay =
    question.answerType === 'mcq'
      ? rightOptionLetter
        ? `Option ${rightOptionLetter}`
        : null
      : question.answerType === 'numerical'
        ? question.correctValue !== null
          ? String(question.correctValue)
          : null
        : question.modelAnswer;

  const userAnswerDisplay =
    question.answerType === 'mcq'
      ? selectedOptionLetter
        ? `Option ${selectedOptionLetter}`
        : null
      : committed && selectedRaw !== ''
        ? selectedRaw
        : null;

  // Unattempted / Unmarked
  if (!committed) {
    const isMarkedOnly = response?.state === 'MARKED_FOR_REVIEW';
    const verdictTitle = isMarkedOnly ? 'Unmarked (Not attempted)' : 'Not attempted';
    const verdictDetail = rightAnswerDisplay
      ? `No option was finalized. Right option: ${rightAnswerDisplay}.`
      : 'No option was selected for this question.';

    return {
      verdict: 'unattempted',
      verdictTitle,
      verdictDetail,
      selectedOptionLetter: null,
      rightOptionLetter,
      rightOptionText,
      userAnswerDisplay: null,
      rightAnswerDisplay,
      options,
    };
  }

  // Pending subjective self-assessment
  if (question.answerType === 'subjective' && response?.isCorrect === null) {
    return {
      verdict: 'pending',
      verdictTitle: 'Pending review',
      verdictDetail: 'Grade this subjective response in the Solutions sheet.',
      selectedOptionLetter,
      rightOptionLetter,
      rightOptionText,
      userAnswerDisplay,
      rightAnswerDisplay,
      options,
    };
  }

  // Determine correctness (prefer graded response.isCorrect, fall back to direct key match)
  const isRight =
    response?.isCorrect === true ||
    (question.answerType === 'mcq' &&
      question.correctOptionId !== null &&
      selectedRaw === question.correctOptionId);

  if (isRight) {
    const detail = rightAnswerDisplay
      ? `Right option: ${rightAnswerDisplay}`
      : 'Answered correctly';
    return {
      verdict: 'right',
      verdictTitle: 'Right!!',
      verdictDetail: detail,
      selectedOptionLetter,
      rightOptionLetter,
      rightOptionText,
      userAnswerDisplay,
      rightAnswerDisplay,
      options,
    };
  }

  const wrongDetailParts: string[] = [];
  if (userAnswerDisplay) wrongDetailParts.push(`Your choice: ${userAnswerDisplay}`);
  if (rightAnswerDisplay) wrongDetailParts.push(`Right option: ${rightAnswerDisplay}`);

  return {
    verdict: 'incorrect',
    verdictTitle: 'Answered incorrectly',
    verdictDetail:
      wrongDetailParts.length > 0
        ? wrongDetailParts.join(' · ')
        : 'Selected answer did not match the official key.',
    selectedOptionLetter,
    rightOptionLetter,
    rightOptionText,
    userAnswerDisplay,
    rightAnswerDisplay,
    options,
  };
}
