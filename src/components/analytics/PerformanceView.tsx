/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Filter, Tag, CheckCircle2, XCircle, MinusCircle, AlertTriangle, Eye } from 'lucide-react';
import { DerivedAttemptAnalytics, QuestionAnalyticsRow } from '../../utils/analyticsEngine';
import { Attempt, ErrorTag, Question } from '../../types';
import { ERROR_TAG_OPTIONS } from '../AttemptReview';
import { QUIZRR_CBT_BENCHMARKS } from '../../data/jeeAtlasData';
import { GlassSelect } from '@/components/liquid-glass/glass-select';
import { QuestionInspectorDialog } from './QuestionInspectorDialog';

interface PerformanceViewProps {
  analytics: DerivedAttemptAnalytics;
  attempt: Attempt;
  questions: Question[];
  mode: 'personal' | 'comparative';
  onUpdateErrorTag: (questionId: string, tag: ErrorTag | null) => void;
}

function formatSec(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

export const PerformanceView: React.FC<PerformanceViewProps> = ({
  analytics,
  attempt,
  questions,
  mode,
  onUpdateErrorTag,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | 'incorrect' | 'correct' | 'unattempted'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [inspectedQuestionId, setInspectedQuestionId] = useState<string | null>(null);

  const questionsById = useMemo(() => {
    const map = new Map<string, Question>();
    for (const q of questions) {
      map.set(q.id, q);
    }
    return map;
  }, [questions]);

  const subjects = useMemo(() => ['ALL', ...analytics.subjects.map((s) => s.subject)], [analytics.subjects]);

  const filteredQuestions = useMemo(() => {
    return analytics.questions.filter((q) => {
      if (subjectFilter !== 'ALL' && q.subject !== subjectFilter) return false;
      if (statusFilter !== 'all' && q.status !== statusFilter) return false;
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
      return true;
    });
  }, [analytics.questions, subjectFilter, statusFilter, difficultyFilter]);

  const inspectedIndex = useMemo(() => {
    if (!inspectedQuestionId) return -1;
    return filteredQuestions.findIndex((row) => row.questionId === inspectedQuestionId);
  }, [filteredQuestions, inspectedQuestionId]);

  const inspectedRow =
    inspectedIndex >= 0
      ? filteredQuestions[inspectedIndex]
      : inspectedQuestionId
        ? analytics.questions.find((row) => row.questionId === inspectedQuestionId) || null
        : null;
  const inspectedQuestion = inspectedRow ? questionsById.get(inspectedRow.questionId) || null : null;
  const inspectedResponse = inspectedRow ? attempt.responses[inspectedRow.questionId] : undefined;

  const totalIncorrect = analytics.incorrect;

  return (
    <div className="space-y-5">
      {/* Top Row: Error Root-Cause Distribution + Topic Strength Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Error Breakdown */}
        <div className="lg:col-span-5 apple-card p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold text-[var(--label)] flex items-center gap-2">
                <Tag className="w-4 h-4 text-[var(--orange)]" />
                Root-Cause Error Breakdown
              </h3>
              <p className="text-[13px] text-[var(--label-2)] mt-0.5">
                Tag incorrect questions below to unlock precision Score Potential fixes
              </p>
            </div>
            <span className="text-[12px] font-mono font-semibold text-[var(--red)] tabular-nums whitespace-nowrap shrink-0">
              {totalIncorrect} wrong
            </span>
          </div>

          <div className="space-y-3 text-[13px] tabular-nums">
            {ERROR_TAG_OPTIONS.map((opt) => {
              const count = analytics.errorTagCounts[opt.value] || 0;
              const pct = totalIncorrect > 0 ? Math.round((count / totalIncorrect) * 100) : 0;
              const atlasMedianPct =
                (QUIZRR_CBT_BENCHMARKS.median.errorBreakdown as Record<string, number>)[opt.value];
              return (
                <div key={opt.value} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--label)] font-medium">{opt.label}</span>
                    <span className="text-[var(--label-2)]">
                      <strong className="text-[var(--label)]">{count}</strong> ({pct}%)
                      {mode === 'comparative' && atlasMedianPct !== undefined && (
                        <span className="text-[var(--label-3)] ml-1.5">· Atlas {atlasMedianPct}%</span>
                      )}
                    </span>
                  </div>
                  <div className="h-1.5 bg-[var(--fill-2)] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[var(--accent)] rounded-full transition-[width] duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
            <div className="pt-2.5 border-t border-[var(--separator)] flex items-center justify-between text-[var(--label-2)]">
              <span>Untagged Incorrect</span>
              <span className="font-semibold text-[var(--orange)]">{analytics.errorTagCounts.untagged}</span>
            </div>
          </div>
        </div>

        {/* Topic-Wise Accuracy Breakdown */}
        <div className="lg:col-span-7 apple-card overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[var(--separator)] flex items-center justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold text-[var(--label)]">Topic Accuracy &amp; Net Marks</h3>
              <p className="text-[13px] text-[var(--label-2)] mt-0.5">
                Sorted by lowest accuracy first to highlight immediate revision leverage
              </p>
            </div>
            <span className="text-[12px] font-mono text-[var(--label-2)] shrink-0">
              {analytics.topics.length} topics
            </span>
          </div>
          <div data-glass-skip="" className="overflow-auto max-h-[300px]">
            <table className="w-full text-left border-collapse text-[13px] tabular-nums">
              <thead className="sticky top-0 bg-[var(--bg-inset)] z-10">
                <tr className="text-[var(--label-2)] border-b border-[var(--separator)]">
                  <th className="py-2.5 px-4 font-semibold">Topic</th>
                  <th className="py-2.5 px-3 font-semibold">Subject</th>
                  <th className="py-2.5 px-3 font-semibold text-right">C / W / Sk</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Accuracy</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--separator)]/60">
                {[...analytics.topics]
                  .sort((a, b) => a.accuracy - b.accuracy || a.netMarks - b.netMarks)
                  .map((t) => (
                    <tr key={`${t.subject}-${t.topic}`} className="hover:bg-[var(--fill-3)] transition-colors">
                      <td className="py-2.5 px-4 font-medium text-[var(--label)]">{t.topic}</td>
                      <td className="py-2.5 px-3 text-[var(--label-2)]">{t.subject}</td>
                      <td className="py-2.5 px-3 text-right">
                        <span className="text-[var(--green)] font-semibold">{t.correct}</span>
                        <span className="text-[var(--label-3)]">/</span>
                        <span className="text-[var(--red)] font-semibold">{t.incorrect}</span>
                        <span className="text-[var(--label-3)]">/</span>
                        <span className="text-[var(--label-2)]">{t.total - t.attempted}</span>
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-semibold ${
                          t.accuracy >= 75
                            ? 'text-[var(--green)]'
                            : t.accuracy >= 50
                              ? 'text-[var(--orange)]'
                              : 'text-[var(--red)]'
                        }`}
                      >
                        {t.accuracy}%
                      </td>
                      <td className="py-2.5 px-4 text-right font-semibold text-[var(--label)]">
                        {t.netMarks > 0 ? `+${t.netMarks}` : t.netMarks}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom: Full Question-by-Question Diagnostic Table with Inline Persisted Error Tagging */}
      <div className="apple-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--separator)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--label)] flex items-center gap-2">
              <Filter className="w-4 h-4 text-[var(--accent-text)]" />
              Question-by-Question Diagnostic Log ({filteredQuestions.length})
            </h3>
            <p className="text-[13px] text-[var(--label-2)] mt-0.5">
              Active time excludes pauses and hidden tabs · Click View to inspect any full question and answer key
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <GlassSelect
              label={<span className="sr-only">Filter by subject</span>}
              value={subjectFilter}
              onValueChange={(next) => {
                if (next) setSubjectFilter(next);
              }}
              placeholder="All Subjects"
              className="min-w-[132px]"
              options={subjects.map((s) => ({
                value: s,
                label: s === 'ALL' ? 'All Subjects' : s,
              }))}
            />

            <GlassSelect
              label={<span className="sr-only">Filter by status</span>}
              value={statusFilter}
              onValueChange={(next) => {
                if (next) setStatusFilter(next as typeof statusFilter);
              }}
              placeholder="All Outcomes"
              className="min-w-[144px]"
              options={[
                { value: 'all', label: 'All Outcomes' },
                { value: 'incorrect', label: 'Incorrect Only' },
                { value: 'correct', label: 'Correct Only' },
                { value: 'unattempted', label: 'Unattempted Only' },
              ]}
            />

            <GlassSelect
              label={<span className="sr-only">Filter by difficulty</span>}
              value={difficultyFilter}
              onValueChange={(next) => {
                if (next) setDifficultyFilter(next as typeof difficultyFilter);
              }}
              placeholder="All Difficulty"
              className="min-w-[132px]"
              options={[
                { value: 'all', label: 'All Difficulty' },
                { value: 'easy', label: 'Easy' },
                { value: 'medium', label: 'Moderate' },
                { value: 'hard', label: 'Tough' },
              ]}
            />
          </div>
        </div>

        <div data-glass-skip="" className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px] tabular-nums">
            <thead>
              <tr className="bg-[var(--bg-inset)] text-[var(--label-2)] border-b border-[var(--separator)]">
                <th className="py-2.5 px-4 font-semibold">Q#</th>
                <th className="py-2.5 px-3 font-semibold">Subject · Topic</th>
                <th className="py-2.5 px-3 font-semibold">Difficulty</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-3 font-semibold text-right">Marks</th>
                <th className="py-2.5 px-3 font-semibold text-right">Active / Ideal</th>
                <th className="py-2.5 px-3 font-semibold text-right">Visits / Flips</th>
                <th className="py-2.5 px-3 font-semibold">Root-Cause Tag</th>
                <th className="py-2.5 px-4 font-semibold text-right">Question</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--separator)]/60">
              {filteredQuestions.map((row: QuestionAnalyticsRow) => {
                const overTime = row.activeTimeSeconds > row.idealTimeSeconds;
                return (
                  <tr key={row.questionId} className="hover:bg-[var(--fill-3)] transition-colors">
                    <td className="py-3 px-4 font-semibold text-[var(--label)] whitespace-nowrap">
                      Q{row.questionNumber}
                      {row.isPainful && (
                        <span
                          title="Painful Question: Easy question missed or answered incorrectly"
                          className="ml-1.5 inline-block text-[var(--red)] align-middle"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 inline" />
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-[var(--label)] font-medium">{row.subject}</div>
                      <div className="text-[12px] text-[var(--label-2)] truncate max-w-[240px]">
                        {row.topic} · {row.section}
                      </div>
                    </td>
                    <td className="py-3 px-3 capitalize text-[var(--label-2)]">
                      {row.difficulty === 'medium' ? 'Moderate' : row.difficulty}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {row.status === 'correct' && (
                        <span className="inline-flex items-center gap-1 text-[var(--green)] font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Correct
                        </span>
                      )}
                      {row.status === 'incorrect' && (
                        <span className="inline-flex items-center gap-1 text-[var(--red)] font-semibold">
                          <XCircle className="w-3.5 h-3.5" /> Wrong
                        </span>
                      )}
                      {row.status === 'unattempted' && (
                        <span className="inline-flex items-center gap-1 text-[var(--label-2)]">
                          <MinusCircle className="w-3.5 h-3.5" /> Skipped
                        </span>
                      )}
                      {row.status === 'pending' && (
                        <span className="text-[var(--orange)] font-medium">Pending</span>
                      )}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-semibold ${
                        row.earnedMarks > 0
                          ? 'text-[var(--green)]'
                          : row.earnedMarks < 0
                            ? 'text-[var(--red)]'
                            : 'text-[var(--label-2)]'
                      }`}
                    >
                      {row.earnedMarks > 0 ? `+${row.earnedMarks}` : row.earnedMarks}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <span className={overTime ? 'text-[var(--orange)] font-semibold' : 'text-[var(--label)]'}>
                        {formatSec(row.activeTimeSeconds)}
                      </span>
                      <span className="text-[var(--label-2)]"> / {formatSec(row.idealTimeSeconds)}</span>
                    </td>
                    <td className="py-3 px-3 text-right text-[var(--label-2)] whitespace-nowrap">
                      {row.visitCount}v · {row.answerChangeCount}f
                    </td>
                    <td className="py-3 px-3">
                      {row.status === 'incorrect' ? (
                        <select
                          aria-label={`Root cause tag for question ${row.questionNumber}`}
                          data-testid={`error-tag-select-${row.questionId}`}
                          value={row.errorTag || ''}
                          onChange={(e) =>
                            onUpdateErrorTag(
                              row.questionId,
                              e.target.value ? (e.target.value as ErrorTag) : null
                            )
                          }
                          className={`w-full max-w-[180px] min-h-[34px] bg-[var(--bg-inset)] border rounded-lg px-2.5 py-1 text-[12px] font-medium cursor-pointer ${
                            row.errorTag
                              ? 'border-[var(--accent-border)] text-[var(--label)]'
                              : 'border-[var(--orange-border)] text-[var(--orange)]'
                          }`}
                        >
                          <option value="">Assign error cause…</option>
                          {ERROR_TAG_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-[var(--label-3)]">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        data-testid={`inspect-question-${row.questionId}`}
                        aria-label={`View question ${row.questionNumber}`}
                        onClick={() => setInspectedQuestionId(row.questionId)}
                        className="opt-glass-btn h-8 px-3 rounded-full bg-[var(--glass-btn-surface)] text-[var(--label)] hover:text-[var(--accent-text)] inline-flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 shrink-0" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full Question & Option Inspector Modal */}
      <QuestionInspectorDialog
        open={Boolean(inspectedQuestionId && inspectedRow && inspectedQuestion)}
        onOpenChange={(open) => {
          if (!open) setInspectedQuestionId(null);
        }}
        row={inspectedRow}
        question={inspectedQuestion}
        response={inspectedResponse}
        currentIndex={inspectedIndex >= 0 ? inspectedIndex : 0}
        totalCount={filteredQuestions.length}
        onPrevious={() => {
          if (inspectedIndex > 0) {
            setInspectedQuestionId(filteredQuestions[inspectedIndex - 1].questionId);
          }
        }}
        onNext={() => {
          if (inspectedIndex >= 0 && inspectedIndex < filteredQuestions.length - 1) {
            setInspectedQuestionId(filteredQuestions[inspectedIndex + 1].questionId);
          }
        }}
      />
    </div>
  );
};
