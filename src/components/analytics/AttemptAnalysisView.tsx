/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Cell,
} from 'recharts';
import { CheckCircle2, Clock, AlertTriangle, HelpCircle, XCircle } from 'lucide-react';
import { AttemptQuadrant, DerivedAttemptAnalytics } from '../../utils/analyticsEngine';
import { QUIZRR_CBT_BENCHMARKS } from '../../data/jeeAtlasData';
import { useSystemAppearance } from '../../hooks/useSystemAppearance';

interface AttemptAnalysisViewProps {
  analytics: DerivedAttemptAnalytics;
  mode: 'personal' | 'comparative';
}

const QUADRANT_META: {
  key: AttemptQuadrant;
  title: string;
  legendLabel: string;
  subtitle: string;
  color: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    key: 'perfect',
    title: 'Perfect Attempts',
    legendLabel: 'Perfect',
    subtitle: 'Correct within ideal time',
    color: 'text-[var(--green)]',
    icon: CheckCircle2,
  },
  {
    key: 'overtime_correct',
    title: 'Overtime Correct',
    legendLabel: 'Overtime Correct',
    subtitle: 'Correct, exceeded ideal time',
    color: 'text-[var(--accent-text)]',
    icon: Clock,
  },
  {
    key: 'wasted',
    title: 'Wasted (Rushed)',
    legendLabel: 'Wasted',
    subtitle: 'Incorrect within ideal time',
    color: 'text-[var(--orange)]',
    icon: XCircle,
  },
  {
    key: 'overtime_incorrect',
    title: 'Overtime Wrong',
    legendLabel: 'Overtime Wrong',
    subtitle: 'Time trap: stuck & wrong',
    color: 'text-[var(--red)]',
    icon: AlertTriangle,
  },
  {
    key: 'confused',
    title: 'Confused (Sunk)',
    legendLabel: 'Confused',
    subtitle: 'Skipped after ≥30s spent',
    color: 'text-[var(--purple)]',
    icon: HelpCircle,
  },
];

