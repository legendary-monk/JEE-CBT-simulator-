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

interface AttemptAnalysisViewProps {
  analytics: DerivedAttemptAnalytics;
  mode: 'personal' | 'comparative';
}

const QUADRANT_META: {
  key: AttemptQuadrant;
  title: string;
  subtitle: string;
  color: string;
  dotColor: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    key: 'perfect',
    title: 'Perfect Attempts',
    subtitle: 'Correct within ideal time',
    color: 'text-emerald-400',
    dotColor: '#34D399',
    icon: CheckCircle2,
  },
  {
    key: 'overtime_correct',
    title: 'Overtime Correct',
    subtitle: 'Correct but exceeded ideal time',
    color: 'text-[#89B4FA]',
    dotColor: '#89B4FA',
    icon: Clock,
  },
  {
    key: 'wasted',
    title: 'Wasted (Rushed Wrong)',
    subtitle: 'Incorrect within ideal time',
    color: 'text-amber-400',
    dotColor: '#FBBF24',
    icon: XCircle,
  },
  {
    key: 'overtime_incorrect',
    title: 'Overtime Incorrect',
    subtitle: 'Time trap: stuck & wrong',
    color: 'text-rose-400',
    dotColor: '#FB7185',
    icon: AlertTriangle,
  },
  {
    key: 'confused',
    title: 'Confused (Sunk Time)',
    subtitle: 'Unattempted after ≥30s spent',
    color: 'text-violet-400',
    dotColor: '#A78BFA',
    icon: HelpCircle,
  },
];

const QUADRANT_COLOR_MAP: Record<AttemptQuadrant, string> = {
  perfect: '#34D399',
  overtime_correct: '#89B4FA',
  wasted: '#FBBF24',
  overtime_incorrect: '#FB7185',
  confused: '#A78BFA',
  skipped_fast: '#64748B',
};

