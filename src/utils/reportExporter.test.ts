import test from 'node:test';
import assert from 'node:assert/strict';
import { deriveAttemptAnalytics } from './analyticsEngine';
import { generateAnalysisReportHtml } from './reportExporter';
import { Attempt, MarkingScheme, Question, Test } from '../types';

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

test('generateAnalysisReportHtml renders reconciled metrics and safely escapes XSS payloads', () => {
  const questions: Question[] = [
    {
      id: 'Q1',
      subject: 'Physics',
      topic: 'Optics <script>alert(1)</script>',
      answerType: 'mcq',
      marks: 4,
      body: 'Q1',
      options: [{ id: 'Q1-opt-0', questionId: 'Q1', text: 'A', orderIndex: 0 }],
      correctOptionId: 'Q1-opt-0',
      correctValue: null,
      tolerance: null,
      modelAnswer: null,
      difficulty: 'easy',
    },
    {
      id: 'Q2',
      subject: 'Chemistry',
      topic: 'Thermodynamics',
      answerType: 'mcq',
      marks: 4,
      body: 'Q2',
      options: [
        { id: 'Q2-opt-0', questionId: 'Q2', text: 'A', orderIndex: 0 },
        { id: 'Q2-opt-1', questionId: 'Q2', text: 'B', orderIndex: 1 },
      ],
      correctOptionId: 'Q2-opt-0',
      correctValue: null,
      tolerance: null,
      modelAnswer: null,
      difficulty: 'medium',
    },
  ];

  const base = 1700000000000;
  const mockTest: Test = {
    id: 't-export',
    name: 'JEE Main <img src=x onerror=alert(1)> Mock',
    questions,
    createdAt: base,
    examConfig: {
      examType: 'jee-main',
      examLabel: 'JEE Main 2027',
      durationMinutes: 180,
      hasBonusSection: false,
      bonusQuestionCount: 0,
    },
  };

  const attempt: Attempt = {
    id: 'a-export',
    testId: 't-export',
    testName: mockTest.name,
    candidateName: 'Alice <b>"Bob"</b>',
    startTime: base,
    endTime: base + 90_000,
    timeLeftSeconds: 180 * 60 - 90,
    examEndTimestamp: base + 180 * 60_000,
    markingScheme: JEE_SCHEME,
    examConfig: mockTest.examConfig,
    isSubmitted: true,
    tabSwitchCount: 1,
    telemetryEvents: [
      { type: 'exam_start', timestamp: base },
      { type: 'question_enter', timestamp: base, questionId: 'Q1', subject: 'Physics' },
      { type: 'answer_save', timestamp: base + 42_000, questionId: 'Q1', value: 'Q1-opt-0' },
      { type: 'question_leave', timestamp: base + 42_000, questionId: 'Q1', subject: 'Physics' },
      { type: 'question_enter', timestamp: base + 42_000, questionId: 'Q2', subject: 'Chemistry' },
      { type: 'answer_save', timestamp: base + 90_000, questionId: 'Q2', value: 'Q2-opt-1' },
      { type: 'question_leave', timestamp: base + 90_000, questionId: 'Q2', subject: 'Chemistry' },
      { type: 'exam_submit', timestamp: base + 90_000 },
    ],
    responses: {
      Q1: {
        questionId: 'Q1',
        answer: 'Q1-opt-0',
        timeSpentSeconds: 42,
        isMarkedForReview: false,
        isAnswered: true,
        state: 'ANSWERED',
        isCorrect: true,
        earnedMarks: 4,
        selfAssessment: null,
      },
      Q2: {
        questionId: 'Q2',
        answer: 'Q2-opt-1',
        timeSpentSeconds: 48,
        isMarkedForReview: false,
        isAnswered: true,
        state: 'ANSWERED',
        isCorrect: false,
        earnedMarks: -1,
        selfAssessment: null,
        errorTag: 'concept_gap',
      },
    },
  };

  const analytics = deriveAttemptAnalytics(attempt, mockTest);
  const html = generateAnalysisReportHtml(analytics, attempt);

  assert.ok(html.startsWith('<!doctype html>'));
  // Ensure XSS payloads are escaped
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(!html.includes('<img src=x onerror=alert(1)>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(html.includes('Alice &lt;b&gt;&quot;Bob&quot;&lt;/b&gt;'));

  // Ensure reconciled score, time, and print support are included
  assert.ok(html.includes('3 <span>/8</span>'));
  assert.ok(html.includes('42.0s'));
  assert.ok(html.includes('48.0s'));
  assert.ok(html.includes('@media print'));
  assert.ok(html.includes('window.print()'));
  assert.ok(html.includes('Potential Percentile (JEE Main 2026 Atlas)'));
});