export const AttemptAnalysisView: React.FC<AttemptAnalysisViewProps> = ({ analytics, mode }) => {
  const appearance = useSystemAppearance();
  const isDark = appearance === 'dark';

  const quadrantColors: Record<AttemptQuadrant, string> = useMemo(
    () => ({
      perfect: isDark ? '#30d158' : '#187932',
      overtime_correct: isDark ? '#409cff' : '#0071ec',
      wasted: isDark ? '#ffb340' : '#b85a00',
      overtime_incorrect: isDark ? '#ff6961' : '#d70015',
      confused: isDark ? '#da8fff' : '#8944ab',
      skipped_fast: isDark ? '#8e8e93' : '#636366',
    }),
    [isDark]
  );

  const gridStroke = isDark ? 'rgba(235, 235, 245, 0.12)' : 'rgba(60, 60, 67, 0.14)';
  const axisTick = isDark ? 'rgba(235, 235, 245, 0.72)' : 'rgba(60, 60, 67, 0.78)';

  const pendingColor = isDark ? '#64d2ff' : '#0071a4';
  const hasPending = useMemo(
    () => analytics.questions.some((q) => q.status === 'pending'),
    [analytics.questions]
  );

  const scatterData = useMemo(() => {
    return analytics.questions.map((q) => {
      const yVal =
        q.status === 'correct'
          ? hasPending
            ? 4
            : 3
          : q.status === 'incorrect'
            ? hasPending
              ? 3
              : 2
            : q.status === 'pending'
              ? 2
              : 1;
      return {
        x: q.activeTimeSeconds,
        y: yVal + ((q.questionNumber % 5) - 2) * 0.08,
        qNum: `Q${q.questionNumber}`,
        subject: q.subject,
        topic: q.topic,
        difficulty: q.difficulty,
        status: q.status,
        quadrant: q.quadrant,
        ideal: q.idealTimeSeconds,
        marks: q.earnedMarks,
      };
    });
  }, [analytics.questions, hasPending]);

  const isJee = analytics.examType === 'jee-main';

  return (
    <div className="space-y-5">
      {/* Top 5 Quadrant Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {QUADRANT_META.map((meta) => {
          const Icon = meta.icon;
          const count = analytics.quadrants[meta.key];
          return (
            <div key={meta.key} className="apple-card p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <span className={`font-semibold ${meta.color}`}>{meta.title}</span>
                <Icon className={`w-4 h-4 shrink-0 ${meta.color}`} />
              </div>
              <div className="mt-3 flex items-baseline justify-between tabular-nums">
                <span className="text-[28px] font-bold text-[var(--label)] leading-none">{count}</span>
                <span className="text-[12px] text-[var(--label-2)]">
                  {analytics.totalQuestions > 0
                    ? `${Math.round((count / analytics.totalQuestions) * 100)}%`
                    : '0%'}
                </span>
              </div>
              <p className="text-[12px] text-[var(--label-2)] mt-1.5">{meta.subtitle}</p>
            </div>
          );
        })}
      </div>

      {/* Comparative Telemetry Strip */}
      {mode === 'comparative' && isJee && (
        <div className="apple-card p-4 border-[var(--accent-border)] flex flex-wrap items-center justify-between gap-4 text-[13px] tabular-nums">
          <div>
            <span className="font-semibold text-[var(--label)]">Atlas Execution Quality Benchmark:</span>{' '}
            <span className="text-[var(--label-2)]">
              99.87%ile Toppers average{' '}
              <strong className="text-[var(--green)]">{QUIZRR_CBT_BENCHMARKS.topper.perfectAttempts} Perfect Attempts</strong> and only{' '}
              <strong className="text-[var(--teal)]">{QUIZRR_CBT_BENCHMARKS.topper.painfulQuestions} Painful Questions</strong> per 75-Q paper
              (Median: {QUIZRR_CBT_BENCHMARKS.median.perfectAttempts} Perfect · {QUIZRR_CBT_BENCHMARKS.median.painfulQuestions} Painful).
            </span>
          </div>
          <div className="font-mono text-[var(--label)] whitespace-nowrap">
            Your paper: <strong className="text-[var(--green)]">{analytics.quadrants.perfect} Perfect</strong> ·{' '}
            <strong className="text-[var(--red)]">{analytics.painfulQuestions.length} Painful</strong>
          </div>
        </div>
      )}

      {/* Scatter Plot: Active Time vs Outcome Quadrant */}
      <div className="apple-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--label)]">Time-vs-Outcome Quadrant Map</h3>
            <p className="text-[13px] text-[var(--label-2)] mt-0.5">
              Each point plots one question by active seconds spent vs. outcome (dashed line = {analytics.moderateIdealTimeSeconds}s moderate ideal threshold)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[12px] text-[var(--label-2)]">
            {QUADRANT_META.map((m) => (
              <span key={m.key} className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: quadrantColors[m.key] }}
                />
                {m.legendLabel}
              </span>
            ))}
            <span className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: quadrantColors.skipped_fast }}
              />
              Skipped Fast
            </span>
            {hasPending && (
              <span className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: pendingColor }}
                />
                Pending Review
              </span>
            )}
          </div>
        </div>

        <div data-glass-skip="" className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 12, right: 20, bottom: 20, left: 10 }}>
              <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
              <XAxis
                type="number"
                dataKey="x"
                name="Active Time"
                unit="s"
                stroke={gridStroke}
                tick={{ fill: axisTick, fontSize: 12 }}
                label={{ value: 'Active Time Spent (seconds)', position: 'insideBottom', offset: -10, fill: axisTick, fontSize: 12 }}
              />
              <YAxis
                type="number"
                dataKey="y"
                domain={[0.5, hasPending ? 4.5 : 3.5]}
                ticks={hasPending ? [1, 2, 3, 4] : [1, 2, 3]}
                tickFormatter={(v) =>
                  hasPending
                    ? v === 4
                      ? 'Correct'
                      : v === 3
                        ? 'Wrong'
                        : v === 2
                          ? 'Pending'
                          : 'Skipped'
                    : v === 3
                      ? 'Correct'
                      : v === 2
                        ? 'Wrong'
                        : 'Skipped'
                }
                stroke={gridStroke}
                tick={{ fill: axisTick, fontSize: 12 }}
                width={66}
              />
              <ZAxis range={[65, 65]} />
              <ReferenceLine
                x={analytics.moderateIdealTimeSeconds}
                stroke={quadrantColors.overtime_correct}
                strokeDasharray="4 4"
                strokeOpacity={0.65}
              />
              <Tooltip
                cursor={{ strokeDasharray: '3 3', stroke: gridStroke }}
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;
                  const d = payload[0].payload;
                  return (
                    <div className="apple-card p-3 text-[12px] shadow-lg tabular-nums">
                      <div className="font-semibold text-[var(--label)]">
                        {d.qNum} · {d.subject}
                      </div>
                      <div className="text-[var(--label-2)]">{d.topic}</div>
                      <div className="mt-1.5 space-y-0.5 text-[var(--label)]">
                        <div>Outcome: <strong className="capitalize">{d.status}</strong> ({d.marks > 0 ? `+${d.marks}` : d.marks})</div>
                        <div>Active Time: <strong className="text-[var(--accent-text)]">{d.x}s</strong> (Ideal {d.ideal}s)</div>
                        <div>Quadrant: <strong className="capitalize">{String(d.quadrant).replace('_', ' ')}</strong></div>
                      </div>
                    </div>
                  );
                }}
              />
              <Scatter data={scatterData} isAnimationActive={false}>
                {scatterData.map((entry, idx) => (
                  <Cell
                    key={`cell-${idx}`}
                    fill={entry.status === 'pending' ? pendingColor : quadrantColors[entry.quadrant]}
                  />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Painful Questions List */}
      <div className="apple-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--separator)] flex items-center justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--label)] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[var(--red)]" />
              Painful Questions ({analytics.painfulQuestions.length})
            </h3>
            <p className="text-[13px] text-[var(--label-2)] mt-0.5">
              Easy-tier questions answered incorrectly or abandoned after spending ≥20s — highest ROI fixes for your next mock
            </p>
          </div>
        </div>
        {analytics.painfulQuestions.length === 0 ? (
          <div className="p-6 text-center text-[13px] font-medium text-[var(--green)]">
            Zero painful questions detected — you converted all Easy-tier questions cleanly.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px] tabular-nums">
              <thead>
                <tr className="bg-[var(--bg-inset)] text-[var(--label-2)] border-b border-[var(--separator)]">
                  <th className="py-2.5 px-5 font-semibold">Q#</th>
                  <th className="py-2.5 px-4 font-semibold">Subject · Topic</th>
                  <th className="py-2.5 px-4 font-semibold">Outcome</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Active Time</th>
                  <th className="py-2.5 px-5 font-semibold text-right">Marks Swing Lost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--separator)]/60">
                {analytics.painfulQuestions.map((q) => (
                  <tr key={q.questionId} className="hover:bg-[var(--fill-3)] transition-colors">
                    <td className="py-3 px-5 font-semibold text-[var(--label)]">Q{q.questionNumber}</td>
                    <td className="py-3 px-4">
                      <span className="text-[var(--label)] font-medium">{q.subject}</span>
                      <span className="text-[var(--label-2)]"> · {q.topic}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={q.status === 'incorrect' ? 'text-[var(--red)] font-semibold' : 'text-[var(--orange)] font-semibold'}>
                        {q.status === 'incorrect' ? 'Wrong Attempt' : 'Skipped After Sunk Time'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-[var(--label)]">{q.activeTimeSeconds}s</td>
                    <td className="py-3 px-5 text-right font-semibold text-[var(--red)]">
                      −{q.maxMarks + q.penaltyMarks} pts
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
