/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Question,
  Attempt,
  QuestionResponse,
  MarkingScheme,
  Test,
  QuestionState,
  ExamConfig,
  TelemetryEvent,
} from '../types';
import { LatexRenderer } from './LatexRenderer';
import { ExamTimer } from './ExamTimer';
import { isNumericalMatch } from '../utils/latexParser';
import { getQuestionMaxMarks, getQuestionPenaltyMagnitude } from '../utils/analyticsEngine';
import { saveAttempt } from '../db';
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
  GlassSlideToConfirm,
} from '@/components/liquid-glass';
import {
  AlertTriangle,
  ChevronRight,
  ChevronLeft,
  CheckCircle,
  Maximize2,
  User,
  FileText,
  HelpCircle,
  ShieldAlert,
  X,
  Grid,
  Lock,
  Unlock,
} from 'lucide-react';

interface CbtExamEngineProps {
  test: Test;
  markingScheme: MarkingScheme;
  examConfig: ExamConfig;
  candidateName: string;
  onExamSubmitted: (attempt: Attempt) => void;
  onExit: () => void;
  resumeAttempt?: Attempt | null;
}

export const JeeShapeIcon: React.FC<{
  type: QuestionState;
  text: string;
  size?: string;
}> = React.memo(({ type, text, size = 'w-9 h-9' }) => {
  let content: React.ReactNode = null;

  switch (type) {
    case 'NOT_VISITED':
      content = (
        <svg viewBox="0 0 42 42" className="w-full h-full">
          <rect x="3" y="3" width="36" height="36" rx="4" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.2" />
          <text x="21" y="25" textAnchor="middle" fill="#334155" fontSize="12" fontWeight="700">
            {text}
          </text>
        </svg>
      );
      break;
    case 'NOT_ANSWERED':
      content = (
        <svg viewBox="0 0 42 42" className="w-full h-full">
          <path d="M 3 3 L 39 3 L 39 27 L 21 39 L 3 27 Z" fill="#dc2626" />
          <text x="21" y="22" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="700">
            {text}
          </text>
        </svg>
      );
      break;
    case 'ANSWERED':
      content = (
        <svg viewBox="0 0 42 42" className="w-full h-full">
          <path d="M 3 39 L 39 39 L 39 15 L 21 3 L 3 15 Z" fill="#16a34a" />
          <text x="21" y="28" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="700">
            {text}
          </text>
        </svg>
      );
      break;
    case 'MARKED_FOR_REVIEW':
      content = (
        <svg viewBox="0 0 42 42" className="w-full h-full">
          <circle cx="21" cy="21" r="17" fill="#7c3aed" />
          <text x="21" y="25" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="700">
            {text}
          </text>
        </svg>
      );
      break;
    case 'ANSWERED_AND_MARKED_FOR_REVIEW':
      content = (
        <svg viewBox="0 0 42 42" className="w-full h-full">
          <circle cx="21" cy="21" r="17" fill="#7c3aed" />
          <circle cx="32" cy="32" r="6" fill="#16a34a" />
          <circle cx="32" cy="32" r="2" fill="#ffffff" />
          <text x="21" y="25" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="700">
            {text}
          </text>
        </svg>
      );
      break;
  }

  return <div className={`${size} shrink-0 select-none`}>{content}</div>;
});

function getDeviceId(): string {
  let id = localStorage.getItem('jee_device_id');
  if (!id) {
    id = Math.random().toString(36).substring(2);
    localStorage.setItem('jee_device_id', id);
  }
  return id;
}

