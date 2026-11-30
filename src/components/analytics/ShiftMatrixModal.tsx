/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, BarChart3, Award, ShieldCheck, Layers } from 'lucide-react';
import {
  JEE_2026_APR_SHIFT_TABLE,
  JEE_2026_CANDIDATE_POOL,
  JEE_2026_CATEGORY_CUTOFFS,
  JEE_2026_JAN_PERCENTILE_TABLE,
  JEE_2026_JAN_SHIFTS,
  JEE_2026_SUBJECT_CURVES,
} from '../../data/jeeAtlasData';
import { DerivedAttemptAnalytics } from '../../utils/analyticsEngine';

interface ShiftMatrixModalProps {
  isOpen: boolean;
  onClose: () => void;
  analytics: DerivedAttemptAnalytics;
}

export const ShiftMatrixModal: React.FC<ShiftMatrixModalProps> = ({
  isOpen,
  onClose,
  analytics,
}) => {
  const [tab, setTab] = useState<'jan' | 'apr' | 'subjects' | 'cutoffs'>('jan');

  if (!isOpen) return null;

  const userScaled300 = analytics.jeeProjection?.scaledScore300 ?? 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shift-matrix-title"
    >
      <div className="bg-[#11151E] border border-white/10 rounded-xl max-w-6xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4 bg-[#161B26]">
          <div>
            <h2 id="shift-matrix-title" className="text-lg font-bold text-slate-100 tracking-tight">
              JEE Main 2026 Shift Normalization &amp; AIR Atlas
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              15.38 Lakh unique appeared candidates · 10 Jan Shifts + 9 Apr Shifts · Your scaled score:{' '}
              <span className="text-[#89B4FA] font-semibold">{userScaled300.toFixed(1)} / 300</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition cursor-pointer"
            aria-label="Close benchmark matrix"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-navigation */}
        <div className="px-6 pt-3 pb-0 border-b border-white/[0.08] flex items-center gap-6 text-xs font-semibold overflow-x-auto bg-[#11151E]">
          {[
            { id: 'jan', label: 'Jan 2026 (10 Shifts) & AIR', icon: BarChart3 },
            { id: 'apr', label: 'Apr 2026 (9 Shifts)', icon: Layers },
            { id: 'subjects', label: 'Subject-Wise 99%ile Curves', icon: Award },
            { id: 'cutoffs', label: 'Category Cutoffs & Pool', icon: ShieldCheck },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`pb-3 flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[#89B4FA] text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto p-6">
          {tab === 'jan' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>
                  Jan 2026 99%ile Mean: <strong className="text-slate-200 tabular-nums">{JEE_2026_CANDIDATE_POOL.jan99Mean}</strong>{' '}
                  (Range {JEE_2026_CANDIDATE_POOL.jan99Range[0]}–{JEE_2026_CANDIDATE_POOL.jan99Range[1]}) · Highlighted row indicates your closest band.
                </span>
              </div>
              <div className="overflow-x-auto border border-white/[0.08] rounded-lg">
                <table className="w-full text-left border-collapse text-xs tabular-nums">
                  <thead>
                    <tr className="bg-[#161B26] text-slate-400 border-b border-white/[0.08]">
                      <th className="py-2.5 px-3 font-semibold sticky left-0 bg-[#161B26]">%ile</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Mean</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Range</th>
                      {JEE_2026_JAN_SHIFTS.map((s) => (
                        <th key={s} className="py-2.5 px-2 font-medium text-right text-slate-500">
                          {s}
                        </th>
                      ))}
                      <th className="py-2.5 px-3 font-semibold">2026 CRL AIR</th>
                      <th className="py-2.5 px-3 font-semibold">Admission Tier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {JEE_2026_JAN_PERCENTILE_TABLE.map((row, idx) => {
                      const prev = JEE_2026_JAN_PERCENTILE_TABLE[idx - 1];
                      const isUserBand =
                        analytics.examType === 'jee-main' &&
                        userScaled300 >= row.janMeanMarks &&
                        (!prev || userScaled300 < prev.janMeanMarks);
                      return (
                        <tr
                          key={row.percentile}
                          className={
                            isUserBand
                              ? 'bg-[#5EEAD4]/10 text-white'
                              : 'hover:bg-white/[0.02] text-slate-300'
                          }
                        >
                          <td
                            className={`py-2 px-3 font-bold sticky left-0 whitespace-nowrap ${
                              isUserBand ? 'bg-[#14282D]' : 'bg-[#11151E]'
                            }`}
                          >
                            {row.percentile.toFixed(row.percentile >= 99 ? 2 : 1)}%
                            {isUserBand && (
                              <span className="ml-2 text-[10px] font-semibold text-[#5EEAD4]">YOU</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-right font-semibold text-[#89B4FA]">
                            {row.janMeanMarks}
                          </td>
                          <td className="py-2 px-3 text-right text-slate-400 whitespace-nowrap">
                            {row.janMinMarks}–{row.janMaxMarks}
                          </td>
                          {JEE_2026_JAN_SHIFTS.map((s) => (
                            <td key={s} className="py-2 px-2 text-right text-slate-400">
                              {row.shifts[s]}
                            </td>
                          ))}
                          <td className="py-2 px-3 font-medium text-slate-200 whitespace-nowrap">
                            {row.airRangeLabel}
                          </td>
                          <td className="py-2 px-3 text-slate-400 min-w-[230px]">
                            {row.admissionBenchmark}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'apr' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">
                Session 2 (April 2026) saw a +21.3 mark jump in 99%ile mean ({JEE_2026_CANDIDATE_POOL.apr99Mean} marks, range{' '}
                {JEE_2026_CANDIDATE_POOL.apr99Range[0]}–{JEE_2026_CANDIDATE_POOL.apr99Range[1]}). Combined 2026 mean: {JEE_2026_CANDIDATE_POOL.combined99Mean}.
              </p>
              <div className="overflow-x-auto border border-white/[0.08] rounded-lg">
                <table className="w-full text-left border-collapse text-xs tabular-nums">
                  <thead>
                    <tr className="bg-[#161B26] text-slate-400 border-b border-white/[0.08]">
                      <th className="py-2.5 px-3 font-semibold">Shift</th>
                      <th className="py-2.5 px-3 font-semibold text-right">99%ile</th>
                      <th className="py-2.5 px-3 font-semibold text-right">97%ile</th>
                      <th className="py-2.5 px-3 font-semibold text-right">95%ile</th>
                      <th className="py-2.5 px-3 font-semibold text-right">90%ile</th>
                      <th className="py-2.5 px-3 font-semibold text-right text-emerald-400">Phy 99%</th>
                      <th className="py-2.5 px-3 font-semibold text-right text-orange-400">Chem 99%</th>
                      <th className="py-2.5 px-3 font-semibold text-right text-blue-400">Math 99%</th>
                      <th className="py-2.5 px-3 font-semibold">Shift Character</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05] text-slate-300">
                    {JEE_2026_APR_SHIFT_TABLE.map((row) => (
                      <tr key={row.shift} className="hover:bg-white/[0.02]">
                        <td className="py-2.5 px-3 font-semibold text-white whitespace-nowrap">
                          {row.label}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-[#89B4FA]">{row.overall99}</td>
                        <td className="py-2.5 px-3 text-right">{row.overall97}</td>
                        <td className="py-2.5 px-3 text-right">{row.overall95}</td>
                        <td className="py-2.5 px-3 text-right text-slate-400">{row.overall90}</td>
                        <td className="py-2.5 px-3 text-right text-emerald-400 font-medium">{row.phys99}</td>
                        <td className="py-2.5 px-3 text-right text-orange-400 font-medium">{row.chem99}</td>
                        <td className="py-2.5 px-3 text-right text-blue-400 font-medium">{row.math99}</td>
                        <td className="py-2.5 px-3 text-slate-400">{row.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'subjects' && (
            <div className="space-y-5">
              <div className="bg-[#161B26] border border-white/[0.08] rounded-lg p-4 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-3">
                <span>
                  <strong className="text-white">Asymmetric 99+%ile Blueprint (200/300):</strong> Physics{' '}
                  <span className="text-emerald-400 font-semibold">80</span> + Chemistry{' '}
                  <span className="text-orange-400 font-semibold">70</span> + Mathematics{' '}
                  <span className="text-blue-400 font-semibold">50</span> clears 99%ile in every Jan &amp; Apr 2026 shift.
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(
                  [
                    { key: 'physics', label: 'Physics', color: 'text-emerald-400' },
                    { key: 'chemistry', label: 'Chemistry', color: 'text-orange-400' },
                    { key: 'mathematics', label: 'Mathematics', color: 'text-blue-400' },
                  ] as const
                ).map((sub) => (
                  <div key={sub.key} className="bg-[#161B26] border border-white/[0.08] rounded-lg overflow-hidden">
                    <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
                      <span className={`font-bold text-sm ${sub.color}`}>{sub.label}</span>
                      <span className="text-[11px] text-slate-400">Jan 2026 (/100)</span>
                    </div>
                    <table className="w-full text-xs tabular-nums">
                      <thead>
                        <tr className="text-slate-500 border-b border-white/[0.06]">
                          <th className="py-2 px-4 text-left font-medium">%ile</th>
                          <th className="py-2 px-4 text-right font-medium">Mean</th>
                          <th className="py-2 px-4 text-right font-medium">Shift Range</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.04] text-slate-300">
                        {JEE_2026_SUBJECT_CURVES[sub.key].map((pt) => (
                          <tr key={pt.percentile}>
                            <td className="py-2 px-4 font-semibold text-white">{pt.percentile.toFixed(1)}%</td>
                            <td className={`py-2 px-4 text-right font-bold ${sub.color}`}>{pt.meanMarks}</td>
                            <td className="py-2 px-4 text-right text-slate-400">
                              {pt.minMarks}–{pt.maxMarks}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'cutoffs' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="bg-[#161B26] border border-white/[0.08] rounded-lg p-4">
                  <div className="text-slate-400 font-medium">2026 Unique Registered</div>
                  <div className="text-2xl font-bold text-white mt-1 tabular-nums">16.00 Lakh</div>
                </div>
                <div className="bg-[#161B26] border border-white/[0.08] rounded-lg p-4">
                  <div className="text-slate-400 font-medium">2026 Unique Appeared</div>
                  <div className="text-2xl font-bold text-[#89B4FA] mt-1 tabular-nums">15.38 Lakh</div>
                </div>
                <div className="bg-[#161B26] border border-white/[0.08] rounded-lg p-4">
                  <div className="text-slate-400 font-medium">General Adv. Qualifying Cutoff</div>
                  <div className="text-2xl font-bold text-[#5EEAD4] mt-1 tabular-nums">93.4124%ile</div>
                </div>
              </div>
              <div className="overflow-x-auto border border-white/[0.08] rounded-lg">
                <table className="w-full text-left border-collapse text-xs tabular-nums">
                  <thead>
                    <tr className="bg-[#161B26] text-slate-400 border-b border-white/[0.08]">
                      <th className="py-2.5 px-4 font-semibold">Category</th>
                      <th className="py-2.5 px-4 font-semibold text-right">2026 Cutoff</th>
                      <th className="py-2.5 px-4 font-semibold text-right">2025 Cutoff</th>
                      <th className="py-2.5 px-4 font-semibold text-right">2027 Safe Target</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Qualifying Pool</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05] text-slate-300">
                    {JEE_2026_CATEGORY_CUTOFFS.map((row) => (
                      <tr key={row.category} className="hover:bg-white/[0.02]">
                        <td className="py-2.5 px-4 font-semibold text-white">{row.category}</td>
                        <td className="py-2.5 px-4 text-right font-bold text-[#5EEAD4]">
                          {row.cutoff2026.toFixed(4)}%
                        </td>
                        <td className="py-2.5 px-4 text-right text-slate-400">
                          {row.cutoff2025.toFixed(4)}%
                        </td>
                        <td className="py-2.5 px-4 text-right font-semibold text-[#89B4FA]">
                          {row.safeTarget.toFixed(1)}%+
                        </td>
                        <td className="py-2.5 px-4 text-right text-slate-400">{row.pool}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
