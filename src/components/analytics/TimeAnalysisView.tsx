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
import { useSystemAppearance } from '../../hooks/useSystemAppearance';

// Liquid Glass UI (functional layer controls)
import { GlassButton, GlassTabs } from '@/components/liquid-glass';
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox';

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
  const appearance = useSystemAppearance();
  const isDark = appearance === 'dark';

  const chartPalette = useMemo(
    () => ({
      grid: isDark ? 'rgba(235, 235, 245, 0.12)' : 'rgba(60, 60, 67, 0.14)',
      axis: isDark ? 'rgba(235, 235, 245, 0.72)' : 'rgba(60, 60, 67, 0.78)',
      tooltipBg: isDark ? 'rgba(24, 30, 44, 0.84)' : 'rgba(255, 255, 255, 0.86)',
      tooltipBorder: isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(60, 60, 67, 0.18)',
      tooltipText: isDark ? '#ffffff' : '#000000',
      correct: isDark ? '#30d158' : '#187932',
      incorrect: isDark ? '#ff6961' : '#d70015',
      skipped: isDark ? '#636366' : '#8e8e93',
      topper: isDark ? '#409cff' : '#0071ec',
      median: isDark ? '#ffb340' : '#b85a00',
    }),
    [isDark]
  );

  const isJee = analytics.examType === 'jee-main';
  const unattExceedsRule =
    analytics.timeBudgetPct.unattempted > QUIZRR_CBT_BENCHMARKS.hardRules.maxUnattemptedTimePct;

  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [visitedOnly, setVisitedOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'time_desc' | 'qnum_asc'>('time_desc');
  const [showAllRows, setShowAllRows] = useState<boolean>(false);

  const DEFAULT_ROW_LIMIT = 60;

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
          ? chartPalette.correct
          : q.status === 'incorrect'
            ? chartPalette.incorrect
            : chartPalette.skipped,
    }));
  }, [filteredQuestions, chartPalette]);

  const { sortedTimeRows, visitedCount } = useMemo(() => {
    const base = filteredQuestions.filter((q) => q.activeTimeMs > 0 || q.visitCount > 0);
    const list = base.length > 0 ? [...base] : [...filteredQuestions];
    if (sortBy === 'time_desc') {
      list.sort((a, b) => b.activeTimeMs - a.activeTimeMs || a.questionNumber - b.questionNumber);
    } else {
      list.sort((a, b) => a.questionNumber - b.questionNumber);
    }
    return { sortedTimeRows: list, visitedCount: base.length };
  }, [filteredQuestions, sortBy]);

  const hasHiddenRows = sortedTimeRows.length > DEFAULT_ROW_LIMIT;
  const displayedTimeRows = showAllRows ? sortedTimeRows : sortedTimeRows.slice(0, DEFAULT_ROW_LIMIT);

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
      <div className="apple-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--label)] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[var(--accent-text)]" />
              Active Time Budget Allocation
            </h3>
            <p
              data-testid="time-budget-summary"
              data-total-active-ms={analytics.totalActiveTimeMs}
              className="text-[13px] text-[var(--label-2)] mt-0.5 tabular-nums"
            >
              Total active time: {fmtMins(analytics.totalActiveTimeSeconds)} ({(analytics.totalActiveTimeMs / 1000).toFixed(1)}s exact) · Correct:{' '}
              {fmtMins(analytics.timeOnCorrectSeconds)} · Wrong: {fmtMins(analytics.timeOnIncorrectSeconds)} · Unattempted:{' '}
              {fmtMins(analytics.timeOnUnattemptedSeconds)}
            </p>
          </div>
          <div
            className={`text-[13px] font-semibold flex items-center gap-1.5 ${
              unattExceedsRule ? 'text-[var(--orange)]' : 'text-[var(--green)]'
            }`}
          >
            {unattExceedsRule ? (
              <>
                <AlertCircle className="w-4 h-4" /> Unattempted leakage ({analytics.timeBudgetPct.unattempted}%) &gt; 25% rule
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" /> Healthy discipline ({analytics.timeBudgetPct.unattempted}% on skipped)
              </>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {budgetRows.map((row) => (
            <div key={row.label} className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] tabular-nums">
                <span className={row.highlight ? 'font-semibold text-[var(--label)]' : 'text-[var(--label-2)]'}>
                  {row.label}
                </span>
                <span className="text-[var(--label-2)]">
                  <span className="text-[var(--green)] font-semibold">{row.correct}%</span> Correct ·{' '}
                  <span className="text-[var(--red)] font-semibold">{row.incorrect}%</span> Wrong ·{' '}
                  <span className="text-[var(--label)] font-semibold">{row.unattempted}%</span> Skipped
                </span>
              </div>
              <div className="h-3 w-full rounded-full overflow-hidden flex bg-[var(--fill-2)]">
                <div
                  className="h-full transition-[width] duration-200"
                  style={{ width: `${row.correct}%`, backgroundColor: chartPalette.correct }}
                  title={`Correct: ${row.correct}%`}
                />
                <div
                  className="h-full transition-[width] duration-200"
                  style={{ width: `${row.incorrect}%`, backgroundColor: chartPalette.incorrect }}
                  title={`Incorrect: ${row.incorrect}%`}
                />
                <div
                  className="h-full transition-[width] duration-200"
                  style={{ width: `${row.unattempted}%`, backgroundColor: chartPalette.skipped }}
                  title={`Unattempted: ${row.unattempted}%`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 30-Minute Interval Stamina Curve */}
      <div className="apple-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--label)] flex items-center gap-2">
              <Flame className="w-4 h-4 text-[var(--orange)]" />
              30-Minute Interval Pacing &amp; Stamina Curve
            </h3>
            <p className="text-[13px] text-[var(--label-2)] mt-0.5">
              Tracks correct vs. incorrect conversions across each 30-minute active exam block (excluding paused/hidden gaps)
              {mode === 'comparative' && isJee ? ' overlaid against 2026 Atlas Topper & Median stamina lines' : ''}
            </p>
          </div>
        </div>

        <div data-glass-skip="" className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={analytics.intervals} margin={{ top: 10, right: 18, bottom: 8, left: 0 }}>
              <CartesianGrid stroke={chartPalette.grid} strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke={chartPalette.grid} tick={{ fill: chartPalette.axis, fontSize: 12 }} />
              <YAxis stroke={chartPalette.grid} tick={{ fill: chartPalette.axis, fontSize: 12 }} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: chartPalette.tooltipBg,
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                  border: `1px solid ${chartPalette.tooltipBorder}`,
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: chartPalette.tooltipText,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.16)',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
              <Bar dataKey="correct" name="Your Correct" fill={chartPalette.correct} radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false} />
              <Bar dataKey="incorrect" name="Your Incorrect" fill={chartPalette.incorrect} radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false} />
              {mode === 'comparative' && isJee && (
                <>
                  <Line
                    type="monotone"
                    dataKey="topperCorrect"
                    name="Atlas Topper Correct"
                    stroke={chartPalette.topper}
                    strokeWidth={2}
                    dot={{ r: 3.5 }}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="medianCorrect"
                    name="Atlas Median Correct"
                    stroke={chartPalette.median}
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

      {/* Per-Question Active Time Distribution */}
      <div className="apple-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--label)]">Per-Question Active Time Distribution</h3>
            <p className="text-[13px] text-[var(--label-2)] mt-0.5">
              Spot time-sink outliers immediately (Green = Correct · Red = Wrong · Gray = Skipped)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[13px]">
            <GlassTabs
              aria-label="Filter time chart by subject"
              size="sm"
              value={subjectFilter}
              onValueChange={(next) => setSubjectFilter(next)}
              highlightClassName="bg-[var(--bg-cell)] dark:bg-[var(--bg-elevated)] shadow-xs"
              options={subjects.map((sub) => ({
                value: sub,
                label: sub === 'ALL' ? 'All' : sub,
              }))}
            />
            <div className="px-1 py-1">
              <Checkbox
                checked={visitedOnly}
                onChange={setVisitedOnly}
                label="Visited only"
                color="#007aff"
                theme={appearance}
                size="sm"
              />
            </div>
          </div>
        </div>

        <div data-glass-skip="" className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={perQuestionBars} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
              <CartesianGrid stroke={chartPalette.grid} strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                stroke={chartPalette.grid}
                tick={{ fill: chartPalette.axis, fontSize: 11 }}
                interval="preserveStartEnd"
                minTickGap={16}
              />
              <YAxis stroke={chartPalette.grid} tick={{ fill: chartPalette.axis, fontSize: 12 }} unit="s" />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;
                  const d = payload[0].payload;
                  return (
                    <div className="apple-card p-3 text-[12px] shadow-lg tabular-nums">
                      <div className="font-semibold text-[var(--label)]">
                        {d.label} · {d.subject}
                      </div>
                      <div className="text-[var(--label-2)]">{d.topic}</div>
                      <div className="mt-1.5 text-[var(--label)]">
                        Active Time: <strong>{d.exactSec}s</strong> (Ideal {d.ideal}s · {d.visits} visit{d.visits === 1 ? '' : 's'})
                      </div>
                      <div className="capitalize text-[var(--label-2)]">Status: {d.status}</div>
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
      <div className="apple-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--separator)] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--label)]">
              Per-Question Active Time &amp; Revisit Telemetry ({sortedTimeRows.length} Qs)
            </h3>
            <p className="text-[13px] text-[var(--label-2)] mt-0.5 tabular-nums">
              {visitedCount === 0
                ? '0 visited · Showing unvisited questions'
                : `Avg ${(
                    sortedTimeRows.reduce((acc, q) => acc + q.activeTimeMs, 0) /
                    1000 /
                    sortedTimeRows.length
                  ).toFixed(1)}s / visited Q`}
              {' · '}
              {sortedTimeRows.filter((q) => q.isOutlier).length} time-sink outliers
              {hasHiddenRows && !showAllRows
                ? ` · Showing ${displayedTimeRows.length} of ${sortedTimeRows.length}`
                : ''}
              {' · '}Tab-hidden &amp; paused gaps excluded
            </p>
          </div>
          <GlassButton
            size="sm"
            material="tinted"
            className="bg-[var(--glass-btn-surface)] text-[var(--label)]"
            icon={<ArrowUpDown />}
            iconPosition="start"
            onClick={() => setSortBy((s) => (s === 'time_desc' ? 'qnum_asc' : 'time_desc'))}
          >
            {sortBy === 'time_desc' ? 'Sort: Slowest First' : 'Sort: Q# Order'}
          </GlassButton>
        </div>

        <div data-glass-skip="" className="overflow-x-auto max-h-[340px]">
          <table className="w-full text-left border-collapse text-[13px] tabular-nums">
            <thead className="sticky top-0 bg-[var(--bg-inset)] z-10">
              <tr className="text-[var(--label-2)] border-b border-[var(--separator)]">
                <th className="py-2.5 px-4 font-semibold">Q#</th>
                <th className="py-2.5 px-3 font-semibold">Subject · Topic</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-3 font-semibold text-right">Exact Active Time</th>
                <th className="py-2.5 px-3 font-semibold text-right">Ideal</th>
                <th className="py-2.5 px-3 font-semibold text-right">Delta</th>
                <th className="py-2.5 px-4 font-semibold text-right">Visits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--separator)]/60">
              {displayedTimeRows.map((q) => {
                const delta = q.activeTimeSeconds - q.idealTimeSeconds;
                const exactSec = (q.activeTimeMs / 1000).toFixed(1);
                return (
                  <tr
                    key={q.questionId}
                    data-testid={`time-row-${q.questionId}`}
                    data-active-ms={q.activeTimeMs}
                    data-visits={q.visitCount}
                    className="hover:bg-[var(--fill-3)] transition-colors"
                  >
                    <td className="py-2.5 px-4 font-semibold text-[var(--label)] whitespace-nowrap">
                      Q{q.questionNumber}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="text-[var(--label)] font-medium">{q.subject}</span>
                      <span className="text-[var(--label-2)]"> · {q.topic}</span>
                    </td>
                    <td className="py-2.5 px-3 capitalize">
                      <span
                        className={
                          q.status === 'correct'
                            ? 'text-[var(--green)] font-semibold'
                            : q.status === 'incorrect'
                              ? 'text-[var(--red)] font-semibold'
                              : 'text-[var(--label-2)]'
                        }
                      >
                        {q.status === 'unattempted' ? 'Skipped' : q.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-[var(--label)] whitespace-nowrap">
                      {exactSec}s
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-[var(--label-2)] whitespace-nowrap">
                      {q.idealTimeSeconds}s
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono whitespace-nowrap ${
                        delta > 0 ? 'text-[var(--orange)] font-semibold' : 'text-[var(--green)]'
                      }`}
                    >
                      {delta > 0 ? `+${delta}s` : `${delta}s`}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-[var(--label-2)] whitespace-nowrap">
                      {q.visitCount}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {hasHiddenRows && (
          <div className="px-5 py-3 border-t border-[var(--separator)] flex items-center justify-between gap-3 text-[12.5px] text-[var(--label-2)] tabular-nums">
            <span>
              {showAllRows
                ? `Showing all ${sortedTimeRows.length} questions`
                : `Showing ${displayedTimeRows.length} of ${sortedTimeRows.length} questions`}
            </span>
            <GlassButton
              size="sm"
              material="tinted"
              data-testid="time-rows-toggle"
              className="bg-[var(--glass-btn-surface)] text-[var(--label)]"
              onClick={() => setShowAllRows((prev) => !prev)}
            >
              {showAllRows
                ? `Show first ${DEFAULT_ROW_LIMIT}`
                : `Show all ${sortedTimeRows.length}`}
            </GlassButton>
          </div>
        )}
      </div>
    </div>
  );
};