export const AttemptAnalysisView: React.FC<AttemptAnalysisViewProps> = ({ analytics, mode }) => {
  const scatterData = useMemo(() => {
    return analytics.questions.map((q) => {
      const yVal =
        q.status === 'correct'
          ? 3
          : q.status === 'incorrect'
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
  }, [analytics.questions]);

  const isJee = analytics.examType === 'jee-main';

  return (
    <div className="space-y-5">
      {/* Top 5 Quadrant Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {QUADRANT_META.map((meta) => {
          const Icon = meta.icon;
          const count = analytics.quadrants[meta.key];
          return (
            <div
              key={meta.key}
              className="bg-[#1B212E] border border-white/[0.08] rounded-xl p-4 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between text-xs">
                <span className={`font-semibold ${meta.color}`}>{meta.title}</span>
                <Icon className={`w-4 h-4 ${meta.color}`} />
              </div>
              <div className="mt-3 flex items-baseline justify-between tabular-nums">
                <span className="text-3xl font-extrabold text-white">{count}</span>
                <span className="text-[11px] text-slate-400">
                  {analytics.totalQuestions > 0
                    ? `${Math.round((count / analytics.totalQuestions) * 100)}%`
                    : '0%'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">{meta.subtitle}</p>
            </div>
          );
        })}
      </div>

      {/* Comparative Telemetry Strip (Topper vs Median Perfect Attempts & Painful Questions) */}
      {mode === 'comparative' && isJee && (
        <div className="bg-[#161B26] border border-[#A5B4FC]/25 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs tabular-nums">
          <div>
            <span className="font-bold text-white">Atlas Execution Quality Benchmark:</span>{' '}
            <span className="text-slate-300">
              99.87%ile Toppers average{' '}
              <strong className="text-emerald-400">{QUIZRR_CBT_BENCHMARKS.topper.perfectAttempts} Perfect Attempts</strong> and only{' '}
              <strong className="text-[#5EEAD4]">{QUIZRR_CBT_BENCHMARKS.topper.painfulQuestions} Painful Questions</strong> per 75-Q paper
              (vs. Median: {QUIZRR_CBT_BENCHMARKS.median.perfectAttempts} Perfect · {QUIZRR_CBT_BENCHMARKS.median.painfulQuestions} Painful).
            </span>
          </div>
          <div className="font-mono text-slate-200 whitespace-nowrap">
            Your paper: <strong className="text-emerald-400">{analytics.quadrants.perfect} Perfect</strong> ·{' '}
            <strong className="text-rose-400">{analytics.painfulQuestions.length} Painful</strong>
          </div>
        </div>
      )}

      {/* Scatter Plot: Active Time vs Outcome Quadrant */}
      <div className="bg-[#1B212E] border border-white/[0.08] rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-white">Time-vs-Outcome Quadrant Map</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Each point represents one question plotted by active seconds spent vs. outcome (vertical dashed line = {analytics.moderateIdealTimeSeconds}s moderate ideal threshold for {analytics.examLabel})
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#34D399]" /> Perfect
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#89B4FA]" /> Overtime Correct
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#FBBF24]" /> Wasted
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#FB7185]" /> Overtime Wrong
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#A78BFA]" /> Confused
            </span>
          </div>
        </div>

        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 12, right: 20, bottom: 20, left: 10 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
              <XAxis
                type="number"
                dataKey="x"
                name="Active Time"
                unit="s"
                stroke="#64748B"
                tick={{ fill: '#94A3B8', fontSize: 11 }}
                label={{ value: 'Active Time Spent (seconds)', position: 'insideBottom', offset: -10, fill: '#94A3B8', fontSize: 11 }}
              />
              <YAxis
                type="number"
                dataKey="y"
                domain={[0.5, 3.5]}
                ticks={[1, 2, 3]}
                tickFormatter={(v) => (v === 3 ? 'Correct' : v === 2 ? 'Wrong' : 'Skipped')}
                stroke="#64748B"
                tick={{ fill: '#CBD5E1', fontSize: 11 }}
                width={66}
              />
              <ZAxis range={[65, 65]} />
              <ReferenceLine
                x={analytics.moderateIdealTimeSeconds}
                stroke="#89B4FA"
                strokeDasharray="4 4"
                strokeOpacity={0.55}
              />
              <Tooltip
                cursor={{ strokeDasharray: '3 3', stroke: 'rgba(255,255,255,0.2)' }}
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;
                  const d = payload[0].payload;
                  return (
                    <div className="bg-[#11151E] border border-white/15 rounded-lg p-3 text-xs shadow-xl tabular-nums">
                      <div className="font-bold text-white">
                        {d.qNum} · {d.subject}
                      </div>
                      <div className="text-slate-400 text-[11px]">{d.topic}</div>
                      <div className="mt-2 space-y-0.5 text-slate-300">
                        <div>Outcome: <strong className="capitalize text-white">{d.status}</strong> ({d.marks > 0 ? `+${d.marks}` : d.marks})</div>
                        <div>Active Time: <strong className="text-[#89B4FA]">{d.x}s</strong> (Ideal {d.ideal}s)</div>
                        <div>Quadrant: <strong className="capitalize">{String(d.quadrant).replace('_', ' ')}</strong></div>
                      </div>
                    </div>
                  );
                }}
              />
              <Scatter data={scatterData} isAnimationActive={false}>
                {scatterData.map((entry, idx) => (
                  <Cell key={`cell-${idx}`} fill={QUADRANT_COLOR_MAP[entry.quadrant]} />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Painful Questions List (Easy Qs Missed or Wrong) */}
      <div className="bg-[#1B212E] border border-white/[0.08] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              Painful Questions ({analytics.painfulQuestions.length})
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Easy-tier questions that were answered incorrectly or abandoned after spending ≥20s — highest ROI fixes for your next test
            </p>
          </div>
        </div>
        {analytics.painfulQuestions.length === 0 ? (
          <div className="p-6 text-center text-xs text-emerald-400">
            Zero painful questions detected — you converted all Easy-tier questions cleanly.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs tabular-nums">
              <thead>
                <tr className="bg-[#161B26] text-slate-400 border-b border-white/[0.08]">
                  <th className="py-2.5 px-5 font-semibold">Q#</th>
                  <th className="py-2.5 px-4 font-semibold">Subject · Topic</th>
                  <th className="py-2.5 px-4 font-semibold">Outcome</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Active Time</th>
                  <th className="py-2.5 px-5 font-semibold text-right">Marks Swing Lost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {analytics.painfulQuestions.map((q) => (
                  <tr key={q.questionId} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-5 font-bold text-white">Q{q.questionNumber}</td>
                    <td className="py-3 px-4">
                      <span className="text-slate-200 font-medium">{q.subject}</span>
                      <span className="text-slate-500"> · {q.topic}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={q.status === 'incorrect' ? 'text-rose-400 font-semibold' : 'text-amber-300 font-semibold'}>
                        {q.status === 'incorrect' ? 'Wrong Attempt' : 'Skipped After Sunk Time'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-300">{q.activeTimeSeconds}s</td>
                    <td className="py-3 px-5 text-right font-bold text-rose-400">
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
