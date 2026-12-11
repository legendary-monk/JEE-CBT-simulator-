/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { BarChart3, Award, ShieldCheck, Layers } from 'lucide-react';
import {
  JEE_2026_APR_SHIFT_TABLE,
  JEE_2026_CANDIDATE_POOL,
  JEE_2026_CATEGORY_CUTOFFS,
  JEE_2026_JAN_PERCENTILE_TABLE,
  JEE_2026_JAN_SHIFTS,
  JEE_2026_SUBJECT_CURVES,
} from '../../data/jeeAtlasData';
import { DerivedAttemptAnalytics } from '../../utils/analyticsEngine';

// Liquid Glass UI (functional sheet dialog + tabs)
import { GlassTabs } from '@/components/liquid-glass';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog';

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
  const userScaled300 = analytics.jeeProjection?.scaledScore300 ?? 0;

  return (
    <GlassDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <GlassDialogContent className="w-[min(70rem,calc(100%-2rem))] max-h-[88dvh] gap-4">
        <div className="space-y-1">
          <GlassDialogTitle>JEE Main 2026 Shift Normalization &amp; AIR Atlas</GlassDialogTitle>
          <GlassDialogDescription className="tabular-nums">
            15.38 Lakh unique appeared candidates · 10 Jan Shifts + 9 Apr Shifts · Your scaled score:{' '}
            <span className="text-[var(--accent-text)] font-semibold">{userScaled300.toFixed(1)} / 300</span>
          </GlassDialogDescription>
        </div>

        {/* Liquid Glass Sub-navigation Tabs */}
        <div className="overflow-x-auto pb-1">
          <GlassTabs
            aria-label="Shift matrix sections"
            size="sm"
            value={tab}
            onValueChange={(next) => setTab(next)}
            highlightClassName="bg-[var(--bg-cell)] dark:bg-[var(--bg-elevated)] shadow-xs"
            options={[
              { value: 'jan', label: 'Jan 2026 (10 Shifts)', icon: <BarChart3 /> },
              { value: 'apr', label: 'Apr 2026 (9 Shifts)', icon: <Layers /> },
              { value: 'subjects', label: 'Subject 99%ile Curves', icon: <Award /> },
              { value: 'cutoffs', label: 'Category Cutoffs', icon: <ShieldCheck /> },
            ]}
          />
        </div>

        {/* Scrollable Inner Content Box */}
        <div className="min-h-0 flex-1 overflow-y-auto pr-1 space-y-4">
          {tab === 'jan' && (
            <div className="space-y-3">
              <p className="text-[13px] text-[var(--label-2)]">
                Jan 2026 99%ile Mean:{' '}
                <strong className="text-[var(--label)] tabular-nums">{JEE_2026_CANDIDATE_POOL.jan99Mean}</strong>{' '}
                (Range {JEE_2026_CANDIDATE_POOL.jan99Range[0]}–{JEE_2026_CANDIDATE_POOL.jan99Range[1]}) · Highlighted row indicates your closest band.
              </p>
              <div className="overflow-x-auto border border-[var(--separator)] rounded-xl bg-[var(--bg-cell)]">
                <table className="w-full text-left border-collapse text-[12px] tabular-nums">
                  <thead>
                    <tr className="bg-[var(--bg-inset)] text-[var(--label-2)] border-b border-[var(--separator)]">
                      <th className="py-2.5 px-3 font-semibold sticky left-0 bg-[var(--bg-inset)]">%ile</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Mean</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Range</th>
                      {JEE_2026_JAN_SHIFTS.map((s) => (
                        <th key={s} className="py-2.5 px-2 font-medium text-right">
                          {s}
                        </th>
                      ))}
                      <th className="py-2.5 px-3 font-semibold">2026 CRL AIR</th>
                      <th className="py-2.5 px-3 font-semibold">Admission Tier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--separator)]/60">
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
                              ? 'bg-[var(--teal-tint)] text-[var(--label)]'
                              : 'hover:bg-[var(--fill-3)] text-[var(--label)]'
                          }
                        >
                          <td
                            className={`py-2 px-3 font-semibold sticky left-0 whitespace-nowrap ${
                              isUserBand ? 'bg-[var(--bg-cell)]' : 'bg-[var(--bg-cell)]'
                            }`}
                          >
                            {row.percentile.toFixed(row.percentile >= 99 ? 2 : 1)}%
                            {isUserBand && (
                              <span className="ml-2 text-[11px] font-bold text-[var(--teal)]">YOU</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-right font-semibold text-[var(--accent-text)]">
                            {row.janMeanMarks}
                          </td>
                          <td className="py-2 px-3 text-right text-[var(--label-2)] whitespace-nowrap">
                            {row.janMinMarks}–{row.janMaxMarks}
                          </td>
                          {JEE_2026_JAN_SHIFTS.map((s) => (
                            <td key={s} className="py-2 px-2 text-right text-[var(--label-2)]">
                              {row.shifts[s]}
                            </td>
                          ))}
                          <td className="py-2 px-3 font-medium text-[var(--label)] whitespace-nowrap">
                            {row.airRangeLabel}
                          </td>
                          <td className="py-2 px-3 text-[var(--label-2)] min-w-[220px]">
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
            <div className="space-y-3">
              <p className="text-[13px] text-[var(--label-2)]">
                Session 2 (April 2026) saw a +21.3 mark jump in 99%ile mean ({JEE_2026_CANDIDATE_POOL.apr99Mean} marks, range{' '}
                {JEE_2026_CANDIDATE_POOL.apr99Range[0]}–{JEE_2026_CANDIDATE_POOL.apr99Range[1]}). Combined 2026 mean: {JEE_2026_CANDIDATE_POOL.combined99Mean}.
              </p>
              <div className="overflow-x-auto border border-[var(--separator)] rounded-xl bg-[var(--bg-cell)]">
                <table className="w-full text-left border-collapse text-[12px] tabular-nums">
                  <thead>
                    <tr className="bg-[var(--bg-inset)] text-[var(--label-2)] border-b border-[var(--separator)]">
                      <th className="py-2.5 px-3 font-semibold">Shift</th>
                      <th className="py-2.5 px-3 font-semibold text-right">99%ile</th>
                      <th className="py-2.5 px-3 font-semibold text-right">97%ile</th>
                      <th className="py-2.5 px-3 font-semibold text-right">95%ile</th>
                      <th className="py-2.5 px-3 font-semibold text-right">90%ile</th>
                      <th className="py-2.5 px-3 font-semibold text-right text-[var(--green)]">Phy 99%</th>
                      <th className="py-2.5 px-3 font-semibold text-right text-[var(--orange)]">Chem 99%</th>
                      <th className="py-2.5 px-3 font-semibold text-right text-[var(--accent-text)]">Math 99%</th>
                      <th className="py-2.5 px-3 font-semibold">Shift Character</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--separator)]/60 text-[var(--label)]">
                    {JEE_2026_APR_SHIFT_TABLE.map((row) => (
                      <tr key={row.shift} className="hover:bg-[var(--fill-3)]">
                        <td className="py-2.5 px-3 font-semibold whitespace-nowrap">{row.label}</td>
                        <td className="py-2.5 px-3 text-right font-bold text-[var(--accent-text)]">{row.overall99}</td>
                        <td className="py-2.5 px-3 text-right">{row.overall97}</td>
                        <td className="py-2.5 px-3 text-right">{row.overall95}</td>
                        <td className="py-2.5 px-3 text-right text-[var(--label-2)]">{row.overall90}</td>
                        <td className="py-2.5 px-3 text-right text-[var(--green)] font-semibold">{row.phys99}</td>
                        <td className="py-2.5 px-3 text-right text-[var(--orange)] font-semibold">{row.chem99}</td>
                        <td className="py-2.5 px-3 text-right text-[var(--accent-text)] font-semibold">{row.math99}</td>
                        <td className="py-2.5 px-3 text-[var(--label-2)]">{row.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'subjects' && (
            <div className="space-y-4">
              <div className="apple-inset-card p-4 text-[13px] text-[var(--label)]">
                <strong>Asymmetric 99+%ile Blueprint (200/300):</strong> Physics{' '}
                <span className="text-[var(--green)] font-semibold">80</span> + Chemistry{' '}
                <span className="text-[var(--orange)] font-semibold">70</span> + Mathematics{' '}
                <span className="text-[var(--accent-text)] font-semibold">50</span> clears 99%ile in every Jan &amp; Apr 2026 shift.
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(
                  [
                    { key: 'physics', label: 'Physics', color: 'text-[var(--green)]' },
                    { key: 'chemistry', label: 'Chemistry', color: 'text-[var(--orange)]' },
                    { key: 'mathematics', label: 'Mathematics', color: 'text-[var(--accent-text)]' },
                  ] as const
                ).map((sub) => (
                  <div key={sub.key} className="apple-card overflow-hidden">
                    <div className="px-4 py-3 border-b border-[var(--separator)] flex items-center justify-between">
                      <span className={`font-semibold text-[14px] ${sub.color}`}>{sub.label}</span>
                      <span className="text-[12px] text-[var(--label-2)]">Jan 2026 (/100)</span>
                    </div>
                    <table className="w-full text-[13px] tabular-nums">
                      <thead>
                        <tr className="text-[var(--label-2)] border-b border-[var(--separator)]">
                          <th className="py-2 px-4 text-left font-medium">%ile</th>
                          <th className="py-2 px-4 text-right font-medium">Mean</th>
                          <th className="py-2 px-4 text-right font-medium">Range</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--separator)]/60 text-[var(--label)]">
                        {JEE_2026_SUBJECT_CURVES[sub.key].map((pt) => (
                          <tr key={pt.percentile}>
                            <td className="py-2 px-4 font-semibold">{pt.percentile.toFixed(1)}%</td>
                            <td className={`py-2 px-4 text-right font-bold ${sub.color}`}>{pt.meanMarks}</td>
                            <td className="py-2 px-4 text-right text-[var(--label-2)]">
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
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[13px]">
                <div className="apple-inset-card p-4">
                  <div className="text-[var(--label-2)] font-medium">2026 Unique Registered</div>
                  <div className="text-[24px] font-bold text-[var(--label)] mt-1 tabular-nums">16.00 Lakh</div>
                </div>
                <div className="apple-inset-card p-4">
                  <div className="text-[var(--label-2)] font-medium">2026 Unique Appeared</div>
                  <div className="text-[24px] font-bold text-[var(--accent-text)] mt-1 tabular-nums">15.38 Lakh</div>
                </div>
                <div className="apple-inset-card p-4">
                  <div className="text-[var(--label-2)] font-medium">General Adv. Cutoff</div>
                  <div className="text-[24px] font-bold text-[var(--teal)] mt-1 tabular-nums">93.4124%ile</div>
                </div>
              </div>
              <div className="overflow-x-auto border border-[var(--separator)] rounded-xl bg-[var(--bg-cell)]">
                <table className="w-full text-left border-collapse text-[13px] tabular-nums">
                  <thead>
                    <tr className="bg-[var(--bg-inset)] text-[var(--label-2)] border-b border-[var(--separator)]">
                      <th className="py-2.5 px-4 font-semibold">Category</th>
                      <th className="py-2.5 px-4 font-semibold text-right">2026 Cutoff</th>
                      <th className="py-2.5 px-4 font-semibold text-right">2025 Cutoff</th>
                      <th className="py-2.5 px-4 font-semibold text-right">2027 Safe Target</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Qualifying Pool</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--separator)]/60 text-[var(--label)]">
                    {JEE_2026_CATEGORY_CUTOFFS.map((row) => (
                      <tr key={row.category} className="hover:bg-[var(--fill-3)]">
                        <td className="py-2.5 px-4 font-semibold">{row.category}</td>
                        <td className="py-2.5 px-4 text-right font-bold text-[var(--teal)]">
                          {row.cutoff2026.toFixed(4)}%
                        </td>
                        <td className="py-2.5 px-4 text-right text-[var(--label-2)]">
                          {row.cutoff2025.toFixed(4)}%
                        </td>
                        <td className="py-2.5 px-4 text-right font-semibold text-[var(--accent-text)]">
                          {row.safeTarget.toFixed(1)}%+
                        </td>
                        <td className="py-2.5 px-4 text-right text-[var(--label-2)]">{row.pool}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <GlassDialogFooter>
          <GlassDialogClose variant="solid">Close Atlas</GlassDialogClose>
        </GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  );
};
