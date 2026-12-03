import React, { useState } from 'react';
import { BookOpen, ChevronRight, Plus, Search, X } from 'lucide-react';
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
  computeSubjectAcademicSummary,
  formatCalculatedNumber,
} from '../../utils/calculations';
import { filterSubjects } from '../../utils/etStorage';
import { SubjectDetailView } from './SubjectDetailView';
import { SubjectIcon } from './SubjectIcon';

interface SubjectsViewProps {
  subjects: Subject[];
  subjectSummaries: Map<string, SubjectAcademicSummary>;
  semesters: Semester[];
  exams: Exam[];
  gradingScale: GradingScaleConfig;
  decimals: 1 | 2 | 3;
  roundingMode: RoundingMode;
  selectedSubjectId: string | null;
  onSelectSubject: (id: string | null) => void;
  onOpenAddSubject: () => void;
  onOpenEditSubject: (subject: Subject) => void;
  onDeleteSubject: (subjectId: string) => void;
  onChangeSubjectAssessments: (subjectId: string, assessments: SubjectAssessment[]) => void;
  onChangeSubjectSemester: (subjectId: string, semesterId: string | undefined) => void;
  onAddExamForSubject: (subjectId: string) => void;
  onOpenEditExam: (exam: Exam) => void;
  onOpenInWeightedCalculator: (subjectId: string) => void;
  onOpenInFinalExamCalculator: (subject: Subject, summary: SubjectAcademicSummary) => void;
}

