/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Sparkles, ArrowRight, RotateCcw, ShieldAlert, Zap } from 'lucide-react';
import { DerivedAttemptAnalytics, simulateScorePotential } from '../../utils/analyticsEngine';

interface ScorePotentialViewProps {
  analytics: DerivedAttemptAnalytics;
  mode: 'personal' | 'comparative';
}

export const ScorePotentialView: React.FC<ScorePotentialViewProps> = ({ analytics }) => {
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

  return (
    <div className="space-y-5">
      {/* Top Hero: Current vs Simulated Projected Score */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-[#1B212E] border border-white/[0.08] rounded-xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#5EEAD4]" />
                Score Potential Simulator
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Quantify the exact marks &amp; rank jump from eliminating avoidable mistakes and easy-question misses
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFixErrorsPct(50);
                setSweepSkippedEasyPct(75);
                setAvoidOvertimeWrong(true);
                setFixCalculationErrorsOnly(false);
              }}
              className="text-xs text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-6 tabular-nums">
            <div>
              <div className="text-xs text-slate-400">Current Score</div>
              <div className="text-4xl font-extrabold text-slate-200 mt-1">
                {sim.currentScore}
                <span className="text-lg font-medium text-slate-500">/{analytics.maxScore}</span>
              </div>
            </div>

            <ArrowRight className="w-6 h-6 text-[#5EEAD4]" />

            <div>
              <div className="text-xs text-[#5EEAD4] font-semibold">Projected Score</div>
              <div
                data-testid="potential-projected-score"
                className="text-5xl font-extrabold text-[#5EEAD4] mt-1 leading-none"
              >
                {sim.projectedScore}
                <span className="text-lg font-medium text-[#5EEAD4]/60">/{analytics.maxScore}</span>
              </div>
            </div>

            <div className="ml-auto bg-[#161B26] border border-[#5EEAD4]/20 rounded-lg px-4 py-2.5 text-right">
              <div className="text-[11px] text-slate-400 uppercase tracking-wider">Total Gain</div>
              <div className="text-2xl font-extrabold text-[#5EEAD4]">+{sim.marksGain} marks</div>
            </div>
          </div>

          {/* 3-Part Breakdown */}
          <div className="mt-6 pt-4 border-t border-white/[0.06] grid grid-cols-3 gap-4 text-xs tabular-nums">
            <div>
              <div className="text-slate-400">From Error Recovery</div>
              <div className="text-lg font-bold text-[#89B4FA] mt-0.5">+{sim.fromErrorReduction}</div>
            </div>
            <div>
              <div className="text-slate-400">Overtime Penalty Saved</div>
              <div className="text-lg font-bold text-amber-300 mt-0.5">+{sim.fromPenaltyAvoidance}</div>
            </div>
            <div>
              <div className="text-slate-400">Unattempted Easy Sweep</div>
              <div className="text-lg font-bold text-emerald-400 mt-0.5">+{sim.fromEasySweep}</div>
            </div>
          </div>
        </div>

        {/* Right: Projected Rank / Percentile Delta Card */}
        <div
          className="lg:col-span-5 rounded-xl p-6 border border-[#5EEAD4]/20 flex flex-col justify-between"
          style={{
            background: 'linear-gradient(135deg, #0D1E26 0%, #0E3138 60%, #155252 100%)',
          }}
        >
          {isJee && analytics.jeeProjection && sim.projectedJee ? (
            <>
              <div>
                <div className="text-xs font-semibold text-[#5EEAD4] uppercase tracking-wider">
                  Projected 2026 JEE Main Shift Impact
                </div>
                <div className="mt-4 flex items-baseline gap-3 tabular-nums">
                  <span className="text-4xl font-extrabold text-white">
                    {sim.projectedJee.meanPercentile.toFixed(2)}%
                  </span>
                  <span className="text-sm font-semibold text-[#5EEAD4]">
                    (+{(sim.projectedJee.meanPercentile - analytics.jeeProjection.meanPercentile).toFixed(2)} %ile)
                  </span>
                </div>
                <div className="text-xs text-slate-200/80 mt-1 tabular-nums">
                  Shift Band: {sim.projectedJee.bandDisplay} · Scaled {sim.projectedJee.scaledScore300}/300
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 space-y-2 text-xs tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Current Est. AIR</span>
                  <span className="font-semibold text-slate-200">
                    {analytics.jeeProjection.estimatedAir.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Projected Est. AIR</span>
                  <span className="font-bold text-[#5EEAD4]">
                    {sim.projectedJee.estimatedAir.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Ranks Climbed</span>
                  <span className="font-bold text-emerald-300">
                    +{Math.max(0, analytics.jeeProjection.estimatedAir - sim.projectedJee.estimatedAir).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="pt-2 text-[11px] text-slate-200/90">
                  Target Tier: <strong>{sim.projectedJee.admissionBenchmark}</strong>
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="text-xs font-semibold text-[#5EEAD4] uppercase tracking-wider">
                  {analytics.examLabel} Projected Standing
                </div>
                <div className="mt-4 text-4xl font-extrabold text-[#5EEAD4] tabular-nums">
                  {sim.projectedNonJee?.headlineValue}
                </div>
                <div className="text-xs text-slate-200/80 mt-1">
                  {sim.projectedNonJee?.headlineLabel}
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-white/10 text-xs text-slate-200/90 space-y-1.5">
                <div>Band: <strong>{sim.projectedNonJee?.secondaryRankValue}</strong></div>
                <div className="text-slate-300">{sim.projectedNonJee?.tierDescription}</div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Interactive Sliders & Toggles */}
      <div className="bg-[#1B212E] border border-white/[0.08] rounded-xl p-6 space-y-6">
        <h4 className="text-sm font-bold text-white">Adjust Execution Levers</h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Slider 1 */}
          <div className="space-y-2.5 bg-[#161B26] border border-white/[0.06] rounded-lg p-4">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-fix-errors" className="font-semibold text-slate-200">
                Convert Incorrect Answers to Correct
              </label>
              <span className="font-mono font-bold text-[#89B4FA] tabular-nums">{fixErrorsPct}%</span>
            </div>
            <input
              id="slider-fix-errors"
              data-testid="slider-fix-errors"
              type="range"
              min={0}
              max={100}
              step={5}
              value={fixErrorsPct}
              onChange={(e) => setFixErrorsPct(Number(e.target.value))}
              className="w-full accent-[#89B4FA] cursor-pointer"
            />
            <p className="text-[11px] text-slate-400">
              {(() => {
                const sample = analytics.questions[0];
                const pos = sample?.maxMarks ?? 4;
                const neg =
                  analytics.questions.find((q) => q.status === 'incorrect')?.penaltyMarks ??
                  (analytics.examType === 'kcet' ? 0 : 1);
                const swing = pos + neg;
                return `Each prevented error yields a +${swing} mark swing (+${pos}/${neg > 0 ? `−${neg}` : '0'} · ${analytics.incorrect} total wrong answers).`;
              })()}
            </p>
          </div>

          {/* Slider 2 */}
          <div className="space-y-2.5 bg-[#161B26] border border-white/[0.06] rounded-lg p-4">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-easy-sweep" className="font-semibold text-slate-200">
                Capture Unattempted Easy Questions (Round 1)
              </label>
              <span className="font-mono font-bold text-emerald-400 tabular-nums">{sweepSkippedEasyPct}%</span>
            </div>
            <input
              id="slider-easy-sweep"
              data-testid="slider-easy-sweep"
              type="range"
              min={0}
              max={100}
              step={5}
              value={sweepSkippedEasyPct}
              onChange={(e) => setSweepSkippedEasyPct(Number(e.target.value))}
              className="w-full accent-emerald-400 cursor-pointer"
            />
            <p className="text-[11px] text-slate-400">
              {skippedEasyCount} unattempted Easy question{skippedEasyCount === 1 ? '' : 's'} left on the table in this test.
            </p>
          </div>
        </div>

        {/* Toggle Switches */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <label className="flex items-start gap-3 p-4 rounded-lg bg-[#161B26] border border-white/[0.06] cursor-pointer hover:border-white/15 transition">
            <input
              type="checkbox"
              checked={avoidOvertimeWrong}
              onChange={(e) => setAvoidOvertimeWrong(e.target.checked)}
              className="mt-0.5 accent-[#89B4FA]"
            />
            <div>
              <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                Skip Overtime Wrong Traps ({overtimeWrongCount} Qs)
              </div>
              <p className="text-slate-400 mt-0.5">
                Enforce the 2.5-minute bailout rule on stuck questions to eliminate negative penalties and reclaim time.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 p-4 rounded-lg bg-[#161B26] border border-white/[0.06] cursor-pointer hover:border-white/15 transition">
            <input
              type="checkbox"
              checked={fixCalculationErrorsOnly}
              onChange={(e) => setFixCalculationErrorsOnly(e.target.checked)}
              className="mt-0.5 accent-[#89B4FA]"
            />
            <div>
              <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-[#5EEAD4]" />
                Restrict Recovery to Calculation / Silly / Misread Errors ({calcSillyCount} tagged)
              </div>
              <p className="text-slate-400 mt-0.5">
                Realistic short-term ceiling: fixes only non-conceptual errors you tagged in Performance Analysis.
              </p>
            </div>
          </label>
        </div>
      </div>
    </div>
  );
};
