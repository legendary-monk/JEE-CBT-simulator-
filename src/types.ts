/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AnswerType = 'mcq' | 'numerical' | 'subjective';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export type ExamPreset = 'jee-main' | 'bitsat' | 'kcet' | 'jee-advanced' | 'ugee' | 'custom';

export type ErrorTag =
  | 'calculation_error'
  | 'concept_gap'
  | 'forgot_formula'
  | 'silly_mistake'
  | 'misread_question'
  | 'time_pressure'
  | 'guessed';

export type QuestionState =
  | 'NOT_VISITED'
  | 'NOT_ANSWERED'
  | 'ANSWERED'
  | 'MARKED_FOR_REVIEW'
  | 'ANSWERED_AND_MARKED_FOR_REVIEW';

export interface Option {
  id: string;
  questionId: string;
  text: string;
  orderIndex: number;
}

export interface Question {
  id: string;
  subject: string;
  topic: string;
  section?: string; // e.g. 'Section A', 'Section B', 'Bonus', 'SUPR', 'REAP'
  isBonus?: boolean;
  answerType: AnswerType;
  marks: number | null;
  negativeMarks?: number | null;
  passageTitle?: string;
  passage?: string;
  body: string;
  options: Option[];
  correctOptionId: string | null;
  correctValue: number | null;
  tolerance: number | null;
  modelAnswer: string | null;
  difficulty: DifficultyLevel | null;
}

export interface SectionTimingConfig {
  id: string;
  label: string;
  durationMinutes: number;
  strictLock?: boolean;
  noEarlySubmit?: boolean;
}

export interface ExamConfig {
  examType: ExamPreset;
  examLabel: string;
  durationMinutes: number;
  hasBonusSection: boolean;
  bonusQuestionCount: number;
  allowSkipSectionB?: boolean;
  sectionalRulesNote?: string;
  sectionTimings?: SectionTimingConfig[];
  strictTcsIonMode?: boolean;
}

export interface MarkingScheme {
  preset: ExamPreset | 'no-negative';
  mcqPositive: number;
  mcqNegative: number;
  numericalPositive: number;
  numericalNegative: number;
  numericalNoNegative: boolean;
  subjectivePositive: number;
  subjectiveNegative: number;
  bonusPositive?: number;
  bonusNegative?: number;
}

export interface Test {
  id: string;
  name: string;
  questions: Question[];
  createdAt: number;
  examConfig?: ExamConfig;
  defaultMarkingScheme?: MarkingScheme;
}

export type TelemetryEventType =
  | 'exam_start'
  | 'question_enter'
  | 'question_leave'
  | 'answer_select'
  | 'answer_save'
  | 'answer_clear'
  | 'mark_review'
  | 'subject_switch'
  | 'tab_hidden'
  | 'tab_visible'
  | 'session_pause'
  | 'session_resume'
  | 'bonus_unlocked'
  | 'exam_submit';

export interface TelemetryEvent {
  type: TelemetryEventType;
  timestamp: number; // epoch ms
  questionId?: string;
  subject?: string;
  value?: string;
  previousValue?: string;
}

export interface QuestionResponse {
  questionId: string;
  answer: string;
  timeSpentSeconds: number;
  activeTimeMs?: number;
  visitCount?: number;
  answerChangeCount?: number;
  isMarkedForReview: boolean;
  isAnswered: boolean;
  state: QuestionState;

  // Grading-related (filled on submit)
  isCorrect: boolean | null;
  earnedMarks: number | null;
  selfAssessment: 'correct' | 'partial' | 'incorrect' | null;

  // Post-test root-cause error tagging
  errorTag?: ErrorTag | null;
  errorNote?: string;
}

export interface Attempt {
  id: string;
  testId: string;
  testName: string;
  candidateName: string;
  startTime: number;
  endTime: number | null;
  timeLeftSeconds: number;
  examEndTimestamp: number;
  responses: Record<string, QuestionResponse>;
  markingScheme: MarkingScheme;
  examConfig?: ExamConfig;
  telemetryEvents?: TelemetryEvent[];
  lastActiveQuestionId?: string;
  isSubmitted: boolean;
  tabSwitchCount: number;
  deviceId?: string;
  lastHeartbeatAt?: number;
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  questionId?: string;
  line?: number;
  message: string;
  hint?: string;
}

export interface ParseResult {
  questions: Question[];
  title?: string;
  examConfig?: Partial<ExamConfig>;
  markingScheme?: Partial<MarkingScheme>;
  issues: ValidationIssue[];
  errors: string[];
  warnings: string[];
  summary: {
    totalQuestions: number;
    mcqCount: number;
    numericalCount: number;
    subjectiveCount: number;
    bonusCount: number;
    subjects: Record<string, number>;
  };
}
