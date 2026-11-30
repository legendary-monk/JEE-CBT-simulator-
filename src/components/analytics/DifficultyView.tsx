/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Gauge } from 'lucide-react';
import { DerivedAttemptAnalytics } from '../../utils/analyticsEngine';
import { QUIZRR_CBT_BENCHMARKS } from '../../data/jeeAtlasData';

interface DifficultyViewProps {
  analytics: DerivedAttemptAnalytics;
  mode: 'personal' | 'comparative';
}

export const DifficultyView: React.FC<DifficultyViewProps> = ({ analytics, mode }) => {
  const isJee = analytics.examType === 'jee-main';

  const chartData = analytics.difficultyBuckets.map((d) => ({
    name: d.label,
    'Kill Rate %': d.killRate,
    'Accuracy %': d.accuracy,
  }));

  const easyBucket = analytics.difficultyBuckets.find((d) => d.level === 'easy');

  return (
    <div className="space-y-5">
      {/* 3 Difficulty Tier Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {analytics.difficultyBuckets.map((bucket) => {
          const accent =
            bucket.level === 'easy'
              ? 'text-emerald-400'
              : bucket.level === 'medium'
                ? 'text-[#89B4FA]'
                : 'text-amber-400';

          return (
            <div
              key={bucket.level}
              className="bg-[#1B212E] border border-white/[0.08] rounded-xl p-5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className={`text-sm font-bold ${accent}`}>{bucket.label} Questions</span>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {bucket.total} Qs · {bucket.maxMarks} marks
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 tabular-nums">
                <div>
                  <div className="text-[11px] text-slate-400 uppercase tracking-wider">Kill Rate</div>
                  <div className="text-3xl font-extrabold text-white mt-0.5">{bucket.killRate}%</div>
                  <div className="text-[11px] text-slate-500">
                    {bucket.correct}/{bucket.total} solved
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 uppercase tracking-wider">Accuracy</div>
                  <div className={`text-3xl font-extrabold mt-0.5 ${accent}`}>{bucket.accuracy}%</div>
                  <div className="text-[11px] text-slate-500">
                    {bucket.correct}C · {bucket.incorrect}W · {bucket.unattempted}Sk
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-slate-300 tabular-nums">
                <span>
                  Net Marks:{' '}
                  <strong className={bucket.netMarks >= 0 ? 'text-white' : 'text-rose-400'}>
                    {bucket.netMarks > 0 ? `+${bucket.netMarks}` : bucket.netMarks}
                  </strong>
                </span>
                <span>Avg Time: {bucket.avgTimeSeconds}s / Q</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Comparative Easy-Question Kill Rate Callout */}
      {mode === 'comparative' && isJee && easyBucket && (
        <div className="bg-[#161B26] border border-[#A5B4FC]/25 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 text-xs tabular-nums">
          <div className="space-y-1">
            <div className="font-bold text-white flex items-center gap-2">
              <Gauge className="w-4 h-4 text-[#5EEAD4]" />
              Easy-Question Sweep Benchmark (2026 Atlas Deck 9C)
            </div>
            <p className="text-slate-300">
              Toppers convert <strong className="text-emerald-400">{QUIZRR_CBT_BENCHMARKS.topper.easyKillRate}%</strong> of Easy questions
              (leaving only {QUIZRR_CBT_BENCHMARKS.topper.easyUnattemptedPct}% unattempted), whereas Median aspirants convert only{' '}
              <strong className="text-amber-300">{QUIZRR_CBT_BENCHMARKS.median.easyKillRate}%</strong>.
            </p>
          </div>
          <div className="text-right font-mono">
            <div className="text-slate-400">Your Easy Kill Rate</div>
            <div
              className={`text-2xl font-extrabold ${
                easyBucket.killRate >= 80 ? 'text-[#5EEAD4]' : 'text-amber-300'
              }`}
            >
              {easyBucket.killRate}%
            </div>
          </div>
        </div>
      )}

      {/* Grouped Bar Chart: Kill Rate vs Accuracy by Difficulty */}
      <div className="bg-[#1B212E] border border-white/[0.08] rounded-xl p-5">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-white">Kill Rate vs. Accuracy by Difficulty Tier</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Kill Rate = Correct / Total in tier · Accuracy = Correct / Attempted in tier
          </p>
        </div>

        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 20, bottom: 8, left: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
              <XAxis dataKey="name" stroke="#64748B" tick={{ fill: '#CBD5E1', fontSize: 12 }} />
              <YAxis domain={[0, 100]} unit="%" stroke="#64748B" tick={{ fill: '#94A3B8', fontSize: 11 }} />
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
              <Bar dataKey="Kill Rate %" fill="#5EEAD4" radius={[4, 4, 0, 0]} maxBarSize={48} isAnimationActive={false} />
              <Bar dataKey="Accuracy %" fill="#89B4FA" radius={[4, 4, 0, 0]} maxBarSize={48} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
