/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from 'recharts';
import { Clock, AlertCircle, CheckCircle2, Flame, ArrowUpDown } from 'lucide-react';
import { DerivedAttemptAnalytics } from '../../utils/analyticsEngine';
import { QUIZRR_CBT_BENCHMARKS } from '../../data/jeeAtlasData';

interface TimeAnalysisViewProps {
  analytics: DerivedAttemptAnalytics;
  mode: 'personal' | 'comparative';
}

function fmtMins(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

export const TimeAnalysisView: React.FC<TimeAnalysisViewProps> = ({ analytics, mode }) => {
  const isJee = analytics.examType === 'jee-main';
  const unattExceedsRule =
    analytics.timeBudgetPct.unattempted > QUIZRR_CBT_BENCHMARKS.hardRules.maxUnattemptedTimePct;

  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [visitedOnly, setVisitedOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'time_desc' | 'qnum_asc'>('time_desc');

  const subjects = useMemo(
    () => ['ALL', ...analytics.subjects.map((s) => s.subject)],
    [analytics.subjects]
  );

  const filteredQuestions = useMemo(() => {
    return analytics.questions.filter((q) => {
      if (subjectFilter !== 'ALL' && q.subject !== subjectFilter) return false;
      if (visitedOnly && q.activeTimeMs <= 0 && q.visitCount <= 0) return false;
      return true;
    });
  }, [analytics.questions, subjectFilter, visitedOnly]);

  const perQuestionBars = useMemo(() => {
    return filteredQuestions.map((q) => ({
      questionId: q.questionId,
      label: `Q${q.questionNumber}`,
      seconds: q.activeTimeSeconds,
      exactSec: Number((q.activeTimeMs / 1000).toFixed(1)),
      ideal: q.idealTimeSeconds,
      visits: q.visitCount,
      status: q.status,
      subject: q.subject,
      topic: q.topic,
      fill:
        q.status === 'correct'
          ? '#34D399'
          : q.status === 'incorrect'
            ? '#FB7185'
            : '#64748B',
    }));
  }, [filteredQuestions]);

  const sortedTimeRows = useMemo(() => {
    const base = filteredQuestions.filter((q) => q.activeTimeMs > 0 || q.visitCount > 0);
    const list = base.length > 0 ? [...base] : [...filteredQuestions];
    if (sortBy === 'time_desc') {
      return list.sort((a, b) => b.activeTimeMs - a.activeTimeMs || a.questionNumber - b.questionNumber);
    }
    return list.sort((a, b) => a.questionNumber - b.questionNumber);
  }, [filteredQuestions, sortBy]);

  const budgetRows = [
    {
      label: 'Your Attempt',
      correct: analytics.timeBudgetPct.correct,
      incorrect: analytics.timeBudgetPct.incorrect,
      unattempted: analytics.timeBudgetPct.unattempted,
      highlight: true,
    },
    ...(mode === 'comparative' && isJee
      ? [
          {
            label: 'Atlas Topper (239/300)',
            correct: QUIZRR_CBT_BENCHMARKS.topper.timeBudgetPct.correct,
            incorrect: QUIZRR_CBT_BENCHMARKS.topper.timeBudgetPct.wrong,
            unattempted: QUIZRR_CBT_BENCHMARKS.topper.timeBudgetPct.unattempted,
            highlight: false,
          },
          {
            label: 'Atlas Median (113/300)',
            correct: QUIZRR_CBT_BENCHMARKS.median.timeBudgetPct.correct,
            incorrect: QUIZRR_CBT_BENCHMARKS.median.timeBudgetPct.wrong,
            unattempted: QUIZRR_CBT_BENCHMARKS.median.timeBudgetPct.unattempted,
            highlight: false,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      {/* Time Budget Allocation Bar + Hard Rule Audit */}
      <div className="bg-[#1B212E] border border-white/[0.08] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#89B4FA]" />
              Active Time Budget Allocation
            </h3>
            <p
              data-testid="time-budget-summary"
              data-total-active-ms={analytics.totalActiveTimeMs}
              className="text-xs text-slate-400 mt-0.5 tabular-nums"
            >
              Total active time: {fmtMins(analytics.totalActiveTimeSeconds)} ({(analytics.totalActiveTimeMs / 1000).toFixed(1)}s exact) · Correct:{' '}
              {fmtMins(analytics.timeOnCorrectSeconds)} · Wrong: {fmtMins(analytics.timeOnIncorrectSeconds)} · Unattempted:{' '}
              {fmtMins(analytics.timeOnUnattemptedSeconds)}
            </p>
          </div>
          <div
            className={`text-xs font-semibold flex items-center gap-1.5 ${
              unattExceedsRule ? 'text-amber-300' : 'text-emerald-400'
            }`}
          >
            {unattExceedsRule ? (
              <>
                <AlertCircle className="w-4 h-4" /> Unattempted leakage ({analytics.timeBudgetPct.unattempted}%) &gt; 25% rule
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" /> Healthy time discipline ({analytics.timeBudgetPct.unattempted}% on skipped)
              </>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {budgetRows.map((row) => (
            <div key={row.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className={row.highlight ? 'font-bold text-white' : 'text-slate-400'}>
                  {row.label}
                </span>
                <span className="text-slate-400">
                  <span className="text-emerald-400 font-semibold">{row.correct}%</span> Correct ·{' '}
                  <span className="text-rose-400 font-semibold">{row.incorrect}%</span> Wrong ·{' '}
                  <span className="text-slate-300 font-semibold">{row.unattempted}%</span> Unattempted
                </span>
              </div>
              <div className="h-3 w-full rounded-full overflow-hidden flex bg-[#0E1117]">
                <div
                  className="bg-emerald-400/90 h-full transition-all"
                  style={{ width: `${row.correct}%` }}
                  title={`Correct: ${row.correct}%`}
                />
                <div
                  className="bg-rose-400/90 h-full transition-all"
                  style={{ width: `${row.incorrect}%` }}
                  title={`Incorrect: ${row.incorrect}%`}
                />
                <div
                  className="bg-slate-600/80 h-full transition-all"
                  style={{ width: `${row.unattempted}%` }}
                  title={`Unattempted: ${row.unattempted}%`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 30-Minute Interval Stamina Curve */}
      <div className="bg-[#1B212E] border border-white/[0.08] rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-400" />
              30-Minute Interval Pacing &amp; Stamina Curve
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Tracks correct vs. incorrect conversions across each 30-minute active exam block (excluding paused/hidden gaps)
              {mode === 'comparative' && isJee ? ' overlaid against 2026 Atlas Topper & Median stamina lines' : ''}
            </p>
          </div>
        </div>

        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={analytics.intervals} margin={{ top: 10, right: 18, bottom: 8, left: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke="#64748B" tick={{ fill: '#CBD5E1', fontSize: 11 }} />
              <YAxis stroke="#64748B" tick={{ fill: '#94A3B8', fontSize: 11 }} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#11151E',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#E2E8F0',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              <Bar dataKey="correct" name="Your Correct" fill="#34D399" radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false} />
              <Bar dataKey="incorrect" name="Your Incorrect" fill="#FB7185" radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false} />
              {mode === 'comparative' && isJee && (
                <>
                  <Line
                    type="monotone"
                    dataKey="topperCorrect"
                    name="Atlas Topper Correct"
                    stroke="#89B4FA"
                    strokeWidth={2}
                    dot={{ r: 3.5 }}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="medianCorrect"
                    name="Atlas Median Correct"
                    stroke="#FBBF24"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={{ r: 3.5 }}
                    isAnimationActive={false}
                  />
                </>
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Per-Question Active Time Distribution (Subject-Filterable for Full 75–180Q Papers) */}
      <div className="bg-[#1B212E] border border-white/[0.08] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white">Per-Question Active Time Distribution</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Spot time-sink outliers immediately (Green = Correct · Red = Wrong · Slate = Skipped)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center gap-1 bg-[#11151E] p-1 rounded-lg border border-white/[0.08]">
              {subjects.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSubjectFilter(sub)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer whitespace-nowrap ${
                    subjectFilter === sub
                      ? 'bg-[#89B4FA] text-[#0E1117]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {sub === 'ALL' ? 'All' : sub}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-1.5 text-[11px] text-slate-300 bg-[#11151E] border border-white/[0.08] px-2.5 py-1.5 rounded-lg cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={visitedOnly}
                onChange={(e) => setVisitedOnly(e.target.checked)}
                className="accent-[#89B4FA]"
              />
              Visited only
            </label>
          </div>
        </div>

        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={perQuestionBars} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                stroke="#64748B"
                tick={{ fill: '#94A3B8', fontSize: 10 }}
                interval="preserveStartEnd"
                minTickGap={16}
              />
              <YAxis stroke="#64748B" tick={{ fill: '#94A3B8', fontSize: 11 }} unit="s" />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;
                  const d = payload[0].payload;
                  return (
                    <div className="bg-[#11151E] border border-white/15 rounded-lg p-2.5 text-xs shadow-xl tabular-nums">
                      <div className="font-bold text-white">
                        {d.label} · {d.subject}
                      </div>
                      <div className="text-slate-400 text-[11px]">{d.topic}</div>
                      <div className="mt-1.5 text-slate-200">
                        Active Time: <strong>{d.exactSec}s</strong> (Ideal {d.ideal}s · {d.visits} visit{d.visits === 1 ? '' : 's'})
                      </div>
                      <div className="capitalize text-slate-400">Status: {d.status}</div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="seconds" radius={[3, 3, 0, 0]} maxBarSize={24} isAnimationActive={false}>
                {perQuestionBars.map((entry, idx) => (
                  <Cell key={`bar-${idx}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Per-Question Active Time & Revisit Telemetry Log */}
      <div className="bg-[#1B212E] border border-white/[0.08] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white">
              Per-Question Active Time &amp; Revisit Telemetry ({sortedTimeRows.length} Qs)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              Avg{' '}
              {sortedTimeRows.length > 0
                ? (
                    sortedTimeRows.reduce((acc, q) => acc + q.activeTimeMs, 0) /
                    1000 /
                    sortedTimeRows.length
                  ).toFixed(1)
                : '0.0'}
              s / visited Q · {sortedTimeRows.filter((q) => q.isOutlier).length} time-sink outliers · Tab-hidden &amp; paused gaps excluded
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSortBy((s) => (s === 'time_desc' ? 'qnum_asc' : 'time_desc'))}
            className="px-3 py-1.5 rounded-lg bg-[#11151E] border border-white/10 hover:border-white/25 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[#89B4FA]" />
            {sortBy === 'time_desc' ? 'Sorted: Slowest First' : 'Sorted: Q# Order'}
          </button>
        </div>

        <div className="overflow-x-auto max-h-[340px]">
          <table className="w-full text-left border-collapse text-xs tabular-nums">
            <thead className="sticky top-0 bg-[#161B26] z-10">
              <tr className="text-slate-400 border-b border-white/[0.08]">
                <th className="py-2.5 px-4 font-semibold">Q#</th>
                <th className="py-2.5 px-3 font-semibold">Subject · Topic</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-3 font-semibold text-right">Exact Active Time</th>
                <th className="py-2.5 px-3 font-semibold text-right">Ideal</th>
                <th className="py-2.5 px-3 font-semibold text-right">Delta</th>
                <th className="py-2.5 px-4 font-semibold text-right">Visits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {sortedTimeRows.slice(0, 60).map((q) => {
                const delta = q.activeTimeSeconds - q.idealTimeSeconds;
                const exactSec = (q.activeTimeMs / 1000).toFixed(1);
                return (
                  <tr
                    key={q.questionId}
                    data-testid={`time-row-${q.questionId}`}
                    data-active-ms={q.activeTimeMs}
                    data-visits={q.visitCount}
                    className="hover:bg-white/[0.02]"
                  >
                    <td className="py-2.5 px-4 font-bold text-slate-200 whitespace-nowrap">
                      Q{q.questionNumber}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="text-slate-200 font-medium">{q.subject}</span>
                      <span className="text-slate-500"> · {q.topic}</span>
                    </td>
                    <td className="py-2.5 px-3 capitalize">
                      <span
                        className={
                          q.status === 'correct'
                            ? 'text-emerald-400 font-semibold'
                            : q.status === 'incorrect'
                              ? 'text-rose-400 font-semibold'
                              : 'text-slate-400'
                        }
                      >
                        {q.status === 'unattempted' ? 'Skipped' : q.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-white whitespace-nowrap">
                      {exactSec}s
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-400 whitespace-nowrap">
                      {q.idealTimeSeconds}s
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono whitespace-nowrap ${
                        delta > 0 ? 'text-amber-300 font-semibold' : 'text-emerald-400'
                      }`}
                    >
                      {delta > 0 ? `+${delta}s` : `${delta}s`}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-slate-300 whitespace-nowrap">
                      {q.visitCount}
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
