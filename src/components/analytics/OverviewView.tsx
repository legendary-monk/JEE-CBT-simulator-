/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ChevronRight, ArrowRight, Info, TrendingUp } from 'lucide-react';
import { DerivedAttemptAnalytics } from '../../utils/analyticsEngine';
import { JEE_2026_CANDIDATE_POOL, QUIZRR_CBT_BENCHMARKS } from '../../data/jeeAtlasData';

// Zero-canvas optical glass controls
import { GlassButton } from '@/components/liquid-glass';
import {
  GlassPopover,
  GlassPopoverClose,
  GlassPopoverContent,
  GlassPopoverDescription,
  GlassPopoverTitle,
  GlassPopoverTrigger,
} from '@/components/liquid-glass/glass-popover';
import {
  GlassAccordion,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionList,
  GlassAccordionTrigger,
} from '@/components/liquid-glass/glass-accordion';

interface OverviewViewProps {
  analytics: DerivedAttemptAnalytics;
  mode: 'personal' | 'comparative';
  onOpenShiftMatrix: () => void;
  onNavigateTab: (tab: string) => void;
}

function getSubjectColor(subject: string): { text: string; short: string } {
  const s = subject.toLowerCase();
  if (s.includes('linguist')) return { text: 'text-[var(--teal)]', short: 'Linguistics' };
  if (s.includes('science comp')) return { text: 'text-[var(--accent-text)]', short: 'Sci. Comp.' };
  if (s.includes('data interp')) return { text: 'text-[var(--green)]', short: 'Data Interp.' };
  if (s.includes('reap') && s.includes('logic')) return { text: 'text-[var(--purple)]', short: 'REAP Logic' };
  if (s.includes('critical')) return { text: 'text-[var(--orange)]', short: 'Critical' };
  if (s.includes('quant')) return { text: 'text-[var(--indigo)]', short: 'Quant Apt.' };
  if (s.includes('math')) return { text: 'text-[var(--accent-text)]', short: 'Math' };
  if (s.includes('phys')) return { text: 'text-[var(--green)]', short: 'Physics' };
  if (s.includes('chem')) return { text: 'text-[var(--orange)]', short: 'Chemistry' };
  if (s.includes('eng') || s.includes('logic')) return { text: 'text-[var(--purple)]', short: 'Eng & LR' };
  return { text: 'text-[var(--indigo)]', short: subject };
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
  const skippedEasyCount = analytics.questions.filter(
    (q) => q.difficulty === 'easy' && q.status === 'unattempted'
  ).length;

  return (
    <div className="space-y-4">
      {/* Row 1: Asymmetric Editorial Hero Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Left: Overall Score */}
        <div className="lg:col-span-5 apple-card p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[12.5px] font-semibold text-[var(--label-2)] tracking-[-0.005em]">
                Overall Score
              </span>
              <div className="mt-3 flex items-baseline gap-1.5 tabular-nums">
                <span
                  data-testid="overview-total-score"
                  className="text-[56px] font-extrabold text-[var(--accent-text)] tracking-[-0.04em] leading-none"
                >
                  {analytics.totalScore}
                </span>
                <span className="text-[22px] font-medium text-[var(--label-2)]">
                  /{analytics.maxScore}
                </span>
              </div>
            </div>
            <div className="text-right text-[12px] text-[var(--label-2)] leading-snug">
              <div className="font-semibold text-[var(--label)]">{analytics.examLabel}</div>
              <div className="mt-0.5 font-mono tabular-nums">
                {analytics.scorePercentage.toFixed(1)}% score
              </div>
            </div>
          </div>

          {/* Inline Subject Mini-Scores */}
          <div
            className={`mt-7 pt-4 border-t border-[var(--separator)] grid gap-4 ${
              orderedSubjects.length >= 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'
            }`}
          >
            {orderedSubjects.map((sub) => {
              const style = getSubjectColor(sub.subject);
              return (
                <div key={sub.subject} className="min-w-0">
                  <div className="text-[12px] font-medium text-[var(--label-2)] truncate">
                    {style.short}
                  </div>
                  <div className="mt-1 flex items-baseline gap-0.5 tabular-nums">
                    <span className={`text-[21px] font-bold tracking-[-0.02em] ${style.text}`}>
                      {sub.score}
                    </span>
                    <span className="text-[12px] text-[var(--label-2)]">/{sub.maxScore}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: 2026 Shift Projection Hero Card (Sole Dominant Focal Anchor) */}
        <div className="lg:col-span-7 apple-card p-5 flex flex-col justify-between bg-[linear-gradient(135deg,var(--bg-cell)_0%,var(--teal-tint)_100%)]">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[12px]">
                <span className="font-semibold text-[var(--teal)] tracking-[-0.005em]">
                  Atlas Benchmark
                </span>
                <span className="text-[var(--label-3)]" aria-hidden="true">/</span>
                <span className="text-[var(--label-2)] font-medium">
                  {isJee ? 'JEE Main 2026 Projection' : `${analytics.examLabel} Projection`}
                </span>
              </div>
              {isJee && (
                <GlassButton
                  size="sm"
                  material="tinted"
                  className="bg-[var(--accent-fill)] text-white border-transparent"
                  onClick={onOpenShiftMatrix}
                  icon={<ChevronRight />}
                >
                  Open Shift Atlas
                </GlassButton>
              )}
            </div>

            <div className="mt-4 text-[13px] font-semibold text-[var(--label-2)]">
              {isJee ? 'Potential Percentile Band' : nonJee?.headlineLabel}
            </div>

            <div
              data-testid="overview-percentile-headline"
              className="mt-1.5 text-[42px] sm:text-[52px] font-extrabold text-[var(--teal)] tracking-[-0.035em] leading-none tabular-nums"
            >
              {isJee && jee ? jee.bandDisplay : nonJee?.headlineValue}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[var(--separator)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-[13px] text-[var(--label-2)] max-w-md leading-relaxed">
              {isJee && jee
                ? `Normalized across tough-to-easy 2026 Jan shifts (Mean ${jee.meanPercentile.toFixed(2)}%ile · Apr equiv ${jee.aprMeanPercentile.toFixed(2)}%ile).`
                : nonJee?.subtext}
            </p>
            {isJee && jee && (
              <div className="apple-inset-card px-3.5 py-2 shrink-0 text-right tabular-nums">
                <div className="text-[12px] font-mono font-medium text-[var(--label-2)]">
                  Scaled {jee.scaledScore300}/300
                </div>
                <div
                  className={`text-[12px] font-semibold whitespace-nowrap mt-0.5 ${
                    jee.clearsGeneralCutoff ? 'text-[var(--green)]' : 'text-[var(--orange)]'
                  }`}
                >
                  {jee.clearsGeneralCutoff ? 'Clears Adv Cutoff (93.41%)' : 'Below Adv Cutoff (93.41%)'}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: 3x2 Precision KPI Grid (Editorial Typography First, Zero Decorative Icon Chrome) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Card 1: Benchmark Rank / Exam Tier */}
        <div className="apple-card p-4.5 flex flex-col justify-between min-h-[110px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-[var(--label-2)]">
              {isJee ? '2026 Benchmark AIR' : nonJee?.secondaryRankLabel || 'Benchmark Tier'}
            </span>
            <GlassPopover>
              <GlassPopoverTrigger
                aria-label="Benchmark AIR methodology"
                className="!h-7 w-7 !px-0 !shadow-none !border-transparent bg-transparent text-[var(--label-3)] hover:text-[var(--label)]"
              >
                <Info className="w-3.5 h-3.5" />
              </GlassPopoverTrigger>
              <GlassPopoverContent over="edge" side="bottom" align="end" className="w-72">
                <GlassPopoverTitle>
                  {isJee ? '2026 CRL AIR Model' : `${analytics.examLabel} Banding`}
                </GlassPopoverTitle>
                <GlassPopoverDescription>
                  {isJee
                    ? `Estimated All India Rank across ${JEE_2026_CANDIDATE_POOL.uniqueAppeared.toLocaleString('en-IN')} unique JEE Main 2026 appeared candidates, normalized across 10 Jan shifts and 9 Apr shifts.`
                    : nonJee?.tierDescription || 'Exam-specific score band calibrated from historical cutoffs.'}
                </GlassPopoverDescription>
                <div className="flex justify-end gap-2 pt-1">
                  {isJee && (
                    <GlassPopoverClose variant="solid" onClick={onOpenShiftMatrix}>
                      Open Atlas
                    </GlassPopoverClose>
                  )}
                  <GlassPopoverClose variant="quiet">Done</GlassPopoverClose>
                </div>
              </GlassPopoverContent>
            </GlassPopover>
          </div>
          <div className="mt-4 flex items-end justify-between gap-2">
            <div className="tabular-nums">
              {isJee && jee ? (
                <>
                  <span className="text-[28px] font-bold text-[var(--label)] tracking-[-0.03em] leading-none">
                    {jee.estimatedAir.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[13px] font-mono text-[var(--label-2)] ml-1">/15.38L</span>
                </>
              ) : (
                <span className="text-[24px] font-bold text-[var(--label)] tracking-[-0.025em] leading-none">
                  {nonJee?.secondaryRankValue}
                </span>
              )}
            </div>
            {isJee && (
              <button
                type="button"
                onClick={onOpenShiftMatrix}
                data-testid="view-shift-matrix-btn"
                className="inline-flex items-center gap-0.5 text-[12.5px] font-semibold text-[var(--accent-text)] hover:underline cursor-pointer"
              >
                <span>Matrix</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Card 2: Questions Attempted */}
        <div className="apple-card p-4.5 flex flex-col justify-between min-h-[110px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-[var(--label-2)]">
              Questions Attempted
            </span>
            <span className="text-[12px] font-mono text-[var(--label-2)] tabular-nums">
              {analytics.correct}C · {analytics.incorrect}W
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between tabular-nums">
            <div>
              <span
                data-testid="overview-attempted"
                className="text-[28px] font-bold text-[var(--label)] tracking-[-0.03em] leading-none"
              >
                {analytics.attempted}
              </span>
              <span className="text-[14px] font-mono text-[var(--label-2)] ml-1">
                /{analytics.totalQuestions}
              </span>
            </div>
            <span className="text-[12.5px] text-[var(--label-2)]">{analytics.unattempted} skipped</span>
          </div>
        </div>

        {/* Card 3: Accuracy */}
        <div className="apple-card p-4.5 flex flex-col justify-between min-h-[110px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-[var(--label-2)]">
              Accuracy
            </span>
            {mode === 'comparative' && isJee ? (
              <span className="text-[12px] font-mono font-semibold text-[var(--green)] tabular-nums">
                Topper {QUIZRR_CBT_BENCHMARKS.topper.accuracy}%
              </span>
            ) : (
              <span className="text-[12px] font-mono text-[var(--label-2)] tabular-nums">
                {analytics.correct}/{analytics.evaluatedAttempted} eval
              </span>
            )}
          </div>
          <div className="mt-4 flex items-baseline justify-between tabular-nums">
            <span
              data-testid="overview-accuracy"
              className="text-[28px] font-bold text-[var(--label)] tracking-[-0.03em] leading-none"
            >
              {analytics.accuracy.toFixed(2)}%
            </span>
            <span className="text-[12.5px] text-[var(--label-2)]">
              {analytics.accuracy >= 80 ? 'Strong precision' : 'Room to tighten'}
            </span>
          </div>
        </div>

        {/* Card 4: Positive Score */}
        <div className="apple-card p-4.5 flex flex-col justify-between min-h-[110px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-[var(--label-2)]">
              Positive Score
            </span>
            <span className="text-[12px] font-semibold text-[var(--green)]">Earned</span>
          </div>
          <div className="mt-4 flex items-baseline justify-between tabular-nums">
            <div>
              <span
                data-testid="overview-positive-score"
                className="text-[28px] font-bold text-[var(--label)] tracking-[-0.03em] leading-none"
              >
                {analytics.positiveScore}
              </span>
              <span className="text-[14px] font-mono text-[var(--label-2)] ml-1">
                /{analytics.maxScore}
              </span>
            </div>
            <span className="text-[12.5px] text-[var(--label-2)]">{analytics.correct} correct</span>
          </div>
        </div>

        {/* Card 5: Marks Lost */}
        <div className="apple-card p-4.5 flex flex-col justify-between min-h-[110px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-[var(--label-2)]">
              Marks Lost
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('potential')}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--accent-text)] hover:underline cursor-pointer"
            >
              <span>Simulate recovery</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mt-4 flex items-baseline justify-between tabular-nums">
            <div>
              <span
                data-testid="overview-marks-lost"
                className="text-[28px] font-bold text-[var(--label)] tracking-[-0.03em] leading-none"
              >
                {analytics.marksLost}
              </span>
              <span className="text-[14px] font-mono text-[var(--label-2)] ml-1">
                /{analytics.maxScore}
              </span>
            </div>
            <span className="text-[12.5px] font-medium text-[var(--red)]">
              {analytics.incorrect} wrong penalty
            </span>
          </div>
        </div>

        {/* Card 6: Active Time */}
        <div className="apple-card p-4.5 flex flex-col justify-between min-h-[110px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-[var(--label-2)]">
              Active Time
            </span>
            <span className="text-[12px] font-mono text-[var(--label-2)] tabular-nums">
              {analytics.avgTimePerAttemptedSeconds}s / Q
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between tabular-nums">
            <div>
              <span className="text-[28px] font-bold text-[var(--label)] tracking-[-0.03em] leading-none">
                {timeFormatted.value}
              </span>
              <span className="text-[14px] text-[var(--label-2)] ml-1">{timeFormatted.unit}</span>
            </div>
            <span className="text-[12.5px] text-[var(--label-2)]">
              {analytics.timeBudgetPct.unattempted}% on skipped
            </span>
          </div>
        </div>
      </div>

      {/* Comparative Overlay Panel */}
      {mode === 'comparative' && (
        <div
          data-testid="comparative-benchmark-panel"
          className="apple-card p-5 space-y-4 border-[var(--accent-border)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold text-[var(--label)] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[var(--indigo)]" />
                {isJee
                  ? 'Comparative Benchmark · You vs. 2026 Atlas Topper & Median'
                  : `Comparative Benchmark · ${analytics.examLabel} Target Efficiency`}
              </h3>
              <p className="text-[13px] text-[var(--label-2)] mt-0.5">
                {isJee
                  ? `Grounded in 2026 CBT telemetry (${JEE_2026_CANDIDATE_POOL.uniqueAppeared.toLocaleString('en-IN')} pool) — Topper (239/300, 99.87%ile) vs. Median (113/300).`
                  : nonJee?.tierDescription}
              </p>
            </div>
            {isJee && jee && (
              <div className="text-[13px] font-mono font-semibold text-[var(--teal)]">
                {jee.admissionBenchmark}
              </div>
            )}
          </div>

          {isJee ? (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5 text-[13px] tabular-nums">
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
                <div key={m.label} className="apple-inset-card p-4">
                  <div className="text-[12px] font-medium text-[var(--label-2)]">{m.label}</div>
                  <div className={`text-[24px] font-bold mt-1.5 ${m.good ? 'text-[var(--green)]' : 'text-[var(--orange)]'}`}>
                    {m.you}
                  </div>
                  <div className="mt-2 pt-2 border-t border-[var(--separator)] flex items-center justify-between text-[12px] text-[var(--label-2)]">
                    <span>Median: <strong className="text-[var(--label)]">{m.median}</strong></span>
                    <span>Topper: <strong className="text-[var(--accent-text)]">{m.topper}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-[13px] tabular-nums">
              <div className="apple-inset-card p-4">
                <div className="text-[12px] text-[var(--label-2)]">Score Efficiency</div>
                <div className="text-[24px] font-bold text-[var(--teal)] mt-1">
                  {analytics.scorePercentage.toFixed(1)}%
                </div>
                <div className="text-[12px] text-[var(--label-2)] mt-1">
                  {analytics.totalScore} / {analytics.maxScore} under {analytics.examLabel} rules
                </div>
              </div>
              <div className="apple-inset-card p-4">
                <div className="text-[12px] text-[var(--label-2)]">Attempt Coverage</div>
                <div className="text-[24px] font-bold text-[var(--label)] mt-1">
                  {analytics.totalQuestions > 0
                    ? Math.round((analytics.attempted / analytics.totalQuestions) * 100)
                    : 0}%
                </div>
                <div className="text-[12px] text-[var(--label-2)] mt-1">
                  {analytics.examType === 'kcet'
                    ? 'Zero negative marking — target 100% coverage'
                    : 'Balance speed with <15% negative-mark drag'}
                </div>
              </div>
              <div className="apple-inset-card p-4">
                <div className="text-[12px] text-[var(--label-2)]">Unattempted Time Leakage</div>
                <div className="text-[24px] font-bold text-[var(--orange)] mt-1">
                  {analytics.timeBudgetPct.unattempted}%
                </div>
                <div className="text-[12px] text-[var(--label-2)] mt-1">
                  Target &lt;25% time spent on unattempted questions
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Row 3: Subject-Wise Breakdown Table */}
      <div className="apple-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--separator)] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--label)]">Subject-Wise Summary</h3>
            <p className="text-[13px] text-[var(--label-2)] mt-0.5">
              Reconciled against raw attempt telemetry · Positive − Negative = Net Score
            </p>
          </div>
          {isJee && (
            <span className="text-[12px] font-mono text-[var(--label-2)]">
              99%ile Blueprint: Phy 80 · Chem 70 · Math 50
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px] tabular-nums">
            <thead>
              <tr className="bg-[var(--bg-inset)] text-[var(--label-2)] border-b border-[var(--separator)]">
                <th className="py-3 px-5 font-semibold">Subject</th>
                <th className="py-3 px-4 font-semibold text-right">Score</th>
                <th className="py-3 px-4 font-semibold text-right">Attempted</th>
                <th className="py-3 px-4 font-semibold text-right">Correct / Wrong</th>
                <th className="py-3 px-4 font-semibold text-right">Accuracy</th>
                <th className="py-3 px-4 font-semibold text-right">Active Time</th>
                {isJee && <th className="py-3 px-5 font-semibold text-right">Est. Subj %ile</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--separator)]/60">
              {orderedSubjects.map((sub) => {
                const style = getSubjectColor(sub.subject);
                const subTime = formatMinutes(sub.activeTimeSeconds);
                return (
                  <tr key={sub.subject} className="hover:bg-[var(--fill-3)] transition-colors">
                    <td className={`py-3.5 px-5 font-semibold ${style.text}`}>{sub.subject}</td>
                    <td className="py-3.5 px-4 text-right font-semibold text-[var(--label)]">
                      {sub.score}
                      <span className="text-[var(--label-2)] font-normal"> /{sub.maxScore}</span>
                    </td>
                    <td className="py-3.5 px-4 text-right text-[var(--label)]">
                      {sub.attempted}/{sub.totalQuestions}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <span className="text-[var(--green)] font-semibold">{sub.correct}</span>
                      <span className="text-[var(--label-3)] mx-1">/</span>
                      <span className="text-[var(--red)] font-semibold">{sub.incorrect}</span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-[var(--label)]">
                      <div className="inline-flex flex-col items-end gap-1 min-w-[76px]">
                        <span>{sub.accuracy.toFixed(1)}%</span>
                        <div className="w-full h-1.5 rounded-full bg-[var(--fill-2)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[var(--accent)]"
                            style={{ width: `${Math.min(100, Math.max(0, sub.accuracy))}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right text-[var(--label-2)]">
                      {subTime.value} {subTime.unit}
                    </td>
                    {isJee && (
                      <td className="py-3.5 px-5 text-right font-semibold text-[var(--teal)]">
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

      {/* Row 4: Telemetry-Driven Diagnostic Playbook */}
      <div className="apple-card p-5 space-y-4">
        <div>
          <h3 className="text-[15px] font-semibold text-[var(--label)]">Post-Test Diagnostic Playbook</h3>
          <p className="text-[13px] text-[var(--label-2)] mt-0.5">
            Expand a diagnostic lever to inspect actionable findings computed from your attempt telemetry.
          </p>
        </div>
        <GlassAccordion variant="pills" className="w-full">
          <GlassAccordionList className="w-full">
            <GlassAccordionItem value="easy-sweep">
              <GlassAccordionTrigger>Easy Question Kill Rate</GlassAccordionTrigger>
              <GlassAccordionContent>
                <p className="text-[14px] leading-relaxed text-[var(--label)]">
                  Your Easy-question kill rate is{' '}
                  <strong className="text-[var(--teal)]">{(easyBucket?.killRate ?? 0).toFixed(1)}%</strong>{' '}
                  with <strong>{skippedEasyCount}</strong> unattempted easy question
                  {skippedEasyCount === 1 ? '' : 's'} left untouched. Sweeping Round 1 easy questions first
                  is the fastest zero-risk score boost.
                </p>
              </GlassAccordionContent>
            </GlassAccordionItem>

            <GlassAccordionItem value="negative-drag">
              <GlassAccordionTrigger>Negative Marking Drag</GlassAccordionTrigger>
              <GlassAccordionContent>
                <p className="text-[14px] leading-relaxed text-[var(--label)]">
                  <strong className="text-[var(--red)]">{analytics.incorrect} incorrect responses</strong> cost{' '}
                  <strong>{analytics.marksLost} negative marks</strong> plus missed positive credit.{' '}
                  {analytics.quadrants.overtime_incorrect} of those were overtime traps — enforce the
                  2.5-minute bailout rule to reclaim both accuracy and clock budget.
                </p>
              </GlassAccordionContent>
            </GlassAccordionItem>

            <GlassAccordionItem value="time-budget">
              <GlassAccordionTrigger>Active Time Discipline</GlassAccordionTrigger>
              <GlassAccordionContent>
                <p className="text-[14px] leading-relaxed text-[var(--label)]">
                  You spent <strong>{analytics.timeBudgetPct.correct}%</strong> of active time on correct
                  answers and{' '}
                  <strong className={analytics.timeBudgetPct.unattempted > 25 ? 'text-[var(--orange)]' : 'text-[var(--green)]'}>
                    {analytics.timeBudgetPct.unattempted}%
                  </strong>{' '}
                  on skipped questions (benchmark ceiling: ≤25%). Open Time Analysis to isolate revisit
                  outliers.
                </p>
              </GlassAccordionContent>
            </GlassAccordionItem>
          </GlassAccordionList>
        </GlassAccordion>
      </div>
    </div>
  );
};
