/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { Attempt, ErrorTag, Question } from '../types';
import { LatexRenderer } from './LatexRenderer';
import { saveAttempt } from '../db';
import { deriveTelemetryStatsFromEvents, isResponseCommittedAttempt } from '../utils/analyticsEngine';
import { Check, X, CheckCircle2, AlertCircle, ThumbsUp, ArrowLeft, Tag } from 'lucide-react';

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
    filteredQuestions[0] ||
    testQuestions[0];
  const currentResponse = currentQuestion ? attempt.responses[currentQuestion.id] : undefined;
  const reconciledActiveSeconds = useMemo(() => {
    if (!currentQuestion) return 0;
    const evMs = telemetryStats.activeTimeMsByQuestion[currentQuestion.id];
    if (evMs !== undefined) return Math.round(evMs / 1000);
    if (currentResponse?.activeTimeMs !== undefined) return Math.round(currentResponse.activeTimeMs / 1000);
    return Math.round(currentResponse?.timeSpentSeconds || 0);
  }, [currentQuestion, currentResponse, telemetryStats]);

  const handleTagError = (tag: ErrorTag | null) => {
    if (!currentQuestion || !currentResponse) return;
    const updatedAttempt: Attempt = {
      ...attempt,
      responses: {
        ...attempt.responses,
        [currentQuestion.id]: {
          ...currentResponse,
          errorTag: currentResponse.errorTag === tag ? null : tag,
        },
      },
    };
    saveAttempt(updatedAttempt)
      .then(() => onReviewUpdated(updatedAttempt))
      .catch((err) => console.error('Failed to persist error tag:', err));
  };

  const handleGradeSubjective = (assessment: 'correct' | 'partial' | 'incorrect') => {
    if (!currentQuestion || !currentResponse) return;
    let earnedMarks = 0;
    let isCorrect = false;
    if (assessment === 'correct') {
      earnedMarks = attempt.markingScheme.subjectivePositive;
      isCorrect = true;
    } else if (assessment === 'partial') {
      earnedMarks = Math.round(attempt.markingScheme.subjectivePositive / 2);
      isCorrect = true;
    } else {
      earnedMarks = attempt.markingScheme.subjectiveNegative;
      isCorrect = false;
    }

    const updatedAttempt: Attempt = {
      ...attempt,
      responses: {
        ...attempt.responses,
        [currentQuestion.id]: {
          ...currentResponse,
          selfAssessment: assessment,
          isCorrect,
          earnedMarks,
        },
      },
    };

    saveAttempt(updatedAttempt)
      .then(() => onReviewUpdated(updatedAttempt))
      .catch((err) => console.error('Failed to save subjective assessment:', err));
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-6 space-y-5" id="attempt-review-root">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#161B26] border border-white/10 rounded-xl p-5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to Test Analysis"
            className="w-9 h-9 rounded-full bg-[#1B212E] hover:bg-[#232A3A] text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-100 truncate">Solution & Response Sheet Review</h1>
            <p className="text-xs text-slate-400 truncate">
              {attempt.testName} · {attempt.candidateName} · {new Date(attempt.endTime || attempt.startTime).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-[#0E1117] p-1 rounded-lg border border-white/10">
          {(['all', 'incorrect', 'unattempted', 'correct'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setFilterMode(mode)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                filterMode === mode ? 'bg-[#89B4FA] text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Question Grid */}
        <aside className="lg:col-span-3 bg-[#161B26] border border-white/10 rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-slate-200">Questions ({filteredQuestions.length})</span>
            <span className="font-mono tabular-nums">{testQuestions.length} total</span>
          </div>

          <div className="grid grid-cols-5 gap-2 max-h-[540px] overflow-y-auto pr-1">
            {filteredQuestions.map((q) => {
              const origIdx = testQuestions.findIndex((item) => item.id === q.id);
              const r = attempt.responses[q.id];
              const committed = isResponseCommittedAttempt(r);
              let cls = 'bg-[#1B212E] text-slate-400 border-white/5 hover:border-white/20';
              if (committed && r?.isCorrect === true) cls = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
              else if (committed && r?.isCorrect === false) cls = 'bg-rose-500/20 text-rose-300 border-rose-500/40';
              else if (committed && q.answerType === 'subjective') cls = 'bg-purple-500/20 text-purple-300 border-purple-500/40';

              const isSel = q.id === currentQuestion?.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setSelectedQuestionId(q.id)}
                  className={`aspect-square rounded-lg border text-xs font-mono font-bold tabular-nums flex items-center justify-center transition-all cursor-pointer ${cls} ${
                    isSel ? 'ring-2 ring-[#89B4FA] scale-105' : ''
                  }`}
                >
                  {origIdx + 1}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Detailed Question & Root-Cause Tagging */}
        <div className="lg:col-span-9 bg-[#161B26] border border-white/10 rounded-xl p-6 space-y-6">
          {currentQuestion && currentResponse ? (
            <>
              {/* Context Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                    <span className="font-mono text-[#89B4FA]">{currentQuestion.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{currentQuestion.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-400">{currentQuestion.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize text-slate-400">{currentQuestion.difficulty || 'medium'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                  <span className="text-slate-400">
                    Time: <strong className="text-slate-100">{reconciledActiveSeconds}s</strong>
                  </span>
                  <span
                    className={`font-bold ${
                      (currentResponse.earnedMarks ?? 0) > 0
                        ? 'text-emerald-400'
                        : (currentResponse.earnedMarks ?? 0) < 0
                          ? 'text-rose-400'
                          : 'text-slate-400'
                    }`}
                  >
                    {(currentResponse.earnedMarks ?? 0) > 0 ? `+${currentResponse.earnedMarks}` : currentResponse.earnedMarks ?? 0} marks
                  </span>
                </div>
              </div>

              {/* Statement */}
              <div className="p-4 rounded-lg bg-[#0E1117] border border-white/10 text-slate-100">
                <LatexRenderer text={currentQuestion.body} className="text-sm text-slate-100" darkSurface />
              </div>

              {/* Options or Numerical */}
              {currentQuestion.answerType === 'mcq' && (
                <div className="space-y-2.5">
                  {currentQuestion.options.map((opt, idx) => {
                    const isSelected = currentResponse.answer === opt.id && isResponseCommittedAttempt(currentResponse);
                    const isCorrect = currentQuestion.correctOptionId === opt.id;
                    let cls = 'border-white/10 bg-[#1B212E]/50';
                    if (isCorrect) cls = 'border-emerald-500/50 bg-emerald-950/30';
                    if (isSelected && !isCorrect) cls = 'border-rose-500/50 bg-rose-950/30';

                    return (
                      <div key={opt.id} className={`p-3.5 rounded-lg border flex items-start gap-3 ${cls}`}>
                        <span className="font-mono font-bold text-xs text-slate-400 mt-0.5">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        <div className="flex-1 text-sm text-slate-100">
                          <LatexRenderer text={opt.text} className="text-slate-100" darkSurface />
                        </div>
                        {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />}
                        {isSelected && !isCorrect && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />}
                      </div>
                    );
                  })}
                </div>
              )}

              {currentQuestion.answerType === 'numerical' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-[#0E1117] border border-white/10">
                    <span className="text-xs text-slate-400 block mb-1">Your Response</span>
                    <span className="text-lg font-mono font-bold text-slate-100 tabular-nums">
                      {isResponseCommittedAttempt(currentResponse) ? currentResponse.answer : 'Unattempted'}
                    </span>
                  </div>
                  <div className="p-4 rounded-lg bg-[#0E1117] border border-emerald-500/30">
                    <span className="text-xs text-slate-400 block mb-1">Official Answer Key</span>
                    <span className="text-lg font-mono font-bold text-emerald-400 tabular-nums">
                      {currentQuestion.correctValue}
                      {currentQuestion.tolerance ? ` (±${currentQuestion.tolerance})` : ''}
                    </span>
                  </div>
                </div>
              )}

              {/* Root-Cause Error Tagging for Incorrect Questions */}
              {isResponseCommittedAttempt(currentResponse) && currentResponse.isCorrect === false && (
                <div className="p-4 rounded-xl bg-[#1B212E] border border-white/10 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-100">
                    <Tag className="w-4 h-4 text-[#FB923C]" />
                    Root-Cause Error Tag (syncs immediately with Analytics & Score Potential)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ERROR_TAG_OPTIONS.map((opt) => {
                      const active = currentResponse.errorTag === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleTagError(opt.value)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#FB923C] text-slate-950'
                              : 'bg-[#0E1117] text-slate-300 border border-white/10 hover:border-white/25'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Solution / Model Answer */}
              {currentQuestion.modelAnswer && (
                <div className="p-4 rounded-xl bg-[#0E1117] border border-[#5EEAD4]/20 space-y-2">
                  <h4 className="text-xs font-bold text-[#5EEAD4]">Verified Solution</h4>
                  <LatexRenderer text={currentQuestion.modelAnswer} className="text-sm text-slate-200" darkSurface />
                </div>
              )}

              {/* Subjective Self-Assessment */}
              {currentQuestion.answerType === 'subjective' && isResponseCommittedAttempt(currentResponse) && (
                <div className="p-4 rounded-xl bg-[#1B212E] border border-white/10 space-y-3">
                  <p className="text-xs font-semibold text-slate-200">Self-Grade Subjective Answer</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleGradeSubjective('correct')}
                      className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Correct (+{attempt.markingScheme.subjectivePositive})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGradeSubjective('partial')}
                      className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      Partial (+{Math.round(attempt.markingScheme.subjectivePositive / 2)})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGradeSubjective('incorrect')}
                      className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Incorrect ({attempt.markingScheme.subjectiveNegative})
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="py-16 text-center text-slate-400 text-sm">Select a question to inspect.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AttemptReview;
