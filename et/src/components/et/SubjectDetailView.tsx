import React, { useState } from 'react';
import { ArrowLeft, CalendarDays, Pencil, Trash2 } from 'lucide-react';
import type {
  Exam,
  GradingScaleConfig,
  Semester,
  Subject,
  SubjectAssessment,
} from '../../types/et';
import {
  type RoundingMode,
  type SubjectAcademicSummary,
  formatCalculatedNumber,
} from '../../utils/calculations';
import { formatExamDate } from '../../utils/etStorage';
import { SubjectAssessmentsSection } from './SubjectAssessmentsSection';
import { SubjectIcon } from './SubjectIcon';

interface SubjectDetailViewProps {
  subject: Subject;
  subjectSummary: SubjectAcademicSummary;
  semesters: Semester[];
  gradingScale: GradingScaleConfig;
  decimals: 1 | 2 | 3;
  roundingMode: RoundingMode;
  linkedExams: Exam[];
  onBack: () => void;
  onEdit: (subject: Subject) => void;
  onDelete: (subjectId: string) => void;
  onChangeAssessments: (subjectId: string, assessments: SubjectAssessment[]) => void;
  onChangeSemester: (subjectId: string, semesterId: string | undefined) => void;
  onAddExamForSubject: (subjectId: string) => void;
  onOpenEditExam?: (exam: Exam) => void;
  onOpenInWeightedCalculator: (subjectId: string) => void;
  onOpenInFinalExamCalculator: (subject: Subject, summary: SubjectAcademicSummary) => void;
}

const STATUS_META: Record<
  SubjectAcademicSummary['status'],
  { label: string; className: string }
> = {
  'not-graded': {
    label: 'Not graded',
    className:
      'border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
  },
  'in-progress': {
    label: 'In progress',
    className:
      'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300',
  },
  graded: {
    label: 'Graded',
    className:
      'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300',
  },
  invalid: {
    label: 'Check weights',
    className:
      'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300',
  },
};

