/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  RotateCcw,
  Repeat2,
  TrendingUp,
  TrendingDown,
  Minus,
  Eye,
  Play,
  Layers,
} from 'lucide-react';
import {
  CrossAttemptTrajectory,
  TrajectoryPoint,
} from '../../utils/trajectoryEngine';
import { useSystemAppearance } from '../../hooks/useSystemAppearance';
import { GlassButton, GlassTabs } from '@/components/liquid-glass';

interface TrajectoryViewProps {
  trajectory: CrossAttemptTrajectory;
  activeAttemptId: string;
  activeTestId: string;
  activeTestName: string;
  onSelectAttempt: (attemptId: string) => void;
  onReattemptTest: (testId: string) => void;
}

function fmtDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.round(seconds / 60);
  return `${mins} min`;
}

function fmtSigned(val: number, suffix = ''): string {
  if (val > 0) return `+${val}${suffix}`;
  return `${val}${suffix}`;
}

export const TrajectoryView: React.FC<TrajectoryViewProps> = ({
  trajectory,
  activeAttemptId,
  activeTestId,
  activeTestName,
  onSelectAttempt,
  onReattemptTest,
}) => {
  const appearance = useSystemAppearance();
  const isDark = appearance === 'dark';
  const [scope, setScope] = useState<'all' | 'current-paper'>('all');

  const chartPalette = useMemo(
    () => ({
      grid: isDark ? 'rgba(235, 235, 245, 0.12)' : 'rgba(60, 60, 67, 0.14)',
      axis: isDark ? 'rgba(235, 235, 245, 0.72)' : 'rgba(60, 60, 67, 0.78)',
      tooltipBg: isDark ? 'rgba(24, 30, 44, 0.92)' : 'rgba(255, 255, 255, 0.94)',
      tooltipBorder: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(60, 60, 67, 0.18)',
      scoreLine: isDark ? '#409cff' : '#0071ec',
      accuracyLine: isDark ? '#30d158' : '#187932',
    }),
    [isDark]
  );

  const scopedPoints = useMemo<TrajectoryPoint[]>(() => {
    if (scope === 'current-paper') {
      return trajectory.points.filter((p) => p.testId === activeTestId);
    }
    return trajectory.points;
  }, [trajectory.points, scope, activeTestId]);

  const chartData = useMemo(() => {
    return scopedPoints.map((p, idx) => ({
      ...p,
      axisLabel:
        scope === 'current-paper'
          ? `Try #${p.attemptNumber}`
          : p.totalAttemptsForTest > 1
            ? `#${idx + 1} (Try ${p.attemptNumber})`
            : `#${idx + 1}`,
    }));
  }, [scopedPoints, scope]);

  const scopeFirst = scopedPoints[0] || null;
  const scopeLatest = scopedPoints[scopedPoints.length - 1] || null;
  const hasTrend = scopedPoints.length >= 2 && scopeFirst && scopeLatest;

  const scorePctDelta = hasTrend
    ? Math.round((scopeLatest.scorePct - scopeFirst.scorePct) * 10) / 10
    : null;
  const accuracyDelta = hasTrend
    ? Math.round((scopeLatest.accuracy - scopeFirst.accuracy) * 10) / 10
    : null;
  const leakageDelta = hasTrend
    ? scopeLatest.unattemptedTimePct - scopeFirst.unattemptedTimePct
    : null;

  const newestFirstPoints = useMemo(
    () => [...scopedPoints].reverse(),
    [scopedPoints]
  );

  return (
    <div className="space-y-5" data-testid="trajectory-view">
      {/* Header & Scope Controls */}
      <div className="apple-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-[16px] font-bold text-[var(--label)] tracking-[-0.015em] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
            Cross-Attempt Trajectory
          </h2>
          <p className="text-[13px] text-[var(--label-2)] mt-0.5">
            Track score growth, accuracy stability, and repeated attempts of the same paper over time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <GlassTabs
            aria-label="Trajectory scope"
            size="sm"
            value={scope}
            onValueChange={(next) => setScope(next)}
            highlightClassName="bg-[var(--bg-elevated)] shadow-xs"
            options={[
              { value: 'all', label: `All Tests (${trajectory.totalAttempts})` },
              {
                value: 'current-paper',
                label: `This Paper (${trajectory.paperStatsByTestId[activeTestId]?.attemptCount || 1})`,
              },
            ]}
          />
          <GlassButton
            type="button"
            size="sm"
            material="tinted"
            data-testid="trajectory-reattempt-current-btn"
            icon={<RotateCcw />}
            iconPosition="start"
            onClick={() => onReattemptTest(activeTestId)}
            className="bg-[var(--accent-fill)] text-white"
          >
            Reattempt Paper
          </GlassButton>
        </div>
      </div>

      {/* 4 Precision KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 tabular-nums">
        <div className="apple-card p-4 flex flex-col justify-between min-h-[104px]">
          <span className="text-[12px] font-semibold text-[var(--label-2)]">Logged Attempts</span>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span
              data-testid="trajectory-total-attempts"
              className="text-[28px] font-bold text-[var(--label)] tracking-[-0.03em] leading-none"
            >
              {scopedPoints.length}
            </span>
            <span className="text-[12px] text-[var(--label-2)] truncate">
              {scope === 'all'
                ? `${trajectory.reattemptedPaperCount} paper${trajectory.reattemptedPaperCount === 1 ? '' : 's'} repeated`
                : 'on selected paper'}
            </span>
          </div>
        </div>

        <div className="apple-card p-4 flex flex-col justify-between min-h-[104px]">
          <span className="text-[12px] font-semibold text-[var(--label-2)]">Score % Trajectory</span>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-[28px] font-bold text-[var(--accent-text)] tracking-[-0.03em] leading-none">
              {scopeLatest ? `${scopeLatest.scorePct.toFixed(1)}%` : '0%'}
            </span>
            {scorePctDelta !== null ? (
              <span
                className={`inline-flex items-center gap-0.5 text-[12px] font-semibold ${
                  scorePctDelta > 0
                    ? 'text-[var(--green)]'
                    : scorePctDelta < 0
                      ? 'text-[var(--red)]'
                      : 'text-[var(--label-2)]'
                }`}
              >
                {scorePctDelta > 0 ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : scorePctDelta < 0 ? (
                  <TrendingDown className="w-3.5 h-3.5" />
                ) : (
                  <Minus className="w-3.5 h-3.5" />
                )}
                {fmtSigned(scorePctDelta, '%')} vs #1
              </span>
            ) : (
              <span className="text-[12px] text-[var(--label-2)]">Baseline</span>
            )}
          </div>
        </div>

        <div className="apple-card p-4 flex flex-col justify-between min-h-[104px]">
          <span className="text-[12px] font-semibold text-[var(--label-2)]">Accuracy Trajectory</span>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-[28px] font-bold text-[var(--green)] tracking-[-0.03em] leading-none">
              {scopeLatest ? `${scopeLatest.accuracy.toFixed(1)}%` : '0%'}
            </span>
            {accuracyDelta !== null ? (
              <span
                className={`text-[12px] font-semibold ${
                  accuracyDelta > 0
                    ? 'text-[var(--green)]'
                    : accuracyDelta < 0
                      ? 'text-[var(--red)]'
                      : 'text-[var(--label-2)]'
                }`}
              >
                {fmtSigned(accuracyDelta, '%')} vs #1
              </span>
            ) : (
              <span className="text-[12px] text-[var(--label-2)]">
                {scope === 'current-paper' ? 'Baseline' : `Avg ${trajectory.averageAccuracy}%`}
              </span>
            )}
          </div>
        </div>

        <div className="apple-card p-4 flex flex-col justify-between min-h-[104px]">
          <span className="text-[12px] font-semibold text-[var(--label-2)]">Skipped Time Leakage</span>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-[28px] font-bold text-[var(--label)] tracking-[-0.03em] leading-none">
              {scopeLatest ? `${scopeLatest.unattemptedTimePct}%` : '0%'}
            </span>
            {leakageDelta !== null ? (
              <span
                className={`text-[12px] font-semibold ${
                  leakageDelta <= 0 ? 'text-[var(--green)]' : 'text-[var(--orange)]'
                }`}
              >
                {fmtSigned(leakageDelta, '%')} vs #1
              </span>
            ) : (
              <span className="text-[12px] text-[var(--label-2)]">Target &le;25%</span>
            )}
          </div>
        </div>
      </div>

      {/* Dual-Line Trajectory Chart */}
      <div className="apple-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--label)]">
              Score % &amp; Accuracy Progression
            </h3>
            <p className="text-[12.5px] text-[var(--label-2)] mt-0.5">
              {scope === 'current-paper'
                ? `Chronological progression on ${activeTestName}`
                : 'Chronological progression across all submitted CBT attempts'}
            </p>
          </div>
          {scopedPoints.length < 2 && (
            <span className="text-[12px] font-medium text-[var(--accent-text)]">
              Complete a second attempt to plot trend slope
            </span>
          )}
        </div>

        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 16, left: -8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartPalette.grid} vertical={false} />
              <XAxis
                dataKey="axisLabel"
                stroke={chartPalette.axis}
                tick={{ fill: chartPalette.axis, fontSize: 12 }}
                tickLine={false}
              />
              <YAxis
                domain={[(dataMin: number) => Math.min(0, Math.floor(dataMin / 10) * 10), 100]}
                unit="%"
                stroke={chartPalette.axis}
                tick={{ fill: chartPalette.axis, fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const pt = payload[0].payload as TrajectoryPoint;
                  return (
                    <div
                      style={{
                        background: chartPalette.tooltipBg,
                        borderColor: chartPalette.tooltipBorder,
                      }}
                      className="rounded-xl border p-3 shadow-xl text-[12px] space-y-1.5 backdrop-blur-md max-w-[260px]"
                    >
                      <div className="font-semibold text-[var(--label)] leading-snug">
                        {pt.testName}
                      </div>
                      <div className="text-[11.5px] font-mono text-[var(--accent-text)] font-semibold">
                        {pt.totalAttemptsForTest > 1
                          ? `Attempt ${pt.attemptNumber} of ${pt.totalAttemptsForTest} on this paper`
                          : 'Single attempt'}
                        {' · '}
                        {pt.dateLabel}
                      </div>
                      <div className="pt-1 border-t border-[var(--separator)] grid grid-cols-2 gap-x-4 gap-y-1 tabular-nums text-[var(--label-2)]">
                        <span>Score</span>
                        <strong className="text-right text-[var(--label)]">
                          {pt.totalScore}/{pt.maxScore} ({pt.scorePct}%)
                        </strong>
                        <span>Accuracy</span>
                        <strong className="text-right text-[var(--green)]">{pt.accuracy}%</strong>
                        <span>Active Time</span>
                        <strong className="text-right text-[var(--label)]">
                          {fmtDuration(pt.activeTimeSeconds)}
                        </strong>
                      </div>
                    </div>
                  );
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line
                type="monotone"
                dataKey="scorePct"
                name="Score %"
                stroke={chartPalette.scoreLine}
                strokeWidth={2.5}
                dot={{ r: 5, strokeWidth: 2, fill: chartPalette.scoreLine }}
                activeDot={{ r: 7 }}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="accuracy"
                name="Accuracy %"
                stroke={chartPalette.accuracyLine}
                strokeWidth={2.5}
                dot={{ r: 5, strokeWidth: 2, fill: chartPalette.accuracyLine }}
                activeDot={{ r: 7 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Same-Paper Reattempt Comparisons */}
      <div className="apple-card p-5 space-y-4" data-testid="same-paper-comparisons">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--label)] flex items-center gap-2">
              <Repeat2 className="w-4 h-4 text-[var(--teal)]" />
              Same-Paper Reattempts ({trajectory.samePaperGroups.length})
            </h3>
            <p className="text-[12.5px] text-[var(--label-2)] mt-0.5">
              Compare repeated runs of the exact same paper side by side to measure mastery gains.
            </p>
          </div>
        </div>

        {trajectory.samePaperGroups.length === 0 ? (
          <div className="apple-inset-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[13.5px] font-semibold text-[var(--label)]">
                No paper has been reattempted yet
              </div>
              <p className="text-[12.5px] text-[var(--label-2)] max-w-lg leading-relaxed">
                Reattempt <strong className="text-[var(--label)]">{activeTestName}</strong> to
                compare Attempt #1 vs Attempt #2 side by side. Previous attempts are always preserved.
              </p>
            </div>
            <GlassButton
              type="button"
              size="sm"
              material="tinted"
              icon={<Play className="fill-current" />}
              iconPosition="start"
              onClick={() => onReattemptTest(activeTestId)}
              className="bg-[var(--glass-btn-surface)] text-[var(--accent-text)] shrink-0"
            >
              Reattempt Now
            </GlassButton>
          </div>
        ) : (
          <div className="space-y-4">
            {trajectory.samePaperGroups.map((group) => (
              <div
                key={group.testId}
                data-testid={`same-paper-group-${group.testId}`}
                className="apple-inset-card p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-bold text-[var(--label)] truncate">
                        {group.testName}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-[var(--accent-tint)] text-[var(--accent-text)] border border-[var(--accent-border)]">
                        Attempted {group.attemptCount}&times;
                      </span>
                    </div>
                    <div className="text-[12px] text-[var(--label-2)] flex flex-wrap items-center gap-2 tabular-nums">
                      <span>{group.examLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Best: <strong className="text-[var(--label)]">{group.bestScore}/{group.maxScore}</strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          group.latestVsFirstScoreDelta > 0
                            ? 'text-[var(--green)]'
                            : group.latestVsFirstScoreDelta < 0
                              ? 'text-[var(--red)]'
                              : 'text-[var(--label-2)]'
                        }`}
                      >
                        Latest vs #1: {fmtSigned(group.latestVsFirstScoreDelta, ' marks')} (
                        {fmtSigned(group.latestVsFirstAccuracyDelta, '% acc')})
                      </span>
                    </div>
                  </div>

                  <GlassButton
                    type="button"
                    size="sm"
                    material="tinted"
                    icon={<RotateCcw />}
                    iconPosition="start"
                    onClick={() => onReattemptTest(group.testId)}
                    className="bg-[var(--glass-btn-surface)] text-[var(--label)] shrink-0"
                  >
                    Reattempt
                  </GlassButton>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 tabular-nums">
                  {group.attempts.map((pt) => {
                    const isViewing = pt.attemptId === activeAttemptId;
                    return (
                      <div
                        key={pt.attemptId}
                        className={`p-3 rounded-xl border flex flex-col justify-between gap-2.5 ${
                          isViewing
                            ? 'border-[var(--accent-border)] bg-[var(--accent-tint)]/40'
                            : 'border-[var(--separator)] bg-[var(--bg-cell)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-mono font-bold text-[var(--accent-text)]">
                            Attempt #{pt.attemptNumber} of {pt.totalAttemptsForTest}
                          </span>
                          <span className="text-[11.5px] text-[var(--label-2)]">{pt.dateLabel}</span>
                        </div>

                        <div className="flex items-baseline justify-between gap-2">
                          <div>
                            <span className="text-[20px] font-bold text-[var(--label)]">
                              {pt.totalScore}
                            </span>
                            <span className="text-[12px] text-[var(--label-2)]">/{pt.maxScore}</span>
                          </div>
                          {pt.samePaperScoreDelta !== null && (
                            <span
                              className={`text-[11.5px] font-mono font-semibold ${
                                pt.samePaperScoreDelta > 0
                                  ? 'text-[var(--green)]'
                                  : pt.samePaperScoreDelta < 0
                                    ? 'text-[var(--red)]'
                                    : 'text-[var(--label-2)]'
                              }`}
                            >
                              {fmtSigned(pt.samePaperScoreDelta, ' vs #' + (pt.attemptNumber - 1))}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--separator)] text-[11.5px] text-[var(--label-2)]">
                          <span>
                            Acc <strong className="text-[var(--label)]">{pt.accuracy}%</strong> ·{' '}
                            {fmtDuration(pt.activeTimeSeconds)}
                          </span>
                          {isViewing ? (
                            <span className="font-semibold text-[var(--accent-text)]">Viewing</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onSelectAttempt(pt.attemptId)}
                              className="inline-flex items-center gap-1 font-semibold text-[var(--accent-text)] hover:underline cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              Inspect
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Full Chronological Attempt History Table */}
      <div className="apple-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--separator)] flex items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--label)]">
              Attempt History Log ({newestFirstPoints.length})
            </h3>
            <p className="text-[12.5px] text-[var(--label-2)] mt-0.5">
              Every attempt is preserved with explicit attempt numbering so repeated papers stay unambiguous.
            </p>
          </div>
        </div>

        <div data-glass-skip="" className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px] tabular-nums">
            <thead>
              <tr className="bg-[var(--bg-inset)] text-[var(--label-2)] border-b border-[var(--separator)]">
                <th className="py-2.5 px-4 font-semibold">Paper &amp; Attempt</th>
                <th className="py-2.5 px-3 font-semibold">Date</th>
                <th className="py-2.5 px-3 font-semibold text-right">Score</th>
                <th className="py-2.5 px-3 font-semibold text-right">Accuracy</th>
                <th className="py-2.5 px-3 font-semibold text-right">Delta (Same Paper)</th>
                <th className="py-2.5 px-3 font-semibold text-right">Active Time</th>
                <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--separator)]/60">
              {newestFirstPoints.map((pt) => {
                const isViewing = pt.attemptId === activeAttemptId;
                return (
                  <tr
                    key={pt.attemptId}
                    className={`transition-colors ${
                      isViewing ? 'bg-[var(--accent-tint)]/35' : 'hover:bg-[var(--fill-3)]'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[var(--label)]">{pt.testName}</span>
                        {pt.totalAttemptsForTest > 1 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-[var(--accent-tint)] text-[var(--accent-text)] border border-[var(--accent-border)] whitespace-nowrap">
                            Attempt #{pt.attemptNumber} of {pt.totalAttemptsForTest}
                          </span>
                        )}
                      </div>
                      <div className="text-[11.5px] text-[var(--label-2)] mt-0.5">
                        {pt.examLabel} · {pt.correct}C / {pt.incorrect}W / {pt.totalQuestions - pt.attempted} Sk
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[var(--label-2)] whitespace-nowrap">{pt.dateLabel}</td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <span className="font-semibold text-[var(--label)]">{pt.totalScore}</span>
                      <span className="text-[var(--label-2)]">/{pt.maxScore}</span>
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-[var(--label)] whitespace-nowrap">
                      {pt.accuracy.toFixed(1)}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono whitespace-nowrap">
                      {pt.samePaperScoreDelta !== null ? (
                        <span
                          className={`font-semibold ${
                            pt.samePaperScoreDelta > 0
                              ? 'text-[var(--green)]'
                              : pt.samePaperScoreDelta < 0
                                ? 'text-[var(--red)]'
                                : 'text-[var(--label-2)]'
                          }`}
                        >
                          {fmtSigned(pt.samePaperScoreDelta, ' marks')}
                        </span>
                      ) : (
                        <span className="text-[var(--label-3)]">First try</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right text-[var(--label-2)] whitespace-nowrap">
                      {fmtDuration(pt.activeTimeSeconds)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {isViewing ? (
                          <span className="px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[var(--accent-tint)] text-[var(--accent-text)]">
                            Viewing
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSelectAttempt(pt.attemptId)}
                            className="opt-glass-btn h-7 px-2.5 rounded-full bg-[var(--glass-btn-surface)] text-[var(--label)] hover:text-[var(--accent-text)] text-[11.5px] font-semibold cursor-pointer"
                          >
                            Inspect
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onReattemptTest(pt.testId)}
                          className="opt-glass-btn h-7 px-2.5 rounded-full bg-[var(--glass-btn-surface)] text-[var(--accent-text)] text-[11.5px] font-semibold cursor-pointer inline-flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reattempt</span>
                        </button>
                      </div>
                    </td>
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
