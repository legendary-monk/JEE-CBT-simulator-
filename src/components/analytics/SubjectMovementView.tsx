/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { GitCommitHorizontal, ArrowRightLeft, Clock } from 'lucide-react';
import { DerivedAttemptAnalytics } from '../../utils/analyticsEngine';

interface SubjectMovementViewProps {
  analytics: DerivedAttemptAnalytics;
  mode: 'personal' | 'comparative';
}

function getSubjectStyle(subject: string): { bar: string; text: string } {
  const s = subject.toLowerCase();
  if (s.includes('math')) {
    return { bar: 'bg-[var(--accent-fill)]', text: 'text-[var(--accent-text)]' };
  }
  if (s.includes('phys')) {
    return { bar: 'bg-[var(--green-fill)]', text: 'text-[var(--green)]' };
  }
  if (s.includes('chem')) {
    return { bar: 'bg-[var(--orange-fill)]', text: 'text-[var(--orange)]' };
  }
  return { bar: 'bg-[var(--indigo)]', text: 'text-[var(--indigo)]' };
}

function formatDuration(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

export const SubjectMovementView: React.FC<SubjectMovementViewProps> = ({ analytics }) => {
  const blocks = analytics.subjectMovement;
  const maxEndMin = Math.max(
    1,
    ...blocks.map((b) => b.endMinute),
    Number((analytics.totalActiveTimeSeconds / 60).toFixed(1))
  );

  const uniqueSubjects: string[] = Array.from(new Set(blocks.map((b) => b.subject)));

  return (
    <div className="space-y-5">
      {/* Top Pacing Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[13px] tabular-nums">
        <div className="apple-card p-5">
          <div className="text-[var(--label-2)] font-semibold flex items-center gap-1.5">
            <GitCommitHorizontal className="w-4 h-4 text-[var(--accent-text)]" />
            Opening Subject
          </div>
          <div className="text-[24px] font-bold text-[var(--label)] mt-2 leading-tight">
            {blocks[0]?.subject || '—'}
          </div>
          <div className="text-[var(--label-2)] mt-1">
            {blocks[0]
              ? `${formatDuration(blocks[0].durationSeconds)} initial stint (${blocks[0].questionsAttempted} Qs attempted)`
              : 'No movement recorded'}
          </div>
        </div>

        <div className="apple-card p-5">
          <div className="text-[var(--label-2)] font-semibold flex items-center gap-1.5">
            <ArrowRightLeft className="w-4 h-4 text-[var(--teal)]" />
            Subject Switches
          </div>
          <div className="text-[24px] font-bold text-[var(--label)] mt-2 leading-tight">
            {analytics.subjectSwitchCount}
          </div>
          <div className="text-[var(--label-2)] mt-1">
            {analytics.subjectSwitchCount <= 4
              ? 'Structured round-based flow (low context-switch overhead)'
              : 'High switching frequency — group easy sweeps before switching'}
          </div>
        </div>

        <div className="apple-card p-5">
          <div className="text-[var(--label-2)] font-semibold flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[var(--orange)]" />
            Total Stints Recorded
          </div>
          <div className="text-[24px] font-bold text-[var(--label)] mt-2 leading-tight">
            {blocks.length}
          </div>
          <div className="text-[var(--label-2)] mt-1">
            Derived directly from chronological CBT telemetry events
          </div>
        </div>
      </div>

      {/* Horizontal Gantt-Style Subject Movement Timeline */}
      <div className="apple-card p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--label)]">
              Chronological Subject Movement Timeline
            </h3>
            <p className="text-[13px] text-[var(--label-2)] mt-0.5">
              Visualizes exact exam order and revisit loops from minute 0 to minute {maxEndMin.toFixed(1)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[12px]">
            {uniqueSubjects.map((sub) => {
              const st = getSubjectStyle(sub);
              return (
                <span key={sub} className="flex items-center gap-1.5 text-[var(--label)] font-medium">
                  <span className={`w-2.5 h-2.5 rounded-xs ${st.bar}`} />
                  {sub}
                </span>
              );
            })}
          </div>
        </div>

        {/* Swimlanes per Subject */}
        <div className="space-y-3.5">
          {uniqueSubjects.map((sub) => {
            const st = getSubjectStyle(sub);
            const subBlocks = blocks.filter((b) => b.subject === sub);
            return (
              <div key={sub} className="grid grid-cols-12 items-center gap-3">
                <div className={`col-span-3 sm:col-span-2 text-[13px] font-semibold truncate ${st.text}`}>
                  {sub}
                </div>
                <div className="col-span-9 sm:col-span-10 h-9 bg-[var(--bg-inset)] border border-[var(--separator)] rounded-lg relative overflow-hidden">
                  {subBlocks.map((b) => {
                    const leftPct = Math.min(98, (b.startMinute / maxEndMin) * 100);
                    const rawWidth = (Math.max(b.endMinute - b.startMinute, 0.4) / maxEndMin) * 100;
                    const widthPct = Math.max(3, Math.min(100 - leftPct, rawWidth));
                    return (
                      <div
                        key={b.order}
                        title={`Stint #${b.order}: ${b.subject} (${b.startMinute}m – ${b.endMinute}m · ${formatDuration(b.durationSeconds)} · ${b.correct}C/${b.incorrect}W)`}
                        className={`absolute top-1.5 bottom-1.5 rounded-md ${st.bar} flex items-center justify-center px-1.5 text-[11px] font-semibold text-white overflow-hidden whitespace-nowrap`}
                        style={{
                          left: `${leftPct}%`,
                          width: `${widthPct}%`,
                        }}
                      >
                        {widthPct >= 14
                          ? `#${b.order} · ${formatDuration(b.durationSeconds)}`
                          : widthPct >= 6
                            ? `#${b.order}`
                            : ''}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Time Axis Labels */}
        <div className="grid grid-cols-12 gap-3 text-[12px] font-mono text-[var(--label-2)] tabular-nums">
          <div className="col-span-3 sm:col-span-2" />
          <div className="col-span-9 sm:col-span-10 flex justify-between">
            <span>0m</span>
            <span>{(maxEndMin * 0.25).toFixed(0)}m</span>
            <span>{(maxEndMin * 0.5).toFixed(0)}m</span>
            <span>{(maxEndMin * 0.75).toFixed(0)}m</span>
            <span>{maxEndMin.toFixed(1)}m</span>
          </div>
        </div>
      </div>

      {/* Detailed Stint-by-Stint Log Table */}
      <div className="apple-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--separator)]">
          <h3 className="text-[15px] font-semibold text-[var(--label)]">Stint-by-Stint Execution Log</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px] tabular-nums">
            <thead>
              <tr className="bg-[var(--bg-inset)] text-[var(--label-2)] border-b border-[var(--separator)]">
                <th className="py-2.5 px-5 font-semibold">Stint</th>
                <th className="py-2.5 px-4 font-semibold">Subject</th>
                <th className="py-2.5 px-4 font-semibold">Window</th>
                <th className="py-2.5 px-4 font-semibold text-right">Duration</th>
                <th className="py-2.5 px-4 font-semibold text-right">Visited / Att.</th>
                <th className="py-2.5 px-4 font-semibold text-right">C / W</th>
                <th className="py-2.5 px-5 font-semibold text-right">Net Marks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--separator)]/60">
              {blocks.map((b) => {
                const st = getSubjectStyle(b.subject);
                return (
                  <tr key={b.order} className="hover:bg-[var(--fill-3)] transition-colors">
                    <td className="py-3 px-5 font-mono text-[var(--label-2)]">#{b.order}</td>
                    <td className={`py-3 px-4 font-semibold ${st.text}`}>{b.subject}</td>
                    <td className="py-3 px-4 text-[var(--label)]">
                      {b.startMinute.toFixed(1)}m – {b.endMinute.toFixed(1)}m
                    </td>
                    <td className="py-3 px-4 text-right text-[var(--label)] font-medium">
                      {formatDuration(b.durationSeconds)}
                    </td>
                    <td className="py-3 px-4 text-right text-[var(--label-2)]">
                      {b.questionsVisited} / {b.questionsAttempted}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="text-[var(--green)] font-semibold">{b.correct}</span>
                      <span className="text-[var(--label-3)] mx-1">/</span>
                      <span className="text-[var(--red)] font-semibold">{b.incorrect}</span>
                    </td>
                    <td className="py-3 px-5 text-right font-semibold text-[var(--label)]">
                      {b.netMarks > 0 ? `+${b.netMarks}` : b.netMarks}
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
