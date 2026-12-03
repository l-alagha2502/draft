import React from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Calculator,
  CalendarDays,
  GraduationCap,
  Layers,
  Percent,
  Plus,
  Target,
  TrendingUp,
} from 'lucide-react';
import type { CalculatorId, EtTab, Exam, Subject } from '../../types/et';
import {
  type RoundingMode,
  type SemesterGpaHistoryPoint,
  type SubjectAcademicSummary,
  type UnifiedCumulativeSummary,
  type UnifiedSemesterSummary,
  formatCalculatedNumber,
} from '../../utils/calculations';
import { formatDaysUntilLabel, formatExamDate, getDaysUntilExam } from '../../utils/etStorage';

export type SemesterGpaPoint = Omit<SemesterGpaHistoryPoint, 'id'> & { id?: string };

interface OverviewViewProps {
  subjects: Subject[];
  subjectSummaries: Map<string, SubjectAcademicSummary>;
  upcomingExams: Exam[];
  semesterGpaHistory?: SemesterGpaPoint[];
  activeSemesterSummary?: UnifiedSemesterSummary | null;
  cumulativeSummary?: UnifiedCumulativeSummary;
  maxGpa?: number;
  decimals?: 1 | 2 | 3;
  roundingMode?: RoundingMode;
  showQuickActions?: boolean;
  maxUpcomingExams?: number;
  onNavigateTab: (tab: EtTab) => void;
  onOpenCalculator: (calcId: CalculatorId) => void;
  onOpenSubject: (subjectId: string) => void;
  onOpenEditExam: (exam: Exam) => void;
  onOpenAddSubject: () => void;
  onOpenAddExam: () => void;
}