export const CbtExamEngine: React.FC<CbtExamEngineProps> = ({
  test,
  markingScheme,
  examConfig,
  candidateName,
  onExamSubmitted,
  onExit,
  resumeAttempt = null,
}) => {
  const durationSeconds = Math.max(60, (examConfig.durationMinutes || 180) * 60);

  const [isStarted, setIsStarted] = useState(Boolean(resumeAttempt));
  const [readInstructions, setReadInstructions] = useState(Boolean(resumeAttempt));
  const [currentQuestionId, setCurrentQuestionId] = useState<string>(
    resumeAttempt?.lastActiveQuestionId || test.questions[0]?.id || ''
  );
  const [activeSubject, setActiveSubject] = useState<string>(() => {
    const startQ = test.questions.find((q) => q.id === resumeAttempt?.lastActiveQuestionId) || test.questions[0];
    return startQ?.subject || 'Unclassified';
  });

  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isExitModalOpen, setIsExitModalOpen] = useState(false);
  const [isInstructionsModalOpen, setIsInstructionsModalOpen] = useState(false);
  const [isQuestionPaperModalOpen, setIsQuestionPaperModalOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [multiTabConflict, setMultiTabConflict] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [textSize, setTextSize] = useState<'sm' | 'base' | 'lg'>('base');
  const [bonusUnlocked, setBonusUnlocked] = useState<boolean>(() =>
    Boolean(resumeAttempt?.telemetryEvents?.some((ev) => ev.type === 'bonus_unlocked'))
  );

  const [examEndTimestamp, setExamEndTimestamp] = useState<number>(() => {
    if (resumeAttempt) {
      const remaining = Math.max(1, resumeAttempt.timeLeftSeconds ?? durationSeconds);
      return Date.now() + remaining * 1000;
    }
    return Date.now() + durationSeconds * 1000;
  });

  // Refs for zero-lag telemetry & persistence (never trigger React re-renders every second)
  const isStartedRef = useRef<boolean>(Boolean(resumeAttempt));
  const examEndTimestampRef = useRef<number>(examEndTimestamp);
  const attemptIdRef = useRef<string>(resumeAttempt?.id || (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2)));
  const startTimeRef = useRef<number>(resumeAttempt?.startTime || Date.now());
  const timeLeftRef = useRef<number>(resumeAttempt?.timeLeftSeconds ?? durationSeconds);
  const currentQuestionIdRef = useRef<string>(currentQuestionId);
  const activeSubjectRef = useRef<string>(activeSubject);
  const questionEnteredAtRef = useRef<number | null>(null);
  const isTabHiddenRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  const resumeLoggedRef = useRef<boolean>(false);
  const telemetryRef = useRef<TelemetryEvent[]>(resumeAttempt?.telemetryEvents ? [...resumeAttempt.telemetryEvents] : []);
  const dirtyRef = useRef<boolean>(false);
  const hasSubmittedRef = useRef<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [draftAnswer, _setDraftAnswer] = useState<string | null>(null);
  const draftAnswerRef = useRef<string | null>(null);
  const setDraftAnswer = useCallback((value: string | null) => {
    draftAnswerRef.current = value;
    _setDraftAnswer(value);
  }, []);
  const flushTimeoutRef = useRef<number | null>(null);
  const slideSubmitTimeoutRef = useRef<number | null>(null);
  const slideSubmitResolveRef = useRef<(() => void) | null>(null);
  const slideSubmitCancelledRef = useRef<boolean>(false);
  const cancelSlideSubmitTimeout = useCallback(() => {
    if (slideSubmitTimeoutRef.current !== null) {
      window.clearTimeout(slideSubmitTimeoutRef.current);
      slideSubmitTimeoutRef.current = null;
    }
    if (slideSubmitResolveRef.current) {
      const resolve = slideSubmitResolveRef.current;
      slideSubmitResolveRef.current = null;
      resolve();
    }
  }, []);

  useEffect(() => {
    return () => {
      if (flushTimeoutRef.current !== null) {
        window.clearTimeout(flushTimeoutRef.current);
        flushTimeoutRef.current = null;
      }
      slideSubmitCancelledRef.current = true;
      cancelSlideSubmitTimeout();
    };
  }, [cancelSlideSubmitTimeout]);

  const tabSwitchCountRef = useRef<number>(resumeAttempt?.tabSwitchCount || 0);
  const lastViolationRef = useRef<number>(0);

  // Dedicated authoritative activeTimeMs map — never overwritten by React setResponses updates
  const activeTimeMsRef = useRef<Record<string, number>>((() => {
    const initial: Record<string, number> = {};
    for (const q of test.questions) {
      const existing = resumeAttempt?.responses[q.id];
      initial[q.id] = existing?.activeTimeMs ?? (existing ? existing.timeSpentSeconds * 1000 : 0);
    }
    return initial;
  })());

  // Initialize responses synchronously
  const buildInitialResponses = useCallback((): Record<string, QuestionResponse> => {
    if (resumeAttempt) {
      const cloned: Record<string, QuestionResponse> = {};
      for (const q of test.questions) {
        const existing = resumeAttempt.responses[q.id];
        cloned[q.id] = existing
          ? { ...existing }
          : {
              questionId: q.id,
              answer: '',
              timeSpentSeconds: 0,
              activeTimeMs: 0,
              visitCount: 0,
              answerChangeCount: 0,
              isMarkedForReview: false,
              isAnswered: false,
              state: 'NOT_VISITED',
              isCorrect: null,
              earnedMarks: null,
              selfAssessment: null,
            };
      }
      return cloned;
    }

    const fresh: Record<string, QuestionResponse> = {};
    test.questions.forEach((q, idx) => {
      fresh[q.id] = {
        questionId: q.id,
        answer: '',
        timeSpentSeconds: 0,
        activeTimeMs: 0,
        visitCount: idx === 0 ? 1 : 0,
        answerChangeCount: 0,
        isMarkedForReview: false,
        isAnswered: false,
        state: idx === 0 ? 'NOT_ANSWERED' : 'NOT_VISITED',
        isCorrect: null,
        earnedMarks: null,
        selfAssessment: null,
      };
    });
    return fresh;
  }, [resumeAttempt, test.questions]);

  const [responses, _setResponses] = useState<Record<string, QuestionResponse>>(buildInitialResponses);
  const responsesRef = useRef<Record<string, QuestionResponse>>(responses);
  const [tabSwitchCount, _setTabSwitchCount] = useState<number>(resumeAttempt?.tabSwitchCount || 0);

  const setResponses = useCallback((updater: React.SetStateAction<Record<string, QuestionResponse>>) => {
    const prev = responsesRef.current;
    const next = typeof updater === 'function' ? updater(prev) : updater;
    responsesRef.current = next;
    dirtyRef.current = true;
    _setResponses(next);
  }, []);

  useEffect(() => {
    currentQuestionIdRef.current = currentQuestionId;
  }, [currentQuestionId]);

  useEffect(() => {
    activeSubjectRef.current = activeSubject;
  }, [activeSubject]);

  useEffect(() => {
    examEndTimestampRef.current = examEndTimestamp;
  }, [examEndTimestamp]);

  const pushTelemetry = useCallback((event: Omit<TelemetryEvent, 'timestamp'>, customTs?: number) => {
    telemetryRef.current.push({
      ...event,
      timestamp: customTs ?? Date.now(),
    });
    dirtyRef.current = true;
  }, []);

  /**
   * Commits elapsed active ms on the current question into activeTimeMsRef WITHOUT triggering
   * a React re-render or risking clobbering by batched setResponses state transitions.
   */
  const commitActiveQuestionElapsed = useCallback((now: number) => {
    const qId = currentQuestionIdRef.current;
    const enteredAt = questionEnteredAtRef.current;
    if (!qId || enteredAt === null || isTabHiddenRef.current || isPausedRef.current || now <= enteredAt) return;

    const deltaMs = now - enteredAt;
    questionEnteredAtRef.current = now;
    activeTimeMsRef.current[qId] = (activeTimeMsRef.current[qId] || 0) + deltaMs;
    dirtyRef.current = true;
  }, []);

  /**
   * Merges the latest authoritative per-question activeTimeMs into responsesRef snapshot.
   */
  const buildMergedResponses = useCallback((): Record<string, QuestionResponse> => {
    const merged: Record<string, QuestionResponse> = {};
    for (const [qId, entry] of Object.entries(responsesRef.current) as [string, QuestionResponse][]) {
      const ms = Math.max(0, Math.round(activeTimeMsRef.current[qId] ?? entry.activeTimeMs ?? entry.timeSpentSeconds * 1000));
      merged[qId] = {
        ...entry,
        activeTimeMs: ms,
        timeSpentSeconds: Math.round(ms / 1000),
      };
    }
    return merged;
  }, []);

  const flushToStorage = useCallback(
    (forceHeartbeat = false): Promise<void> => {
      if (!isStartedRef.current || multiTabConflict || hasSubmittedRef.current) return Promise.resolve();
      const now = Date.now();
      commitActiveQuestionElapsed(now);
      if (!dirtyRef.current && !forceHeartbeat) return Promise.resolve();

      const snapshotAttempt: Attempt = {
        id: attemptIdRef.current,
        testId: test.id,
        testName: test.name,
        candidateName,
        startTime: startTimeRef.current,
        endTime: null,
        timeLeftSeconds: timeLeftRef.current,
        examEndTimestamp: examEndTimestampRef.current,
        responses: buildMergedResponses(),
        markingScheme,
        examConfig,
        telemetryEvents: [...telemetryRef.current],
        lastActiveQuestionId: currentQuestionIdRef.current,
        isSubmitted: false,
        tabSwitchCount: tabSwitchCountRef.current,
        deviceId: getDeviceId(),
        lastHeartbeatAt: now,
      };

      return saveAttempt(snapshotAttempt)
        .then(() => {
          dirtyRef.current = false;
        })
        .catch((err) => console.error('IndexedDB flush failed:', err));
    },
    [multiTabConflict, commitActiveQuestionElapsed, buildMergedResponses, test.id, test.name, candidateName, markingScheme, examConfig]
  );

  // Register multi-tab lease
  useEffect(() => {
    const deviceId = getDeviceId();
    if (resumeAttempt?.deviceId && resumeAttempt.deviceId !== deviceId) {
      const isAlive = resumeAttempt.lastHeartbeatAt && Date.now() - resumeAttempt.lastHeartbeatAt < 20000;
      if (isAlive) {
        commitActiveQuestionElapsed(Date.now());
        isPausedRef.current = true;
        questionEnteredAtRef.current = null;
        setMultiTabConflict(true);
        return;
      }
    }

    localStorage.setItem('jee_active_attempt_id', attemptIdRef.current);
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'jee_active_attempt_id' && e.newValue !== attemptIdRef.current) {
        commitActiveQuestionElapsed(Date.now());
        isPausedRef.current = true;
        questionEnteredAtRef.current = null;
        setMultiTabConflict(true);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [resumeAttempt, commitActiveQuestionElapsed]);

  // If resumed immediately, begin active question clock & log session_resume cleanly (StrictMode-safe)
  useEffect(() => {
    if (resumeAttempt && !multiTabConflict && currentQuestionIdRef.current && !resumeLoggedRef.current) {
      resumeLoggedRef.current = true;
      const now = Date.now();
      const restoredDeadline = now + Math.max(1, resumeAttempt.timeLeftSeconds ?? durationSeconds) * 1000;
      setExamEndTimestamp(restoredDeadline);
      examEndTimestampRef.current = restoredDeadline;
      isPausedRef.current = false;
      questionEnteredAtRef.current = now;

      const lastEv = telemetryRef.current[telemetryRef.current.length - 1];
      if (lastEv?.type === 'session_pause' || lastEv?.type === 'question_leave') {
        pushTelemetry(
          {
            type: 'session_resume',
            questionId: currentQuestionIdRef.current,
            subject: activeSubjectRef.current,
          },
          now
        );
      } else {
        // Legacy unclosed session (e.g. abrupt browser reload without pause event):
        // close previous open segment at lastHeartbeatAt so offline gap is NOT credited!
        const closeTs = Math.min(now, resumeAttempt.lastHeartbeatAt || now);
        pushTelemetry(
          {
            type: 'session_pause',
            questionId: currentQuestionIdRef.current,
            subject: activeSubjectRef.current,
          },
          closeTs
        );
        pushTelemetry(
          {
            type: 'session_resume',
            questionId: currentQuestionIdRef.current,
            subject: activeSubjectRef.current,
          },
          now
        );
      }
      void flushToStorage(true);
    }
  }, [resumeAttempt, multiTabConflict, durationSeconds, pushTelemetry, flushToStorage]);

  // Periodic background flush every 8 seconds (zero UI re-render!)
  useEffect(() => {
    if (!isStarted || multiTabConflict) return;
    const id = window.setInterval(() => {
      void flushToStorage(true);
    }, 8000);
    return () => window.clearInterval(id);
  }, [isStarted, multiTabConflict, flushToStorage]);

  // Visibility & beforeunload durability + accurate pause/resume of active question time
  useEffect(() => {
    if (!isStarted || multiTabConflict) return;

    const onVisibilityChange = () => {
      const now = Date.now();
      if (document.visibilityState === 'hidden') {
        commitActiveQuestionElapsed(now);
        isTabHiddenRef.current = true;
        questionEnteredAtRef.current = null;
        pushTelemetry({ type: 'tab_hidden', questionId: currentQuestionIdRef.current }, now);

        if (now - lastViolationRef.current > 500) {
          lastViolationRef.current = now;
          tabSwitchCountRef.current += 1;
          _setTabSwitchCount(tabSwitchCountRef.current);
        }
        void flushToStorage(true);
      } else {
        isTabHiddenRef.current = false;
        if (!isPausedRef.current) {
          questionEnteredAtRef.current = now;
        }
        pushTelemetry({ type: 'tab_visible', questionId: currentQuestionIdRef.current }, now);
      }
    };

    const onBeforeUnload = () => {
      const now = Date.now();
      commitActiveQuestionElapsed(now);
      if (!isPausedRef.current) {
        isPausedRef.current = true;
        questionEnteredAtRef.current = null;
        pushTelemetry(
          {
            type: 'session_pause',
            questionId: currentQuestionIdRef.current,
            subject: activeSubjectRef.current,
          },
          now
        );
      }
      void flushToStorage(true);
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [isStarted, multiTabConflict, commitActiveQuestionElapsed, pushTelemetry, flushToStorage]);

  // Fullscreen listener
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Subjects & Bonus gating (BITSAT-style)
  const hasBonusQuestions = useMemo(() => test.questions.some((q) => q.isBonus), [test.questions]);
  const mainQuestions = useMemo(() => test.questions.filter((q) => !q.isBonus), [test.questions]);

  const visibleQuestions = useMemo(() => {
    if (!hasBonusQuestions || bonusUnlocked) return test.questions;
    return mainQuestions;
  }, [test.questions, mainQuestions, hasBonusQuestions, bonusUnlocked]);

  const allMainAttempted = useMemo(() => {
    if (!hasBonusQuestions) return false;
    return mainQuestions.every((q) => {
      const r = responses[q.id];
      return r && r.answer.trim() !== '' && (r.state === 'ANSWERED' || r.state === 'ANSWERED_AND_MARKED_FOR_REVIEW');
    });
  }, [hasBonusQuestions, mainQuestions, responses]);

  const subjects = useMemo(() => {
    const list = Array.from(new Set(visibleQuestions.map((q) => q.subject)));
    return list.length > 0 ? list : ['Unclassified'];
  }, [visibleQuestions]);

  const questionsBySubject = useMemo(() => {
    const map: Record<string, Question[]> = {};
    subjects.forEach((s) => {
      map[s] = visibleQuestions.filter((q) => q.subject === s);
    });
    return map;
  }, [visibleQuestions, subjects]);

  const currentQuestion = useMemo(
    () => visibleQuestions.find((q) => q.id === currentQuestionId) || visibleQuestions[0],
    [visibleQuestions, currentQuestionId]
  );

  const activeSubjectQuestions = questionsBySubject[activeSubject] || [];
  const currentSubjectIndex = activeSubjectQuestions.findIndex((q) => q.id === currentQuestion?.id) + 1;

  const sectionTypes = useMemo(
    () => Array.from(new Set(activeSubjectQuestions.map((q) => q.answerType))),
    [activeSubjectQuestions]
  );

  const getSectionStats = useCallback(
    (subject: string) => {
      const qList = questionsBySubject[subject] || [];
      let answered = 0;
      let notAnswered = 0;
      let marked = 0;
      let answeredMarked = 0;
      let notVisited = 0;

      for (const q of qList) {
        const st = responses[q.id]?.state || 'NOT_VISITED';
        if (st === 'NOT_VISITED') notVisited++;
        else if (st === 'NOT_ANSWERED') notAnswered++;
        else if (st === 'ANSWERED') answered++;
        else if (st === 'MARKED_FOR_REVIEW') marked++;
        else if (st === 'ANSWERED_AND_MARKED_FOR_REVIEW') answeredMarked++;
      }

      return { answered, notAnswered, marked, answeredMarked, notVisited, total: qList.length };
    },
    [questionsBySubject, responses]
  );

  const activeSectionStats = useMemo(() => getSectionStats(activeSubject), [getSectionStats, activeSubject]);

  const handleStartExam = () => {
    const now = Date.now();
    startTimeRef.current = now;
    const deadline = now + durationSeconds * 1000;
    examEndTimestampRef.current = deadline;
    setExamEndTimestamp(deadline);
    timeLeftRef.current = durationSeconds;
    isPausedRef.current = false;
    isStartedRef.current = true;
    questionEnteredAtRef.current = now;

    const firstQ = visibleQuestions[0];
    if (firstQ) {
      setCurrentQuestionId(firstQ.id);
      setActiveSubject(firstQ.subject);
      currentQuestionIdRef.current = firstQ.id;
      activeSubjectRef.current = firstQ.subject;
      telemetryRef.current = [
        { type: 'exam_start', timestamp: now },
        { type: 'question_enter', timestamp: now, questionId: firstQ.id, subject: firstQ.subject },
      ];
    }

    setIsStarted(true);
    // Persist initial started attempt synchronously via ref-backed flushToStorage
    void flushToStorage(true);
  };

  const handleOpenPauseModal = useCallback(() => {
    const now = Date.now();
    commitActiveQuestionElapsed(now);
    isPausedRef.current = true;
    questionEnteredAtRef.current = null;
    pushTelemetry(
      {
        type: 'session_pause',
        questionId: currentQuestionIdRef.current,
        subject: activeSubjectRef.current,
      },
      now
    );
    void flushToStorage(true);
    setIsExitModalOpen(true);
  }, [commitActiveQuestionElapsed, pushTelemetry, flushToStorage]);

  const handleStayInExam = useCallback(() => {
    const now = Date.now();
    // Restore exam deadline from preserved timeLeftRef so modal pause time is not penalized
    const resumedDeadline = now + Math.max(1, timeLeftRef.current) * 1000;
    examEndTimestampRef.current = resumedDeadline;
    setExamEndTimestamp(resumedDeadline);
    isPausedRef.current = false;
    questionEnteredAtRef.current = now;
    pushTelemetry(
      {
        type: 'session_resume',
        questionId: currentQuestionIdRef.current,
        subject: activeSubjectRef.current,
      },
      now
    );
    setIsExitModalOpen(false);
  }, [pushTelemetry]);

  // Close non-blocking exam modals on Escape
  useEffect(() => {
    if (!isSubmitModalOpen && !isExitModalOpen && !isQuestionPaperModalOpen && !isInstructionsModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (isExitModalOpen) {
        handleStayInExam();
      } else if (isSubmitModalOpen) {
        slideSubmitCancelledRef.current = true;
        cancelSlideSubmitTimeout();
        setIsSubmitModalOpen(false);
      } else if (isQuestionPaperModalOpen) {
        setIsQuestionPaperModalOpen(false);
      } else if (isInstructionsModalOpen) {
        setIsInstructionsModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isSubmitModalOpen,
    isExitModalOpen,
    isQuestionPaperModalOpen,
    isInstructionsModalOpen,
    handleStayInExam,
    cancelSlideSubmitTimeout,
  ]);

  const handleConfirmPauseAndExit = useCallback(async () => {
    const now = Date.now();
    if (!isPausedRef.current) {
      commitActiveQuestionElapsed(now);
      isPausedRef.current = true;
      questionEnteredAtRef.current = null;
      pushTelemetry(
        {
          type: 'session_pause',
          questionId: currentQuestionIdRef.current,
          subject: activeSubjectRef.current,
        },
        now
      );
    }
    await flushToStorage(true);
    setIsExitModalOpen(false);
    onExit();
  }, [commitActiveQuestionElapsed, pushTelemetry, flushToStorage, onExit]);

  const handleVisitQuestion = useCallback(
    (targetQId: string) => {
      const targetQ = visibleQuestions.find((q) => q.id === targetQId);
      if (!targetQ) return;

      const now = Date.now();
      const prevQId = currentQuestionIdRef.current;
      const prevSubj = activeSubjectRef.current;

      if (prevQId && prevQId !== targetQId) {
        commitActiveQuestionElapsed(now);
        pushTelemetry({ type: 'question_leave', questionId: prevQId, subject: prevSubj }, now);
      }

      if (targetQ.subject !== prevSubj) {
        pushTelemetry({ type: 'subject_switch', subject: targetQ.subject, previousValue: prevSubj }, now);
        setActiveSubject(targetQ.subject);
        activeSubjectRef.current = targetQ.subject;
      }

      questionEnteredAtRef.current = now;
      if (prevQId !== targetQId) {
        pushTelemetry({ type: 'question_enter', questionId: targetQId, subject: targetQ.subject }, now);
      }

      setResponses((prev) => {
        const cur = prev[targetQId];
        if (!cur) return prev;
        const nextVisits = prevQId !== targetQId ? (cur.visitCount || 0) + 1 : cur.visitCount || 1;
        return {
          ...prev,
          [targetQId]: {
            ...cur,
            visitCount: nextVisits,
            state: cur.state === 'NOT_VISITED' ? 'NOT_ANSWERED' : cur.state,
          },
        };
      });

      if (prevQId !== targetQId) {
        setDraftAnswer(null);
      }
      setCurrentQuestionId(targetQId);
      currentQuestionIdRef.current = targetQId;
    },
    [visibleQuestions, commitActiveQuestionElapsed, pushTelemetry, setResponses, setDraftAnswer]
  );

  const goToNextQuestion = useCallback(() => {
    const idx = visibleQuestions.findIndex((q) => q.id === currentQuestionIdRef.current);
    if (idx !== -1 && idx < visibleQuestions.length - 1) {
      handleVisitQuestion(visibleQuestions[idx + 1].id);
    }
  }, [visibleQuestions, handleVisitQuestion]);

  const goToPreviousQuestion = useCallback(() => {
    const idx = visibleQuestions.findIndex((q) => q.id === currentQuestionIdRef.current);
    if (idx > 0) {
      handleVisitQuestion(visibleQuestions[idx - 1].id);
    }
  }, [visibleQuestions, handleVisitQuestion]);

  const handleAnswerChange = useCallback(
    (value: string) => {
      const qId = currentQuestionIdRef.current;
      if (!qId) return;
      const qObj = visibleQuestions.find((q) => q.id === qId);
      const filtered = qObj?.answerType === 'numerical' ? value.replace(/[^0-9.eE+-]/g, '') : value;

      const curEntry = responsesRef.current[qId];
      const prevAnswer = draftAnswerRef.current ?? curEntry?.answer ?? '';
      if (prevAnswer !== filtered) {
        pushTelemetry({
          type: 'answer_select',
          questionId: qId,
          subject: qObj?.subject,
          value: filtered,
          previousValue: prevAnswer,
        });
      }

      // Preserve committed answer state until Save & Next or Clear Response is clicked
      if (
        curEntry &&
        (curEntry.isAnswered ||
          curEntry.state === 'ANSWERED' ||
          curEntry.state === 'ANSWERED_AND_MARKED_FOR_REVIEW')
      ) {
        setDraftAnswer(filtered);
        return;
      }

      setDraftAnswer(null);
      setResponses((prev) => {
        const cur = prev[qId];
        if (!cur) return prev;
        const changed = prevAnswer.trim() !== '' && filtered.trim() !== '' && prevAnswer !== filtered;
        let nextState = cur.state;
        if (nextState === 'ANSWERED') nextState = 'NOT_ANSWERED';
        if (nextState === 'ANSWERED_AND_MARKED_FOR_REVIEW') nextState = 'MARKED_FOR_REVIEW';

        return {
          ...prev,
          [qId]: {
            ...cur,
            answer: filtered,
            answerChangeCount: (cur.answerChangeCount || 0) + (changed ? 1 : 0),
            state: nextState,
            isAnswered: false,
          },
        };
      });
    },
    [visibleQuestions, pushTelemetry, setResponses, setDraftAnswer]
  );

  const handleSaveAndNext = useCallback(() => {
    const qId = currentQuestionIdRef.current;
    if (!qId) return;
    const cur = responsesRef.current[qId];
    const pendingDraft = draftAnswerRef.current;
    const effectiveAnswer = pendingDraft !== null ? pendingDraft : cur?.answer || '';
    const hasAnswer = effectiveAnswer.trim() !== '';
    const changed = Boolean(cur && cur.answer.trim() !== '' && hasAnswer && cur.answer !== effectiveAnswer);

    if (hasAnswer) {
      pushTelemetry({
        type: 'answer_save',
        questionId: qId,
        subject: activeSubjectRef.current,
        value: effectiveAnswer,
      });
    }

    setResponses((prev) => {
      const entry = prev[qId];
      if (!entry) return prev;
      return {
        ...prev,
        [qId]: {
          ...entry,
          answer: effectiveAnswer,
          answerChangeCount: (entry.answerChangeCount || 0) + (changed ? 1 : 0),
          isAnswered: hasAnswer,
          isMarkedForReview: false,
          state: hasAnswer ? 'ANSWERED' : 'NOT_ANSWERED',
        },
      };
    });

    setDraftAnswer(null);
    goToNextQuestion();
    // Flush silently on save for rock-solid refresh durability
    if (flushTimeoutRef.current !== null) {
      window.clearTimeout(flushTimeoutRef.current);
    }
    flushTimeoutRef.current = window.setTimeout(() => {
      flushTimeoutRef.current = null;
      void flushToStorage(false);
    }, 30);
  }, [pushTelemetry, setResponses, setDraftAnswer, goToNextQuestion, flushToStorage]);

  const handleMarkForReviewAndNext = useCallback(() => {
    const qId = currentQuestionIdRef.current;
    if (!qId) return;
    const cur = responsesRef.current[qId];
    const pendingDraft = draftAnswerRef.current;
    const effectiveAnswer = pendingDraft !== null ? pendingDraft : cur?.answer || '';
    const hasAnswer = effectiveAnswer.trim() !== '';
    const changed = Boolean(cur && cur.answer.trim() !== '' && hasAnswer && cur.answer !== effectiveAnswer);

    pushTelemetry({
      type: 'mark_review',
      questionId: qId,
      subject: activeSubjectRef.current,
      value: effectiveAnswer,
    });

    setResponses((prev) => {
      const entry = prev[qId];
      if (!entry) return prev;
      return {
        ...prev,
        [qId]: {
          ...entry,
          answer: effectiveAnswer,
          answerChangeCount: (entry.answerChangeCount || 0) + (changed ? 1 : 0),
          isAnswered: hasAnswer,
          isMarkedForReview: true,
          state: hasAnswer ? 'ANSWERED_AND_MARKED_FOR_REVIEW' : 'MARKED_FOR_REVIEW',
        },
      };
    });

    setDraftAnswer(null);
    goToNextQuestion();
    if (flushTimeoutRef.current !== null) {
      window.clearTimeout(flushTimeoutRef.current);
    }
    flushTimeoutRef.current = window.setTimeout(() => {
      flushTimeoutRef.current = null;
      void flushToStorage(false);
    }, 30);
  }, [pushTelemetry, setResponses, setDraftAnswer, goToNextQuestion, flushToStorage]);

  const handleClearResponse = useCallback(() => {
    const qId = currentQuestionIdRef.current;
    if (!qId) return;
    const prevVal = draftAnswerRef.current ?? responsesRef.current[qId]?.answer ?? '';

    pushTelemetry({
      type: 'answer_clear',
      questionId: qId,
      subject: activeSubjectRef.current,
      previousValue: prevVal,
    });

    setDraftAnswer(null);
    setResponses((prev) => {
      const entry = prev[qId];
      if (!entry) return prev;
      return {
        ...prev,
        [qId]: {
          ...entry,
          answer: '',
          isAnswered: false,
          isMarkedForReview: false,
          state: 'NOT_ANSWERED',
        },
      };
    });
  }, [pushTelemetry, setResponses, setDraftAnswer]);

  const gradeAttempt = useCallback(
    (finalResponses: Record<string, QuestionResponse>): Record<string, QuestionResponse> => {
      const graded: Record<string, QuestionResponse> = {};

      for (const q of test.questions) {
        const orig = finalResponses[q.id];
        if (!orig) continue;
        const resp = { ...orig };
        const isCommitted =
          (resp.state === 'ANSWERED' || resp.state === 'ANSWERED_AND_MARKED_FOR_REVIEW' || resp.isAnswered) &&
          resp.answer.trim() !== '';

        if (!isCommitted) {
          resp.isAnswered = false;
          resp.isCorrect = false;
          resp.earnedMarks = 0;
          graded[q.id] = resp;
          continue;
        }

        const posMarks = getQuestionMaxMarks(q, markingScheme);
        const negMag = getQuestionPenaltyMagnitude(q, markingScheme);

        if (q.answerType === 'mcq') {
          const ok = q.correctOptionId === resp.answer;
          resp.isCorrect = ok;
          resp.earnedMarks = ok ? posMarks : -negMag;
        } else if (q.answerType === 'numerical') {
          const ok = q.correctValue !== null && isNumericalMatch(resp.answer.trim(), q.correctValue, q.tolerance);
          resp.isCorrect = ok;
          resp.earnedMarks = ok ? posMarks : -negMag;
        } else {
          resp.isCorrect = null;
          resp.earnedMarks = null;
        }

        graded[q.id] = resp;
      }

      return graded;
    },
    [test.questions, markingScheme]
  );

  const executeSubmission = useCallback(() => {
    if (hasSubmittedRef.current) return;
    hasSubmittedRef.current = true;
    setSubmitError(null);

    const now = Date.now();
    commitActiveQuestionElapsed(now);

    // Auto-commit active question if user selected an option right before hitting submit
    const activeQId = currentQuestionIdRef.current;
    const finalized: Record<string, QuestionResponse> = buildMergedResponses();
    if (activeQId && finalized[activeQId]) {
      const activeResp = { ...finalized[activeQId] };
      const pendingDraft = draftAnswerRef.current;
      if (pendingDraft !== null && pendingDraft.trim() !== '') {
        const changed = activeResp.answer.trim() !== '' && activeResp.answer !== pendingDraft;
        activeResp.answer = pendingDraft;
        activeResp.answerChangeCount = (activeResp.answerChangeCount || 0) + (changed ? 1 : 0);
        activeResp.isAnswered = true;
        activeResp.state = activeResp.isMarkedForReview ? 'ANSWERED_AND_MARKED_FOR_REVIEW' : 'ANSWERED';
        finalized[activeQId] = activeResp;
        pushTelemetry({ type: 'answer_save', questionId: activeQId, subject: activeSubjectRef.current, value: activeResp.answer }, now);
      } else if (activeResp.answer.trim() !== '' && !activeResp.isAnswered) {
        activeResp.isAnswered = true;
        activeResp.state = activeResp.isMarkedForReview ? 'ANSWERED_AND_MARKED_FOR_REVIEW' : 'ANSWERED';
        finalized[activeQId] = activeResp;
        pushTelemetry({ type: 'answer_save', questionId: activeQId, subject: activeSubjectRef.current, value: activeResp.answer }, now);
      }
    }

    pushTelemetry({ type: 'question_leave', questionId: activeQId, subject: activeSubjectRef.current }, now);
    pushTelemetry({ type: 'exam_submit' }, now);

    const gradedResponses = gradeAttempt(finalized);

    const finalAttempt: Attempt = {
      id: attemptIdRef.current,
      testId: test.id,
      testName: test.name,
      candidateName,
      startTime: startTimeRef.current,
      endTime: now,
      timeLeftSeconds: timeLeftRef.current,
      examEndTimestamp: examEndTimestampRef.current,
      responses: gradedResponses,
      markingScheme,
      examConfig,
      telemetryEvents: [...telemetryRef.current],
      lastActiveQuestionId: activeQId,
      isSubmitted: true,
      tabSwitchCount: tabSwitchCountRef.current,
      deviceId: getDeviceId(),
      lastHeartbeatAt: now,
    };

    saveAttempt(finalAttempt)
      .then(() => {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
        onExamSubmitted(finalAttempt);
      })
      .catch((err) => {
        console.error('Final attempt save failed:', err);
        hasSubmittedRef.current = false;
        setSubmitError(
          err instanceof Error
            ? `Failed to save your submission: ${err.message}. Your exam remains open—please try submitting again.`
            : 'Failed to save your submission. Your exam remains open—please try submitting again.'
        );
      });
  }, [commitActiveQuestionElapsed, buildMergedResponses, pushTelemetry, gradeAttempt, test.id, test.name, candidateName, markingScheme, examConfig, onExamSubmitted]);

  const activeQuestionMarks = useMemo(() => {
    if (!currentQuestion) return { pos: markingScheme.mcqPositive, neg: Math.abs(markingScheme.mcqNegative) };
    return {
      pos: getQuestionMaxMarks(currentQuestion, markingScheme),
      neg: getQuestionPenaltyMagnitude(currentQuestion, markingScheme),
    };
  }, [currentQuestion, markingScheme]);

  const textSizeClass =
    textSize === 'sm' ? 'text-sm' : textSize === 'lg' ? 'text-lg' : 'text-base';

  const enterFullscreen = () => {
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  // PRE-TEST INSTRUCTIONS SCREEN
  if (!isStarted) {
    return (
      <div className="max-w-4xl mx-auto bg-white/92 border border-white/80 rounded-2xl shadow-xl overflow-hidden text-slate-900 view-smooth-enter" id="pretest-panel">
        <div className="px-6 py-4 bg-slate-900/95 text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight">{examConfig.examLabel} — Computer-Based Test</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Candidate: <span className="font-semibold text-white">{candidateName}</span> · Paper: <span className="font-semibold text-white">{test.name}</span>
            </p>
          </div>
          <GlassButton
            size="sm"
            material="tinted"
            onClick={onExit}
            className="bg-slate-700/90 text-white"
          >
            Back to Portal
          </GlassButton>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white/55 backdrop-blur-md border border-slate-200/75 rounded-xl p-4 text-xs">
            <div>
              <span className="text-slate-500 block">Duration</span>
              <span className="font-mono font-bold text-slate-900 text-sm tabular-nums">{examConfig.durationMinutes} min</span>
            </div>
            <div>
              <span className="text-slate-500 block">Questions</span>
              <span className="font-mono font-bold text-slate-900 text-sm tabular-nums">{test.questions.length} Qs</span>
            </div>
            <div>
              <span className="text-slate-500 block">MCQ Marking</span>
              <span className="font-mono font-bold text-slate-900 text-sm tabular-nums">
                +{markingScheme.mcqPositive} / {markingScheme.mcqNegative}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Numerical Marking</span>
              <span className="font-mono font-bold text-slate-900 text-sm tabular-nums">
                +{markingScheme.numericalPositive} / {markingScheme.numericalNoNegative ? 0 : markingScheme.numericalNegative}
              </span>
            </div>
          </div>

          <div className="space-y-3 text-xs text-slate-700 leading-relaxed max-h-72 overflow-y-auto pr-2">
            <h3 className="text-sm font-bold text-slate-900">General Examination Instructions</h3>
            <ol className="list-decimal pl-5 space-y-2">
              <li>
                Total duration is <strong>{examConfig.durationMinutes} minutes</strong>. The exam auto-submits when the countdown reaches <span className="font-mono">00:00:00</span>.
              </li>
              {examConfig.sectionalRulesNote && (
                <li>
                  <strong>Exam Rules:</strong> {examConfig.sectionalRulesNote}
                </li>
              )}
              <li>
                <strong>Question Palette Status:</strong>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2">
                  <div className="flex items-center gap-2"><JeeShapeIcon type="NOT_VISITED" text="1" size="w-6 h-6" /><span>Not Visited</span></div>
                  <div className="flex items-center gap-2"><JeeShapeIcon type="NOT_ANSWERED" text="2" size="w-6 h-6" /><span>Not Answered</span></div>
                  <div className="flex items-center gap-2"><JeeShapeIcon type="ANSWERED" text="3" size="w-6 h-6" /><span>Answered</span></div>
                  <div className="flex items-center gap-2"><JeeShapeIcon type="MARKED_FOR_REVIEW" text="4" size="w-6 h-6" /><span>Marked for Review</span></div>
                  <div className="flex items-center gap-2 sm:col-span-2"><JeeShapeIcon type="ANSWERED_AND_MARKED_FOR_REVIEW" text="5" size="w-6 h-6" /><span>Answered & Marked (Evaluated)</span></div>
                </div>
              </li>
              <li>
                Click <strong>Save & Next</strong> to commit your response. Active time per question across revisits and subject movement are recorded locally in IndexedDB and survive page reloads.
              </li>
              <li>
                Switching tabs pauses per-question active solving timers and logs a compliance event for your post-test analysis.
              </li>
            </ol>
          </div>

          <label htmlFor="declaration-checkbox" className="flex items-start gap-3 p-4 rounded-lg bg-blue-50 border border-blue-200 cursor-pointer select-none">
            <input
              id="declaration-checkbox"
              type="checkbox"
              checked={readInstructions}
              onChange={(e) => setReadInstructions(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded text-blue-600 border-slate-300 cursor-pointer"
            />
            <span className="text-xs text-slate-800 leading-relaxed">
              I have read and understood the examination rules and marking scheme. I am ready to start the timed {examConfig.examLabel} CBT session.
            </span>
          </label>
        </div>

        <div className="px-6 py-4 bg-slate-50/90 border-t border-slate-200/80 flex justify-end gap-3">
          <GlassButton
            size="sm"
            material="tinted"
            onClick={onExit}
            className="bg-slate-200/90 text-slate-800"
          >
            Cancel
          </GlassButton>
          <GlassButton
            size="md"
            material="tinted"
            disabled={!readInstructions}
            onClick={handleStartExam}
            className={readInstructions ? 'bg-[#1e3a8a] text-white' : 'bg-slate-200/90 text-slate-500'}
          >
            I am Ready to Begin
          </GlassButton>
        </div>
      </div>
    );
  }

  // MULTI-TAB CONFLICT BLOCKER
  if (multiTabConflict) {
    return (
      <div className="max-w-md mx-auto bg-white/95 border border-red-200/80 rounded-2xl shadow-xl p-8 text-center space-y-5 my-12 text-slate-900">
        <div className="p-3 bg-red-50 text-red-600 rounded-full inline-block">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-lg font-bold">Session Active in Another Tab</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            This exam attempt is open in another window. Resume here to take exclusive control without overwriting telemetry.
          </p>
        </div>
        <div className="flex gap-3 justify-center">
          <GlassButton
            size="sm"
            material="tinted"
            onClick={() => {
              const now = Date.now();
              const resumedDeadline = now + Math.max(1, timeLeftRef.current) * 1000;
              examEndTimestampRef.current = resumedDeadline;
              setExamEndTimestamp(resumedDeadline);
              isPausedRef.current = false;
              questionEnteredAtRef.current = now;
              localStorage.setItem('jee_active_attempt_id', attemptIdRef.current);
              setMultiTabConflict(false);
            }}
            className="bg-blue-600 text-white"
          >
            Resume Here
          </GlassButton>
          <GlassButton
            size="sm"
            material="tinted"
            onClick={onExit}
            className="bg-slate-200/90 text-slate-800"
          >
            Exit
          </GlassButton>
        </div>
      </div>
    );
  }

  // ACTIVE CBT EXAM WORKSPACE
  return (
    <div
      className="w-full h-[calc(100vh-2rem)] min-h-[640px] flex flex-col bg-white/94 border border-white/80 rounded-2xl shadow-2xl overflow-hidden text-slate-900 select-none view-smooth-enter"
      id="cbt-engine-root"
    >
      {/* Top NTA Exam Header */}
      <div className="bg-[#1e293b]/95 text-white px-4 py-2 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-amber-400 font-bold text-sm tracking-tight whitespace-nowrap">
            {examConfig.examLabel} CBT
          </span>
          <span className="hidden md:inline text-xs text-slate-300 truncate border-l border-slate-700 pl-3">
            {test.name}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <GlassButtonGroup
            size="sm"
            material="tinted"
            aria-label="Exam header controls"
            className="bg-slate-700/90 text-white"
          >
            <GlassButtonGroupItem
              type="button"
              onClick={() => setIsQuestionPaperModalOpen(true)}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Question Paper</span>
            </GlassButtonGroupItem>
            <GlassButtonGroupSeparator />
            <GlassButtonGroupItem
              type="button"
              onClick={() => setIsInstructionsModalOpen(true)}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Instructions</span>
            </GlassButtonGroupItem>
            {!isFullscreen && (
              <>
                <GlassButtonGroupSeparator />
                <GlassButtonGroupItem
                  type="button"
                  onClick={enterFullscreen}
                  aria-label="Enter fullscreen mode"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </GlassButtonGroupItem>
              </>
            )}
            <GlassButtonGroupSeparator />
            <GlassButtonGroupItem
              type="button"
              onClick={handleOpenPauseModal}
            >
              Pause &amp; Exit
            </GlassButtonGroupItem>
          </GlassButtonGroup>
        </div>
      </div>

      {submitError && (
        <div
          role="alert"
          className="bg-red-50 border-b border-red-200 px-4 py-2 text-xs text-red-800 flex items-center justify-between gap-3 shrink-0"
        >
          <span className="font-medium">{submitError}</span>
          <button
            type="button"
            onClick={() => setSubmitError(null)}
            aria-label="Dismiss submission error"
            className="text-red-700 hover:text-red-900 p-0.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Left: Question Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-white/88 relative">
          {/* Subject Tabs + Isolated Timer */}
          <div className="bg-slate-100/90 border-b border-slate-300/70 flex items-center justify-between gap-2 px-3 py-1.5 shrink-0">
            <div className="flex items-center gap-1.5 overflow-x-auto flex-nowrap py-0.5" role="tablist" aria-label="Exam subjects">
              {subjects.map((sub) => {
                const isActive = activeSubject === sub;
                return (
                  <GlassButton
                    key={sub}
                    size="sm"
                    material="tinted"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      const subQ = questionsBySubject[sub];
                      if (subQ && subQ.length > 0) handleVisitQuestion(subQ[0].id);
                    }}
                    className={`shrink-0 whitespace-nowrap ${
                      isActive
                        ? 'bg-[#1e3a8a] text-white'
                        : 'bg-white/90 text-slate-700'
                    }`}
                  >
                    {sub}
                  </GlassButton>
                );
              })}
            </div>

            <div className="flex items-center gap-2 py-0.5 pr-1 shrink-0">
              {hasBonusQuestions && !bonusUnlocked && (
                <GlassButton
                  size="sm"
                  material="tinted"
                  disabled={!allMainAttempted}
                  icon={allMainAttempted ? <Unlock /> : <Lock />}
                  iconPosition="start"
                  onClick={() => {
                    setBonusUnlocked(true);
                    pushTelemetry({ type: 'bonus_unlocked' });
                  }}
                  title={
                    allMainAttempted
                      ? 'Unlock Bonus Section'
                      : 'Attempt all main questions to unlock Bonus Section'
                  }
                  className={
                    allMainAttempted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200/90 text-slate-500'
                  }
                >
                  Bonus ({test.questions.length - mainQuestions.length})
                </GlassButton>
              )}
              <ExamTimer
                examEndTimestamp={examEndTimestamp}
                paused={isExitModalOpen}
                onTimeUp={executeSubmission}
                onTickSyncRef={timeLeftRef}
              />
            </div>
          </div>

          {/* Section Sub-bar & Question Info */}
          <div className="px-5 py-2 bg-white/90 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-bold text-sm text-slate-900 tabular-nums">
                Question {currentSubjectIndex}
              </span>
              <span className="text-slate-300">|</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {sectionTypes.map((t) => {
                  const active = currentQuestion?.answerType === t;
                  return (
                    <GlassButton
                      key={t}
                      size="sm"
                      material="tinted"
                      onClick={() => {
                        const target = activeSubjectQuestions.find((q) => q.answerType === t);
                        if (target) handleVisitQuestion(target.id);
                      }}
                      className={
                        active
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-200/85 text-slate-700'
                      }
                    >
                      {t === 'mcq' ? 'Section A · MCQ' : t === 'numerical' ? 'Section B · Numerical' : 'Subjective'}
                    </GlassButton>
                  );
                })}
              </div>
              {tabSwitchCount > 0 && (
                <span className="text-xs text-amber-700 font-semibold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  Tab switches: {tabSwitchCount}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs">
              <GlassButtonGroup
                size="sm"
                material="tinted"
                aria-label="Text size controls"
                className="bg-slate-200/85 text-slate-800"
              >
                <GlassButtonGroupItem
                  type="button"
                  onClick={() => setTextSize((s) => (s === 'lg' ? 'base' : 'sm'))}
                  aria-label="Decrease text size"
                >
                  A-
                </GlassButtonGroupItem>
                <GlassButtonGroupSeparator />
                <GlassButtonGroupItem
                  type="button"
                  onClick={() => setTextSize((s) => (s === 'sm' ? 'base' : 'lg'))}
                  aria-label="Increase text size"
                >
                  A+
                </GlassButtonGroupItem>
              </GlassButtonGroup>
              <div className="flex items-center gap-1.5 font-mono tabular-nums">
                <span className="text-emerald-700 font-bold">+{activeQuestionMarks.pos}</span>
                <span className="text-slate-300">/</span>
                <span className="text-red-600 font-bold">−{activeQuestionMarks.neg}</span>
              </div>
            </div>
          </div>

          {/* Question Body & Options */}
          <div data-glass-skip="" className="flex-1 overflow-y-auto p-6 space-y-6 bg-white/95">
            {currentQuestion ? (
              <>
                <div className={`max-w-3xl text-slate-900 font-medium ${textSizeClass}`} id="active-question-body-wrapper">
                  <LatexRenderer text={currentQuestion.body} className="text-slate-900 select-text font-sans" />
                </div>

                <div className="border-t border-slate-200/75 pt-5 max-w-3xl">
                  {currentQuestion.answerType === 'mcq' && (
                    <div className="space-y-2.5" role="radiogroup" aria-label="Answer options">
                      {currentQuestion.options.map((opt, idx) => {
                        const displayedAnswer = draftAnswer !== null ? draftAnswer : responses[currentQuestion.id]?.answer || '';
                        const isSelected = displayedAnswer === opt.id;
                        return (
                          <label
                            key={opt.id}
                            className={`flex items-start gap-3 p-3.5 border rounded-xl cursor-pointer transition-colors ${
                              isSelected
                                ? 'border-blue-600 bg-blue-50/80 ring-1 ring-blue-600'
                                : 'border-slate-200/80 hover:border-slate-300 hover:bg-white/90 bg-white/75'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`q-${currentQuestion.id}`}
                              value={opt.id}
                              checked={isSelected}
                              onChange={() => handleAnswerChange(opt.id)}
                              className="sr-only"
                            />
                            <div
                              className={`mt-0.5 w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center ${
                                isSelected ? 'border-blue-600 bg-blue-600' : 'border-slate-400 bg-white'
                              }`}
                            >
                              {isSelected && <div className="w-2 h-2 bg-white rounded-full" />}
                            </div>
                            <span className="font-bold text-slate-700 mr-1">{String.fromCharCode(65 + idx)}.</span>
                            <div className={`flex-1 text-slate-900 ${textSizeClass}`}>
                              <LatexRenderer text={opt.text} className="text-slate-900 select-text font-sans" />
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {currentQuestion.answerType === 'numerical' && (
                    <div className="max-w-md space-y-2.5 bg-slate-50 p-4 rounded-lg border border-slate-200">
                      <label htmlFor="numerical-answer-input" className="block text-xs font-bold text-slate-800">
                        Enter Numerical Value
                      </label>
                      <input
                        id="numerical-answer-input"
                        type="text"
                        inputMode="decimal"
                        value={draftAnswer !== null ? draftAnswer : responses[currentQuestion.id]?.answer || ''}
                        onChange={(e) => handleAnswerChange(e.target.value)}
                        placeholder="e.g. 9, -12, 3.14, or 1.5e-3"
                        className="w-full font-mono text-base px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-slate-900 font-bold outline-none"
                      />
                      <p className="text-xs text-slate-500">
                        Accepts integers, decimals, negative signs, and scientific notation (e.g. 1.5e-3).
                      </p>
                    </div>
                  )}

                  {currentQuestion.answerType === 'subjective' && (
                    <div className="space-y-2">
                      <label htmlFor="subjective-answer-input" className="block text-xs font-bold text-slate-800">
                        Written Solution
                      </label>
                      <textarea
                        id="subjective-answer-input"
                        value={draftAnswer !== null ? draftAnswer : responses[currentQuestion.id]?.answer || ''}
                        onChange={(e) => handleAnswerChange(e.target.value)}
                        placeholder="Write your derivation or final solution..."
                        className="w-full text-sm p-4 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white text-slate-900 outline-none h-40 resize-y"
                      />
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="py-16 text-center text-slate-500 text-sm">No question available in this section.</div>
            )}
          </div>

          {/* Bottom Action Bar */}
          <div className="bg-slate-50/95 border-t border-slate-200/80 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0" data-testid="cbt-bottom-bar">
            <div className="flex items-center gap-2 flex-wrap">
              <GlassButton
                size="sm"
                material="tinted"
                onClick={handleMarkForReviewAndNext}
                className="bg-purple-600/90 text-white"
              >
                Mark for Review &amp; Next
              </GlassButton>
              <GlassButton
                size="sm"
                material="tinted"
                onClick={handleClearResponse}
                className="bg-slate-200/90 text-slate-800"
              >
                Clear Response
              </GlassButton>
              <GlassButton
                size="sm"
                material="tinted"
                onClick={goToPreviousQuestion}
                className="bg-slate-200/90 text-slate-800"
              >
                Previous
              </GlassButton>
              <GlassButton
                size="sm"
                material="tinted"
                icon={<Grid />}
                iconPosition="start"
                onClick={() => setIsSidebarOpen((o) => !o)}
                className="lg:hidden bg-blue-600/90 text-white"
              >
                Palette
              </GlassButton>
            </div>

            <GlassButton
              size="md"
              material="tinted"
              icon={<ChevronRight />}
              iconPosition="end"
              onClick={handleSaveAndNext}
              className="bg-[#1e3a8a] text-white"
            >
              Save &amp; Next
            </GlassButton>
          </div>

          {/* Desktop Sidebar Collapse Toggle */}
          <button
            type="button"
            onClick={() => setIsSidebarOpen((o) => !o)}
            aria-label={isSidebarOpen ? 'Collapse question palette' : 'Expand question palette'}
            className="hidden lg:flex absolute top-1/2 right-0 -translate-y-1/2 z-20 w-5 h-12 bg-slate-800 hover:bg-slate-700 text-white rounded-l items-center justify-center cursor-pointer"
          >
            {isSidebarOpen ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Right: NTA Question Palette */}
        {isSidebarOpen && (
          <aside className="w-72 shrink-0 bg-[#e8eff7]/95 border-l border-slate-300/70 p-4 flex flex-col gap-3 overflow-y-auto">
            <div className="bg-white/95 p-3 rounded-xl border border-slate-200/80 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-100/90 border border-slate-200 flex items-center justify-center text-slate-500 shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">{candidateName}</p>
                <p className="text-[11px] text-slate-500 truncate">{examConfig.examLabel}</p>
              </div>
            </div>

            <div className="bg-white/95 p-3 rounded-xl border border-slate-200/80 space-y-2">
              <div className="grid grid-cols-2 gap-2 text-[11px] font-semibold text-slate-700">
                <div className="flex items-center gap-1.5">
                  <JeeShapeIcon type="ANSWERED" text={String(activeSectionStats.answered)} size="w-7 h-7" />
                  <span>Answered</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <JeeShapeIcon type="NOT_ANSWERED" text={String(activeSectionStats.notAnswered)} size="w-7 h-7" />
                  <span>Not Ans</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <JeeShapeIcon type="NOT_VISITED" text={String(activeSectionStats.notVisited)} size="w-7 h-7" />
                  <span>Not Visited</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <JeeShapeIcon type="MARKED_FOR_REVIEW" text={String(activeSectionStats.marked)} size="w-7 h-7" />
                  <span>Marked</span>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1.5 border-t border-slate-200/70 text-[11px] font-semibold text-slate-700">
                <JeeShapeIcon type="ANSWERED_AND_MARKED_FOR_REVIEW" text={String(activeSectionStats.answeredMarked)} size="w-7 h-7" />
                <span>Answered & Marked (Evaluated)</span>
              </div>
            </div>

            <div className="bg-[#1e3a8a]/92 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-between">
              <span className="truncate">{activeSubject}</span>
              <span className="text-[11px] text-blue-200 tabular-nums">{activeSubjectQuestions.length} Qs</span>
            </div>

            <div data-glass-skip="" className="flex-1 overflow-y-auto bg-white/95 p-3 rounded-xl border border-slate-200/80 min-h-[160px]">
              <div className="grid grid-cols-5 gap-2">
                {activeSubjectQuestions.map((q, qIdx) => {
                  const st = responses[q.id]?.state || 'NOT_VISITED';
                  const isCurr = q.id === currentQuestion?.id;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => handleVisitQuestion(q.id)}
                      aria-label={`Question ${qIdx + 1} (${q.id})`}
                      className={`relative aspect-square rounded transition-transform cursor-pointer ${
                        isCurr ? 'ring-2 ring-blue-600 ring-offset-1 scale-105 z-10' : 'hover:opacity-90'
                      }`}
                    >
                      <JeeShapeIcon type={st} text={String(qIdx + 1)} size="w-full h-full" />
                    </button>
                  );
                })}
              </div>
            </div>

            <GlassButton
              size="md"
              material="tinted"
              onClick={() => setIsSubmitModalOpen(true)}
              className="w-full bg-red-600 text-white"
            >
              Submit Examination
            </GlassButton>
          </aside>
        )}
      </div>

      {/* Submit Confirmation Modal */}
      {isSubmitModalOpen && (
        <div
          className="fixed inset-0 bg-black/45 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm examination submission"
        >
          <div className="bg-white/95 rounded-2xl border border-white/80 shadow-2xl max-w-xl w-full p-6 space-y-4 text-slate-900 view-smooth-enter">
            <h3 className="text-base font-bold flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
              Confirm Examination Submission
            </h3>
            <p className="text-xs text-slate-600">
              Review your subject-wise attempt summary before submitting. All answered and answered-marked responses will be graded immediately.
            </p>
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs border-collapse tabular-nums">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <th className="p-2.5">Subject</th>
                    <th className="p-2.5 text-center">Answered</th>
                    <th className="p-2.5 text-center">Not Ans</th>
                    <th className="p-2.5 text-center">Marked</th>
                    <th className="p-2.5 text-center">Ans+Mkd</th>
                    <th className="p-2.5 text-center">Not Visited</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {subjects.map((sub) => {
                    const s = getSectionStats(sub);
                    return (
                      <tr key={sub}>
                        <td className="p-2.5 font-semibold text-slate-800">{sub}</td>
                        <td className="p-2.5 text-center text-emerald-700 font-bold">{s.answered}</td>
                        <td className="p-2.5 text-center text-red-600 font-bold">{s.notAnswered}</td>
                        <td className="p-2.5 text-center text-purple-700 font-bold">{s.marked}</td>
                        <td className="p-2.5 text-center text-purple-700 font-bold">{s.answeredMarked}</td>
                        <td className="p-2.5 text-center text-slate-500">{s.notVisited}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="pt-2 space-y-3">
              <div
                data-testid="cbt-slide-to-submit"
                className="rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-1"
              >
                <GlassSlideToConfirm
                  size="md"
                  fillClassName="bg-emerald-600 text-white"
                  pendingLabel="Grading…"
                  successLabel="Submitted"
                  onConfirm={async () => {
                    slideSubmitCancelledRef.current = false;
                    await new Promise<void>((resolve) => {
                      slideSubmitResolveRef.current = resolve;
                      slideSubmitTimeoutRef.current = window.setTimeout(() => {
                        slideSubmitTimeoutRef.current = null;
                        slideSubmitResolveRef.current = null;
                        resolve();
                      }, 160);
                    });
                    if (slideSubmitCancelledRef.current) return;
                    setIsSubmitModalOpen(false);
                    executeSubmission();
                  }}
                >
                  Slide to submit examination
                </GlassSlideToConfirm>
              </div>
              <div className="flex items-center justify-between gap-2.5 pt-1">
                <GlassButton
                  size="sm"
                  material="tinted"
                  onClick={() => {
                    slideSubmitCancelledRef.current = true;
                    cancelSlideSubmitTimeout();
                    setIsSubmitModalOpen(false);
                  }}
                  className="bg-slate-200/90 text-slate-800"
                >
                  Return to Exam
                </GlassButton>
                <GlassButton
                  size="sm"
                  material="tinted"
                  data-testid="cbt-confirm-submit-btn"
                  onClick={() => {
                    setIsSubmitModalOpen(false);
                    executeSubmission();
                  }}
                  className="bg-emerald-600 text-white"
                >
                  Confirm Submit
                </GlassButton>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom Iframe-Safe Pause & Exit Modal (replaces window.confirm) */}
      {isExitModalOpen && (
        <div
          className="fixed inset-0 bg-black/45 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Pause exam and exit"
        >
          <div className="bg-white/95 rounded-2xl border border-white/80 shadow-2xl max-w-md w-full p-6 space-y-4 text-slate-900 view-smooth-enter">
            <h3 className="text-base font-bold">Pause Exam and Exit?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Your responses, remaining time, and question-level telemetry have been saved to IndexedDB. You can resume this exact session anytime from the portal.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <GlassButton
                size="sm"
                material="tinted"
                onClick={handleStayInExam}
                className="bg-slate-200/90 text-slate-800"
              >
                Stay in Exam
              </GlassButton>
              <GlassButton
                size="sm"
                material="tinted"
                onClick={handleConfirmPauseAndExit}
                className="bg-slate-900 text-white"
              >
                Pause &amp; Exit
              </GlassButton>
            </div>
          </div>
        </div>
      )}

      {/* Full Question Paper Modal */}
      {isQuestionPaperModalOpen && (
        <div
          className="fixed inset-0 bg-black/45 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Question paper"
        >
          <div className="bg-white/95 rounded-2xl border border-white/80 shadow-2xl max-w-4xl w-full max-h-[85vh] flex flex-col text-slate-900 view-smooth-enter">
            <div className="px-5 py-3 bg-slate-900 text-white flex justify-between items-center rounded-t-xl">
              <h3 className="text-sm font-bold">Question Paper — {test.name}</h3>
              <GlassButton
                size="sm"
                material="tinted"
                icon={<X />}
                onClick={() => setIsQuestionPaperModalOpen(false)}
                aria-label="Close question paper"
                className="bg-slate-700/90 text-white"
              />
            </div>
            <div data-glass-skip="" className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50">
              {subjects.map((sub) => (
                <div key={sub} className="space-y-4">
                  <h4 className="text-xs font-bold text-blue-800 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded">
                    {sub} ({(questionsBySubject[sub] || []).length} Questions)
                  </h4>
                  <div className="space-y-5 divide-y divide-slate-200">
                    {(questionsBySubject[sub] || []).map((q, idx) => (
                      <div key={q.id} className="pt-4 first:pt-0 space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                          <span>Question {idx + 1} ({q.id})</span>
                          <span>{q.answerType.toUpperCase()}</span>
                        </div>
                        <LatexRenderer text={q.body} className="text-sm text-slate-900" />
                        {q.answerType === 'mcq' && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                            {q.options.map((o, oIdx) => (
                              <div key={o.id} className="p-2 border border-slate-200 bg-white rounded flex gap-2">
                                <span className="font-bold text-slate-500">{String.fromCharCode(65 + oIdx)}.</span>
                                <LatexRenderer text={o.text} />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="px-5 py-3 bg-slate-100 border-t border-slate-200 flex justify-end">
              <GlassButton
                size="sm"
                material="tinted"
                onClick={() => setIsQuestionPaperModalOpen(false)}
                className="bg-[#1e3a8a] text-white"
              >
                Close
              </GlassButton>
            </div>
          </div>
        </div>
      )}

      {/* Instructions Reference Modal */}
      {isInstructionsModalOpen && (
        <div
          className="fixed inset-0 bg-black/45 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Exam rules and marking instructions"
        >
          <div className="bg-white/95 rounded-2xl border border-white/80 shadow-2xl max-w-2xl w-full p-6 space-y-4 text-slate-900 view-smooth-enter">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold">{examConfig.examLabel} Rules & Marking</h3>
              <GlassButton
                size="sm"
                material="tinted"
                icon={<X />}
                onClick={() => setIsInstructionsModalOpen(false)}
                aria-label="Close instructions"
                className="bg-slate-200/90 text-slate-700"
              />
            </div>
            <div className="text-xs text-slate-700 space-y-2.5 leading-relaxed">
              <p><strong>Duration:</strong> {examConfig.durationMinutes} minutes</p>
              <p><strong>MCQ Marking:</strong> +{markingScheme.mcqPositive} correct / {markingScheme.mcqNegative} wrong</p>
              <p><strong>Numerical Marking:</strong> +{markingScheme.numericalPositive} correct / {markingScheme.numericalNoNegative ? 0 : markingScheme.numericalNegative} wrong</p>
              {examConfig.sectionalRulesNote && <p><strong>Notes:</strong> {examConfig.sectionalRulesNote}</p>}
            </div>
            <div className="flex justify-end pt-2">
              <GlassButton
                size="sm"
                material="tinted"
                onClick={() => setIsInstructionsModalOpen(false)}
                className="bg-[#1e3a8a] text-white"
              >
                Close
              </GlassButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CbtExamEngine;
