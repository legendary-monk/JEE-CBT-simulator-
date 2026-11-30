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

function getSubjectStyle(subject: string): { bar: string; text: string; border: string } {
  const s = subject.toLowerCase();
  if (s.includes('math')) {
    return { bar: 'bg-[#60A5FA]', text: 'text-[#60A5FA]', border: 'border-[#60A5FA]/30' };
  }
  if (s.includes('phys')) {
    return { bar: 'bg-[#34D399]', text: 'text-[#34D399]', border: 'border-[#34D399]/30' };
  }
  if (s.includes('chem')) {
    return { bar: 'bg-[#FB923C]', text: 'text-[#FB923C]', border: 'border-[#FB923C]/30' };
  }
  return { bar: 'bg-indigo-400', text: 'text-indigo-300', border: 'border-indigo-400/30' };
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs tabular-nums">
        <div className="bg-[#1B212E] border border-white/[0.08] rounded-xl p-5">
          <div className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
            <GitCommitHorizontal className="w-3.5 h-3.5 text-[#89B4FA]" />
            Opening Subject
          </div>
          <div className="text-2xl font-extrabold text-white mt-2">
            {blocks[0]?.subject || '—'}
          </div>
          <div className="text-slate-400 mt-1">
            {blocks[0]
              ? `${formatDuration(blocks[0].durationSeconds)} initial stint (${blocks[0].questionsAttempted} Qs attempted)`
              : 'No movement recorded'}
          </div>
        </div>

        <div className="bg-[#1B212E] border border-white/[0.08] rounded-xl p-5">
          <div className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
            <ArrowRightLeft className="w-3.5 h-3.5 text-[#5EEAD4]" />
            Subject Switches
          </div>
          <div className="text-2xl font-extrabold text-white mt-2">
            {analytics.subjectSwitchCount}
          </div>
          <div className="text-slate-400 mt-1">
            {analytics.subjectSwitchCount <= 4
              ? 'Structured round-based flow (low context-switch overhead)'
              : 'High switching frequency — group easy sweeps before switching'}
          </div>
        </div>

        <div className="bg-[#1B212E] border border-white/[0.08] rounded-xl p-5">
          <div className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            Total Stints Recorded
          </div>
          <div className="text-2xl font-extrabold text-white mt-2">{blocks.length}</div>
          <div className="text-slate-400 mt-1">
            Derived directly from chronological CBT telemetry events
          </div>
        </div>
      </div>

      {/* Horizontal Gantt-Style Subject Movement Timeline */}
      <div className="bg-[#1B212E] border border-white/[0.08] rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white">Chronological Subject Movement Timeline</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Visualizes exact exam order and revisit loops from minute 0 to minute {maxEndMin.toFixed(1)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            {uniqueSubjects.map((sub) => {
              const st = getSubjectStyle(sub);
              return (
                <span key={sub} className="flex items-center gap-1.5 text-slate-300">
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
                <div className={`col-span-3 sm:col-span-2 text-xs font-bold truncate ${st.text}`}>
                  {sub}
                </div>
                <div className="col-span-9 sm:col-span-10 h-9 bg-[#0E1117] border border-white/[0.06] rounded-lg relative overflow-hidden">
                  {subBlocks.map((b) => {
                    const leftPct = Math.min(98, (b.startMinute / maxEndMin) * 100);
                    const rawWidth = ((Math.max(b.endMinute - b.startMinute, 0.4)) / maxEndMin) * 100;
                    const widthPct = Math.max(3, Math.min(100 - leftPct, rawWidth));
                    return (
                      <div
                        key={b.order}
                        title={`Stint #${b.order}: ${b.subject} (${b.startMinute}m – ${b.endMinute}m · ${formatDuration(b.durationSeconds)} · ${b.correct}C/${b.incorrect}W)`}
                        className={`absolute top-1.5 bottom-1.5 rounded-md ${st.bar} flex items-center justify-center px-1.5 text-[10px] font-bold text-[#0E1117] overflow-hidden whitespace-nowrap`}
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
        <div className="grid grid-cols-12 gap-3 text-[11px] font-mono text-slate-500 tabular-nums">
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
      <div className="bg-[#1B212E] border border-white/[0.08] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08]">
          <h3 className="text-sm font-bold text-white">Stint-by-Stint Execution Log</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs tabular-nums">
            <thead>
              <tr className="bg-[#161B26] text-slate-400 border-b border-white/[0.08]">
                <th className="py-2.5 px-5 font-semibold">Stint</th>
                <th className="py-2.5 px-4 font-semibold">Subject</th>
                <th className="py-2.5 px-4 font-semibold">Window</th>
                <th className="py-2.5 px-4 font-semibold text-right">Duration</th>
                <th className="py-2.5 px-4 font-semibold text-right">Visited / Att.</th>
                <th className="py-2.5 px-4 font-semibold text-right">C / W</th>
                <th className="py-2.5 px-5 font-semibold text-right">Net Marks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {blocks.map((b) => {
                const st = getSubjectStyle(b.subject);
                return (
                  <tr key={b.order} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-5 font-mono text-slate-400">#{b.order}</td>
                    <td className={`py-3 px-4 font-bold ${st.text}`}>{b.subject}</td>
                    <td className="py-3 px-4 text-slate-300">
                      {b.startMinute.toFixed(1)}m – {b.endMinute.toFixed(1)}m
                    </td>
                    <td className="py-3 px-4 text-right text-slate-200 font-medium">
                      {formatDuration(b.durationSeconds)}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-300">
                      {b.questionsVisited} / {b.questionsAttempted}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="text-emerald-400 font-semibold">{b.correct}</span>
                      <span className="text-slate-600 mx-1">/</span>
                      <span className="text-rose-400 font-semibold">{b.incorrect}</span>
                    </td>
                    <td className="py-3 px-5 text-right font-bold text-white">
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
