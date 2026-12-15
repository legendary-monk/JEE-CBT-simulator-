/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DifficultyLevel, ExamConfig, ExamPreset, MarkingScheme, Option, Question, Test } from '../../types';
import { EXAM_PRESETS } from '../jeeAtlasData';

export interface PaperQuestionInput {
  subject: string;
  topic: string;
  difficulty: DifficultyLevel;
  answerType: 'mcq' | 'numerical';
  section: string;
  marks: number;
  negativeMarks?: number;
  passageTitle?: string;
  passage?: string;
  text: string;
  options?: string[];
  correctOptionIndex?: number;
  correctNumericalAnswer?: string;
  numericalTolerance?: number;
  solution: string;
  isBonus?: boolean;
}

export function mcq(
  subject: string,
  topic: string,
  difficulty: DifficultyLevel,
  text: string,
  options: [string, string, string, string],
  correctOptionIndex: 0 | 1 | 2 | 3,
  solution: string,
  extra?: {
    section?: string;
    marks?: number;
    negativeMarks?: number;
    passageTitle?: string;
    passage?: string;
    isBonus?: boolean;
  }
): PaperQuestionInput {
  return {
    subject,
    topic,
    difficulty,
    answerType: 'mcq',
    section: extra?.section ?? (extra?.isBonus ? 'Bonus' : 'Section A'),
    marks: extra?.marks ?? 4,
    negativeMarks: extra?.negativeMarks,
    passageTitle: extra?.passageTitle,
    passage: extra?.passage,
    text,
    options,
    correctOptionIndex,
    solution,
    isBonus: extra?.isBonus ?? false,
  };
}

export function num(
  subject: string,
  topic: string,
  difficulty: DifficultyLevel,
  text: string,
  correctNumericalAnswer: string | number,
  solution: string,
  extra?: {
    section?: string;
    marks?: number;
    negativeMarks?: number;
    tolerance?: number;
    passageTitle?: string;
    passage?: string;
    isBonus?: boolean;
  }
): PaperQuestionInput {
  return {
    subject,
    topic,
    difficulty,
    answerType: 'numerical',
    section: extra?.section ?? 'Section B',
    marks: extra?.marks ?? 4,
    negativeMarks: extra?.negativeMarks,
    passageTitle: extra?.passageTitle,
    passage: extra?.passage,
    text,
    correctNumericalAnswer: String(correctNumericalAnswer),
    numericalTolerance: extra?.tolerance ?? 0,
    solution,
    isBonus: extra?.isBonus ?? false,
  };
}

export interface FullPaperMeta {
  id: string;
  name: string;
  examPreset: ExamPreset;
  year: string;
  createdAtOffsetMs: number;
  configOverrides?: Partial<ExamConfig>;
  schemeOverrides?: Partial<MarkingScheme>;
}

export function buildFullPaperTest(meta: FullPaperMeta, items: PaperQuestionInput[]): Test {
  const preset = EXAM_PRESETS[meta.examPreset];
  const examConfig: ExamConfig = {
    ...preset.config,
    ...(meta.configOverrides || {}),
  };
  const defaultMarkingScheme: MarkingScheme = {
    ...preset.markingScheme,
    ...(meta.schemeOverrides || {}),
  };

  const questions: Question[] = items.map((item, idx) => {
    const qId = `Q${idx + 1}`;
    const options: Option[] =
      item.answerType === 'mcq' && item.options
        ? item.options.map((optText, optIdx) => ({
            id: `${qId}-opt-${optIdx}`,
            questionId: qId,
            text: optText,
            orderIndex: optIdx,
          }))
        : [];

    const correctOptIdx = item.correctOptionIndex ?? 0;
    const correctOptionId =
      item.answerType === 'mcq' && options[correctOptIdx] ? options[correctOptIdx].id : null;

    const correctValue =
      item.answerType === 'numerical' && item.correctNumericalAnswer !== undefined
        ? Number(item.correctNumericalAnswer)
        : null;

    return {
      id: qId,
      subject: item.subject,
      topic: item.topic,
      section: item.section,
      isBonus: item.isBonus ?? false,
      answerType: item.answerType,
      marks: item.marks,
      negativeMarks: item.negativeMarks !== undefined ? item.negativeMarks : null,
      passageTitle: item.passageTitle,
      passage: item.passage,
      body: item.text,
      options,
      correctOptionId,
      correctValue,
      tolerance: item.answerType === 'numerical' ? (item.numericalTolerance ?? 0) : null,
      modelAnswer: item.solution || null,
      difficulty: item.difficulty,
    };
  });

  return {
    id: meta.id,
    name: meta.name,
    questions,
    createdAt: Date.now() - meta.createdAtOffsetMs,
    examConfig,
    defaultMarkingScheme,
  };
}

/**
 * Generates strict, parseTexFile()-compatible LaTeX source for any Test on demand.
 */
export function serializeTestToTex(test: Test): string {
  const preset = EXAM_PRESETS[test.examConfig?.examType || 'jee-main'] || EXAM_PRESETS['jee-main'];
  const cfg = test.examConfig || preset.config;
  const sch = test.defaultMarkingScheme || preset.markingScheme;
  const bonusTotal = test.questions.filter((q) => q.isBonus).length;

  const lines: string[] = [
    `% ${test.name}`,
    '\\begin{examconfig}',
    `\\title{${test.name}}`,
    `\\examtype{${cfg.examType}}`,
    `\\duration{${cfg.durationMinutes}}`,
    `\\mcqpositive{${sch.mcqPositive}}`,
    `\\mcqnegative{${sch.mcqNegative}}`,
    `\\numericalpositive{${sch.numericalPositive}}`,
    `\\numericalnegative{${sch.numericalNoNegative ? 0 : sch.numericalNegative}}`,
  ];

  if (cfg.hasBonusSection || bonusTotal > 0) {
    lines.push(`\\bonusquestions{${cfg.bonusQuestionCount || bonusTotal}}`);
  }
  lines.push('\\end{examconfig}', '');

  for (const q of test.questions) {
    lines.push(`\\begin{quizquestion}{${q.id}}`);
    lines.push(`\\subject{${q.subject}}`);
    if (q.topic) lines.push(`\\topic{${q.topic}}`);
    if (q.section) lines.push(`\\section{${q.section}}`);
    lines.push(`\\answertype{${q.answerType}}`);
    if (q.difficulty) lines.push(`\\difficulty{${q.difficulty}}`);
    if (q.marks !== null) lines.push(`\\marks{${q.marks}}`);
    if (q.negativeMarks !== null && q.negativeMarks !== undefined) {
      lines.push(`\\negativemarks{${q.negativeMarks}}`);
    }
    if (q.passageTitle) lines.push(`\\passagetitle{${q.passageTitle}}`);
    if (q.passage) lines.push(`\\passage{${q.passage}}`);
    if (q.isBonus) lines.push('\\bonus{true}');
    lines.push(q.body);

    if (q.answerType === 'mcq') {
      q.options.forEach((opt) => {
        const tag = opt.id === q.correctOptionId ? '\\correctoption' : '\\option';
        lines.push(`${tag}{${opt.text}}`);
      });
    } else if (q.answerType === 'numerical') {
      lines.push(`\\correctvalue{${q.correctValue ?? 0}}`);
      lines.push(`\\tolerance{${q.tolerance ?? 0}}`);
    }

    if (q.modelAnswer) {
      lines.push(`\\modelanswer{${q.modelAnswer}}`);
    }
    lines.push('\\end{quizquestion}', '');
  }

  return lines.join('\n');
}
