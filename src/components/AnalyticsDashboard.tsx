/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState, useEffect } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  LayoutGrid,
  TrendingUp,
  Sparkles,
  CornerUpRight,
  Clock,
  Gauge,
  GitCommitHorizontal,
  BookOpen,
  Trash2,
  Play,
  Download,
} from 'lucide-react';
import { Attempt, ErrorTag, Test } from '../types';
import { deriveAttemptAnalytics } from '../utils/analyticsEngine';
import { downloadAnalysisReport } from '../utils/reportExporter';
import { saveAttempt } from '../db';

import { OverviewView } from './analytics/OverviewView';
import { PerformanceView } from './analytics/PerformanceView';
import { ScorePotentialView } from './analytics/ScorePotentialView';
import { AttemptAnalysisView } from './analytics/AttemptAnalysisView';
import { TimeAnalysisView } from './analytics/TimeAnalysisView';
import { DifficultyView } from './analytics/DifficultyView';
import { SubjectMovementView } from './analytics/SubjectMovementView';
import { ShiftMatrixModal } from './analytics/ShiftMatrixModal';

interface AnalyticsDashboardProps {
  attempts: Attempt[];
  tests: Test[];
  initialSelectedAttemptId?: string | null;
  onReviewAttempt: (attempt: Attempt) => void;
  onDeleteAttempt: (attemptId: string) => void;
  onLaunchPractice: () => void;
  onAttemptUpdated: (updated: Attempt) => void;
  onReportDownloaded?: (filename: string) => void;
}

type SectionKey =
  | 'overview'
  | 'performance'
  | 'potential'
  | 'attempts'
  | 'time'
  | 'difficulty'
  | 'movement';