export function SubjectDetailView({
  subject,
  subjectSummary,
  semesters,
  gradingScale,
  decimals,
  roundingMode,
  linkedExams,
  onBack,
  onEdit,
  onDelete,
  onChangeAssessments,
  onChangeSemester,
  onAddExamForSubject,
  onOpenEditExam,
  onOpenInWeightedCalculator,
  onOpenInFinalExamCalculator,
}: SubjectDetailViewProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const trackedSemesters = semesters.filter((s) => s.kind === 'tracked');
  const statusInfo = STATUS_META[subjectSummary.status];
  const assessments = subject.assessments ?? [];

  return (
    <div className="space-y-6">
      {/* Top Navigation & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to subjects</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(subject)}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit</span>
          </button>

          {!confirmingDelete ? (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-300 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onDelete(subject.id)}
                className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-700 cursor-pointer"
              >
                Confirm delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Subject Header */}
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-start sm:justify-between dark:border-zinc-800">
        <div className="flex items-start gap-4">
          <div
            style={
              subject.color
                ? { backgroundColor: `${subject.color}18`, color: subject.color }
                : undefined
            }
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
          >
            <SubjectIcon icon={subject.icon} className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                {subject.name}
              </h1>
              <span
                data-testid="subject-detail-status"
                className={`rounded border px-2 py-0.5 text-[11px] font-medium ${statusInfo.className}`}
              >
                {statusInfo.label}
              </span>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
              {subject.teacherName ? <span>{subject.teacherName}</span> : <span>No teacher set</span>}
              {subject.creditHours !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{subject.creditHours} credit hours</span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Semester Assignment Switcher */}
        <div className="flex items-center gap-2 self-start sm:self-center">
          <label
            htmlFor="subject-detail-semester"
            className="text-xs font-medium text-zinc-500 dark:text-zinc-400"
          >
            Semester
          </label>
          <select
            id="subject-detail-semester"
            aria-label="Assigned semester"
            value={subject.semesterId ?? ''}
            onChange={(e) => onChangeSemester(subject.id, e.target.value || undefined)}
            className="rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-800 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <option value="">Unassigned</option>
            {trackedSemesters.map((sem) => (
              <option key={sem.id} value={sem.id}>
                {sem.name}
                {sem.isActive ? ' (Active)' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Live Grade, Target, & GPA Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Current grade</p>
          <p
            data-testid="subject-detail-current-grade"
            className="mt-2 font-display text-2xl font-semibold text-zinc-900 tabular-nums dark:text-zinc-100"
          >
            {subjectSummary.currentGrade !== null
              ? `${formatCalculatedNumber(subjectSummary.currentGrade, decimals, roundingMode)}%`
              : 'Not graded yet'}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {subjectSummary.currentGrade !== null
              ? `Across ${Number(subjectSummary.weightedResult.gradedWeight.toFixed(2))}% graded weight`
              : assessments.length > 0
                ? subjectSummary.gpaReason ?? 'Complete an assessment score to calculate'
                : 'Add assessments below to calculate'}
          </p>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Target grade</p>
          <p className="mt-2 font-display text-2xl font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
            {subject.targetGrade || 'Not set'}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {subject.targetGrade ? 'Personal target' : 'Set an optional target in Edit'}
          </p>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">GPA equivalent</p>
          <p
            data-testid="subject-detail-gpa"
            className="mt-2 font-display text-2xl font-semibold text-zinc-900 tabular-nums dark:text-zinc-100"
          >
            {subjectSummary.gpaPoints !== null && subjectSummary.gradeEntry
              ? `${formatCalculatedNumber(subjectSummary.gpaPoints, decimals, roundingMode)} (${subjectSummary.gradeEntry.label})`
              : 'Not available'}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {subjectSummary.gpaReason
              ? subjectSummary.gpaReason
              : subject.creditHours !== undefined
                ? `${subject.creditHours} credits · ${gradingScale.name}`
                : gradingScale.name}
          </p>
        </div>
      </div>

      {/* Assessment Breakdown & Notes / Exams */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <SubjectAssessmentsSection
          subjectName={subject.name}
          assessments={assessments}
          weightedResult={subjectSummary.weightedResult}
          decimals={decimals}
          roundingMode={roundingMode}
          onChangeAssessments={(next) => onChangeAssessments(subject.id, next)}
          onOpenInWeightedCalculator={() => onOpenInWeightedCalculator(subject.id)}
          onOpenInFinalExamCalculator={() => onOpenInFinalExamCalculator(subject, subjectSummary)}
        />

        {/* Notes & Linked Exams */}
        <div className="space-y-6">
          <section
            aria-label="Subject notes"
            className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Notes
              </h2>
              <button
                type="button"
                onClick={() => onEdit(subject)}
                className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
              >
                Edit notes
              </button>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
              {subject.notes || 'No notes added for this subject yet.'}
            </p>
          </section>

          <section
            aria-label="Subject exams"
            className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Exams
              </h2>
              <button
                type="button"
                onClick={() => onAddExamForSubject(subject.id)}
                className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
              >
                + Add exam
              </button>
            </div>
            {linkedExams.length === 0 ? (
              <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
                No exams linked to this subject yet.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-zinc-100 dark:divide-zinc-800">
                {linkedExams.map((exam) => (
                  <li key={exam.id} className="py-2">
                    <button
                      type="button"
                      onClick={() => onOpenEditExam?.(exam)}
                      className="flex w-full items-center justify-between gap-2 rounded py-0.5 text-left transition-colors hover:text-zinc-950 dark:hover:text-zinc-50 cursor-pointer"
                    >
                      <span className="inline-flex min-w-0 items-center gap-2 text-sm text-zinc-800 dark:text-zinc-200">
                        <CalendarDays className="h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
                        <span className={`truncate ${exam.completed ? 'line-through opacity-60' : ''}`}>
                          {exam.name}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                        {formatExamDate(exam.date)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
