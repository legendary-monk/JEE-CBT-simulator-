/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState, useEffect, useRef, lazy, Suspense } from 'react';
import {
  ArrowLeft,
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
  Repeat2,
  RotateCcw,
} from 'lucide-react';
import { Attempt, ErrorTag, Test } from '../types';
import { deriveAttemptAnalytics } from '../utils/analyticsEngine';
import {
  buildCrossAttemptTrajectory,
  formatAttemptSelectorLabel,
} from '../utils/trajectoryEngine';
import { saveAttempt } from '../db';

// Zero-canvas GPU-composited optical controls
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

// Lazy-loaded chart-heavy analytics sections (keeps Recharts completely out of first paint)
const PerformanceView = lazy(() =>
  import('./analytics/PerformanceView').then((m) => ({ default: m.PerformanceView }))
);
const ScorePotentialView = lazy(() =>
  import('./analytics/ScorePotentialView').then((m) => ({ default: m.ScorePotentialView }))
);
const AttemptAnalysisView = lazy(() =>
  import('./analytics/AttemptAnalysisView').then((m) => ({ default: m.AttemptAnalysisView }))
);
const TimeAnalysisView = lazy(() =>
  import('./analytics/TimeAnalysisView').then((m) => ({ default: m.TimeAnalysisView }))
);
const DifficultyView = lazy(() =>
  import('./analytics/DifficultyView').then((m) => ({ default: m.DifficultyView }))
);
const SubjectMovementView = lazy(() =>
  import('./analytics/SubjectMovementView').then((m) => ({ default: m.SubjectMovementView }))
);
const ShiftMatrixModal = lazy(() =>
  import('./analytics/ShiftMatrixModal').then((m) => ({ default: m.ShiftMatrixModal }))
);
const TrajectoryView = lazy(() =>
  import('./analytics/TrajectoryView').then((m) => ({ default: m.TrajectoryView }))
);

export type SectionKey =
  | 'overview'
  | 'trajectory'
  | 'performance'
  | 'potential'
  | 'attempts'
  | 'time'
  | 'difficulty'
  | 'movement';

interface AnalyticsDashboardProps {
  attempts: Attempt[];
  tests: Test[];
  initialSelectedAttemptId?: string | null;
  requestedSection?: { section: SectionKey; nonce: number } | null;
  onReviewAttempt: (attempt: Attempt) => void;
  onDeleteAttempt: (attemptId: string) => void;
  onLaunchPractice: () => void;
  onReattemptTest: (testId: string) => void;
  onAttemptUpdated: (updated: Attempt) => void;
  onReportDownloaded?: (filename: string) => void;
}

const NAV_ITEMS: {
  id: SectionKey;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Overview', icon: LayoutGrid },
  { id: 'trajectory', label: 'Progress & Trajectory', shortLabel: 'Trajectory', icon: Repeat2 },
  { id: 'performance', label: 'Performance Analysis', shortLabel: 'Performance', icon: TrendingUp },
  { id: 'potential', label: 'Score Potential', shortLabel: 'Potential', icon: Sparkles },
  { id: 'attempts', label: 'Attempt Analysis', shortLabel: 'Attempts', icon: CornerUpRight },
  { id: 'time', label: 'Time Analysis', shortLabel: 'Time', icon: Clock },
  { id: 'difficulty', label: 'Difficulty Analysis', shortLabel: 'Difficulty', icon: Gauge },
  { id: 'movement', label: 'Subject Movement', shortLabel: 'Movement', icon: GitCommitHorizontal },
];

