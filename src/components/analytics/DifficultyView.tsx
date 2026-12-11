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
import { useSystemAppearance } from '../../hooks/useSystemAppearance';

interface DifficultyViewProps {
  analytics: DerivedAttemptAnalytics;
  mode: 'personal' | 'comparative';
}

export const DifficultyView: React.FC<DifficultyViewProps> = ({ analytics, mode }) => {
  const appearance = useSystemAppearance();
  const isDark = appearance === 'dark';

  const isJee = analytics.examType === 'jee-main';
  const gridStroke = isDark ? 'rgba(235, 235, 245, 0.12)' : 'rgba(60, 60, 67, 0.14)';
  const axisTick = isDark ? 'rgba(235, 235, 245, 0.72)' : 'rgba(60, 60, 67, 0.78)';
  const tooltipBg = isDark ? 'rgba(24, 30, 44, 0.84)' : 'rgba(255, 255, 255, 0.86)';
  const tooltipBorder = isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(60, 60, 67, 0.18)';
  const tooltipText = isDark ? '#ffffff' : '#000000';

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
              ? 'text-[var(--green)]'
              : bucket.level === 'medium'
                ? 'text-[var(--accent-text)]'
                : 'text-[var(--orange)]';

          return (
            <div key={bucket.level} className="apple-card p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[15px] font-semibold ${accent}`}>{bucket.label} Questions</span>
                <span className="text-[12px] font-mono text-[var(--label-2)] tabular-nums">
                  {bucket.total} Qs · {bucket.maxMarks} pts
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 tabular-nums">
                <div>
                  <div className="text-[12px] font-medium text-[var(--label-2)]">Kill Rate</div>
                  <div className="text-[28px] font-bold text-[var(--label)] mt-0.5 leading-none">
                    {bucket.killRate}%
                  </div>
                  <div className="text-[12px] text-[var(--label-2)] mt-1">
                    {bucket.correct}/{bucket.total} solved
                  </div>
                </div>
                <div>
                  <div className="text-[12px] font-medium text-[var(--label-2)]">Accuracy</div>
                  <div className={`text-[28px] font-bold mt-0.5 leading-none ${accent}`}>
                    {bucket.accuracy}%
                  </div>
                  <div className="text-[12px] text-[var(--label-2)] mt-1">
                    {bucket.correct}C · {bucket.incorrect}W · {bucket.unattempted}Sk
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[var(--separator)] flex items-center justify-between text-[13px] text-[var(--label-2)] tabular-nums">
                <span>
                  Net Marks:{' '}
                  <strong className={bucket.netMarks >= 0 ? 'text-[var(--label)]' : 'text-[var(--red)]'}>
                    {bucket.netMarks > 0 ? `+${bucket.netMarks}` : bucket.netMarks}
                  </strong>
                </span>
                <span>Avg {bucket.avgTimeSeconds}s / Q</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Comparative Easy-Question Kill Rate Callout */}
      {mode === 'comparative' && isJee && easyBucket && (
        <div className="apple-card p-5 border-[var(--accent-border)] flex flex-wrap items-center justify-between gap-4 text-[13px] tabular-nums">
          <div className="space-y-1">
            <div className="font-semibold text-[var(--label)] flex items-center gap-2">
              <Gauge className="w-4 h-4 text-[var(--teal)]" />
              Easy-Question Sweep Benchmark (2026 Atlas Deck 9C)
            </div>
            <p className="text-[var(--label-2)]">
              Toppers convert <strong className="text-[var(--green)]">{QUIZRR_CBT_BENCHMARKS.topper.easyKillRate}%</strong> of Easy questions
              (leaving only {QUIZRR_CBT_BENCHMARKS.topper.easyUnattemptedPct}% unattempted), whereas Median aspirants convert{' '}
              <strong className="text-[var(--orange)]">{QUIZRR_CBT_BENCHMARKS.median.easyKillRate}%</strong>.
            </p>
          </div>
          <div className="text-right font-mono">
            <div className="text-[12px] text-[var(--label-2)]">Your Easy Kill Rate</div>
            <div
              className={`text-[24px] font-bold ${
                easyBucket.killRate >= 80 ? 'text-[var(--green)]' : 'text-[var(--orange)]'
              }`}
            >
              {easyBucket.killRate}%
            </div>
          </div>
        </div>
      )}

      {/* Grouped Bar Chart: Kill Rate vs Accuracy by Difficulty */}
      <div className="apple-card p-5">
        <div className="mb-4">
          <h3 className="text-[15px] font-semibold text-[var(--label)]">
            Kill Rate vs. Accuracy by Difficulty Tier
          </h3>
          <p className="text-[13px] text-[var(--label-2)] mt-0.5">
            Kill Rate = Correct / Total in tier · Accuracy = Correct / Attempted in tier
          </p>
        </div>

        <div data-glass-skip="" className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 20, bottom: 8, left: 0 }}>
              <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
              <XAxis dataKey="name" stroke={gridStroke} tick={{ fill: axisTick, fontSize: 12 }} />
              <YAxis domain={[0, 100]} unit="%" stroke={gridStroke} tick={{ fill: axisTick, fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: tooltipBg,
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                  border: `1px solid ${tooltipBorder}`,
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: tooltipText,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.16)',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
              <Bar dataKey="Kill Rate %" fill={isDark ? '#64d2ff' : '#0b7285'} radius={[4, 4, 0, 0]} maxBarSize={48} isAnimationActive={false} />
              <Bar dataKey="Accuracy %" fill={isDark ? '#409cff' : '#0071ec'} radius={[4, 4, 0, 0]} maxBarSize={48} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
