/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Trophy,
  HelpCircle,
  Target,
  ListChecks,
  XSquare,
  Clock,
  ChevronRight,
  Sparkles,
  Info,
  TrendingUp,
} from 'lucide-react';
import { DerivedAttemptAnalytics } from '../../utils/analyticsEngine';
import { JEE_2026_CANDIDATE_POOL, QUIZRR_CBT_BENCHMARKS } from '../../data/jeeAtlasData';

interface OverviewViewProps {
  analytics: DerivedAttemptAnalytics;
  mode: 'personal' | 'comparative';
  onOpenShiftMatrix: () => void;
  onNavigateTab: (tab: string) => void;
}

function getSubjectColor(subject: string): { text: string; short: string } {
  const s = subject.toLowerCase();
  if (s.includes('math')) return { text: 'text-[#60A5FA]', short: 'Math Score' };
  if (s.includes('phys')) return { text: 'text-[#34D399]', short: 'Phy Score' };
  if (s.includes('chem')) return { text: 'text-[#FB923C]', short: 'Chem Score' };
  if (s.includes('eng') || s.includes('logic')) return { text: 'text-[#C084FC]', short: 'Eng & LR' };
  return { text: 'text-indigo-300', short: `${subject} Score` };
}

function formatMinutes(seconds: number): { value: string; unit: string } {
  if (seconds < 60) return { value: String(seconds), unit: 'sec' };
  const mins = Math.round(seconds / 60);
  return { value: String(mins), unit: 'min' };
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  analytics,
  mode,
  onOpenShiftMatrix,
  onNavigateTab,
}) => {
  const isJee = analytics.examType === 'jee-main' && analytics.jeeProjection !== null;
  const jee = analytics.jeeProjection;
  const nonJee = analytics.nonJeeProjection;

  // Order subjects to match Quizrr reference visual order when Math/Phy/Chem exist
  const orderedSubjects = [...analytics.subjects].sort((a, b) => {
    const rank = (name: string) => {
      const n = name.toLowerCase();
      if (n.includes('math')) return 0;
      if (n.includes('phys')) return 1;
      if (n.includes('chem')) return 2;
      return 3;
    };
    return rank(a.subject) - rank(b.subject);
  });

  const timeFormatted = formatMinutes(analytics.totalActiveTimeSeconds);
  const easyBucket = analytics.difficultyBuckets.find((d) => d.level === 'easy');

  return (
    <div className="space-y-5">
      {/* Row 1: Asymmetric Hero Row (Overall Score + Potential Percentile / Exam Projection) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Overall Score Card */}
        <div className="lg:col-span-5 bg-gradient-to-b from-[#1C2333] to-[#161C29] border border-white/[0.09] rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          {/* Subtle vertical blue accent rail matching Quizrr visual signature */}
          <div
            aria-hidden="true"
            className="absolute left-0 top-14 h-16 w-[3px] rounded-r-full bg-gradient-to-b from-[#89B4FA] to-[#60A5FA]/40"
          />

          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-sm font-semibold text-slate-200 tracking-tight">
                Overall Score
              </span>
              <div className="mt-4 flex items-baseline gap-1.5 tabular-nums">
                <span
                  data-testid="overview-total-score"
                  className="text-6xl font-extrabold text-[#89B4FA] tracking-tight leading-none"
                >
                  {analytics.totalScore}
                </span>
                <span className="text-2xl font-medium text-slate-400">
                  /{analytics.maxScore}
                </span>
              </div>
            </div>
            <div className="text-right text-[11px] font-mono text-slate-400 leading-tight">
              <div className="font-semibold text-slate-200">{analytics.examLabel}</div>
              <div className="mt-0.5 tabular-nums text-slate-400">
                {analytics.scorePercentage.toFixed(1)}% score
              </div>
            </div>
          </div>

          {/* Inline Subject Mini-Scores (adapts cleanly for 3-subject JEE/KCET or 4-subject BITSAT) */}
          <div
            className={`mt-7 pt-4 border-t border-white/[0.07] grid gap-4 ${
              orderedSubjects.length >= 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'
            }`}
          >
            {orderedSubjects.map((sub) => {
              const style = getSubjectColor(sub.subject);
              return (
                <div key={sub.subject} className="min-w-0">
                  <div className="text-xs text-slate-400 truncate">{style.short}</div>
                  <div className="mt-1 flex items-baseline gap-0.5 tabular-nums">
                    <span className={`text-xl font-extrabold ${style.text}`}>{sub.score}</span>
                    <span className="text-xs text-slate-500">/{sub.maxScore}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Potential Percentile Hero Card (Emerald-Teal Gradient + Radial Sheen) */}
        <div
          className="lg:col-span-7 rounded-2xl p-6 border border-[#5EEAD4]/25 relative overflow-hidden flex flex-col justify-between shadow-[inset_0_1px_0_rgba(94,234,212,0.18)]"
          style={{
            background:
              'radial-gradient(circle at 88% 12%, rgba(45, 212, 191, 0.28) 0%, transparent 52%), linear-gradient(125deg, #0B1922 0%, #0E2F36 52%, #135456 100%)',
          }}
        >
          {/* Decorative subtle % watermark matching screenshot */}
          <svg
            aria-hidden="true"
            viewBox="0 0 120 120"
            className="pointer-events-none select-none absolute -right-4 -top-4 w-44 h-44 text-[#5EEAD4]/[0.16]"
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
          >
            <circle cx="34" cy="34" r="14" />
            <circle cx="86" cy="86" r="14" />
            <line x1="92" y1="24" x2="28" y2="96" strokeLinecap="round" />
          </svg>

          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold tracking-wide text-slate-100">
                {isJee ? 'JEE Main 2026 Atlas Projection' : `${analytics.examLabel} Projection`}
              </span>
              {isJee && (
                <button
                  type="button"
                  onClick={onOpenShiftMatrix}
                  className="text-xs font-semibold text-[#5EEAD4] hover:text-white transition flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  2026 Shift Matrix <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-[#5EEAD4]">
              <Sparkles className="w-4 h-4" />
              <span>{isJee ? 'Potential Percentile' : nonJee?.headlineLabel}</span>
            </div>

            <div
              data-testid="overview-percentile-headline"
              className="mt-2 text-5xl sm:text-6xl font-extrabold text-[#5EEAD4] tracking-tight leading-none tabular-nums"
            >
              {isJee && jee ? jee.bandDisplay : nonJee?.headlineValue}
            </div>
          </div>

          <div className="relative z-10 mt-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-200/90 max-w-xl leading-relaxed">
              {isJee && jee
                ? `This is your Potential Percentile across tough-to-easy shifts, calculated from JEE Main 2026 Jan data (Mean: ${jee.meanPercentile.toFixed(2)}%ile · Apr equiv: ${jee.aprMeanPercentile.toFixed(2)}%ile · Scaled: ${jee.scaledScore300}/300).`
                : nonJee?.subtext}
            </p>
            {isJee && jee && (
              <span className="text-[11px] font-mono text-[#5EEAD4] whitespace-nowrap">
                {jee.clearsGeneralCutoff ? 'Clears Gen Adv Cutoff (93.41%)' : 'Below Gen Adv Cutoff (93.41%)'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: 3x2 Core KPI Grid (Exact Quizrr Layout with Elevated Depth) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Card 1: Benchmark Rank / Exam Tier */}
        <div className="bg-[#181F2C] border border-white/[0.08] hover:border-white/[0.15] rounded-2xl p-5 flex flex-col justify-between min-h-[126px] transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-indigo-500/15 flex items-center justify-center">
                <Trophy className="w-3.5 h-3.5 text-indigo-400" />
              </span>
              {isJee ? '2026 BENCHMARK AIR' : nonJee?.secondaryRankLabel || 'BENCHMARK TIER'}
            </span>
            <span
              title={
                isJee
                  ? 'Estimated All India Rank across 15.38 Lakh unique JEE Main 2026 candidates.'
                  : nonJee?.tierDescription
              }
              className="text-slate-500"
            >
              <Info className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="mt-4 flex items-end justify-between gap-2">
            <div className="tabular-nums">
              {isJee && jee ? (
                <>
                  <span className="text-3xl font-extrabold text-white tracking-tight">
                    {jee.estimatedAir.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs text-slate-400 ml-1">/15.38L</span>
                </>
              ) : (
                <span className="text-2xl font-extrabold text-white tracking-tight">
                  {nonJee?.secondaryRankValue}
                </span>
              )}
            </div>
            {isJee && (
              <button
                type="button"
                onClick={onOpenShiftMatrix}
                data-testid="view-shift-matrix-btn"
                className="px-3 py-1.5 rounded-lg bg-[#111622] border border-white/10 hover:border-[#89B4FA]/40 text-xs font-semibold text-slate-200 hover:text-white flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
              >
                View <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Card 2: QS Attempted */}
        <div className="bg-[#181F2C] border border-white/[0.08] hover:border-white/[0.15] rounded-2xl p-5 flex flex-col justify-between min-h-[126px] transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-sky-500/15 flex items-center justify-center">
                <HelpCircle className="w-3.5 h-3.5 text-sky-400" />
              </span>
              QS ATTEMPTED
            </span>
            <span className="text-xs font-mono text-slate-400 normal-case tabular-nums">
              {analytics.correct}C · {analytics.incorrect}W
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between tabular-nums">
            <div>
              <span data-testid="overview-attempted" className="text-3xl font-extrabold text-white tracking-tight">
                {analytics.attempted}
              </span>
              <span className="text-sm text-slate-400 ml-1">/{analytics.totalQuestions}</span>
            </div>
            <span className="text-xs text-slate-400">{analytics.unattempted} skipped</span>
          </div>
        </div>

        {/* Card 3: Accuracy */}
        <div className="bg-[#181F2C] border border-white/[0.08] hover:border-white/[0.15] rounded-2xl p-5 flex flex-col justify-between min-h-[126px] transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-violet-500/15 flex items-center justify-center">
                <Target className="w-3.5 h-3.5 text-violet-400" />
              </span>
              ACCURACY
            </span>
            {mode === 'comparative' && isJee && (
              <span className="text-[11px] font-mono text-emerald-400 normal-case tabular-nums">
                Topper {QUIZRR_CBT_BENCHMARKS.topper.accuracy}%
              </span>
            )}
          </div>
          <div className="mt-4 flex items-baseline justify-between tabular-nums">
            <span data-testid="overview-accuracy" className="text-3xl font-extrabold text-white tracking-tight">
              {analytics.accuracy.toFixed(2)}%
            </span>
            <span className="text-xs text-slate-400">
              {analytics.correct}/{analytics.evaluatedAttempted} eval
            </span>
          </div>
        </div>

        {/* Card 4: Positive Score */}
        <div className="bg-[#181F2C] border border-white/[0.08] hover:border-white/[0.15] rounded-2xl p-5 flex flex-col justify-between min-h-[126px] transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-emerald-500/15 flex items-center justify-center">
                <ListChecks className="w-3.5 h-3.5 text-emerald-400" />
              </span>
              POSITIVE SCORE
            </span>
            <span className="text-xs font-mono text-emerald-400/90 normal-case">Earned</span>
          </div>
          <div className="mt-4 flex items-baseline justify-between tabular-nums">
            <div>
              <span data-testid="overview-positive-score" className="text-3xl font-extrabold text-white tracking-tight">
                {analytics.positiveScore}
              </span>
              <span className="text-sm text-slate-400 ml-1">/{analytics.maxScore}</span>
            </div>
            <span className="text-xs text-slate-400">{analytics.correct} correct Qs</span>
          </div>
        </div>

        {/* Card 5: Marks Lost */}
        <div className="bg-[#181F2C] border border-white/[0.08] hover:border-white/[0.15] rounded-2xl p-5 flex flex-col justify-between min-h-[126px] transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-amber-500/15 flex items-center justify-center">
                <XSquare className="w-3.5 h-3.5 text-amber-400" />
              </span>
              MARKS LOST
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('potential')}
              className="text-[11px] font-semibold text-[#89B4FA] hover:underline normal-case cursor-pointer"
            >
              Simulate recovery
            </button>
          </div>
          <div className="mt-4 flex items-baseline justify-between tabular-nums">
            <div>
              <span data-testid="overview-marks-lost" className="text-3xl font-extrabold text-white tracking-tight">
                {analytics.marksLost}
              </span>
              <span className="text-sm text-slate-400 ml-1">/{analytics.maxScore}</span>
            </div>
            <span className="text-xs text-rose-400/90">
              negative drag ({analytics.incorrect} wrong)
            </span>
          </div>
        </div>

        {/* Card 6: Time Taken */}
        <div className="bg-[#181F2C] border border-white/[0.08] hover:border-white/[0.15] rounded-2xl p-5 flex flex-col justify-between min-h-[126px] transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-amber-500/15 flex items-center justify-center">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
              </span>
              TIME TAKEN
            </span>
            <span className="text-xs font-mono text-slate-400 normal-case tabular-nums">
              {analytics.avgTimePerAttemptedSeconds}s / att. Q
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between tabular-nums">
            <div>
              <span className="text-3xl font-extrabold text-white tracking-tight">{timeFormatted.value}</span>
              <span className="text-sm text-slate-400 ml-1">{timeFormatted.unit}</span>
            </div>
            <span className="text-xs text-slate-400">
              {analytics.timeBudgetPct.unattempted}% on skipped
            </span>
          </div>
        </div>
      </div>

      {/* Comparative Overlay Panel (Shown when mode === 'comparative') */}
      {mode === 'comparative' && (
        <div
          data-testid="comparative-benchmark-panel"
          className="bg-[#161B26] border border-[#A5B4FC]/25 rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#A5B4FC]" />
                {isJee
                  ? 'Comparative Benchmark · You vs. 2026 Atlas Topper & Median Aspirant'
                  : `Comparative Benchmark · ${analytics.examLabel} Target Efficiency`}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {isJee
                  ? `Grounded in MathonGo 2026 CBT telemetry (${JEE_2026_CANDIDATE_POOL.uniqueAppeared.toLocaleString('en-IN')} pool) — Topper (239/300, 99.87%ile) vs. Median (113/300).`
                  : nonJee?.tierDescription}
              </p>
            </div>
            {isJee && jee && (
              <div className="text-xs font-mono text-[#5EEAD4]">
                {jee.admissionBenchmark}
              </div>
            )}
          </div>

          {isJee ? (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs tabular-nums">
              {[
                {
                  label: 'Scaled Score (/300)',
                  you: `${jee?.scaledScore300.toFixed(0)}`,
                  median: `${QUIZRR_CBT_BENCHMARKS.median.score}`,
                  topper: `${QUIZRR_CBT_BENCHMARKS.topper.score}`,
                  good: (jee?.scaledScore300 ?? 0) >= QUIZRR_CBT_BENCHMARKS.median.score,
                },
                {
                  label: 'Accuracy',
                  you: `${analytics.accuracy.toFixed(1)}%`,
                  median: `${QUIZRR_CBT_BENCHMARKS.median.accuracy}%`,
                  topper: `${QUIZRR_CBT_BENCHMARKS.topper.accuracy}%`,
                  good: analytics.accuracy >= QUIZRR_CBT_BENCHMARKS.median.accuracy,
                },
                {
                  label: 'Easy Q Kill Rate',
                  you: `${(easyBucket?.killRate ?? 0).toFixed(1)}%`,
                  median: `${QUIZRR_CBT_BENCHMARKS.median.easyKillRate}%`,
                  topper: `${QUIZRR_CBT_BENCHMARKS.topper.easyKillRate}%`,
                  good: (easyBucket?.killRate ?? 0) >= 70,
                },
                {
                  label: 'Unattempted Time %',
                  you: `${analytics.timeBudgetPct.unattempted}%`,
                  median: `${QUIZRR_CBT_BENCHMARKS.median.timeBudgetPct.unattempted}%`,
                  topper: `${QUIZRR_CBT_BENCHMARKS.topper.timeBudgetPct.unattempted}%`,
                  good: analytics.timeBudgetPct.unattempted <= QUIZRR_CBT_BENCHMARKS.hardRules.maxUnattemptedTimePct,
                },
              ].map((m) => (
                <div key={m.label} className="bg-[#1B212E] border border-white/[0.06] rounded-lg p-4">
                  <div className="text-slate-400 font-medium">{m.label}</div>
                  <div className={`text-2xl font-bold mt-1.5 ${m.good ? 'text-[#5EEAD4]' : 'text-amber-300'}`}>
                    {m.you}
                  </div>
                  <div className="mt-2 pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-slate-400">
                    <span>Median: <strong className="text-slate-200">{m.median}</strong></span>
                    <span>Topper: <strong className="text-[#89B4FA]">{m.topper}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs tabular-nums">
              <div className="bg-[#1B212E] border border-white/[0.06] rounded-lg p-4">
                <div className="text-slate-400">Your Score Efficiency</div>
                <div className="text-2xl font-bold text-[#5EEAD4] mt-1">
                  {analytics.scorePercentage.toFixed(1)}%
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {analytics.totalScore} / {analytics.maxScore} under {analytics.examLabel} rules
                </div>
              </div>
              <div className="bg-[#1B212E] border border-white/[0.06] rounded-lg p-4">
                <div className="text-slate-400">Attempt Coverage</div>
                <div className="text-2xl font-bold text-white mt-1">
                  {analytics.totalQuestions > 0
                    ? Math.round((analytics.attempted / analytics.totalQuestions) * 100)
                    : 0}%
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {analytics.examType === 'kcet'
                    ? 'Zero negative marking — aim for 100% attempt rate'
                    : 'Balance speed with <15% negative-mark drag'}
                </div>
              </div>
              <div className="bg-[#1B212E] border border-white/[0.06] rounded-lg p-4">
                <div className="text-slate-400">Unattempted Time Leakage</div>
                <div className="text-2xl font-bold text-amber-300 mt-1">
                  {analytics.timeBudgetPct.unattempted}%
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Target &lt;25% time spent on unattempted questions
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Row 3: Subject-Wise Breakdown Table */}
      <div className="bg-[#1B212E] border border-white/[0.08] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white">Subject-Wise Summary</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              100% reconciled against raw attempt log · Positive − Negative = Net Score
            </p>
          </div>
          {isJee && (
            <span className="text-xs font-mono text-slate-400">
              Asymmetric 99%ile Blueprint: Phy 80 · Chem 70 · Math 50
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs tabular-nums">
            <thead>
              <tr className="bg-[#161B26] text-slate-400 border-b border-white/[0.08]">
                <th className="py-3 px-5 font-semibold">Subject</th>
                <th className="py-3 px-4 font-semibold text-right">Score</th>
                <th className="py-3 px-4 font-semibold text-right">Attempted</th>
                <th className="py-3 px-4 font-semibold text-right">Correct / Wrong</th>
                <th className="py-3 px-4 font-semibold text-right">Accuracy</th>
                <th className="py-3 px-4 font-semibold text-right">Active Time</th>
                {isJee && <th className="py-3 px-5 font-semibold text-right">Est. Subj %ile</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {orderedSubjects.map((sub) => {
                const style = getSubjectColor(sub.subject);
                const subTime = formatMinutes(sub.activeTimeSeconds);
                return (
                  <tr key={sub.subject} className="hover:bg-white/[0.02]">
                    <td className={`py-3.5 px-5 font-bold ${style.text}`}>{sub.subject}</td>
                    <td className="py-3.5 px-4 text-right font-bold text-white">
                      {sub.score}
                      <span className="text-slate-500 font-normal"> /{sub.maxScore}</span>
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-300">
                      {sub.attempted}/{sub.totalQuestions}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <span className="text-emerald-400 font-semibold">{sub.correct}</span>
                      <span className="text-slate-600 mx-1">/</span>
                      <span className="text-rose-400 font-semibold">{sub.incorrect}</span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-200">
                      <div className="inline-flex flex-col items-end gap-1 min-w-[76px]">
                        <span>{sub.accuracy.toFixed(1)}%</span>
                        <div className="w-full h-1 rounded-full bg-[#0E1117] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#89B4FA]"
                            style={{ width: `${Math.min(100, Math.max(0, sub.accuracy))}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-300">
                      {subTime.value} {subTime.unit}
                    </td>
                    {isJee && (
                      <td className="py-3.5 px-5 text-right font-bold text-[#5EEAD4]">
                        {sub.predictedSubjectPercentile !== null
                          ? `${sub.predictedSubjectPercentile.toFixed(1)}%`
                          : '—'}
                      </td>
                    )}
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