export function OverviewView({
  subjects,
  subjectSummaries,
  upcomingExams,
  semesterGpaHistory = [],
  activeSemesterSummary = null,
  cumulativeSummary,
  maxGpa = 4,
  decimals = 2,
  roundingMode = 'nearest',
  showQuickActions = true,
  maxUpcomingExams = 4,
  onNavigateTab,
  onOpenCalculator,
  onOpenSubject,
  onOpenEditExam,
  onOpenAddSubject,
  onOpenAddExam,
}: OverviewViewProps) {
  const isEmpty =
    subjects.length === 0 &&
    upcomingExams.length === 0 &&
    semesterGpaHistory.length === 0;
  const nextExams = upcomingExams.slice(0, maxUpcomingExams);
  const subjectById = new Map(subjects.map((s) => [s.id, s]));

  const gradedSubjects = subjects
    .map((subj) => {
      const summary = subjectSummaries.get(subj.id);
      return {
        subject: subj,
        summary,
        grade: summary?.currentGrade ?? null,
      };
    })
    .filter(
      (item): item is { subject: Subject; summary: SubjectAcademicSummary; grade: number } =>
        item.grade !== null && Number.isFinite(item.grade) && item.summary !== undefined,
    );

  const hasGpaHistory = semesterGpaHistory.length >= 1;
  const hasCumulativeGpa =
    cumulativeSummary?.status === 'valid' && cumulativeSummary.gpa !== null;
  const hasActiveSemesterGpa =
    activeSemesterSummary?.status === 'valid' && activeSemesterSummary.gpa !== null;

  return (
    <div className="space-y-7">
      {/* Page Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Overview
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Maximum customization, minimum effort — your academic summary at a glance.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAddSubject}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-sm font-medium text-zinc-800 whitespace-nowrap shrink-0 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add subject</span>
          </button>
          <button
            type="button"
            onClick={onOpenAddExam}
            style={
              isEmpty
                ? undefined
                : { backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }
            }
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              isEmpty
                ? 'border border-zinc-200 bg-white text-zinc-800 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800'
                : 'transition-opacity hover:opacity-90'
            }`}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add exam</span>
          </button>
        </div>
      </div>

      {/* Onboarding banner when completely empty */}
      {isEmpty && (
        <section
          aria-label="Getting started"
          className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl space-y-1">
              <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Welcome to Draft Exam Tools
              </h2>
              <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Start by adding your subjects and assessments to calculate live grades and GPA,
                schedule upcoming exams, or jump straight into a calculator.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenAddSubject}
                style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
                className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-opacity hover:opacity-90 cursor-pointer"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>Add your first subject</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('calculators')}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm font-medium text-zinc-800 whitespace-nowrap shrink-0 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <Calculator className="h-4 w-4" aria-hidden="true" />
                <span>Browse calculators</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* C. Academic Summary Cards */}
      <section aria-label="Academic summary">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onOpenCalculator('cumulative-gpa')}
            className="rounded-lg border border-zinc-200 bg-white p-4 text-left transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-700 cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Cumulative GPA</p>
              <GraduationCap className="h-4 w-4 text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
            </div>
            <p
              data-testid="overview-cumulative-gpa"
              className="mt-2 font-display text-lg font-medium text-zinc-900 tabular-nums dark:text-zinc-100"
            >
              {hasCumulativeGpa && cumulativeSummary?.gpa !== null
                ? `${formatCalculatedNumber(cumulativeSummary.gpa, decimals, roundingMode)} / ${formatCalculatedNumber(maxGpa, decimals, roundingMode)}`
                : 'Not calculated yet'}
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {hasCumulativeGpa && cumulativeSummary
                ? `${cumulativeSummary.includedSemesterCount} ${
                    cumulativeSummary.includedSemesterCount === 1 ? 'semester' : 'semesters'
                  } · ${Number(cumulativeSummary.totalCredits.toFixed(2))} credits`
                : 'Calculated once grades or semesters are added'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onOpenCalculator('semester-gpa')}
            className="rounded-lg border border-zinc-200 bg-white p-4 text-left transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-700 cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Current semester GPA
              </p>
              <Layers className="h-4 w-4 text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
            </div>
            <p
              data-testid="overview-semester-gpa"
              className="mt-2 font-display text-lg font-medium text-zinc-900 tabular-nums dark:text-zinc-100"
            >
              {hasActiveSemesterGpa && activeSemesterSummary?.gpa !== null
                ? `${formatCalculatedNumber(activeSemesterSummary.gpa, decimals, roundingMode)} / ${formatCalculatedNumber(maxGpa, decimals, roundingMode)}`
                : 'Not calculated yet'}
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {hasActiveSemesterGpa && activeSemesterSummary
                ? `${activeSemesterSummary.semester.name} · ${Number(activeSemesterSummary.credits.toFixed(2))} credits`
                : activeSemesterSummary
                  ? `${activeSemesterSummary.semester.name}: add credited grades`
                  : 'Set an active semester in Settings'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('subjects')}
            aria-label={
              subjects.length === 0
                ? 'Tracked subjects: No subjects yet. Open Subjects'
                : `Tracked subjects: ${subjects.length}. Open Subjects`
            }
            className="rounded-lg border border-zinc-200 bg-white p-4 text-left transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-700 cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Tracked subjects
              </p>
              <BookOpen className="h-4 w-4 text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
            </div>
            <p className="mt-2 font-display text-lg font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
              {subjects.length === 0 ? 'No subjects yet' : subjects.length}
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {subjects.length === 0
                ? 'Add a course to begin'
                : gradedSubjects.length > 0
                  ? `${gradedSubjects.length} of ${subjects.length} graded`
                  : subjects.length === 1
                    ? '1 active subject'
                    : `${subjects.length} active subjects`}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('exams')}
            aria-label={
              upcomingExams.length === 0
                ? 'Upcoming exams: No upcoming exams. Open Exams'
                : `Upcoming exams: ${upcomingExams.length}. Open Exams`
            }
            className="rounded-lg border border-zinc-200 bg-white p-4 text-left transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-700 cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Upcoming exams</p>
              <CalendarDays className="h-4 w-4 text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
            </div>
            <p className="mt-2 font-display text-lg font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
              {upcomingExams.length === 0 ? 'No upcoming exams' : upcomingExams.length}
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {upcomingExams.length === 0
                ? 'Schedule an exam date'
                : `Next: ${formatExamDate(upcomingExams[0].date)}`}
            </p>
          </button>
        </div>
      </section>

      {/* A & B: Compact Visuals (GPA Progress & Subject Performance) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* A. GPA Progress */}
        <section
          aria-label="GPA progress"
          className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70"
        >
          <div className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-3 dark:border-zinc-800/80">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                GPA progress
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenCalculator('cumulative-gpa')}
              className="text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
            >
              Cumulative GPA
            </button>
          </div>

          {hasGpaHistory ? (
            <div className="mt-4">
              <GpaLineChart
                data={semesterGpaHistory}
                maxGpa={maxGpa}
                decimals={decimals}
                roundingMode={roundingMode}
              />
              {semesterGpaHistory.length === 1 && (
                <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                  1 semester recorded — add another semester or grade another term to plot a trend line.
                </p>
              )}
            </div>
          ) : (
            <div className="mt-4 flex flex-col justify-between gap-4 rounded-md border border-dashed border-zinc-200 bg-zinc-50/60 p-4 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-zinc-950/40">
              <div className="flex items-start gap-3">
                <svg
                  width="56"
                  height="36"
                  viewBox="0 0 56 36"
                  fill="none"
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-zinc-300 dark:text-zinc-700"
                >
                  <line x1="4" y1="32" x2="52" y2="32" stroke="currentColor" strokeWidth="1.5" />
                  <line x1="4" y1="6" x2="4" y2="32" stroke="currentColor" strokeWidth="1.5" />
                  <path
                    d="M8 24 L20 18 L34 20 L48 10"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                    strokeLinecap="round"
                  />
                </svg>
                <div>
                  <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                    No semester GPA history yet
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                    Grade credited subjects or add historical semesters to chart your GPA progress.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenCalculator('cumulative-gpa')}
                className="inline-flex items-center gap-1 self-start rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 whitespace-nowrap shrink-0 hover:bg-zinc-100 sm:self-auto dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <span>Open Cumulative GPA</span>
              </button>
            </div>
          )}
        </section>

        {/* B. Subject Performance */}
        <section
          aria-label="Subject performance"
          className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70"
        >
          <div className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-3 dark:border-zinc-800/80">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Subject performance
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('subjects')}
              className="text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
            >
              Subjects
            </button>
          </div>

          {gradedSubjects.length > 0 ? (
            <div data-testid="overview-subject-performance" className="mt-4 space-y-2.5">
              {gradedSubjects.slice(0, 6).map(({ subject, summary, grade }) => {
                const clamped = Math.max(0, Math.min(100, grade));
                return (
                  <button
                    key={subject.id}
                    type="button"
                    onClick={() => onOpenSubject(subject.id)}
                    className="block w-full space-y-1 rounded px-1 py-0.5 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                        {subject.name}
                      </span>
                      <span className="shrink-0 font-mono text-zinc-600 tabular-nums dark:text-zinc-400">
                        {formatCalculatedNumber(grade, decimals, roundingMode)}%
                        {summary.gradeEntry ? ` (${summary.gradeEntry.label})` : ''}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                      <div
                        style={{
                          width: `${clamped}%`,
                          backgroundColor: subject.color || 'var(--et-accent)',
                        }}
                        className="h-full rounded-full transition-all"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mt-4 flex flex-col justify-between gap-4 rounded-md border border-dashed border-zinc-200 bg-zinc-50/60 p-4 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-zinc-950/40">
              <div className="flex items-start gap-3">
                <svg
                  width="56"
                  height="36"
                  viewBox="0 0 56 36"
                  fill="none"
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-zinc-300 dark:text-zinc-700"
                >
                  <line x1="4" y1="32" x2="52" y2="32" stroke="currentColor" strokeWidth="1.5" />
                  <rect x="10" y="18" width="8" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.25" strokeDasharray="2 2" />
                  <rect x="24" y="10" width="8" height="22" rx="1.5" stroke="currentColor" strokeWidth="1.25" strokeDasharray="2 2" />
                  <rect x="38" y="14" width="8" height="18" rx="1.5" stroke="currentColor" strokeWidth="1.25" strokeDasharray="2 2" />
                </svg>
                <div>
                  <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                    {subjects.length === 0
                      ? 'No subject grades yet'
                      : `${subjects.length} ${subjects.length === 1 ? 'subject' : 'subjects'} tracked without grades`}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                    {subjects.length === 0
                      ? 'Add subjects and record assessment scores to compare performance.'
                      : 'Open a subject and add graded assessments to display performance bars.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={subjects.length === 0 ? onOpenAddSubject : () => onNavigateTab('subjects')}
                className="inline-flex items-center gap-1 self-start rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 whitespace-nowrap shrink-0 hover:bg-zinc-100 sm:self-auto dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <span>{subjects.length === 0 ? 'Add subject' : 'View subjects'}</span>
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Bottom Split: D. Upcoming Exams Timeline & Quick Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* D. Upcoming exams */}
        <section
          aria-label="Upcoming exams"
          className={`rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70 ${
            showQuickActions ? 'lg:col-span-2' : 'lg:col-span-3'
          }`}
        >
          <div className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-3 dark:border-zinc-800/80">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Upcoming exams
              </h2>
            </div>
            {upcomingExams.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigateTab('exams')}
                className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
              >
                <span>View all</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {nextExams.length === 0 ? (
            <div className="flex flex-col items-start justify-between gap-4 py-8 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  No upcoming exams scheduled
                </p>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Add test dates to keep track of deadlines and stay ahead.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAddExam}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-sm font-medium text-zinc-800 whitespace-nowrap shrink-0 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add exam</span>
              </button>
            </div>
          ) : (
            <ol className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {nextExams.map((exam, index) => {
                const subject = exam.subjectId ? subjectById.get(exam.subjectId) : undefined;
                const daysLeft = getDaysUntilExam(exam.date);
                const isNext = index === 0;
                const dotColor = exam.color || subject?.color;

                return (
                  <li key={exam.id}>
                    <button
                      type="button"
                      onClick={() => onOpenEditExam(exam)}
                      className="flex w-full items-center justify-between gap-4 rounded py-3 text-left transition-colors hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 cursor-pointer"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span
                          aria-hidden="true"
                          style={
                            isNext
                              ? { backgroundColor: dotColor || 'var(--et-accent)' }
                              : dotColor
                                ? { backgroundColor: dotColor }
                                : undefined
                          }
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            !isNext && !dotColor ? 'bg-zinc-300 dark:bg-zinc-700' : ''
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                              {exam.name}
                            </p>
                            {isNext && (
                              <span
                                style={{ color: 'var(--et-accent-subtle-fg)' }}
                                className="text-[11px] font-semibold whitespace-nowrap shrink-0"
                              >
                                Next
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                            {subject && (
                              <>
                                <span>{subject.name}</span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}
                            <span className="tabular-nums">{formatExamDate(exam.date)}</span>
                            {exam.time && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">{exam.time}</span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-medium text-zinc-600 tabular-nums whitespace-nowrap shrink-0 dark:text-zinc-300">
                        {formatDaysUntilLabel(daysLeft)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {/* Quick actions */}
        {showQuickActions && (
          <section
            aria-label="Quick actions"
            className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70"
          >
            <h2 className="border-b border-zinc-100 pb-3 font-display text-sm font-semibold text-zinc-900 dark:border-zinc-800/80 dark:text-zinc-100">
              Quick actions
            </h2>
            <div className="mt-3 space-y-1.5">
              <button
                type="button"
                onClick={() => onOpenCalculator('semester-gpa')}
                className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5">
                  <GraduationCap className="h-4 w-4 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
                  <span>Calculate GPA</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onOpenCalculator('weighted-grade')}
                className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Percent className="h-4 w-4 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
                  <span>Calculate a grade</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onOpenCalculator('final-exam')}
                className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Target className="h-4 w-4 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
                  <span>Calculate required final score</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              </button>

              <div className="my-2 border-t border-zinc-100 dark:border-zinc-800/80" />

              <button
                type="button"
                onClick={onOpenAddSubject}
                className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5">
                  <BookOpen className="h-4 w-4 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
                  <span>Add a subject</span>
                </span>
                <Plus className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenAddExam}
                className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5">
                  <CalendarDays className="h-4 w-4 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
                  <span>Add an exam</span>
                </span>
                <Plus className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function GpaLineChart({
  data,
  maxGpa,
  decimals,
  roundingMode,
}: {
  data: SemesterGpaPoint[];
  maxGpa: number;
  decimals: 1 | 2 | 3;
  roundingMode: RoundingMode;
}) {
  const width = 440;
  const height = 156;
  const axisLeft = 28;
  const axisRight = width - 16;
  const plotPadLeft = 52;
  const plotPadRight = 34;
  const padTop = 24;
  const padBottom = 24;
  const plotWidth = width - plotPadLeft - plotPadRight;
  const plotHeight = height - padTop - padBottom;
  const scaleMax = Math.max(maxGpa, ...data.map((d) => d.gpa), 1);

  const points = data.map((point, i) => {
    const x =
      data.length === 1
        ? plotPadLeft + plotWidth / 2
        : plotPadLeft + (i / (data.length - 1)) * plotWidth;
    const clampedRatio = Math.max(0, Math.min(1, point.gpa / scaleMax));
    const y = padTop + plotHeight - clampedRatio * plotHeight;
    const formattedGpa = formatCalculatedNumber(point.gpa, decimals, roundingMode);
    const shortLabel = point.label.length > 14 ? `${point.label.slice(0, 13)}…` : point.label;
    return { ...point, x, y, formattedGpa, shortLabel, index: i };
  });

  const pathD =
    points.length >= 2
      ? points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ')
      : '';

  return (
    <svg
      data-testid="gpa-progress-chart"
      viewBox={`0 0 ${width} ${height}`}
      className="h-40 w-full"
      role="img"
      aria-label="Semester GPA progress chart"
    >
      {/* Top reference line */}
      <line
        x1={axisLeft}
        y1={padTop}
        x2={axisRight}
        y2={padTop}
        stroke="currentColor"
        strokeDasharray="2 3"
        className="text-zinc-200 dark:text-zinc-800"
      />
      <text
        x={axisLeft - 6}
        y={padTop + 3}
        textAnchor="end"
        className="fill-zinc-400 font-mono text-[9px] dark:fill-zinc-500"
      >
        {Number(scaleMax.toFixed(1))}
      </text>

      {/* Baseline */}
      <line
        x1={axisLeft}
        y1={padTop + plotHeight}
        x2={axisRight}
        y2={padTop + plotHeight}
        stroke="currentColor"
        className="text-zinc-200 dark:text-zinc-800"
      />
      <text
        x={axisLeft - 6}
        y={padTop + plotHeight + 3}
        textAnchor="end"
        className="fill-zinc-400 font-mono text-[9px] dark:fill-zinc-500"
      >
        0
      </text>

      {pathD && (
        <path
          data-testid="gpa-progress-line"
          d={pathD}
          fill="none"
          stroke="var(--et-accent)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {points.map((pt) => (
        <g
          key={pt.id || `${pt.label}-${pt.index}`}
          data-testid="gpa-history-point"
          data-label={pt.label}
          data-gpa={pt.formattedGpa}
        >
          <title>{`${pt.label}: ${pt.formattedGpa}`}</title>
          <circle cx={pt.x} cy={pt.y} r="4" fill="var(--et-accent)" />
          <text
            x={pt.x}
            y={Math.max(11, pt.y - 8)}
            textAnchor="middle"
            className="fill-zinc-700 font-mono text-[10px] font-medium dark:fill-zinc-200"
          >
            {pt.formattedGpa}
          </text>
          <text
            x={pt.x}
            y={height - 6}
            textAnchor="middle"
            className="fill-zinc-500 text-[10px] dark:fill-zinc-400"
          >
            {pt.shortLabel}
          </text>
        </g>
      ))}
    </svg>
  );
}
