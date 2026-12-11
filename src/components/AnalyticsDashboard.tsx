/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState, useEffect } from 'react';
import {
  ArrowLeft,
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
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { Attempt, ErrorTag, Test } from '../types';
import { deriveAttemptAnalytics } from '../utils/analyticsEngine';
import { downloadAnalysisReport } from '../utils/reportExporter';
import { saveAttempt } from '../db';

// Liquid Glass UI (functional layer controls)
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
  GlassTabs,
} from '@/components/liquid-glass';
import { GlassSelect } from '@/components/liquid-glass/glass-select';
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
} from '@/components/liquid-glass/glass-dropdown-menu';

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
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Overview', icon: LayoutGrid },
  { id: 'performance', label: 'Performance Analysis', shortLabel: 'Performance', icon: TrendingUp },
  { id: 'potential', label: 'Score Potential', shortLabel: 'Potential', icon: Sparkles },
  { id: 'attempts', label: 'Attempt Analysis', shortLabel: 'Attempts', icon: CornerUpRight },
  { id: 'time', label: 'Time Analysis', shortLabel: 'Time', icon: Clock },
  { id: 'difficulty', label: 'Difficulty Analysis', shortLabel: 'Difficulty', icon: Gauge },
  { id: 'movement', label: 'Subject Movement', shortLabel: 'Movement', icon: GitCommitHorizontal },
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
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    if (initialSelectedAttemptId && submittedAttempts.some((a) => a.id === initialSelectedAttemptId)) {
      setSelectedAttemptId(initialSelectedAttemptId);
    }
  }, [initialSelectedAttemptId, submittedAttempts]);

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

  // Concise single-line label so GlassSelect never wraps onto two lines
  const attemptSelectOptions = useMemo(
    () =>
      submittedAttempts.map((att) => {
        const shortName = att.testName.length > 16 ? `${att.testName.slice(0, 15)}…` : att.testName;
        const dateStr = new Date(att.startTime).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        });
        return {
          value: att.id,
          label: `${shortName} · ${dateStr}`,
        };
      }),
    [submittedAttempts]
  );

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

  const handleDownloadReport = () => {
    if (!analytics || !activeAttempt) return;
    const filename = downloadAnalysisReport(analytics, activeAttempt);
    if (onReportDownloaded) onReportDownloaded(filename);
  };

  if (submittedAttempts.length === 0 || !activeAttempt || !activeTest || !analytics) {
    return (
      <div className="apple-card p-12 text-center max-w-xl mx-auto my-8">
        <div className="w-12 h-12 rounded-2xl bg-[var(--accent-tint)] text-[var(--accent-text)] flex items-center justify-center mx-auto">
          <LayoutGrid className="w-6 h-6" />
        </div>
        <h2 className="text-[22px] font-bold text-[var(--label)] tracking-tight mt-4">
          No Completed Attempts Yet
        </h2>
        <p className="text-[15px] text-[var(--label-2)] mt-2 max-w-md mx-auto leading-relaxed">
          Launch a mock test from the Test Arena to capture active-time telemetry, shift-normalized percentiles, and post-test diagnostics.
        </p>
        <div className="mt-6 flex justify-center">
          <GlassButton
            size="md"
            material="tinted"
            className="bg-[var(--accent-fill)] text-white"
            icon={<Play className="fill-current" />}
            iconPosition="start"
            onClick={onLaunchPractice}
          >
            Launch Mock Test
          </GlassButton>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-start">
      {/* Compact Narrow Viewport (< 900px) Header + Horizontal Section Switcher */}
      <div className="lg:hidden w-full space-y-3">
        <div className="apple-card p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-[20px] font-bold text-[var(--label)] tracking-tight leading-tight">
                Test Analysis
              </h1>
              <p className="text-[13px] text-[var(--label-2)] truncate mt-0.5" title={analytics.testName}>
                {analytics.testName}
              </p>
            </div>
            <GlassButtonGroup size="sm" material="clear" aria-label="Attempt actions">
              <GlassButtonGroupItem
                aria-label="Export HTML report"
                onClick={handleDownloadReport}
              >
                <Download />
              </GlassButtonGroupItem>
              <GlassButtonGroupItem
                aria-label="View solutions and answer key"
                onClick={() => onReviewAttempt(activeAttempt)}
              >
                <BookOpen />
              </GlassButtonGroupItem>
              <GlassDropdownMenu over="edge">
                <GlassDropdownMenuTrigger asChild>
                  <GlassButtonGroupItem aria-label="More attempt actions">
                    <MoreHorizontal />
                  </GlassButtonGroupItem>
                </GlassDropdownMenuTrigger>
                <GlassDropdownMenuContent align="end">
                  <GlassDropdownMenuItem onSelect={handleDownloadReport}>
                    <Download />
                    Export HTML Report
                  </GlassDropdownMenuItem>
                  <GlassDropdownMenuItem onSelect={() => onReviewAttempt(activeAttempt)}>
                    <BookOpen />
                    View Solutions
                  </GlassDropdownMenuItem>
                  <GlassDropdownMenuSeparator />
                  <GlassDropdownMenuItem
                    destructive
                    onSelect={() => onDeleteAttempt(activeAttempt.id)}
                  >
                    <Trash2 />
                    Delete Attempt
                  </GlassDropdownMenuItem>
                </GlassDropdownMenuContent>
              </GlassDropdownMenu>
            </GlassButtonGroup>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-end">
            <GlassSelect
              label={
                <span className="text-[12px] font-medium text-[var(--label-2)]">
                  Attempt Record
                </span>
              }
              options={attemptSelectOptions}
              value={activeAttempt.id}
              onValueChange={(next) => {
                if (next) setSelectedAttemptId(next);
              }}
              placeholder="Select attempt"
              className="w-full"
            />
            <GlassTabs
              aria-label="Analysis comparison mode"
              size="md"
              value={viewMode}
              onValueChange={(next) => setViewMode(next)}
              highlightClassName="bg-[var(--bg-cell)] dark:bg-[var(--bg-elevated)] shadow-xs"
              className="w-full grid grid-cols-2"
              options={[
                { value: 'personal', label: <span>Personal</span> },
                { value: 'comparative', label: <span>Comparative</span> },
              ]}
            />
          </div>
        </div>

        {/* Horizontal scrollable section selector for narrow viewports (44px touch height) */}
        <nav
          aria-label="Test analysis sections"
          className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setActiveSection(item.id)}
                className={`min-h-[44px] px-3.5 rounded-full text-[13px] font-semibold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer whitespace-nowrap border ${
                  isActive
                    ? 'bg-[var(--accent-fill)] text-white border-transparent'
                    : 'bg-[var(--bg-cell)] text-[var(--label)] border-[var(--separator)] hover:bg-[var(--bg-cell-hover)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Wide Viewport (>= 900px / lg) Collapsible macOS-Style Apple Sidebar */}
      {sidebarOpen ? (
        <aside className="hidden lg:block w-[276px] shrink-0 apple-card p-4 space-y-4 sticky top-[78px]">
          <div className="space-y-3">
            {/* macOS Sidebar Title Row + Compact Collapse/More Controls */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h1 className="text-[20px] font-bold text-[var(--label)] tracking-[-0.02em] leading-tight">
                  Test Analysis
                </h1>
                <p className="text-[12px] text-[var(--label-2)] mt-0.5 truncate" title={analytics.testName}>
                  {analytics.testName}
                </p>
              </div>
              <GlassButtonGroup size="sm" material="clear" aria-label="Sidebar controls" className="shrink-0">
                <GlassButtonGroupItem
                  aria-label="Hide analysis sidebar"
                  title="Hide Sidebar"
                  data-testid="toggle-sidebar-btn"
                  onClick={() => setSidebarOpen(false)}
                >
                  <PanelLeftClose />
                </GlassButtonGroupItem>
                <GlassButtonGroupSeparator />
                <GlassDropdownMenu over="edge">
                  <GlassDropdownMenuTrigger asChild>
                    <GlassButtonGroupItem
                      data-testid="attempt-more-menu-btn"
                      aria-label="More attempt actions"
                    >
                      <MoreHorizontal />
                    </GlassButtonGroupItem>
                  </GlassDropdownMenuTrigger>
                  <GlassDropdownMenuContent align="end">
                    <GlassDropdownMenuItem onSelect={onLaunchPractice}>
                      <ArrowLeft />
                      Open Test Arena
                    </GlassDropdownMenuItem>
                    <GlassDropdownMenuItem onSelect={handleDownloadReport}>
                      <Download />
                      Export HTML Report
                    </GlassDropdownMenuItem>
                    <GlassDropdownMenuItem onSelect={() => onReviewAttempt(activeAttempt)}>
                      <BookOpen />
                      View Full Solutions
                    </GlassDropdownMenuItem>
                    <GlassDropdownMenuSeparator />
                    <GlassDropdownMenuItem
                      destructive
                      onSelect={() => onDeleteAttempt(activeAttempt.id)}
                    >
                      <Trash2 />
                      Delete Attempt
                    </GlassDropdownMenuItem>
                  </GlassDropdownMenuContent>
                </GlassDropdownMenu>
              </GlassButtonGroup>
            </div>

            {/* Balanced Primary Attempt Actions (Export & Solutions) */}
            <div className="grid grid-cols-2 gap-2">
              <GlassButton
                size="sm"
                material="clear"
                data-testid="download-report-btn"
                icon={<Download />}
                iconPosition="start"
                onClick={handleDownloadReport}
                title="Export self-contained HTML analysis report"
                className="w-full justify-center"
              >
                Export
              </GlassButton>
              <GlassButton
                size="sm"
                material="clear"
                icon={<BookOpen />}
                iconPosition="start"
                onClick={() => onReviewAttempt(activeAttempt)}
                title="View full solutions and official answer key"
                className="w-full justify-center"
              >
                Solutions
              </GlassButton>
            </div>

            {/* Single-line Liquid Glass Attempt Selector */}
            <GlassSelect
              label={
                <span className="text-[12px] font-medium text-[var(--label-2)]">
                  Attempt Record
                </span>
              }
              options={attemptSelectOptions}
              value={activeAttempt.id}
              onValueChange={(next) => {
                if (next) setSelectedAttemptId(next);
              }}
              placeholder="Select attempt"
              className="w-full"
            />

            {/* Personal | Comparative Mode Switcher */}
            <GlassTabs
              aria-label="Analysis comparison mode"
              size="md"
              value={viewMode}
              onValueChange={(next) => setViewMode(next)}
              highlightClassName="bg-[var(--bg-cell)] dark:bg-[var(--bg-elevated)] shadow-xs"
              className="w-full grid grid-cols-2"
              options={[
                {
                  value: 'personal',
                  label: (
                    <span data-testid="toggle-personal" className="inline-flex items-center justify-center w-full">
                      Personal
                    </span>
                  ),
                },
                {
                  value: 'comparative',
                  label: (
                    <span data-testid="toggle-comparative" className="inline-flex items-center justify-center w-full">
                      Comparative
                    </span>
                  ),
                },
              ]}
            />
          </div>

          {/* 7 Apple HIG Sidebar Section Rows */}
          <nav aria-label="Test analysis sections" className="space-y-0.5 pt-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`nav-section-${item.id}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setActiveSection(item.id)}
                  className={`apple-sidebar-item w-full px-3 py-2 text-[14px] flex items-center justify-between cursor-pointer whitespace-nowrap ${
                    isActive
                      ? ''
                      : 'text-[var(--label)] font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[var(--accent-text)]' : 'text-[var(--label-2)]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <ChevronRight
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-[var(--accent-text)]' : 'text-[var(--label-3)]'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Bottom Exam Series Metadata */}
          <div className="pt-3 border-t border-[var(--separator)]">
            <div className="apple-inset-card p-3">
              <div className="text-[12px] font-medium text-[var(--label-2)]">
                Active Exam Series
              </div>
              <div className="text-[14px] font-semibold text-[var(--label)] truncate mt-0.5">
                {analytics.examLabel}
              </div>
              <div className="text-[12px] text-[var(--label-2)] truncate mt-0.5 tabular-nums">
                {analytics.candidateName} · {analytics.durationMinutes} min
              </div>
            </div>
          </div>
        </aside>
      ) : (
        <div className="hidden lg:flex sticky top-[78px] shrink-0">
          <GlassButton
            size="sm"
            material="clear"
            aria-label="Show analysis sidebar"
            title="Show Sidebar"
            data-testid="toggle-sidebar-btn"
            onClick={() => setSidebarOpen(true)}
            icon={<PanelLeftOpen />}
          />
        </div>
      )}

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

      {/* 2026 Shift Normalization & AIR Matrix Dialog */}
      <ShiftMatrixModal
        isOpen={shiftMatrixOpen}
        onClose={() => setShiftMatrixOpen(false)}
        analytics={analytics}
      />
    </div>
  );
};
