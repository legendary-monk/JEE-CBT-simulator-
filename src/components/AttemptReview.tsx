/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Attempt, ErrorTag, Question } from '../types';
import { LatexRenderer } from './LatexRenderer';
import { saveAttempt } from '../db';
import { deriveTelemetryStatsFromEvents, isResponseCommittedAttempt } from '../utils/analyticsEngine';
import { Check, X, CheckCircle2, AlertCircle, ThumbsUp, ArrowLeft, Tag } from 'lucide-react';
import { GlassButton, GlassTabs } from '@/components/liquid-glass';

interface AttemptReviewProps {
  attempt: Attempt;
  testQuestions: Question[];
  onReviewUpdated: (updatedAttempt: Attempt) => void;
  onClose: () => void;
}

export const ERROR_TAG_OPTIONS: { value: ErrorTag; label: string }[] = [
  { value: 'calculation_error', label: 'Calculation Error' },
  { value: 'concept_gap', label: 'Concept Gap' },
  { value: 'forgot_formula', label: 'Forgot Formula' },
  { value: 'silly_mistake', label: 'Silly Mistake' },
  { value: 'misread_question', label: 'Misread Question' },
  { value: 'time_pressure', label: 'Time Pressure' },
  { value: 'guessed', label: 'Blind Guess' },
];

