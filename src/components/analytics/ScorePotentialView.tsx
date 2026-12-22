/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Sparkles, ArrowRight, RotateCcw, ShieldAlert, Zap } from 'lucide-react';
import { DerivedAttemptAnalytics, simulateScorePotential } from '../../utils/analyticsEngine';
import { useSystemAppearance } from '../../hooks/useSystemAppearance';

// Liquid Glass UI — restricted strictly to functional interactive controls (Button, Slider, Switch)
import { GlassButton } from '@/components/liquid-glass';
import { RangeSlider } from '@/components/liquid-glass/controls/RangeSlider';
import { Switch } from '@/components/liquid-glass/controls/Switch';

interface ScorePotentialViewProps {
  analytics: DerivedAttemptAnalytics;
  mode: 'personal' | 'comparative';
}

export const ScorePotentialView: React.FC<ScorePotentialViewProps> = ({ analytics }) => {
  const appearance = useSystemAppearance();
  const [fixErrorsPct, setFixErrorsPct] = useState(50);
  const [sweepSkippedEasyPct, setSweepSkippedEasyPct] = useState(75);
  const [avoidOvertimeWrong, setAvoidOvertimeWrong] = useState(true);
  const [fixCalculationErrorsOnly, setFixCalculationErrorsOnly] = useState(false);

  const sim = useMemo(
    () =>
      simulateScorePotential(analytics, {
        fixErrorsPct,
        sweepSkippedEasyPct,
        avoidOvertimeWrong,
        fixCalculationErrorsOnly,
      }),
    [analytics, fixErrorsPct, sweepSkippedEasyPct, avoidOvertimeWrong, fixCalculationErrorsOnly]
  );

  const isJee = analytics.examType === 'jee-main' && analytics.jeeProjection && sim.projectedJee;
  const skippedEasyCount = analytics.questions.filter(
    (q) => q.difficulty === 'easy' && q.status === 'unattempted'
  ).length;
  const overtimeWrongCount = analytics.quadrants.overtime_incorrect;
  const calcSillyCount = analytics.questions.filter(
    (q) =>
      q.status === 'incorrect' &&
      (q.errorTag === 'calculation_error' ||
        q.errorTag === 'silly_mistake' ||
        q.errorTag === 'misread_question')
  ).length;
  const incorrectRows = analytics.questions.filter((q) => q.status === 'incorrect');
  const remainingWrongRows = avoidOvertimeWrong
    ? incorrectRows.filter((q) => q.quadrant !== 'overtime_incorrect')
    : incorrectRows;
  const eligibleErrorRows = fixCalculationErrorsOnly
    ? remainingWrongRows.filter(
        (r) =>
          r.errorTag === 'calculation_error' ||
          r.errorTag === 'silly_mistake' ||
          r.errorTag === 'misread_question'
      )
    : remainingWrongRows;
  const displayedMarksGain = Number((sim.projectedScore - analytics.totalScore).toFixed(2));

  return (
    <div className="space-y-5">
      {/* Top Hero: Current vs Simulated Projected Score (Standard Apple Content Layer) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 apple-card p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-semibold text-[var(--label)] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--teal)]" />
                Score Potential Simulator
              </h3>
              <p className="text-[13px] text-[var(--label-2)] mt-0.5">
                Quantify the exact marks &amp; rank jump from eliminating avoidable mistakes and easy-question misses
              </p>
            </div>
            <GlassButton
              size="sm"
              material="tinted"
              className="bg-[var(--glass-btn-surface)] text-[var(--label)]"
              icon={<RotateCcw />}
              iconPosition="start"
              onClick={() => {
                setFixErrorsPct(50);
                setSweepSkippedEasyPct(75);
                setAvoidOvertimeWrong(true);
                setFixCalculationErrorsOnly(false);
              }}
            >
              Reset Levers
            </GlassButton>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-6 tabular-nums">
            <div>
              <div className="text-[12px] font-medium text-[var(--label-2)]">Current Score</div>
              <div className="text-[36px] font-bold text-[var(--label)] mt-1 leading-none">
                {sim.currentScore}
                <span className="text-[18px] font-medium text-[var(--label-2)]">/{analytics.maxScore}</span>
              </div>
            </div>

            <ArrowRight className="w-5 h-5 text-[var(--teal)] shrink-0" />

            <div>
              <div className="text-[12px] text-[var(--teal)] font-semibold">Projected Score</div>
              <div
                data-testid="potential-projected-score"
                className="text-[44px] font-bold text-[var(--teal)] mt-1 leading-none tracking-tight"
              >
                {sim.projectedScore}
                <span className="text-[18px] font-medium text-[var(--label-2)]">/{analytics.maxScore}</span>
              </div>
            </div>

            <div className="ml-auto apple-inset-card px-4 py-2.5 text-right">
              <div className="text-[12px] font-medium text-[var(--label-2)]">Total Gain</div>
              <div className="text-[22px] font-bold text-[var(--green)]">
                {displayedMarksGain >= 0 ? `+${displayedMarksGain}` : displayedMarksGain} marks
              </div>
            </div>
          </div>

          {/* 3-Part Breakdown */}
          <div className="mt-6 pt-4 border-t border-[var(--separator)] grid grid-cols-3 gap-4 text-[13px] tabular-nums">
            <div>
              <div className="text-[12px] text-[var(--label-2)]">Error Recovery</div>
              <div className="text-[18px] font-bold text-[var(--accent-text)] mt-0.5">
                +{sim.fromErrorReduction}
              </div>
            </div>
            <div>
              <div className="text-[12px] text-[var(--label-2)]">Overtime Saved</div>
              <div className="text-[18px] font-bold text-[var(--orange)] mt-0.5">
                +{sim.fromPenaltyAvoidance}
              </div>
            </div>
            <div>
              <div className="text-[12px] text-[var(--label-2)]">Easy Sweep</div>
              <div className="text-[18px] font-bold text-[var(--green)] mt-0.5">
                +{sim.fromEasySweep}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Projected Rank / Percentile Delta Card (Standard Content Surface with Subtle Tint) */}
        <div className="lg:col-span-5 apple-card p-6 flex flex-col justify-between gap-4 bg-[linear-gradient(135deg,var(--bg-cell)_0%,var(--teal-tint)_100%)]">
          {isJee && analytics.jeeProjection && sim.projectedJee ? (
            <>
              <div>
                <div className="text-[12px] font-semibold text-[var(--teal)]">
                  Projected 2026 JEE Main Shift Impact
                </div>
                <div className="mt-3 flex items-baseline gap-2.5 tabular-nums flex-wrap">
                  <span className="text-[36px] font-bold text-[var(--label)] tracking-tight leading-none">
                    {sim.projectedJee.meanPercentile.toFixed(2)}%
                  </span>
                  <span className="text-[14px] font-semibold text-[var(--green)]">
                    (+{(sim.projectedJee.meanPercentile - analytics.jeeProjection.meanPercentile).toFixed(2)} %ile)
                  </span>
                </div>
                <div className="text-[13px] text-[var(--label-2)] mt-1.5 tabular-nums">
                  Shift Band: {sim.projectedJee.bandDisplay} · Scaled {sim.projectedJee.scaledScore300}/300
                </div>
              </div>

              <div className="apple-inset-card p-4 space-y-2 text-[13px] tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--label-2)]">Current Est. AIR</span>
                  <span className="font-semibold text-[var(--label)]">
                    {analytics.jeeProjection.estimatedAir.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--label-2)]">Projected Est. AIR</span>
                  <span className="font-bold text-[var(--teal)]">
                    {sim.projectedJee.estimatedAir.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--label-2)]">Ranks Climbed</span>
                  <span className="font-bold text-[var(--green)]">
                    +{Math.max(0, analytics.jeeProjection.estimatedAir - sim.projectedJee.estimatedAir).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="pt-2 border-t border-[var(--separator)] text-[12px] text-[var(--label)]">
                  Target Tier: <strong>{sim.projectedJee.admissionBenchmark}</strong>
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="text-[12px] font-semibold text-[var(--teal)]">
                  {analytics.examLabel} Projected Standing
                </div>
                <div className="mt-3 text-[36px] font-bold text-[var(--teal)] tabular-nums leading-none">
                  {sim.projectedNonJee?.headlineValue}
                </div>
                <div className="text-[13px] text-[var(--label-2)] mt-1.5">
                  {sim.projectedNonJee?.headlineLabel}
                </div>
              </div>
              <div className="apple-inset-card p-4 text-[13px] text-[var(--label)] space-y-1">
                <div>
                  Band: <strong>{sim.projectedNonJee?.secondaryRankValue}</strong>
                </div>
                <div className="text-[var(--label-2)]">{sim.projectedNonJee?.tierDescription}</div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Interactive Liquid Glass Sliders & Switches (Transient Interactive Controls Allowed on Content) */}
      <div className="apple-card p-6 space-y-5 overflow-visible">
        <h4 className="text-[15px] font-semibold text-[var(--label)]">Adjust Execution Levers</h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 overflow-visible">
          {/* Liquid Glass RangeSlider 1 — single header, label="" prevents duplicate label */}
          <div className="space-y-3 apple-inset-card p-4 overflow-visible">
            <div className="flex items-center justify-between gap-2 text-[13px]">
              <span className="font-semibold text-[var(--label)]">
                Convert Incorrect Answers to Correct
              </span>
              <span className="font-mono font-bold text-[var(--accent-text)] tabular-nums">
                {fixErrorsPct}%
              </span>
            </div>
            <div
              data-testid="slider-fix-errors"
              aria-label="Convert Incorrect Answers to Correct"
              className="py-1 overflow-visible"
            >
              <RangeSlider
                label=""
                ariaLabel="Convert Incorrect Answers to Correct (%)"
                min={0}
                max={100}
                step={5}
                value={fixErrorsPct}
                onChange={setFixErrorsPct}
                color="#007aff"
                theme={appearance}
                size="md"
                showValue={false}
              />
            </div>
            <p className="text-[12px] text-[var(--label-2)] leading-relaxed">
              {(() => {
                if (eligibleErrorRows.length === 0) {
                  if (analytics.incorrect === 0) {
                    return 'No incorrect answers to convert in this attempt.';
                  }
                  return `0 eligible wrong answers under current filters (${analytics.incorrect} total wrong).`;
                }
                const swings = eligibleErrorRows.map((r) => r.maxMarks + r.penaltyMarks);
                const uniqueSwings = new Set(swings);
                if (uniqueSwings.size === 1) {
                  const first = eligibleErrorRows[0];
                  const pos = first.maxMarks;
                  const neg = first.penaltyMarks;
                  const swing = pos + neg;
                  return `Each prevented error yields a +${swing} mark swing (+${pos}/${neg > 0 ? `−${neg}` : '0'} · ${eligibleErrorRows.length} eligible of ${analytics.incorrect} wrong).`;
                }
                const avgSwing = Number(
                  (swings.reduce((acc, s) => acc + s, 0) / swings.length).toFixed(1)
                );
                return `Avg +${avgSwing} mark swing per prevented error across ${eligibleErrorRows.length} eligible wrong answer${eligibleErrorRows.length === 1 ? '' : 's'} (${analytics.incorrect} total wrong).`;
              })()}
            </p>
          </div>

          {/* Liquid Glass RangeSlider 2 — single header, label="" prevents duplicate label */}
          <div className="space-y-3 apple-inset-card p-4 overflow-visible">
            <div className="flex items-center justify-between gap-2 text-[13px]">
              <span className="font-semibold text-[var(--label)]">
                Capture Unattempted Easy Questions (Round 1)
              </span>
              <span className="font-mono font-bold text-[var(--green)] tabular-nums">
                {sweepSkippedEasyPct}%
              </span>
            </div>
            <div
              data-testid="slider-easy-sweep"
              aria-label="Capture Unattempted Easy Questions"
              className="py-1 overflow-visible"
            >
              <RangeSlider
                label=""
                ariaLabel="Capture Unattempted Easy Questions (%)"
                min={0}
                max={100}
                step={5}
                value={sweepSkippedEasyPct}
                onChange={setSweepSkippedEasyPct}
                color="#30d158"
                theme={appearance}
                size="md"
                showValue={false}
              />
            </div>
            <p className="text-[12px] text-[var(--label-2)] leading-relaxed">
              {skippedEasyCount} unattempted Easy question{skippedEasyCount === 1 ? '' : 's'} left on the table in this test.
            </p>
          </div>
        </div>

        {/* Liquid Glass Switches */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
          <div className="flex items-start justify-between gap-4 p-4 apple-inset-card">
            <div>
              <div className="font-semibold text-[var(--label)] flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-[var(--orange)] shrink-0" />
                Skip Overtime Wrong Traps ({overtimeWrongCount} Qs)
              </div>
              <p className="text-[12px] text-[var(--label-2)] mt-1 leading-relaxed">
                Enforce the 2.5-minute bailout rule on stuck questions to eliminate negative penalties and reclaim time.
              </p>
            </div>
            <div className="shrink-0 pt-0.5">
              <Switch
                checked={avoidOvertimeWrong}
                onChange={setAvoidOvertimeWrong}
                label=""
                ariaLabel="Skip Overtime Wrong Traps"
                color="#007aff"
                theme={appearance}
                size="md"
              />
            </div>
          </div>

          <div className="flex items-start justify-between gap-4 p-4 apple-inset-card">
            <div>
              <div className="font-semibold text-[var(--label)] flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-[var(--teal)] shrink-0" />
                Restrict Recovery to Calculation / Silly Errors ({calcSillyCount} tagged)
              </div>
              <p className="text-[12px] text-[var(--label-2)] mt-1 leading-relaxed">
                Realistic short-term ceiling: fixes only non-conceptual errors you tagged in Performance Analysis.
              </p>
            </div>
            <div className="shrink-0 pt-0.5">
              <Switch
                checked={fixCalculationErrorsOnly}
                onChange={setFixCalculationErrorsOnly}
                label=""
                ariaLabel="Restrict Recovery to Calculation or Silly Errors"
                color="#30d158"
                theme={appearance}
                size="md"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
