/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Filter, Tag, CheckCircle2, XCircle, MinusCircle, AlertTriangle } from 'lucide-react';
import { DerivedAttemptAnalytics, QuestionAnalyticsRow } from '../../utils/analyticsEngine';
import { ErrorTag } from '../../types';
import { ERROR_TAG_OPTIONS } from '../AttemptReview';
import { QUIZRR_CBT_BENCHMARKS } from '../../data/jeeAtlasData';

interface PerformanceViewProps {
  analytics: DerivedAttemptAnalytics;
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
  mode,
  onUpdateErrorTag,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | 'incorrect' | 'correct' | 'unattempted'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');

  const subjects = useMemo(() => ['ALL', ...analytics.subjects.map((s) => s.subject)], [analytics.subjects]);

  const filteredQuestions = useMemo(() => {
    return analytics.questions.filter((q) => {
      if (subjectFilter !== 'ALL' && q.subject !== subjectFilter) return false;
      if (statusFilter !== 'all' && q.status !== statusFilter) return false;
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
      return true;
    });
  }, [analytics.questions, subjectFilter, statusFilter, difficultyFilter]);

  const totalIncorrect = analytics.incorrect;

  return (
    <div className="space-y-5">
      {/* Top Row: Error Root-Cause Distribution + Topic Strength Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Error Breakdown */}
        <div className="lg:col-span-5 bg-[#1B212E] border border-white/[0.08] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Tag className="w-4 h-4 text-amber-400" />
                Root-Cause Error Breakdown
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Tag incorrect questions below to unlock precision Score Potential fixes
              </p>
            </div>
            <span className="text-xs font-mono text-rose-400 tabular-nums whitespace-nowrap shrink-0">
              {totalIncorrect} wrong
            </span>
          </div>

          <div className="space-y-2.5 text-xs tabular-nums">
            {ERROR_TAG_OPTIONS.map((opt) => {
              const count = analytics.errorTagCounts[opt.value] || 0;
              const pct = totalIncorrect > 0 ? Math.round((count / totalIncorrect) * 100) : 0;
              const atlasMedianPct =
                (QUIZRR_CBT_BENCHMARKS.median.errorBreakdown as Record<string, number>)[opt.value];
              return (
                <div key={opt.value} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300 font-medium">{opt.label}</span>
                    <span className="text-slate-400">
                      <strong className="text-white">{count}</strong> ({pct}%)
                      {mode === 'comparative' && atlasMedianPct !== undefined && (
                        <span className="text-slate-500 ml-2">· Atlas avg {atlasMedianPct}%</span>
                      )}
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#0E1117] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#89B4FA] rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
            <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-slate-400">
              <span>Untagged Incorrect</span>
              <span className="font-semibold text-amber-300">{analytics.errorTagCounts.untagged}</span>
            </div>
          </div>
        </div>

        {/* Topic-Wise Accuracy Breakdown */}
        <div className="lg:col-span-7 bg-[#1B212E] border border-white/[0.08] rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Topic Accuracy &amp; Net Marks</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Sorted by lowest accuracy first to highlight immediate revision leverage
              </p>
            </div>
            <span className="text-xs font-mono text-slate-400">{analytics.topics.length} topics</span>
          </div>
          <div className="overflow-auto max-h-[300px]">
            <table className="w-full text-left border-collapse text-xs tabular-nums">
              <thead className="sticky top-0 bg-[#161B26] z-10">
                <tr className="text-slate-400 border-b border-white/[0.08]">
                  <th className="py-2.5 px-4 font-semibold">Topic</th>
                  <th className="py-2.5 px-3 font-semibold">Subject</th>
                  <th className="py-2.5 px-3 font-semibold text-right">C / W / Sk</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Accuracy</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {[...analytics.topics]
                  .sort((a, b) => a.accuracy - b.accuracy || a.netMarks - b.netMarks)
                  .map((t) => (
                    <tr key={`${t.subject}-${t.topic}`} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 px-4 font-medium text-slate-200">{t.topic}</td>
                      <td className="py-2.5 px-3 text-slate-400">{t.subject}</td>
                      <td className="py-2.5 px-3 text-right">
                        <span className="text-emerald-400">{t.correct}</span>/
                        <span className="text-rose-400">{t.incorrect}</span>/
                        <span className="text-slate-500">{t.total - t.attempted}</span>
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-semibold ${
                          t.accuracy >= 75
                            ? 'text-emerald-400'
                            : t.accuracy >= 50
                              ? 'text-amber-300'
                              : 'text-rose-400'
                        }`}
                      >
                        {t.accuracy}%
                      </td>
                      <td className="py-2.5 px-4 text-right font-bold text-white">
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
      <div className="bg-[#1B212E] border border-white/[0.08] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Filter className="w-4 h-4 text-[#89B4FA]" />
              Question-by-Question Diagnostic Log ({filteredQuestions.length})
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Active time accounts for revisits and tab-visibility pauses · Assign root-cause tags directly in the table
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Filter by subject"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="bg-[#11151E] border border-white/10 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-[#89B4FA]"
            >
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s === 'ALL' ? 'All Subjects' : s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="bg-[#11151E] border border-white/10 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-[#89B4FA]"
            >
              <option value="all">All Outcomes</option>
              <option value="incorrect">Incorrect Only</option>
              <option value="correct">Correct Only</option>
              <option value="unattempted">Unattempted Only</option>
            </select>

            <select
              aria-label="Filter by difficulty"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as typeof difficultyFilter)}
              className="bg-[#11151E] border border-white/10 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-[#89B4FA]"
            >
              <option value="all">All Difficulty</option>
              <option value="easy">Easy</option>
              <option value="medium">Moderate</option>
              <option value="hard">Tough</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs tabular-nums">
            <thead>
              <tr className="bg-[#161B26] text-slate-400 border-b border-white/[0.08]">
                <th className="py-2.5 px-4 font-semibold">Q#</th>
                <th className="py-2.5 px-3 font-semibold">Subject · Topic</th>
                <th className="py-2.5 px-3 font-semibold">Diff</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-3 font-semibold text-right">Marks</th>
                <th className="py-2.5 px-3 font-semibold text-right">Active / Ideal</th>
                <th className="py-2.5 px-3 font-semibold text-right">Visits / Flips</th>
                <th className="py-2.5 px-4 font-semibold">Root-Cause Tag</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {filteredQuestions.map((row: QuestionAnalyticsRow) => {
                const overTime = row.activeTimeSeconds > row.idealTimeSeconds;
                return (
                  <tr key={row.questionId} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-4 font-bold text-slate-200 whitespace-nowrap">
                      Q{row.questionNumber}
                      {row.isPainful && (
                        <span
                          title="Painful Question: Easy question missed or answered incorrectly"
                          className="ml-1.5 inline-block text-rose-400 align-middle"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 inline" />
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-slate-200 font-medium">{row.subject}</div>
                      <div className="text-[11px] text-slate-400 truncate max-w-[240px]">
                        {row.topic} · {row.section}
                      </div>
                    </td>
                    <td className="py-3 px-3 capitalize text-slate-300">
                      {row.difficulty === 'medium' ? 'Moderate' : row.difficulty}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {row.status === 'correct' && (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Correct
                        </span>
                      )}
                      {row.status === 'incorrect' && (
                        <span className="inline-flex items-center gap-1 text-rose-400 font-semibold">
                          <XCircle className="w-3.5 h-3.5" /> Wrong
                        </span>
                      )}
                      {row.status === 'unattempted' && (
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <MinusCircle className="w-3.5 h-3.5" /> Skipped
                        </span>
                      )}
                      {row.status === 'pending' && (
                        <span className="text-amber-300 font-medium">Pending</span>
                      )}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-bold ${
                        row.earnedMarks > 0
                          ? 'text-emerald-400'
                          : row.earnedMarks < 0
                            ? 'text-rose-400'
                            : 'text-slate-500'
                      }`}
                    >
                      {row.earnedMarks > 0 ? `+${row.earnedMarks}` : row.earnedMarks}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <span className={overTime ? 'text-amber-300 font-semibold' : 'text-slate-200'}>
                        {formatSec(row.activeTimeSeconds)}
                      </span>
                      <span className="text-slate-500"> / {formatSec(row.idealTimeSeconds)}</span>
                    </td>
                    <td className="py-3 px-3 text-right text-slate-300 whitespace-nowrap">
                      {row.visitCount}v · {row.answerChangeCount}f
                    </td>
                    <td className="py-3 px-4">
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
                          className={`w-full max-w-[170px] bg-[#11151E] border rounded-md px-2 py-1 text-xs focus:outline-none focus:border-[#89B4FA] cursor-pointer ${
                            row.errorTag
                              ? 'border-[#89B4FA]/40 text-slate-100'
                              : 'border-amber-500/30 text-amber-300'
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
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