export const AttemptReview: React.FC<AttemptReviewProps> = ({
  attempt,
  testQuestions,
  onReviewUpdated,
  onClose,
}) => {
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>(testQuestions[0]?.id || '');
  const [filterMode, setFilterMode] = useState<'all' | 'incorrect' | 'unattempted' | 'correct'>('all');
  const [saveError, setSaveError] = useState<string | null>(null);
  const latestAttemptRef = useRef<Attempt>(attempt);
  if (latestAttemptRef.current.id !== attempt.id) {
    latestAttemptRef.current = attempt;
  }

  const telemetryStats = useMemo(
    () => deriveTelemetryStatsFromEvents(attempt.telemetryEvents, attempt.endTime),
    [attempt.telemetryEvents, attempt.endTime]
  );

  const filteredQuestions = useMemo(() => {
    return testQuestions.filter((q) => {
      const r = attempt.responses[q.id];
      const committed = isResponseCommittedAttempt(r);
      if (filterMode === 'all') return true;
      if (filterMode === 'correct') return committed && r?.isCorrect === true;
      if (filterMode === 'incorrect') return committed && r?.isCorrect === false;
      return !committed;
    });
  }, [testQuestions, attempt.responses, filterMode]);

  useEffect(() => {
    if (filteredQuestions.length > 0 && !filteredQuestions.some((q) => q.id === selectedQuestionId)) {
      setSelectedQuestionId(filteredQuestions[0].id);
    }
  }, [filteredQuestions, selectedQuestionId]);

  const currentQuestion =
    filteredQuestions.find((q) => q.id === selectedQuestionId) ||
    filteredQuestions[0];
  const currentResponse = currentQuestion ? attempt.responses[currentQuestion.id] : undefined;
  const reconciledActiveSeconds = useMemo(() => {
    if (!currentQuestion) return 0;
    const evMs = telemetryStats.activeTimeMsByQuestion[currentQuestion.id];
    if (evMs !== undefined) return Math.round(evMs / 1000);
    if (currentResponse?.activeTimeMs !== undefined) return Math.round(currentResponse.activeTimeMs / 1000);
    return Math.round(currentResponse?.timeSpentSeconds || 0);
  }, [currentQuestion, currentResponse, telemetryStats]);

  const handleTagError = (tag: ErrorTag | null) => {
    if (!currentQuestion) return;
    const baseAttempt = latestAttemptRef.current;
    const baseResponse = baseAttempt.responses[currentQuestion.id];
    if (!baseResponse) return;
    const updatedAttempt: Attempt = {
      ...baseAttempt,
      responses: {
        ...baseAttempt.responses,
        [currentQuestion.id]: {
          ...baseResponse,
          errorTag: baseResponse.errorTag === tag ? null : tag,
        },
      },
    };
    latestAttemptRef.current = updatedAttempt;
    setSaveError(null);
    saveAttempt(updatedAttempt)
      .then(() => onReviewUpdated(updatedAttempt))
      .catch((err) => {
        console.error('Failed to persist error tag:', err);
        setSaveError('Failed to save error tag. Please try again.');
      });
  };

  const handleGradeSubjective = (assessment: 'correct' | 'partial' | 'incorrect') => {
    if (!currentQuestion) return;
    const baseAttempt = latestAttemptRef.current;
    const baseResponse = baseAttempt.responses[currentQuestion.id];
    if (!baseResponse) return;
    let earnedMarks = 0;
    let isCorrect = false;
    if (assessment === 'correct') {
      earnedMarks = baseAttempt.markingScheme.subjectivePositive;
      isCorrect = true;
    } else if (assessment === 'partial') {
      earnedMarks = Math.round(baseAttempt.markingScheme.subjectivePositive / 2);
      isCorrect = true;
    } else {
      earnedMarks = baseAttempt.markingScheme.subjectiveNegative;
      isCorrect = false;
    }

    const updatedAttempt: Attempt = {
      ...baseAttempt,
      responses: {
        ...baseAttempt.responses,
        [currentQuestion.id]: {
          ...baseResponse,
          selfAssessment: assessment,
          isCorrect,
          earnedMarks,
        },
      },
    };
    latestAttemptRef.current = updatedAttempt;
    setSaveError(null);

    saveAttempt(updatedAttempt)
      .then(() => onReviewUpdated(updatedAttempt))
      .catch((err) => {
        console.error('Failed to save subjective assessment:', err);
        setSaveError('Failed to save subjective assessment. Please try again.');
      });
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 space-y-5" id="attempt-review-root">
      {/* Header */}
      <div className="apple-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <GlassButton
            size="sm"
            material="tinted"
            icon={<ArrowLeft />}
            onClick={onClose}
            aria-label="Back to Test Analysis"
            className="bg-[var(--glass-btn-surface)] text-[var(--label)]"
          />
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-[var(--label)] truncate">Solution &amp; Response Sheet</h1>
            <p className="text-xs text-[var(--label-2)] truncate">
              {attempt.testName} · {attempt.candidateName} · {new Date(attempt.endTime || attempt.startTime).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <GlassTabs
            aria-label="Filter questions"
            size="sm"
            value={filterMode}
            onValueChange={(mode) => setFilterMode(mode)}
            highlightClassName="bg-[var(--bg-elevated)]"
            options={[
              { value: 'all', label: 'All' },
              { value: 'incorrect', label: 'Incorrect' },
              { value: 'unattempted', label: 'Unattempted' },
              { value: 'correct', label: 'Correct' },
            ]}
          />
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Question Grid */}
        <aside className="lg:col-span-3 apple-card p-4 space-y-4">
          <div className="flex items-center justify-between text-xs text-[var(--label-2)]">
            <span className="font-semibold text-[var(--label)]">Questions ({filteredQuestions.length})</span>
            <span className="font-mono tabular-nums">{testQuestions.length} total</span>
          </div>

          <div data-glass-skip="" className="grid grid-cols-5 gap-2 max-h-[540px] overflow-y-auto pr-1">
            {filteredQuestions.map((q) => {
              const origIdx = testQuestions.findIndex((item) => item.id === q.id);
              const r = attempt.responses[q.id];
              const committed = isResponseCommittedAttempt(r);
              let cls =
                'bg-[var(--bg-inset)] text-[var(--label-2)] border-[var(--separator)]/45 hover:border-[var(--separator-strong)]';
              if (committed && r?.isCorrect === true)
                cls = 'bg-[var(--green-tint)] text-[var(--green)] border-[var(--green-border)]';
              else if (committed && r?.isCorrect === false)
                cls = 'bg-[var(--red-tint)] text-[var(--red)] border-[var(--red-border)]';
              else if (committed && q.answerType === 'subjective')
                cls = 'bg-[var(--purple-tint)] text-[var(--purple)] border-[var(--purple)]/35';

              const isSel = q.id === currentQuestion?.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setSelectedQuestionId(q.id)}
                  className={`aspect-square rounded-lg border text-xs font-mono font-semibold tabular-nums flex items-center justify-center transition-[transform,background-color,border-color] duration-150 cursor-pointer ${cls} ${
                    isSel ? 'ring-2 ring-[var(--accent)] scale-105' : ''
                  }`}
                >
                  {origIdx + 1}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Detailed Question & Root-Cause Tagging */}
        <div className="lg:col-span-9 apple-card p-5 sm:p-6 space-y-6">
          {saveError && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-xl border border-[var(--red-border)] bg-[var(--red-tint)] px-3.5 py-2.5 text-xs text-[var(--red)]"
            >
              <span>{saveError}</span>
              <button
                type="button"
                onClick={() => setSaveError(null)}
                aria-label="Dismiss save error"
                className="p-0.5 hover:opacity-80 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {currentQuestion && currentResponse ? (
            <>
              {/* Context Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--separator)]/45 pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--label)]">
                    <span className="font-mono text-[var(--accent-text)]">{currentQuestion.id}</span>
                    <span aria-hidden="true" className="text-[var(--label-3)]">·</span>
                    <span>{currentQuestion.subject}</span>
                    <span aria-hidden="true" className="text-[var(--label-3)]">·</span>
                    <span className="text-[var(--label-2)] font-medium">{currentQuestion.topic}</span>
                    <span aria-hidden="true" className="text-[var(--label-3)]">·</span>
                    <span className="capitalize text-[var(--label-2)] font-medium">{currentQuestion.difficulty || 'medium'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                  <span className="text-[var(--label-2)]">
                    Time: <strong className="text-[var(--label)]">{reconciledActiveSeconds}s</strong>
                  </span>
                  <span
                    className={`font-bold ${
                      (currentResponse.earnedMarks ?? 0) > 0
                        ? 'text-[var(--green)]'
                        : (currentResponse.earnedMarks ?? 0) < 0
                          ? 'text-[var(--red)]'
                          : 'text-[var(--label-2)]'
                    }`}
                  >
                    {(currentResponse.earnedMarks ?? 0) > 0 ? `+${currentResponse.earnedMarks}` : currentResponse.earnedMarks ?? 0} marks
                  </span>
                </div>
              </div>

              {/* Shared Passage (e.g., UGEE REAP Linguistics / Science / DI sets) */}
              {currentQuestion.passage && (
                <div className="p-4 rounded-xl bg-[var(--bg-inset)] border border-[var(--separator-strong)]/60 space-y-1.5">
                  {currentQuestion.passageTitle && (
                    <div className="text-xs font-semibold text-[var(--accent-text)]">
                      {currentQuestion.passageTitle}
                    </div>
                  )}
                  <LatexRenderer
                    text={currentQuestion.passage}
                    className="text-sm text-[var(--label-2)] leading-relaxed whitespace-pre-line"
                    darkSurface
                  />
                </div>
              )}

              {/* Statement */}
              <div className="p-4 rounded-xl bg-[var(--bg-inset)] border border-[var(--separator)]/45 text-[var(--label)]">
                <LatexRenderer text={currentQuestion.body} className="text-sm text-[var(--label)]" darkSurface />
              </div>

              {/* Options or Numerical */}
              {currentQuestion.answerType === 'mcq' && (
                <div className="space-y-2.5">
                  {currentQuestion.options.map((opt, idx) => {
                    const isSelected = currentResponse.answer === opt.id && isResponseCommittedAttempt(currentResponse);
                    const isCorrect = currentQuestion.correctOptionId === opt.id;
                    let cls = 'border-[var(--separator)]/45 bg-[var(--bg-inset)]';
                    if (isCorrect) cls = 'border-[var(--green-border)] bg-[var(--green-tint)]';
                    if (isSelected && !isCorrect) cls = 'border-[var(--red-border)] bg-[var(--red-tint)]';

                    return (
                      <div key={opt.id} className={`p-3.5 rounded-xl border flex items-start gap-3 ${cls}`}>
                        <span className="font-mono font-semibold text-xs text-[var(--label-2)] mt-0.5">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        <div className="flex-1 text-sm text-[var(--label)]">
                          <LatexRenderer text={opt.text} className="text-[var(--label)]" darkSurface />
                        </div>
                        {isCorrect && <CheckCircle2 className="w-4 h-4 text-[var(--green)] shrink-0 mt-0.5" />}
                        {isSelected && !isCorrect && <AlertCircle className="w-4 h-4 text-[var(--red)] shrink-0 mt-0.5" />}
                      </div>
                    );
                  })}
                </div>
              )}

              {currentQuestion.answerType === 'numerical' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="apple-inset-card p-4">
                    <span className="text-xs text-[var(--label-2)] block mb-1">Your Response</span>
                    <span className="text-lg font-mono font-bold text-[var(--label)] tabular-nums">
                      {isResponseCommittedAttempt(currentResponse) ? currentResponse.answer : 'Unattempted'}
                    </span>
                  </div>
                  <div className="p-4 rounded-xl bg-[var(--green-tint)] border border-[var(--green-border)]">
                    <span className="text-xs text-[var(--label-2)] block mb-1">Official Answer Key</span>
                    <span className="text-lg font-mono font-bold text-[var(--green)] tabular-nums">
                      {currentQuestion.correctValue}
                      {currentQuestion.tolerance ? ` (±${currentQuestion.tolerance})` : ''}
                    </span>
                  </div>
                </div>
              )}

              {/* Root-Cause Error Tagging for Incorrect Questions */}
              {isResponseCommittedAttempt(currentResponse) && currentResponse.isCorrect === false && (
                <div className="apple-inset-card p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--label)]">
                    <Tag className="w-4 h-4 text-[var(--orange)]" />
                    Root-Cause Error Tag (syncs immediately with Analytics &amp; Score Potential)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ERROR_TAG_OPTIONS.map((opt) => {
                      const active = currentResponse.errorTag === opt.value;
                      return (
                        <GlassButton
                          key={opt.value}
                          size="sm"
                          material="tinted"
                          onClick={() => handleTagError(opt.value)}
                          className={
                            active
                              ? 'bg-[var(--accent-fill)] text-white'
                              : 'bg-[var(--glass-btn-surface)] text-[var(--label)]'
                          }
                        >
                          {opt.label}
                        </GlassButton>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Solution / Model Answer */}
              {currentQuestion.modelAnswer && (
                <div className="p-4 rounded-xl bg-[var(--teal-tint)] border border-[var(--teal)]/30 space-y-2">
                  <h4 className="text-xs font-semibold text-[var(--teal)]">Verified Solution</h4>
                  <LatexRenderer text={currentQuestion.modelAnswer} className="text-sm text-[var(--label)]" darkSurface />
                </div>
              )}

              {/* Subjective Self-Assessment */}
              {currentQuestion.answerType === 'subjective' && isResponseCommittedAttempt(currentResponse) && (
                <div className="apple-inset-card p-4 space-y-3">
                  <p className="text-xs font-semibold text-[var(--label)]">Self-Grade Subjective Answer</p>
                  <div className="flex flex-wrap gap-2">
                    <GlassButton
                      size="sm"
                      material="tinted"
                      icon={<Check />}
                      iconPosition="start"
                      onClick={() => handleGradeSubjective('correct')}
                      className="bg-[var(--green-fill)] text-white"
                    >
                      Correct (+{attempt.markingScheme.subjectivePositive})
                    </GlassButton>
                    <GlassButton
                      size="sm"
                      material="tinted"
                      icon={<ThumbsUp />}
                      iconPosition="start"
                      onClick={() => handleGradeSubjective('partial')}
                      className="bg-[var(--orange-fill)] text-white"
                    >
                      Partial (+{Math.round(attempt.markingScheme.subjectivePositive / 2)})
                    </GlassButton>
                    <GlassButton
                      size="sm"
                      material="tinted"
                      icon={<X />}
                      iconPosition="start"
                      onClick={() => handleGradeSubjective('incorrect')}
                      className="bg-[var(--red-fill)] text-white"
                    >
                      Incorrect ({attempt.markingScheme.subjectiveNegative})
                    </GlassButton>
                  </div>
                </div>
              )}
            </>
          ) : filteredQuestions.length === 0 ? (
            <div className="py-16 text-center text-[var(--label-2)] text-sm">
              No questions match the current filter ({filterMode}).
            </div>
          ) : (
            <div className="py-16 text-center text-[var(--label-2)] text-sm">Select a question to inspect.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AttemptReview;
