/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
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
import { Clock, AlertCircle, CheckCircle2, Flame } from 'lucide-react';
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

  const perQuestionBars = useMemo(() => {
    return analytics.questions.map((q) => ({
      label: `Q${q.questionNumber}`,
      seconds: q.activeTimeSeconds,
      ideal: q.idealTimeSeconds,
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
  }, [analytics.questions]);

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
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              Total active time: {fmtMins(analytics.totalActiveTimeSeconds)} · Correct:{' '}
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
              Tracks correct vs. incorrect conversions across each 30-minute exam block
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

      {/* Per-Question Active Time Distribution */}
      <div className="bg-[#1B212E] border border-white/[0.08] rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-white">Per-Question Active Time Distribution</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Spot time-sink outliers immediately (Green = Correct · Red = Wrong · Slate = Skipped)
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            Avg {analytics.avgTimePerQuestionSeconds}s / Q · {analytics.questions.filter((q) => q.isOutlier).length} outliers
          </span>
        </div>

        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={perQuestionBars} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke="#64748B" tick={{ fill: '#94A3B8', fontSize: 10 }} />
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
                        Active Time: <strong>{d.seconds}s</strong> (Ideal {d.ideal}s)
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
    </div>
  );
};
