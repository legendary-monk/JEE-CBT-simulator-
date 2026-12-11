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
import { GlassSlideToConfirm } from '@/components/liquid-glass';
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
        setMultiTabConflict(true);
        return;
      }
    }

    localStorage.setItem('jee_active_attempt_id', attemptIdRef.current);
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'jee_active_attempt_id' && e.newValue !== attemptIdRef.current) {
        setMultiTabConflict(true);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [resumeAttempt]);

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

      setCurrentQuestionId(targetQId);
      currentQuestionIdRef.current = targetQId;
    },
    [visibleQuestions, commitActiveQuestionElapsed, pushTelemetry, setResponses]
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

      const prevAnswer = responsesRef.current[qId]?.answer || '';
      if (prevAnswer !== filtered) {
        pushTelemetry({
          type: 'answer_select',
          questionId: qId,
          subject: qObj?.subject,
          value: filtered,
          previousValue: prevAnswer,
        });
      }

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
    [visibleQuestions, pushTelemetry, setResponses]
  );

  const handleSaveAndNext = useCallback(() => {
    const qId = currentQuestionIdRef.current;
    if (!qId) return;
    const cur = responsesRef.current[qId];
    const hasAnswer = Boolean(cur && cur.answer.trim() !== '');

    if (hasAnswer) {
      pushTelemetry({
        type: 'answer_save',
        questionId: qId,
        subject: activeSubjectRef.current,
        value: cur.answer,
      });
    }

    setResponses((prev) => {
      const entry = prev[qId];
      if (!entry) return prev;
      return {
        ...prev,
        [qId]: {
          ...entry,
          isAnswered: hasAnswer,
          isMarkedForReview: false,
          state: hasAnswer ? 'ANSWERED' : 'NOT_ANSWERED',
        },
      };
    });

    goToNextQuestion();
    // Flush silently on save for rock-solid refresh durability
    setTimeout(() => flushToStorage(false), 30);
  }, [pushTelemetry, setResponses, goToNextQuestion, flushToStorage]);

  const handleMarkForReviewAndNext = useCallback(() => {
    const qId = currentQuestionIdRef.current;
    if (!qId) return;
    const cur = responsesRef.current[qId];
    const hasAnswer = Boolean(cur && cur.answer.trim() !== '');

    pushTelemetry({
      type: 'mark_review',
      questionId: qId,
      subject: activeSubjectRef.current,
      value: cur?.answer || '',
    });

    setResponses((prev) => {
      const entry = prev[qId];
      if (!entry) return prev;
      return {
        ...prev,
        [qId]: {
          ...entry,
          isAnswered: hasAnswer,
          isMarkedForReview: true,
          state: hasAnswer ? 'ANSWERED_AND_MARKED_FOR_REVIEW' : 'MARKED_FOR_REVIEW',
        },
      };
    });

    goToNextQuestion();
    setTimeout(() => flushToStorage(false), 30);
  }, [pushTelemetry, setResponses, goToNextQuestion, flushToStorage]);

  const handleClearResponse = useCallback(() => {
    const qId = currentQuestionIdRef.current;
    if (!qId) return;
    const prevVal = responsesRef.current[qId]?.answer || '';

    pushTelemetry({
      type: 'answer_clear',
      questionId: qId,
      subject: activeSubjectRef.current,
      previousValue: prevVal,
    });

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
  }, [pushTelemetry, setResponses]);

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

    const now = Date.now();
    commitActiveQuestionElapsed(now);

    // Auto-commit active question if user selected an option right before hitting submit
    const activeQId = currentQuestionIdRef.current;
    const finalized: Record<string, QuestionResponse> = buildMergedResponses();
    if (activeQId && finalized[activeQId]) {
      const activeResp = { ...finalized[activeQId] };
      if (activeResp.answer.trim() !== '' && !activeResp.isAnswered) {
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
        onExamSubmitted(finalAttempt);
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
      <div className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden text-slate-900" id="pretest-panel">
        <div className="px-6 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight">{examConfig.examLabel} — Computer-Based Test</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Candidate: <span className="font-semibold text-white">{candidateName}</span> · Paper: <span className="font-semibold text-white">{test.name}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Back to Portal
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs">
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

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
          <button
            type="button"
            onClick={onExit}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!readInstructions}
            onClick={handleStartExam}
            className={`px-6 py-2 text-xs font-bold rounded-lg transition-colors ${
              readInstructions
                ? 'bg-[#1e3a8a] hover:bg-[#172554] text-white cursor-pointer'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            I am Ready to Begin
          </button>
        </div>
      </div>
    );
  }

  // MULTI-TAB CONFLICT BLOCKER
  if (multiTabConflict) {
    return (
      <div className="max-w-md mx-auto bg-white border border-red-200 rounded-xl shadow-lg p-8 text-center space-y-5 my-12 text-slate-900">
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
          <button
            type="button"
            onClick={() => {
              localStorage.setItem('jee_active_attempt_id', attemptIdRef.current);
              setMultiTabConflict(false);
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg cursor-pointer"
          >
            Resume Here
          </button>
          <button
            type="button"
            onClick={onExit}
            className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold text-xs rounded-lg cursor-pointer"
          >
            Exit
          </button>
        </div>
      </div>
    );
  }

  // ACTIVE CBT EXAM WORKSPACE
  return (
    <div
      className="w-full h-[calc(100vh-2rem)] min-h-[640px] flex flex-col bg-white border border-slate-300 rounded-lg shadow-xl overflow-hidden text-slate-900 select-none"
      id="cbt-engine-root"
    >
      {/* Top NTA Exam Header */}
      <div className="bg-[#1e293b] text-white px-4 py-2.5 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-amber-400 font-bold text-sm tracking-tight whitespace-nowrap">
            {examConfig.examLabel} CBT
          </span>
          <span className="hidden md:inline text-xs text-slate-300 truncate border-l border-slate-700 pl-3">
            {test.name}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsQuestionPaperModalOpen(true)}
            className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            Question Paper
          </button>
          <button
            type="button"
            onClick={() => setIsInstructionsModalOpen(true)}
            className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Instructions
          </button>
          {!isFullscreen && (
            <button
              type="button"
              onClick={enterFullscreen}
              aria-label="Enter fullscreen mode"
              className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-md text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenPauseModal}
            className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-slate-200 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Pause & Exit
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Left: Question Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-white relative">
          {/* Subject Tabs + Isolated Timer */}
          <div className="bg-slate-100 border-b border-slate-300 flex items-center justify-between gap-2 px-2 shrink-0">
            <div className="flex overflow-x-auto flex-nowrap" role="tablist" aria-label="Exam subjects">
              {subjects.map((sub) => {
                const isActive = activeSubject === sub;
                return (
                  <button
                    key={sub}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      const subQ = questionsBySubject[sub];
                      if (subQ && subQ.length > 0) handleVisitQuestion(subQ[0].id);
                    }}
                    className={`px-4 py-3 text-xs font-bold border-r border-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#1e3a8a] border-b-2 border-b-[#1e3a8a]'
                        : 'text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {sub}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 py-1 pr-1 shrink-0">
              {hasBonusQuestions && !bonusUnlocked && (
                <button
                  type="button"
                  disabled={!allMainAttempted}
                  onClick={() => {
                    setBonusUnlocked(true);
                    pushTelemetry({ type: 'bonus_unlocked' });
                  }}
                  title={
                    allMainAttempted
                      ? 'Unlock Bonus Section'
                      : 'Attempt all main questions to unlock Bonus Section'
                  }
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                    allMainAttempted
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer'
                      : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {allMainAttempted ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  Bonus ({test.questions.length - mainQuestions.length})
                </button>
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
          <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-bold text-sm text-slate-900 tabular-nums">
                Question {currentSubjectIndex}
              </span>
              <span className="text-slate-300">|</span>
              <div className="flex items-center gap-1.5">
                {sectionTypes.map((t) => {
                  const active = currentQuestion?.answerType === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        const target = activeSubjectQuestions.find((q) => q.answerType === t);
                        if (target) handleVisitQuestion(target.id);
                      }}
                      className={`px-2.5 py-1 rounded text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-blue-50 text-blue-700 border-blue-400'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {t === 'mcq' ? 'Section A · MCQ' : t === 'numerical' ? 'Section B · Numerical' : 'Subjective'}
                    </button>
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

            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-md px-1.5 py-0.5">
                <button
                  type="button"
                  onClick={() => setTextSize((s) => (s === 'lg' ? 'base' : 'sm'))}
                  aria-label="Decrease text size"
                  className="px-1.5 py-0.5 hover:bg-slate-100 rounded font-bold text-slate-700 cursor-pointer"
                >
                  A-
                </button>
                <button
                  type="button"
                  onClick={() => setTextSize((s) => (s === 'sm' ? 'base' : 'lg'))}
                  aria-label="Increase text size"
                  className="px-1.5 py-0.5 hover:bg-slate-100 rounded font-bold text-slate-700 cursor-pointer"
                >
                  A+
                </button>
              </div>
              <div className="flex items-center gap-1.5 font-mono tabular-nums">
                <span className="text-emerald-700 font-bold">+{activeQuestionMarks.pos}</span>
                <span className="text-slate-300">/</span>
                <span className="text-red-600 font-bold">−{activeQuestionMarks.neg}</span>
              </div>
            </div>
          </div>

          {/* Question Body & Options */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-white">
            {currentQuestion ? (
              <>
                <div className={`max-w-3xl text-slate-900 font-medium ${textSizeClass}`} id="active-question-body-wrapper">
                  <LatexRenderer text={currentQuestion.body} className="text-slate-900 select-text font-sans" />
                </div>

                <div className="border-t border-slate-200 pt-5 max-w-3xl">
                  {currentQuestion.answerType === 'mcq' && (
                    <div className="space-y-2.5" role="radiogroup" aria-label="Answer options">
                      {currentQuestion.options.map((opt, idx) => {
                        const isSelected = responses[currentQuestion.id]?.answer === opt.id;
                        return (
                          <label
                            key={opt.id}
                            className={`flex items-start gap-3 p-3.5 border rounded-lg cursor-pointer transition-colors ${
                              isSelected
                                ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                                : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 bg-white'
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
                        value={responses[currentQuestion.id]?.answer || ''}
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
                        value={responses[currentQuestion.id]?.answer || ''}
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
          <div className="bg-slate-50 border-t border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleMarkForReviewAndNext}
                className="px-4 py-2 border border-purple-300 text-purple-800 bg-purple-50 hover:bg-purple-100 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                Mark for Review & Next
              </button>
              <button
                type="button"
                onClick={handleClearResponse}
                className="px-4 py-2 border border-slate-300 text-slate-700 bg-white hover:bg-slate-100 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                Clear Response
              </button>
              <button
                type="button"
                onClick={goToPreviousQuestion}
                className="px-3.5 py-2 border border-slate-300 text-slate-700 bg-white hover:bg-slate-100 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setIsSidebarOpen((o) => !o)}
                className="lg:hidden px-3 py-2 border border-blue-300 text-blue-800 bg-blue-50 text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
              >
                <Grid className="w-3.5 h-3.5" />
                Palette
              </button>
            </div>

            <button
              type="button"
              onClick={handleSaveAndNext}
              className="px-6 py-2.5 bg-[#1e3a8a] hover:bg-[#172554] text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              Save & Next
              <ChevronRight className="w-4 h-4" />
            </button>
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
          <aside className="w-72 shrink-0 bg-[#e8eff7] border-l border-slate-300 p-4 flex flex-col gap-3 overflow-y-auto">
            <div className="bg-white p-3 rounded-lg border border-slate-200 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">{candidateName}</p>
                <p className="text-[11px] text-slate-500 truncate">{examConfig.examLabel}</p>
              </div>
            </div>

            <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-2">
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
              <div className="flex items-center gap-2 pt-1.5 border-t border-slate-100 text-[11px] font-semibold text-slate-700">
                <JeeShapeIcon type="ANSWERED_AND_MARKED_FOR_REVIEW" text={String(activeSectionStats.answeredMarked)} size="w-7 h-7" />
                <span>Answered & Marked (Evaluated)</span>
              </div>
            </div>

            <div className="bg-[#1e3a8a] text-white px-3 py-1.5 rounded text-xs font-bold flex items-center justify-between">
              <span className="truncate">{activeSubject}</span>
              <span className="text-[11px] text-blue-200 tabular-nums">{activeSubjectQuestions.length} Qs</span>
            </div>

            <div className="flex-1 overflow-y-auto bg-white p-3 rounded-lg border border-slate-200 min-h-[160px]">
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

            <button
              type="button"
              onClick={() => setIsSubmitModalOpen(true)}
              className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
            >
              Submit Examination
            </button>
          </aside>
        )}
      </div>

      {/* Submit Confirmation Modal */}
      {isSubmitModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-xl w-full p-6 space-y-4 text-slate-900">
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
                    await new Promise((resolve) => window.setTimeout(resolve, 350));
                    setIsSubmitModalOpen(false);
                    executeSubmission();
                  }}
                >
                  Slide to submit examination
                </GlassSlideToConfirm>
              </div>
              <div className="flex items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsSubmitModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-lg cursor-pointer"
                >
                  Return to Exam
                </button>
                <button
                  type="button"
                  data-testid="cbt-confirm-submit-btn"
                  onClick={() => {
                    setIsSubmitModalOpen(false);
                    executeSubmission();
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg cursor-pointer"
                >
                  Confirm Submit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom Iframe-Safe Pause & Exit Modal (replaces window.confirm) */}
      {isExitModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 text-slate-900">
            <h3 className="text-base font-bold">Pause Exam and Exit?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Your responses, remaining time, and question-level telemetry have been saved to IndexedDB. You can resume this exact session anytime from the portal.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleStayInExam}
                className="px-4 py-2 border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-lg cursor-pointer"
              >
                Stay in Exam
              </button>
              <button
                type="button"
                onClick={handleConfirmPauseAndExit}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg cursor-pointer"
              >
                Pause & Exit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Question Paper Modal */}
      {isQuestionPaperModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[85vh] flex flex-col text-slate-900">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex justify-between items-center rounded-t-xl">
              <h3 className="text-sm font-bold">Question Paper — {test.name}</h3>
              <button
                type="button"
                onClick={() => setIsQuestionPaperModalOpen(false)}
                aria-label="Close question paper"
                className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50">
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
              <button
                type="button"
                onClick={() => setIsQuestionPaperModalOpen(false)}
                className="px-5 py-2 bg-[#1e3a8a] text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Instructions Reference Modal */}
      {isInstructionsModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-2xl w-full p-6 space-y-4 text-slate-900">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold">{examConfig.examLabel} Rules & Marking</h3>
              <button
                type="button"
                onClick={() => setIsInstructionsModalOpen(false)}
                aria-label="Close instructions"
                className="p-1 hover:bg-slate-100 rounded text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs text-slate-700 space-y-2.5 leading-relaxed">
              <p><strong>Duration:</strong> {examConfig.durationMinutes} minutes</p>
              <p><strong>MCQ Marking:</strong> +{markingScheme.mcqPositive} correct / {markingScheme.mcqNegative} wrong</p>
              <p><strong>Numerical Marking:</strong> +{markingScheme.numericalPositive} correct / {markingScheme.numericalNoNegative ? 0 : markingScheme.numericalNegative} wrong</p>
              {examConfig.sectionalRulesNote && <p><strong>Notes:</strong> {examConfig.sectionalRulesNote}</p>}
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsInstructionsModalOpen(false)}
                className="px-5 py-2 bg-[#1e3a8a] text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CbtExamEngine;