const NAV_ITEMS: {
  id: SectionKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'performance', label: 'Performance Analysis', icon: TrendingUp },
  { id: 'potential', label: 'Score Potential', icon: Sparkles },
  { id: 'attempts', label: 'Attempt Analysis', icon: CornerUpRight },
  { id: 'time', label: 'Time Analysis', icon: Clock },
  { id: 'difficulty', label: 'Difficulty Analysis', icon: Gauge },
  { id: 'movement', label: 'Subject Movement', icon: GitCommitHorizontal },
];

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  attempts,
  tests,
  initialSelectedAttemptId = null,
  onReviewAttempt,
  onDeleteAttempt,
  onLaunchPractice,
  onAttemptUpdated,
  onReportDownloaded,
}) => {
  const submittedAttempts = useMemo(
    () => attempts.filter((a) => a.isSubmitted),
    [attempts]
  );

  const [selectedAttemptId, setSelectedAttemptId] = useState<string>(
    initialSelectedAttemptId || submittedAttempts[0]?.id || ''
  );
  const [activeSection, setActiveSection] = useState<SectionKey>('overview');
  const [viewMode, setViewMode] = useState<'personal' | 'comparative'>('personal');
  const [shiftMatrixOpen, setShiftMatrixOpen] = useState(false);

  // Sync whenever a freshly submitted attempt arrives
  useEffect(() => {
    if (initialSelectedAttemptId && submittedAttempts.some((a) => a.id === initialSelectedAttemptId)) {
      setSelectedAttemptId(initialSelectedAttemptId);
    }
  }, [initialSelectedAttemptId, submittedAttempts]);

  // Keep selected attempt valid if attempts list updates (e.g., deletion)
  useEffect(() => {
    if (submittedAttempts.length === 0) {
      setSelectedAttemptId('');
      return;
    }
    const stillExists = submittedAttempts.some((a) => a.id === selectedAttemptId);
    if (!stillExists) {
      setSelectedAttemptId(submittedAttempts[0].id);
    }
  }, [submittedAttempts, selectedAttemptId]);

  const activeAttempt = useMemo(
    () => submittedAttempts.find((a) => a.id === selectedAttemptId) || submittedAttempts[0] || null,
    [submittedAttempts, selectedAttemptId]
  );

  const activeTest = useMemo(() => {
    if (!activeAttempt) return null;
    return tests.find((t) => t.id === activeAttempt.testId) || null;
  }, [activeAttempt, tests]);

  const analytics = useMemo(() => {
    if (!activeAttempt || !activeTest) return null;
    return deriveAttemptAnalytics(activeAttempt, activeTest);
  }, [activeAttempt, activeTest]);

  const handleUpdateErrorTag = async (questionId: string, tag: ErrorTag | null) => {
    if (!activeAttempt) return;
    const existing = activeAttempt.responses[questionId];
    if (!existing) return;

    const updatedAttempt: Attempt = {
      ...activeAttempt,
      responses: {
        ...activeAttempt.responses,
        [questionId]: {
          ...existing,
          errorTag: tag,
        },
      },
    };
    await saveAttempt(updatedAttempt);
    onAttemptUpdated(updatedAttempt);
  };

  if (submittedAttempts.length === 0 || !activeAttempt || !activeTest || !analytics) {
    return (
      <div className="bg-[#161B26] border border-white/[0.08] rounded-xl p-12 text-center max-w-2xl mx-auto my-8">
        <div className="w-12 h-12 rounded-xl bg-[#1B212E] border border-white/10 flex items-center justify-center mx-auto text-[#89B4FA]">
          <LayoutGrid className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-white mt-4">No Completed Test Attempts Yet</h2>
        <p className="text-sm text-slate-400 mt-2 max-w-md mx-auto">
          Launch a mock test from the Test Arena to capture active-time telemetry, shift-normalized percentiles, and full post-test diagnostics.
        </p>
        <button
          type="button"
          onClick={onLaunchPractice}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#89B4FA] hover:bg-[#74A6F8] text-[#0E1117] font-bold text-sm transition cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" /> Launch Practice Test
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 items-start">
      {/* Left Analysis Rail (Quizrr Benchmark Architecture) */}
      <aside className="w-full lg:w-[276px] shrink-0 bg-[#11151E] border border-white/[0.08] rounded-2xl p-4 space-y-5 lg:sticky lg:top-20 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
        {/* Back + Title + Attempt Selector */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onLaunchPractice}
              className="w-8 h-8 rounded-full bg-[#1B2231] hover:bg-white/10 border border-white/[0.08] flex items-center justify-center text-slate-300 hover:text-white transition cursor-pointer"
              title="Back to Test Arena"
              aria-label="Back to Test Arena"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="download-report-btn"
                onClick={() => {
                  const filename = downloadAnalysisReport(analytics, activeAttempt);
                  if (onReportDownloaded) onReportDownloaded(filename);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#1B2231] hover:bg-white/10 border border-white/[0.08] text-xs font-semibold text-[#5EEAD4] flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                title="Download self-contained HTML report (Print / Save as PDF ready)"
              >
                <Download className="w-3.5 h-3.5" /> Report
              </button>
              <button
                type="button"
                onClick={() => onReviewAttempt(activeAttempt)}
                className="px-2.5 py-1.5 rounded-lg bg-[#1B2231] hover:bg-white/10 border border-white/[0.08] text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                title="Inspect full solutions & answer key"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#89B4FA]" /> Solutions
              </button>
              <button
                type="button"
                onClick={() => onDeleteAttempt(activeAttempt.id)}
                className="p-1.5 rounded-lg bg-[#1B2231] hover:bg-rose-500/15 border border-white/[0.08] text-slate-400 hover:text-rose-400 transition cursor-pointer"
                title="Delete this attempt"
                aria-label="Delete this attempt"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div>
            <h1 className="text-xl font-extrabold text-white tracking-tight">Test Analysis</h1>
            <p className="text-xs text-slate-400 mt-0.5 truncate" title={analytics.testName}>
              {analytics.testName}
            </p>
          </div>

          {submittedAttempts.length > 1 && (
            <div>
              <label htmlFor="attempt-selector" className="sr-only">
                Select attempt
              </label>
              <select
                id="attempt-selector"
                value={activeAttempt.id}
                onChange={(e) => setSelectedAttemptId(e.target.value)}
                className="w-full bg-[#161C29] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-[#89B4FA] cursor-pointer"
              >
                {submittedAttempts.map((att) => (
                  <option key={att.id} value={att.id}>
                    {att.testName.slice(0, 28)} · {new Date(att.startTime).toLocaleDateString()}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Personal | Comparative Segmented Toggle (Exact Quizrr Periwinkle Active Pill) */}
          <div
            role="tablist"
            aria-label="Analysis comparison mode"
            className="grid grid-cols-2 p-1 rounded-full bg-[#181F2C] border border-white/[0.07] text-xs font-semibold"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'personal'}
              data-testid="toggle-personal"
              onClick={() => setViewMode('personal')}
              className={`py-1.5 px-3 rounded-full flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                viewMode === 'personal'
                  ? 'bg-[#A5B4FC] text-[#0E1117] font-bold shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Personal
              {viewMode === 'personal' && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'comparative'}
              data-testid="toggle-comparative"
              onClick={() => setViewMode('comparative')}
              className={`py-1.5 px-3 rounded-full flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                viewMode === 'comparative'
                  ? 'bg-[#A5B4FC] text-[#0E1117] font-bold shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Comparative
              {viewMode === 'comparative' && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
            </button>
          </div>
        </div>

        {/* 7 Analysis Section Navigation Buttons */}
        <nav aria-label="Test analysis sections" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`nav-section-${item.id}`}
                onClick={() => setActiveSection(item.id)}
                className={`w-full px-3.5 py-2.5 rounded-xl text-[13px] flex items-center justify-between transition cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-white text-[#0F172A] font-bold shadow-md'
                    : 'text-slate-300 hover:bg-white/[0.05] hover:text-white font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#0F172A]' : 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                <ChevronRight
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#0F172A]' : 'text-slate-500'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Bottom Exam Series Metadata */}
        <div className="pt-4 border-t border-white/[0.08]">
          <div className="rounded-xl bg-[#161C29] border border-white/[0.07] p-3.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
              Active Exam Series
            </div>
            <div className="text-sm font-extrabold text-white truncate mt-1">
              {analytics.examLabel}
            </div>
            <div className="text-[11px] text-slate-400 truncate mt-0.5 tabular-nums">
              {analytics.candidateName} · {analytics.durationMinutes} min
            </div>
          </div>
        </div>
      </aside>

      {/* Right Main Analysis Workspace */}
      <section className="flex-1 min-w-0 w-full">
        {activeSection === 'overview' && (
          <OverviewView
            analytics={analytics}
            mode={viewMode}
            onOpenShiftMatrix={() => setShiftMatrixOpen(true)}
            onNavigateTab={(tab) => setActiveSection(tab as SectionKey)}
          />
        )}
        {activeSection === 'performance' && (
          <PerformanceView
            analytics={analytics}
            mode={viewMode}
            onUpdateErrorTag={handleUpdateErrorTag}
          />
        )}
        {activeSection === 'potential' && (
          <ScorePotentialView analytics={analytics} mode={viewMode} />
        )}
        {activeSection === 'attempts' && (
          <AttemptAnalysisView analytics={analytics} mode={viewMode} />
        )}
        {activeSection === 'time' && (
          <TimeAnalysisView analytics={analytics} mode={viewMode} />
        )}
        {activeSection === 'difficulty' && (
          <DifficultyView analytics={analytics} mode={viewMode} />
        )}
        {activeSection === 'movement' && (
          <SubjectMovementView analytics={analytics} mode={viewMode} />
        )}
      </section>

      {/* 2026 Shift Normalization & AIR Matrix Modal */}
      <ShiftMatrixModal
        isOpen={shiftMatrixOpen}
        onClose={() => setShiftMatrixOpen(false)}
        analytics={analytics}
      />
    </div>
  );
};
