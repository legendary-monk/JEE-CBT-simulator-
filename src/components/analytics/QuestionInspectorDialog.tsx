/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  XCircle,
  MinusCircle,
  ChevronLeft,
  ChevronRight,
  X,
  Clock,
} from 'lucide-react';
import { Question, QuestionResponse } from '../../types';
import { QuestionAnalyticsRow } from '../../utils/analyticsEngine';
import { evaluateQuestionInspection } from '../../utils/questionInspector';
import { LatexRenderer } from '../LatexRenderer';
import { GlassButton } from '@/components/liquid-glass';

interface QuestionInspectorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: QuestionAnalyticsRow | null;
  question: Question | null;
  response: QuestionResponse | undefined;
  currentIndex: number;
  totalCount: number;
  onPrevious: () => void;
  onNext: () => void;
}

function formatDuration(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

export const QuestionInspectorDialog: React.FC<QuestionInspectorDialogProps> = ({
  open,
  onOpenChange,
  row,
  question,
  response,
  currentIndex,
  totalCount,
  onPrevious,
  onNext,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  const inspection = useMemo(() => {
    if (!question) return null;
    return evaluateQuestionInspection(question, response);
  }, [question, response]);

  if (!open || !row || !question || !inspection) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/35 backdrop-blur-[2px] view-smooth-enter"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onOpenChange(false);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Quick view for Question ${row.questionNumber}`}
        data-testid="question-inspector-dialog"
        className="relative flex flex-col w-full max-w-[430px] max-h-[72vh] rounded-[20px] bg-[var(--bg-elevated)]/96 backdrop-blur-xl border border-[var(--separator-strong)] text-[var(--label)] overflow-hidden shadow-2xl"
      >
        {/* Compact Mini Header */}
        <div className="px-4 py-3 border-b border-[var(--separator)] flex items-start justify-between gap-2.5 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[13.5px] font-bold text-[var(--label)] tracking-[-0.015em]">
                Q{row.questionNumber}
              </span>
              <span className="text-[var(--label-3)]" aria-hidden="true">·</span>
              <span className="text-[12.5px] font-semibold text-[var(--accent-text)]">
                {row.subject}
              </span>
              <span className="text-[var(--label-3)]" aria-hidden="true">·</span>
              <span className="text-[11.5px] text-[var(--label-2)] capitalize">
                {row.difficulty === 'medium' ? 'Moderate' : row.difficulty}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-[var(--label-2)] tabular-nums mt-0.5">
              <span className="truncate max-w-[200px]">{row.topic}</span>
              <span className="text-[var(--label-3)]" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatDuration(row.activeTimeSeconds)}
              </span>
              <span className="text-[var(--label-3)]" aria-hidden="true">·</span>
              <span
                className={`font-semibold ${
                  row.earnedMarks > 0
                    ? 'text-[var(--green)]'
                    : row.earnedMarks < 0
                      ? 'text-[var(--red)]'
                      : 'text-[var(--label-2)]'
                }`}
              >
                {row.earnedMarks > 0 ? `+${row.earnedMarks}` : row.earnedMarks}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close question popup"
            className="w-7 h-7 rounded-full bg-[var(--fill-2)] hover:bg-[var(--fill-1)] text-[var(--label-2)] hover:text-[var(--label)] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Scrollable Compact Mini Body */}
        <div className="px-4 py-3.5 overflow-y-auto space-y-3 flex-1">
          {/* Optional Collapsible Passage Context for UGEE REAP sets */}
          {question.passage && (
            <details className="rounded-xl bg-[var(--bg-inset)] border border-[var(--separator)] overflow-hidden">
              <summary className="px-3 py-2 text-[11.5px] font-semibold text-[var(--accent-text)] cursor-pointer select-none hover:bg-[var(--fill-3)] transition-colors">
                {question.passageTitle ? `Passage: ${question.passageTitle}` : 'View Passage Context'}
              </summary>
              <div className="px-3 pb-3 pt-1 border-t border-[var(--separator)] max-h-[180px] overflow-y-auto">
                <LatexRenderer
                  text={question.passage}
                  className="text-[12px] leading-relaxed text-[var(--label-2)] whitespace-pre-line"
                  darkSurface
                />
              </div>
            </details>
          )}

          {/* Full Question Statement */}
          <div
            data-testid="inspector-question-body"
            className="p-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--separator)] text-[var(--label)]"
          >
            <LatexRenderer
              text={question.body}
              className="text-[13px] leading-relaxed text-[var(--label)]"
              darkSurface
            />
          </div>

          {/* MCQ Options */}
          {question.answerType === 'mcq' && (
            <div className="space-y-2" data-testid="inspector-options-list">
              {inspection.options.map((item) => {
                const isGreen = item.tone === 'correct';
                const isRed = item.tone === 'wrong';

                const boxCls = isGreen
                  ? 'border-2 border-[var(--green)] bg-[var(--green-tint)]'
                  : isRed
                    ? 'border-2 border-[var(--red)] bg-[var(--red-tint)]'
                    : 'border border-[var(--separator)] bg-[var(--bg-inset)]';

                return (
                  <div
                    key={item.option.id}
                    data-testid={`inspector-option-${item.letter}`}
                    data-option-tone={item.tone}
                    className={`p-2.5 rounded-xl flex items-start gap-2.5 transition-colors ${boxCls}`}
                  >
                    <span
                      className={`w-5 h-5 rounded-md font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                        isGreen
                          ? 'bg-[var(--green)] text-white'
                          : isRed
                            ? 'bg-[var(--red)] text-white'
                            : 'bg-[var(--fill-2)] text-[var(--label-2)]'
                      }`}
                    >
                      {item.letter}
                    </span>

                    <div className="flex-1 min-w-0 text-[12.5px] leading-snug text-[var(--label)]">
                      <LatexRenderer text={item.option.text} className="text-[var(--label)]" darkSurface />
                    </div>

                    {(isGreen || isRed) && (
                      <div className="shrink-0 mt-0.5">
                        {isGreen && (
                          <CheckCircle2
                            aria-label="Right option"
                            className="w-4 h-4 text-[var(--green)]"
                          />
                        )}
                        {isRed && (
                          <XCircle
                            aria-label="Wrong selection"
                            className="w-4 h-4 text-[var(--red)]"
                          />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Numerical Answer View */}
          {question.answerType === 'numerical' && (
            <div className="grid grid-cols-2 gap-2.5" data-testid="inspector-numerical-box">
              {inspection.verdict === 'incorrect' && (
                <div
                  data-option-tone="wrong"
                  className="p-3 rounded-xl border-2 border-[var(--red)] bg-[var(--red-tint)]"
                >
                  <div className="text-[11px] font-semibold text-[var(--red)] flex items-center gap-1">
                    <XCircle className="w-3 h-3" />
                    Your Answer
                  </div>
                  <div className="mt-1 text-[16px] font-mono font-bold text-[var(--label)] tabular-nums">
                    {inspection.userAnswerDisplay}
                  </div>
                </div>
              )}

              <div
                data-option-tone="correct"
                className={`p-3 rounded-xl border-2 border-[var(--green)] bg-[var(--green-tint)] ${
                  inspection.verdict !== 'incorrect' ? 'col-span-2' : ''
                }`}
              >
                <div className="text-[11px] font-semibold text-[var(--green)] flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  {inspection.verdict === 'right' ? 'Right Answer' : 'Official Answer'}
                </div>
                <div className="mt-1 text-[16px] font-mono font-bold text-[var(--green)] tabular-nums">
                  {inspection.rightAnswerDisplay ?? 'Not keyed'}
                </div>
              </div>
            </div>
          )}

          {/* Subjective Answer View */}
          {question.answerType === 'subjective' && (
            <div className="space-y-2">
              {inspection.userAnswerDisplay && (
                <div
                  className={`p-3 rounded-xl border-2 ${
                    inspection.verdict === 'right'
                      ? 'border-[var(--green)] bg-[var(--green-tint)]'
                      : inspection.verdict === 'incorrect'
                        ? 'border-[var(--red)] bg-[var(--red-tint)]'
                        : 'border-[var(--separator)] bg-[var(--bg-inset)]'
                  }`}
                >
                  <div className="text-[11px] font-semibold text-[var(--label-2)] mb-0.5">
                    Your Response
                  </div>
                  <p className="text-[12.5px] text-[var(--label)] whitespace-pre-wrap">
                    {inspection.userAnswerDisplay}
                  </p>
                </div>
              )}
              {question.modelAnswer && (
                <div className="p-3 rounded-xl border-2 border-[var(--green)] bg-[var(--green-tint)]">
                  <div className="text-[11px] font-semibold text-[var(--green)] mb-0.5">
                    Model Answer
                  </div>
                  <LatexRenderer text={question.modelAnswer} className="text-[12.5px] text-[var(--label)]" darkSurface />
                </div>
              )}
            </div>
          )}

          {/* Compact Bottom Verdict Strip */}
          <div
            data-testid="inspector-verdict-banner"
            data-verdict={inspection.verdict}
            className={`p-3 rounded-xl border flex items-start gap-2.5 ${
              inspection.verdict === 'right'
                ? 'border-[var(--green-border)] bg-[var(--green-tint)] text-[var(--green)]'
                : inspection.verdict === 'incorrect'
                  ? 'border-[var(--red-border)] bg-[var(--red-tint)] text-[var(--red)]'
                  : 'border-[var(--separator)] bg-[var(--bg-inset)] text-[var(--label-2)]'
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {inspection.verdict === 'right' && <CheckCircle2 className="w-4 h-4" />}
              {inspection.verdict === 'incorrect' && <XCircle className="w-4 h-4" />}
              {(inspection.verdict === 'unattempted' || inspection.verdict === 'pending') && (
                <MinusCircle className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-bold leading-snug">
                {inspection.verdictTitle}
              </div>
              <div className="text-[12px] text-[var(--label)]/85 mt-0.5 leading-snug">
                {inspection.verdictDetail}
              </div>
            </div>
          </div>
        </div>

        {/* Compact Mini Navigation Footer */}
        <div className="px-4 py-2.5 border-t border-[var(--separator)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <GlassButton
              type="button"
              size="sm"
              material="tinted"
              disabled={currentIndex <= 0}
              onClick={onPrevious}
              icon={<ChevronLeft />}
              iconPosition="start"
              className="bg-[var(--glass-btn-surface)] text-[var(--label)] disabled:opacity-40"
            >
              Prev
            </GlassButton>
            <span className="text-[11.5px] font-mono text-[var(--label-2)] tabular-nums px-1">
              {currentIndex + 1}/{totalCount}
            </span>
            <GlassButton
              type="button"
              size="sm"
              material="tinted"
              disabled={currentIndex >= totalCount - 1}
              onClick={onNext}
              icon={<ChevronRight />}
              iconPosition="end"
              className="bg-[var(--glass-btn-surface)] text-[var(--label)] disabled:opacity-40"
            >
              Next
            </GlassButton>
          </div>

          <GlassButton
            type="button"
            size="sm"
            material="tinted"
            onClick={() => onOpenChange(false)}
            className="bg-[var(--glass-btn-surface)] text-[var(--label)]"
          >
            Close
          </GlassButton>
        </div>
      </div>
    </div>,
    document.body
  );
};