const SectionFallback: React.FC = () => (
  <div className="apple-card p-10 min-h-[340px] flex items-center justify-center">
    <span className="text-[13px] font-medium text-[var(--label-2)]">
      Loading telemetry visualization…
    </span>
  </div>
);

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  attempts,
  tests,
  initialSelectedAttemptId = null,
  requestedSection = null,
  onReviewAttempt,
  onDeleteAttempt,
  onLaunchPractice,
  onReattemptTest,
  onAttemptUpdated,
  onReportDownloaded,
}) => {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );
  useEffect(() => {
    const mql = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const testsById = useMemo(() => new Map(tests.map((t) => [t.id, t])), [tests]);

  const submittedAttempts = useMemo(
    () => attempts.filter((a) => a.isSubmitted && testsById.has(a.testId)),
    [attempts, testsById]
  );

  const [selectedAttemptId, setSelectedAttemptId] = useState<string>(
    initialSelectedAttemptId || submittedAttempts[0]?.id || ''
  );
  const [activeSection, setActiveSection] = useState<SectionKey>('overview');
  const [viewMode, setViewMode] = useState<'personal' | 'comparative'>('personal');
  const [shiftMatrixOpen, setShiftMatrixOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    if (requestedSection) {
      setActiveSection(requestedSection.section);
    }
  }, [requestedSection]);

  const lastAppliedInitialAttemptIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!initialSelectedAttemptId) {
      lastAppliedInitialAttemptIdRef.current = null;
      return;
    }
    if (
      initialSelectedAttemptId !== lastAppliedInitialAttemptIdRef.current &&
      submittedAttempts.some((a) => a.id === initialSelectedAttemptId)
    ) {
      lastAppliedInitialAttemptIdRef.current = initialSelectedAttemptId;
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
    return testsById.get(activeAttempt.testId) || null;
  }, [activeAttempt, testsById]);

  const analytics = useMemo(() => {
    if (!activeAttempt || !activeTest) return null;
    return deriveAttemptAnalytics(activeAttempt, activeTest);
  }, [activeAttempt, activeTest]);

  const trajectory = useMemo(
    () => buildCrossAttemptTrajectory(attempts, tests),
    [attempts, tests]
  );

  const activeOrdinal = activeAttempt
    ? trajectory.ordinalsByAttemptId[activeAttempt.id] || null
    : null;
  const activeTrajectoryPoint = activeAttempt
    ? trajectory.pointsByAttemptId[activeAttempt.id] || null
    : null;

  const attemptSelectOptions = useMemo(
    () =>
      submittedAttempts.map((att) => ({
        value: att.id,
        label: formatAttemptSelectorLabel(att, trajectory.ordinalsByAttemptId[att.id]),
      })),
    [submittedAttempts, trajectory.ordinalsByAttemptId]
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

  const handleDownloadReport = async () => {
    if (!analytics || !activeAttempt) return;
    const { downloadAnalysisReport } = await import('../utils/reportExporter');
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
      {/* Compact Narrow Viewport (< 1024px) Header + Horizontal Section Switcher */}
      {!isDesktop && (
        <div className="w-full space-y-3">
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
              <GlassButtonGroup
                size="sm"
                material="tinted"
                className="bg-[var(--glass-btn-surface)] text-[var(--label)]"
                aria-label="Attempt actions"
              >
                <GlassButtonGroupItem
                  aria-label="Export HTML report"
                  onClick={() => void handleDownloadReport()}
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
                    <GlassDropdownMenuItem onSelect={() => void handleDownloadReport()}>
                      <Download />
                      Export HTML Report
                    </GlassDropdownMenuItem>
                    <GlassDropdownMenuItem onSelect={() => onReviewAttempt(activeAttempt)}>
                      <BookOpen />
                      View Solutions
                    </GlassDropdownMenuItem>
                    <GlassDropdownMenuItem onSelect={() => onReattemptTest(activeTest.id)}>
                      <RotateCcw />
                      Reattempt This Paper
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

          <nav
            aria-label="Test analysis sections"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1"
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
                  className={`sidebar-nav-row min-h-[38px] px-3 rounded-full shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 text-[12.5px] font-medium cursor-pointer ${
                    isActive
                      ? 'bg-[var(--accent-fill)] text-white border-transparent'
                      : 'bg-[var(--glass-btn-surface)] border border-[var(--separator)] text-[var(--label)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {/* Wide Viewport (>= 1024px / lg) Collapsible Precision Sidebar */}
      {isDesktop &&
        (sidebarOpen ? (
          <aside className="block w-[272px] shrink-0 apple-card p-4 space-y-4 sticky top-[102px]">
            <div className="space-y-3">
              {/* Sidebar Title Row + Compact Collapse/More Controls */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h1 className="text-[19px] font-bold text-[var(--label)] tracking-[-0.025em] leading-tight">
                    Test Analysis
                  </h1>
                  <p
                    className="text-[12px] text-[var(--label-2)] mt-0.5 truncate"
                    title={analytics.testName}
                  >
                    {analytics.testName}
                  </p>
                </div>
                <GlassButtonGroup
                  size="sm"
                  material="tinted"
                  aria-label="Sidebar controls"
                  className="shrink-0 bg-[var(--glass-btn-surface)] text-[var(--label)]"
                >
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
                      <GlassDropdownMenuItem onSelect={() => void handleDownloadReport()}>
                        <Download />
                        Export HTML Report
                      </GlassDropdownMenuItem>
                      <GlassDropdownMenuItem onSelect={() => onReviewAttempt(activeAttempt)}>
                        <BookOpen />
                        View Full Solutions
                      </GlassDropdownMenuItem>
                      <GlassDropdownMenuItem onSelect={() => onReattemptTest(activeTest.id)}>
                        <RotateCcw />
                        Reattempt This Paper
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

              {/* Balanced Primary Attempt Actions */}
              <div className="grid grid-cols-2 gap-2">
                <GlassButton
                  size="sm"
                  material="tinted"
                  data-testid="download-report-btn"
                  icon={<Download />}
                  iconPosition="start"
                  onClick={() => void handleDownloadReport()}
                  title="Export self-contained HTML analysis report"
                  className="w-full justify-center bg-[var(--glass-btn-surface)] text-[var(--label)]"
                >
                  Export
                </GlassButton>
                <GlassButton
                  size="sm"
                  material="tinted"
                  icon={<BookOpen />}
                  iconPosition="start"
                  onClick={() => onReviewAttempt(activeAttempt)}
                  title="View full solutions and official answer key"
                  className="w-full justify-center bg-[var(--glass-btn-surface)] text-[var(--label)]"
                >
                  Solutions
                </GlassButton>
              </div>

              {/* Single-line Attempt Selector */}
              <GlassSelect
                label={
                  <span className="text-[11.5px] font-medium text-[var(--label-2)]">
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
                size="sm"
                value={viewMode}
                onValueChange={(next) => setViewMode(next)}
                highlightClassName="bg-[var(--bg-cell)] dark:bg-[var(--bg-elevated)] shadow-xs"
                className="w-full grid grid-cols-2"
                options={[
                  {
                    value: 'personal',
                    label: (
                      <span
                        data-testid="toggle-personal"
                        className="inline-flex items-center justify-center w-full"
                      >
                        Personal
                      </span>
                    ),
                  },
                  {
                    value: 'comparative',
                    label: (
                      <span
                        data-testid="toggle-comparative"
                        className="inline-flex items-center justify-center w-full"
                      >
                        Comparative
                      </span>
                    ),
                  },
                ]}
              />
            </div>

            {/* Clean macOS/Linear Navigation Rows (Zero Cards-Within-Cards Clutter) */}
            <nav
              aria-label="Test analysis sections"
              className="space-y-0.5 pt-2 border-t border-[var(--separator)]"
            >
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
                    className={`sidebar-nav-row w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[13px] text-left cursor-pointer whitespace-nowrap ${
                      isActive ? 'text-[var(--accent-text)] font-semibold' : 'text-[var(--label)] font-medium'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[var(--accent-text)]' : 'text-[var(--label-3)]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Bottom Exam Series Metadata */}
            <div className="pt-3 border-t border-[var(--separator)]">
              <div className="px-1 space-y-0.5">
                <div className="text-[11px] font-medium text-[var(--label-3)]">
                  Active Exam Series
                </div>
                <div className="text-[13px] font-semibold text-[var(--label)] truncate">
                  {analytics.examLabel}
                </div>
                <div className="text-[12px] text-[var(--label-2)] truncate tabular-nums">
                  {analytics.candidateName} · {analytics.durationMinutes} min
                </div>
              </div>
            </div>
          </aside>
        ) : (
          <div className="flex sticky top-[102px] shrink-0">
            <GlassButton
              size="sm"
              material="tinted"
              className="bg-[var(--glass-btn-surface)] text-[var(--label)]"
              aria-label="Show analysis sidebar"
              title="Show Sidebar"
              data-testid="toggle-sidebar-btn"
              onClick={() => setSidebarOpen(true)}
              icon={<PanelLeftOpen />}
            />
          </div>
        ))}

      {/* Right Main Analysis Workspace */}
      <section className="flex-1 min-w-0 w-full space-y-4">
        {activeOrdinal && activeOrdinal.totalAttemptsForTest > 1 && (
          <div
            data-testid="repeat-attempt-banner"
            className="apple-card px-4 py-3 border-[var(--accent-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[var(--accent-tint)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
                <Repeat2 className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1 text-[12.5px]">
                <div className="font-semibold text-[var(--label)] flex flex-wrap items-center gap-2">
                  <span>
                    Attempt #{activeOrdinal.attemptNumber} of {activeOrdinal.totalAttemptsForTest}{' '}
                    on this paper
                  </span>
                  {activeTrajectoryPoint && activeTrajectoryPoint.samePaperScoreDelta !== null && (
                    <span
                      className={`font-mono text-[12px] font-semibold ${
                        activeTrajectoryPoint.samePaperScoreDelta > 0
                          ? 'text-[var(--green)]'
                          : activeTrajectoryPoint.samePaperScoreDelta < 0
                            ? 'text-[var(--red)]'
                            : 'text-[var(--label-2)]'
                      }`}
                    >
                      ({activeTrajectoryPoint.samePaperScoreDelta > 0 ? '+' : ''}
                      {activeTrajectoryPoint.samePaperScoreDelta} marks vs Attempt #
                      {activeOrdinal.attemptNumber - 1})
                    </span>
                  )}
                </div>
                <p className="text-[12px] text-[var(--label-2)] truncate">
                  You have attempted {analytics.testName} {activeOrdinal.totalAttemptsForTest} times. Switch attempts from Attempt Record or compare all tries.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {activeSection !== 'trajectory' && (
                <GlassButton
                  type="button"
                  size="sm"
                  material="tinted"
                  data-testid="banner-compare-attempts-btn"
                  onClick={() => setActiveSection('trajectory')}
                  className="bg-[var(--glass-btn-surface)] text-[var(--label)]"
                >
                  Compare Attempts
                </GlassButton>
              )}
              <GlassButton
                type="button"
                size="sm"
                material="tinted"
                data-testid="banner-reattempt-btn"
                icon={<RotateCcw />}
                iconPosition="start"
                onClick={() => onReattemptTest(activeTest.id)}
                className="bg-[var(--accent-fill)] text-white"
              >
                Reattempt
              </GlassButton>
            </div>
          </div>
        )}

        <div key={activeSection} className="view-smooth-enter">
          {activeSection === 'overview' && (
            <OverviewView
              analytics={analytics}
              mode={viewMode}
              onOpenShiftMatrix={() => setShiftMatrixOpen(true)}
              onNavigateTab={(tab) => setActiveSection(tab as SectionKey)}
            />
          )}
          {activeSection !== 'overview' && (
            <Suspense fallback={<SectionFallback />}>
              {activeSection === 'trajectory' && (
                <TrajectoryView
                  trajectory={trajectory}
                  activeAttemptId={activeAttempt.id}
                  activeTestId={activeTest.id}
                  activeTestName={analytics.testName}
                  onSelectAttempt={(attemptId) => setSelectedAttemptId(attemptId)}
                  onReattemptTest={onReattemptTest}
                />
              )}
              {activeSection === 'performance' && (
                <PerformanceView
                  key={activeAttempt.id}
                  analytics={analytics}
                  attempt={activeAttempt}
                  questions={activeTest.questions}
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
                <TimeAnalysisView key={activeAttempt.id} analytics={analytics} mode={viewMode} />
              )}
              {activeSection === 'difficulty' && (
                <DifficultyView analytics={analytics} mode={viewMode} />
              )}
              {activeSection === 'movement' && (
                <SubjectMovementView analytics={analytics} mode={viewMode} />
              )}
            </Suspense>
          )}
        </div>
      </section>

      {/* Lazy-mounted 2026 Shift Normalization & AIR Matrix Dialog */}
      {shiftMatrixOpen && (
        <Suspense fallback={null}>
          <ShiftMatrixModal
            isOpen={shiftMatrixOpen}
            onClose={() => setShiftMatrixOpen(false)}
            analytics={analytics}
          />
        </Suspense>
      )}
    </div>
  );
};