export function SubjectsView({
  subjects,
  subjectSummaries,
  semesters,
  exams,
  gradingScale,
  decimals,
  roundingMode,
  selectedSubjectId,
  onSelectSubject,
  onOpenAddSubject,
  onOpenEditSubject,
  onDeleteSubject,
  onChangeSubjectAssessments,
  onChangeSubjectSemester,
  onAddExamForSubject,
  onOpenEditExam,
  onOpenInWeightedCalculator,
  onOpenInFinalExamCalculator,
}: SubjectsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [semesterFilter, setSemesterFilter] = useState<string>('all');

  const trackedSemesters = semesters.filter((s) => s.kind === 'tracked');
  const semesterById = new Map(semesters.map((s) => [s.id, s]));

  const activeSubject = selectedSubjectId
    ? subjects.find((s) => s.id === selectedSubjectId) ?? null
    : null;

  if (activeSubject) {
    const linkedExams = exams.filter((e) => e.subjectId === activeSubject.id);
    const summary =
      subjectSummaries.get(activeSubject.id) ??
      computeSubjectAcademicSummary(activeSubject, gradingScale);

    return (
      <SubjectDetailView
        subject={activeSubject}
        subjectSummary={summary}
        semesters={semesters}
        gradingScale={gradingScale}
        decimals={decimals}
        roundingMode={roundingMode}
        linkedExams={linkedExams}
        onBack={() => onSelectSubject(null)}
        onEdit={onOpenEditSubject}
        onDelete={(id) => {
          onDeleteSubject(id);
          onSelectSubject(null);
        }}
        onChangeAssessments={onChangeSubjectAssessments}
        onChangeSemester={onChangeSubjectSemester}
        onAddExamForSubject={onAddExamForSubject}
        onOpenEditExam={onOpenEditExam}
        onOpenInWeightedCalculator={onOpenInWeightedCalculator}
        onOpenInFinalExamCalculator={onOpenInFinalExamCalculator}
      />
    );
  }

  const bySearch = filterSubjects(subjects, searchQuery);
  const filtered = bySearch.filter((subj) => {
    if (semesterFilter === 'all') return true;
    if (semesterFilter === 'unassigned') return !subj.semesterId;
    return subj.semesterId === semesterFilter;
  });

  const hasUnassigned = subjects.some((s) => !s.semesterId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Subjects
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Manage courses, track assessment grades, credit hours, and semester assignments.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddSubject}
          style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
          className="inline-flex items-center gap-1.5 self-start rounded-md px-3.5 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-opacity hover:opacity-90 cursor-pointer sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add subject</span>
        </button>
      </div>

      {/* Search & Semester Filter */}
      {subjects.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search subjects"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search subjects, teachers, or notes..."
              className="w-full rounded-md border border-zinc-200 bg-white py-2 pr-9 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-600"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {(trackedSemesters.length > 0 || hasUnassigned) && (
            <div className="flex items-center gap-2">
              <label
                htmlFor="subjects-semester-filter"
                className="text-xs font-medium text-zinc-500 dark:text-zinc-400"
              >
                Semester
              </label>
              <select
                id="subjects-semester-filter"
                aria-label="Filter subjects by semester"
                value={semesterFilter}
                onChange={(e) => setSemesterFilter(e.target.value)}
                className="rounded-md border border-zinc-200 bg-white px-2.5 py-2 text-xs font-medium text-zinc-800 focus:border-zinc-400 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <option value="all">All semesters ({subjects.length})</option>
                {trackedSemesters.map((sem) => {
                  const count = subjects.filter((s) => s.semesterId === sem.id).length;
                  return (
                    <option key={sem.id} value={sem.id}>
                      {sem.name}
                      {sem.isActive ? ' (Active)' : ''} ({count})
                    </option>
                  );
                })}
                {hasUnassigned && (
                  <option value="unassigned">
                    Unassigned ({subjects.filter((s) => !s.semesterId).length})
                  </option>
                )}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Empty State or Grid */}
      {subjects.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-200 bg-white p-10 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
          <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-3 font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
            No subjects yet
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
            Add your first subject with just a name — optional details like teacher, credits, and
            assessments can be added anytime.
          </p>
          <button
            type="button"
            onClick={onOpenAddSubject}
            style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
            className="mt-5 inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add your first subject</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900/60">
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
            No subjects match your current filter
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSemesterFilter('all');
            }}
            className="mt-2 text-xs font-medium text-zinc-500 underline underline-offset-2 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((subject) => {
            const summary =
              subjectSummaries.get(subject.id) ??
              computeSubjectAcademicSummary(subject, gradingScale);
            const assignedSem = subject.semesterId
              ? semesterById.get(subject.semesterId)
              : undefined;

            const metaParts: string[] = [];
            if (assignedSem) metaParts.push(assignedSem.name);
            if (subject.creditHours !== undefined) metaParts.push(`${subject.creditHours} cr`);
            if (subject.teacherName) metaParts.push(subject.teacherName);

            return (
              <button
                key={subject.id}
                type="button"
                onClick={() => onSelectSubject(subject.id)}
                className="group flex flex-col justify-between rounded-lg border border-zinc-200 bg-white p-4 text-left transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-700 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      style={
                        subject.color
                          ? { backgroundColor: `${subject.color}18`, color: subject.color }
                          : undefined
                      }
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-300"
                    >
                      <SubjectIcon icon={subject.icon} className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {subject.name}
                      </h2>
                      <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                        {metaParts.length > 0 ? metaParts.join(' · ') : 'No additional details'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight
                    className="mt-1 h-4 w-4 shrink-0 text-zinc-300 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-500 dark:text-zinc-600 dark:group-hover:text-zinc-400"
                    aria-hidden="true"
                  />
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 text-xs text-zinc-500 dark:border-zinc-800/80 dark:text-zinc-400">
                  <span>
                    {summary.status === 'in-progress'
                      ? 'In progress'
                      : summary.status === 'graded'
                        ? 'Current grade'
                        : summary.status === 'invalid'
                          ? 'Check weights'
                          : 'Current grade'}
                  </span>
                  {summary.currentGrade !== null ? (
                    <span className="font-mono font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                      {formatCalculatedNumber(summary.currentGrade, decimals, roundingMode)}%
                      {summary.gradeEntry ? ` · ${summary.gradeEntry.label}` : ''}
                    </span>
                  ) : (
                    <span className="tabular-nums text-zinc-400 dark:text-zinc-500">
                      {summary.status === 'invalid' ? 'Invalid' : 'Not graded yet'}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
