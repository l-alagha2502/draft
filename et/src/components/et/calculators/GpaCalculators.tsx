import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  GraduationCap,
  Layers,
  Plus,
  RefreshCw,
  Settings2,
  Trash2,
} from 'lucide-react';
import type {
  CalculatorWorkspaceState,
  CumulativeSemesterRow,
  GradingScaleConfig,
  Semester,
  SemesterCourseRow,
  SemesterInput,
  Subject,
} from '../../../types/et';
import {
  type RoundingMode,
  type SubjectAcademicSummary,
  type UnifiedCumulativeSummary,
  type UnifiedSemesterSummary,
  calculateCumulativeFromPrevious,
  calculateCumulativeFromSemesters,
  calculateSemesterGpa,
  computeCumulativeFromUnifiedSemesters,
  computeSubjectAcademicSummary,
  formatCalculatedNumber,
} from '../../../utils/calculations';

interface SemesterGpaCalculatorProps {
  state: CalculatorWorkspaceState;
  onChangeState: (patch: Partial<CalculatorWorkspaceState>) => void;
  gradingScale: GradingScaleConfig;
  decimals: 1 | 2 | 3;
  roundingMode: RoundingMode;
  onOpenSettings: () => void;
  semesters?: Semester[];
  subjects?: Subject[];
  subjectSummaries?: Map<string, SubjectAcademicSummary>;
}

export function SemesterGpaCalculator({
  state,
  onChangeState,
  gradingScale,
  decimals,
  roundingMode,
  onOpenSettings,
  semesters = [],
  subjects = [],
  subjectSummaries,
}: SemesterGpaCalculatorProps) {
  const [loadedNote, setLoadedNote] = useState<string | null>(null);
  const result = calculateSemesterGpa(state.semesterCourses, gradingScale);

  const trackedSemestersWithSubjects = semesters.filter(
    (sem) => sem.kind === 'tracked' && subjects.some((s) => s.semesterId === sem.id),
  );

  const handleLoadSemesterCourses = (semesterId: string) => {
    if (!semesterId) {
      setLoadedNote(null);
      return;
    }
    const sem = semesters.find((s) => s.id === semesterId);
    const assigned = subjects.filter((s) => s.semesterId === semesterId);
    const rows: SemesterCourseRow[] = [];
    let skipped = 0;

    for (const subj of assigned) {
      const summary =
        subjectSummaries?.get(subj.id) ?? computeSubjectAcademicSummary(subj, gradingScale);
      if (
        subj.creditHours === undefined ||
        subj.creditHours <= 0 ||
        !summary.gradeEntry
      ) {
        skipped += 1;
        continue;
      }
      rows.push({
        id: `course_${subj.id}`,
        name: subj.name,
        creditHours: String(subj.creditHours),
        gradeId: summary.gradeEntry.id,
      });
    }

    if (rows.length > 0) {
      onChangeState({ semesterCourses: rows });
      setLoadedNote(
        skipped > 0
          ? `Loaded ${rows.length} credited & graded courses from ${sem?.name ?? 'semester'} (${skipped} skipped without credits or grades).`
          : `Loaded ${rows.length} courses from ${sem?.name ?? 'semester'}.`,
      );
    } else {
      setLoadedNote(
        `No courses in ${sem?.name ?? 'this semester'} have both credit hours and graded assessments yet.`,
      );
    }
  };

  const handleAddCourse = () => {
    const defaultGradeId = gradingScale.entries[0]?.id ?? '';
    const next: SemesterCourseRow = {
      id: `course_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      name: '',
      creditHours: '3',
      gradeId: defaultGradeId,
    };
    onChangeState({ semesterCourses: [...state.semesterCourses, next] });
  };

  const handleUpdateCourse = (id: string, patch: Partial<SemesterCourseRow>) => {
    onChangeState({
      semesterCourses: state.semesterCourses.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const handleRemoveCourse = (id: string) => {
    onChangeState({
      semesterCourses: state.semesterCourses.filter((c) => c.id !== id),
    });
  };

  const handleClearAll = () => {
    onChangeState({ semesterCourses: [] });
  };

  return (
    <div className="space-y-5">
      {/* Load from Saved Semester */}
      {trackedSemestersWithSubjects.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-200/80 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
          <div className="flex flex-wrap items-center gap-2">
            <BookOpen className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
            <label
              htmlFor="semester-gpa-loader"
              className="font-medium text-zinc-600 dark:text-zinc-400"
            >
              Load from semester:
            </label>
            <select
              id="semester-gpa-loader"
              aria-label="Load courses from saved semester"
              defaultValue=""
              onChange={(e) => handleLoadSemesterCourses(e.target.value)}
              className="rounded border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <option value="">Manual scratchpad</option>
              {trackedSemestersWithSubjects.map((sem) => (
                <option key={sem.id} value={sem.id}>
                  {sem.name}
                  {sem.isActive ? ' (Active)' : ''}
                </option>
              ))}
            </select>
          </div>
          {loadedNote && (
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">{loadedNote}</span>
          )}
        </div>
      )}

      {/* Prominent Result Summary */}
      <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/50">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Semester GPA</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span
                data-testid="semester-gpa-value"
                className="font-display text-3xl font-semibold tracking-tight text-zinc-900 tabular-nums dark:text-zinc-50"
              >
                {result.status === 'valid' && result.gpa !== null
                  ? formatCalculatedNumber(result.gpa, decimals, roundingMode)
                  : '—'}
              </span>
              <span className="text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
                / {formatCalculatedNumber(result.maxGpa, decimals, roundingMode)}
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {result.status === 'valid'
                ? 'Sum of (credit hours × grade points) ÷ total credit hours'
                : result.message}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-zinc-200/80 pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5 dark:border-zinc-800">
            <div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Credits</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                {Number(result.totalCredits.toFixed(2))}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Courses</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                {result.courseCount}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Quality pts</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                {result.status === 'valid'
                  ? formatCalculatedNumber(result.totalQualityPoints, decimals, roundingMode)
                  : '—'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Active Scale Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-200/80 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
        <span className="text-zinc-600 dark:text-zinc-400">
          Grading scale:{' '}
          <strong className="font-medium text-zinc-900 dark:text-zinc-100">
            {gradingScale.name}
          </strong>{' '}
          (Max {gradingScale.maxGpa})
        </span>
        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center gap-1 font-medium text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-zinc-100 cursor-pointer"
        >
          <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Customize scale</span>
        </button>
      </div>

      {/* Warning if scale changed and left unmapped grades */}
      {result.hasUnmappedGrades && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{result.message}</span>
        </div>
      )}

      {/* Course list */}
      {state.semesterCourses.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-200 bg-zinc-50/50 px-4 py-10 text-center dark:border-zinc-800 dark:bg-zinc-950/30">
          <BookOpen className="h-6 w-6 text-zinc-400" aria-hidden="true" />
          <p className="mt-2 text-sm font-medium text-zinc-900 dark:text-zinc-100">
            No courses added yet
          </p>
          <p className="mt-0.5 max-w-sm text-xs text-zinc-500 dark:text-zinc-400">
            Add your courses, credit hours, and grades to calculate your semester GPA instantly.
          </p>
          <button
            type="button"
            onClick={handleAddCourse}
            style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add course</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="hidden grid-cols-12 gap-2 px-1 text-[11px] font-medium text-zinc-500 sm:grid dark:text-zinc-400">
            <span className="col-span-5">Course name</span>
            <span className="col-span-3">Credit hours</span>
            <span className="col-span-3">Grade</span>
            <span className="col-span-1 text-right">Remove</span>
          </div>

          <div className="space-y-2">
            {state.semesterCourses.map((course, idx) => {
              const rowErr = result.rowErrors[course.id];
              const isUnmapped =
                course.gradeId !== '' && !gradingScale.entries.some((e) => e.id === course.gradeId);

              return (
                <div
                  key={course.id}
                  className={`rounded-md border p-2.5 ${
                    rowErr
                      ? 'border-amber-300 bg-amber-50/30 dark:border-amber-900/60 dark:bg-amber-950/15'
                      : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950/40'
                  }`}
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center">
                    <div className="sm:col-span-5">
                      <label className="mb-0.5 block text-[11px] text-zinc-500 sm:hidden">
                        Course name
                      </label>
                      <input
                        type="text"
                        aria-label={`Course ${idx + 1} name`}
                        value={course.name}
                        onChange={(e) => handleUpdateCourse(course.id, { name: e.target.value })}
                        placeholder={`Course ${idx + 1} (e.g. Calculus I)`}
                        className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-0.5 block text-[11px] text-zinc-500 sm:hidden">
                        Credit hours
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        aria-label={`Course ${idx + 1} credit hours`}
                        value={course.creditHours}
                        onChange={(e) =>
                          handleUpdateCourse(course.id, { creditHours: e.target.value })
                        }
                        placeholder="e.g. 3"
                        className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-0.5 block text-[11px] text-zinc-500 sm:hidden">
                        Grade
                      </label>
                      <select
                        aria-label={`Course ${idx + 1} grade`}
                        value={isUnmapped ? '' : course.gradeId}
                        onChange={(e) => handleUpdateCourse(course.id, { gradeId: e.target.value })}
                        className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                      >
                        <option value="" disabled>
                          Select grade...
                        </option>
                        {gradingScale.entries.map((entry) => (
                          <option key={entry.id} value={entry.id}>
                            {entry.label} ({entry.gradePoints})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex justify-end sm:col-span-1">
                      <button
                        type="button"
                        onClick={() => handleRemoveCourse(course.id)}
                        aria-label={`Remove ${course.name.trim() || `Course ${idx + 1}`}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  {rowErr && (
                    <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-300">
                      {rowErr}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleAddCourse}
              style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium hover:opacity-90 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add course</span>
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              className="rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
            >
              Clear courses
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface CumulativeGpaCalculatorProps {
  state: CalculatorWorkspaceState;
  onChangeState: (patch: Partial<CalculatorWorkspaceState>) => void;
  gradingScale: GradingScaleConfig;
  decimals: 1 | 2 | 3;
  roundingMode: RoundingMode;
  semesters?: Semester[];
  semesterSummaries?: UnifiedSemesterSummary[];
  unifiedCumulative?: UnifiedCumulativeSummary;
  onAddSemester?: (input: SemesterInput) => void;
  onUpdateSemester?: (id: string, patch: Partial<Semester>) => void;
  onDeleteSemester?: (id: string) => void;
}

export function CumulativeGpaCalculator({
  state,
  onChangeState,
  gradingScale,
  decimals,
  roundingMode,
  semesters,
  semesterSummaries,
  unifiedCumulative,
  onAddSemester,
  onUpdateSemester,
  onDeleteSemester,
}: CumulativeGpaCalculatorProps) {
  const isUnified = Boolean(semesters && semesterSummaries && onAddSemester && onUpdateSemester && onDeleteSemester);
  const semesterResult = calculateSemesterGpa(state.semesterCourses, gradingScale);

  const priorUnified = semesterSummaries
    ? computeCumulativeFromUnifiedSemesters(semesterSummaries, { excludeActiveSemester: true })
    : null;
  const activeUnified = semesterSummaries?.find((s) => s.semester.isActive);

  const canSyncPrevious =
    Boolean(priorUnified?.status === 'valid' && priorUnified.gpa !== null) ||
    Boolean(activeUnified?.status === 'valid' && activeUnified.gpa !== null);

  const handleSyncFromSaved = () => {
    const patch: Partial<CalculatorWorkspaceState> = {};
    if (priorUnified && priorUnified.status === 'valid' && priorUnified.gpa !== null) {
      patch.cumulativePreviousGpa = priorUnified.gpa.toFixed(decimals);
      patch.cumulativePreviousCredits = String(Number(priorUnified.totalCredits.toFixed(2)));
    }
    if (activeUnified && activeUnified.status === 'valid' && activeUnified.gpa !== null) {
      patch.cumulativeCurrentGpa = activeUnified.gpa.toFixed(decimals);
      patch.cumulativeCurrentCredits = String(Number(activeUnified.credits.toFixed(2)));
    }
    onChangeState(patch);
  };

  const legacySemestersResult = calculateCumulativeFromSemesters(
    state.cumulativeSemesters,
    gradingScale.maxGpa,
  );

  const result =
    state.cumulativeMode === 'previous-gpa'
      ? calculateCumulativeFromPrevious({
          previousGpa: state.cumulativePreviousGpa,
          previousCredits: state.cumulativePreviousCredits,
          currentGpa: state.cumulativeCurrentGpa,
          currentCredits: state.cumulativeCurrentCredits,
          maxGpa: gradingScale.maxGpa,
        })
      : isUnified && unifiedCumulative
        ? {
            status: unifiedCumulative.status,
            gpa: unifiedCumulative.gpa,
            totalCredits: unifiedCumulative.totalCredits,
            totalQualityPoints: unifiedCumulative.totalQualityPoints,
            entryCount: unifiedCumulative.includedSemesterCount,
            message: unifiedCumulative.message,
            rowErrors: {} as Record<string, string>,
          }
        : legacySemestersResult;

  const handleAddHistoricalSemester = () => {
    if (onAddSemester) {
      const histCount = (semesters ?? []).filter((s) => s.kind === 'historical').length;
      onAddSemester({
        name: `Previous term ${histCount + 1}`,
        kind: 'historical',
        isActive: false,
        historicalGpa: '',
        historicalCredits: '',
      });
    } else {
      const next: CumulativeSemesterRow = {
        id: `sem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        label: `Semester ${state.cumulativeSemesters.length + 1}`,
        gpa: '',
        credits: '',
      };
      onChangeState({ cumulativeSemesters: [...state.cumulativeSemesters, next] });
    }
  };

  const handleUpdateLegacySemester = (id: string, patch: Partial<CumulativeSemesterRow>) => {
    onChangeState({
      cumulativeSemesters: state.cumulativeSemesters.map((s) =>
        s.id === id ? { ...s, ...patch } : s,
      ),
    });
  };

  const handleRemoveLegacySemester = (id: string) => {
    onChangeState({
      cumulativeSemesters: state.cumulativeSemesters.filter((s) => s.id !== id),
    });
  };

  const trackedSummaries = (semesterSummaries ?? []).filter(
    (item) => item.semester.kind === 'tracked',
  );
  const historicalSummaries = (semesterSummaries ?? []).filter(
    (item) => item.semester.kind === 'historical',
  );

  return (
    <div className="space-y-5">
      {/* Mode toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Cumulative GPA calculation method"
          className="inline-flex rounded-md border border-zinc-200 bg-zinc-100 p-0.5 dark:border-zinc-800 dark:bg-zinc-950"
        >
          <button
            type="button"
            onClick={() => onChangeState({ cumulativeMode: 'previous-gpa' })}
            aria-pressed={state.cumulativeMode === 'previous-gpa'}
            className={`rounded px-3 py-1.5 text-xs font-medium cursor-pointer ${
              state.cumulativeMode === 'previous-gpa'
                ? 'bg-white text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            Previous GPA + Current
          </button>
          <button
            type="button"
            onClick={() => onChangeState({ cumulativeMode: 'previous-semesters' })}
            aria-pressed={state.cumulativeMode === 'previous-semesters'}
            className={`rounded px-3 py-1.5 text-xs font-medium cursor-pointer ${
              state.cumulativeMode === 'previous-semesters'
                ? 'bg-white text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            Previous semesters
          </button>
        </div>

        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          Active scale: {gradingScale.name} (Max {gradingScale.maxGpa})
        </span>
      </div>

      {/* Prominent Result Summary */}
      <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/50">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cumulative GPA</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span
                data-testid="cumulative-gpa-value"
                className="font-display text-3xl font-semibold tracking-tight text-zinc-900 tabular-nums dark:text-zinc-50"
              >
                {result.status === 'valid' && result.gpa !== null
                  ? formatCalculatedNumber(result.gpa, decimals, roundingMode)
                  : '—'}
              </span>
              <span className="text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
                / {formatCalculatedNumber(gradingScale.maxGpa, decimals, roundingMode)}
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {result.status === 'valid'
                ? isUnified && state.cumulativeMode === 'previous-semesters' && unifiedCumulative
                  ? `Credit-weighted average across ${unifiedCumulative.includedSemesterCount} included ${
                      unifiedCumulative.includedSemesterCount === 1 ? 'semester' : 'semesters'
                    }`
                  : 'Credit-weighted average across all included terms'
                : result.message}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-zinc-200/80 pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5 dark:border-zinc-800">
            <div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Total credits</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                {result.status === 'valid' ? Number(result.totalCredits.toFixed(2)) : '—'}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Quality pts</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                {result.status === 'valid'
                  ? formatCalculatedNumber(result.totalQualityPoints, decimals, roundingMode)
                  : '—'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Method 1: Previous GPA + Current */}
      {state.cumulativeMode === 'previous-gpa' ? (
        <div className="space-y-4">
          {canSyncPrevious && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-200/80 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
              <span className="text-zinc-600 dark:text-zinc-400">
                Auto-fill prior semesters and active term without double-counting:
              </span>
              <button
                type="button"
                onClick={handleSyncFromSaved}
                className="inline-flex items-center gap-1.5 rounded border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-medium text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>Sync saved semesters</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cum-prev-gpa"
                className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Previous cumulative GPA
              </label>
              <input
                id="cum-prev-gpa"
                type="number"
                step="0.01"
                min="0"
                max={gradingScale.maxGpa}
                value={state.cumulativePreviousGpa}
                onChange={(e) => onChangeState({ cumulativePreviousGpa: e.target.value })}
                placeholder={`e.g. ${(gradingScale.maxGpa * 0.88).toFixed(2)}`}
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>

            <div>
              <label
                htmlFor="cum-prev-credits"
                className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Previously completed credits
              </label>
              <input
                id="cum-prev-credits"
                type="number"
                step="0.5"
                min="0"
                value={state.cumulativePreviousCredits}
                onChange={(e) => onChangeState({ cumulativePreviousCredits: e.target.value })}
                placeholder="e.g. 45"
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label
                  htmlFor="cum-curr-gpa"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Current semester GPA
                </label>
                {semesterResult.status === 'valid' && semesterResult.gpa !== null && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeState({
                        cumulativeCurrentGpa: semesterResult.gpa!.toFixed(decimals),
                        cumulativeCurrentCredits: String(semesterResult.totalCredits),
                      })
                    }
                    className="text-[11px] font-medium text-zinc-600 underline decoration-zinc-300 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
                  >
                    Use Semester Calc ({formatCalculatedNumber(semesterResult.gpa, decimals, roundingMode)})
                  </button>
                )}
              </div>
              <input
                id="cum-curr-gpa"
                type="number"
                step="0.01"
                min="0"
                max={gradingScale.maxGpa}
                value={state.cumulativeCurrentGpa}
                onChange={(e) => onChangeState({ cumulativeCurrentGpa: e.target.value })}
                placeholder={`e.g. ${(gradingScale.maxGpa * 0.92).toFixed(2)}`}
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>

            <div>
              <label
                htmlFor="cum-curr-credits"
                className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Current semester credits
              </label>
              <input
                id="cum-curr-credits"
                type="number"
                step="0.5"
                min="0"
                value={state.cumulativeCurrentCredits}
                onChange={(e) => onChangeState({ cumulativeCurrentCredits: e.target.value })}
                placeholder="e.g. 15"
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>
          </div>

          {result.status === 'invalid' && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{result.message}</span>
            </div>
          )}
        </div>
      ) : isUnified ? (
        /* Unified Method 2: Recorded semesters + Live Tracked Semesters */
        <div className="space-y-4">
          {trackedSummaries.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Tracked semesters (auto-calculated from subjects)
                </p>
                <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                  Included automatically once graded
                </span>
              </div>
              <div className="space-y-1.5">
                {trackedSummaries.map((item) => (
                  <div
                    key={item.semester.id}
                    data-testid={`unified-tracked-sem-${item.semester.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950/40"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {item.semester.name}
                      </span>
                      {item.semester.isActive && (
                        <span
                          style={{
                            backgroundColor: 'var(--et-accent-subtle)',
                            color: 'var(--et-accent-subtle-fg)',
                          }}
                          className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
                        >
                          Active
                        </span>
                      )}
                    </div>
                    {item.status === 'valid' && item.gpa !== null ? (
                      <span className="font-mono font-medium text-zinc-800 tabular-nums dark:text-zinc-200">
                        {formatCalculatedNumber(item.gpa, decimals, roundingMode)} GPA ·{' '}
                        {Number(item.credits.toFixed(2))} cr
                      </span>
                    ) : (
                      <span className="text-zinc-400 dark:text-zinc-500">
                        {item.subjectCount === 0
                          ? 'No subjects assigned'
                          : 'Waiting for credited grades'}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Historical semesters
              </p>
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                Synced with Overview chart &amp; Settings
              </span>
            </div>

            {historicalSummaries.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-200 bg-zinc-50/50 px-4 py-6 text-center dark:border-zinc-800 dark:bg-zinc-950/30">
                <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  No past semester records added yet
                </p>
                <p className="mt-0.5 max-w-sm text-[11px] text-zinc-500 dark:text-zinc-400">
                  Add completed terms below to include them in your cumulative GPA and GPA history chart.
                </p>
                <button
                  type="button"
                  onClick={handleAddHistoricalSemester}
                  style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium hover:opacity-90 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add historical semester</span>
                </button>
              </div>
            ) : (
              <>
                <div className="hidden grid-cols-12 gap-2 px-1 text-[11px] font-medium text-zinc-500 sm:grid dark:text-zinc-400">
                  <span className="col-span-5">Semester</span>
                  <span className="col-span-3">GPA (0–{gradingScale.maxGpa})</span>
                  <span className="col-span-3">Credits</span>
                  <span className="col-span-1 text-right">Remove</span>
                </div>

                <div className="space-y-2">
                  {historicalSummaries.map((item, idx) => {
                    const sem = item.semester;
                    const rowErr = item.status === 'invalid' || item.status === 'incomplete' ? item.message : undefined;
                    return (
                      <div
                        key={sem.id}
                        className={`rounded-md border p-2.5 ${
                          rowErr
                            ? 'border-amber-300 bg-amber-50/30 dark:border-amber-900/60 dark:bg-amber-950/15'
                            : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950/40'
                        }`}
                      >
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center">
                          <div className="sm:col-span-5">
                            <label className="mb-0.5 block text-[11px] text-zinc-500 sm:hidden">
                              Semester
                            </label>
                            <input
                              type="text"
                              aria-label={`Semester ${idx + 1} label`}
                              value={sem.name}
                              onChange={(e) =>
                                onUpdateSemester?.(sem.id, { name: e.target.value })
                              }
                              placeholder={`Semester ${idx + 1}`}
                              className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="mb-0.5 block text-[11px] text-zinc-500 sm:hidden">
                              GPA
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              max={gradingScale.maxGpa}
                              aria-label={`Semester ${idx + 1} GPA`}
                              value={sem.historicalGpa ?? ''}
                              onChange={(e) =>
                                onUpdateSemester?.(sem.id, { historicalGpa: e.target.value })
                              }
                              placeholder="e.g. 3.60"
                              className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="mb-0.5 block text-[11px] text-zinc-500 sm:hidden">
                              Credits
                            </label>
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              aria-label={`Semester ${idx + 1} credits`}
                              value={sem.historicalCredits ?? ''}
                              onChange={(e) =>
                                onUpdateSemester?.(sem.id, { historicalCredits: e.target.value })
                              }
                              placeholder="e.g. 15"
                              className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                            />
                          </div>
                          <div className="flex justify-end sm:col-span-1">
                            <button
                              type="button"
                              onClick={() => onDeleteSemester?.(sem.id)}
                              aria-label={`Remove ${sem.name.trim() || `Semester ${idx + 1}`}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                        {rowErr && (
                          <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-300">
                            {rowErr}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleAddHistoricalSemester}
                  style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
                  className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium hover:opacity-90 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add historical semester</span>
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        /* Standalone fallback when unified semester props are omitted */
        <div className="space-y-3">
          {state.cumulativeSemesters.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-200 bg-zinc-50/50 px-4 py-8 text-center dark:border-zinc-800 dark:bg-zinc-950/30">
              <Layers className="h-6 w-6 text-zinc-400" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                No semester entries yet
              </p>
              <p className="mt-0.5 max-w-sm text-xs text-zinc-500 dark:text-zinc-400">
                Add each semester’s GPA and credit hours to compute your cumulative GPA.
              </p>
              <button
                type="button"
                onClick={handleAddHistoricalSemester}
                style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
                className="mt-4 inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium hover:opacity-90 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add semester</span>
              </button>
            </div>
          ) : (
            <>
              <div className="hidden grid-cols-12 gap-2 px-1 text-[11px] font-medium text-zinc-500 sm:grid dark:text-zinc-400">
                <span className="col-span-5">Semester</span>
                <span className="col-span-3">GPA (0–{gradingScale.maxGpa})</span>
                <span className="col-span-3">Credits</span>
                <span className="col-span-1 text-right">Remove</span>
              </div>

              <div className="space-y-2">
                {state.cumulativeSemesters.map((sem, idx) => {
                  const rowErr = legacySemestersResult.rowErrors[sem.id];
                  return (
                    <div
                      key={sem.id}
                      className={`rounded-md border p-2.5 ${
                        rowErr
                          ? 'border-amber-300 bg-amber-50/30 dark:border-amber-900/60 dark:bg-amber-950/15'
                          : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950/40'
                      }`}
                    >
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center">
                        <div className="sm:col-span-5">
                          <input
                            type="text"
                            aria-label={`Semester ${idx + 1} label`}
                            value={sem.label}
                            onChange={(e) =>
                              handleUpdateLegacySemester(sem.id, { label: e.target.value })
                            }
                            placeholder={`Semester ${idx + 1}`}
                            className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            max={gradingScale.maxGpa}
                            aria-label={`Semester ${idx + 1} GPA`}
                            value={sem.gpa}
                            onChange={(e) =>
                              handleUpdateLegacySemester(sem.id, { gpa: e.target.value })
                            }
                            placeholder="e.g. 3.60"
                            className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            aria-label={`Semester ${idx + 1} credits`}
                            value={sem.credits}
                            onChange={(e) =>
                              handleUpdateLegacySemester(sem.id, { credits: e.target.value })
                            }
                            placeholder="e.g. 15"
                            className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                          />
                        </div>
                        <div className="flex justify-end sm:col-span-1">
                          <button
                            type="button"
                            onClick={() => handleRemoveLegacySemester(sem.id)}
                            aria-label={`Remove ${sem.label.trim() || `Semester ${idx + 1}`}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      {rowErr && (
                        <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-300">
                          {rowErr}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleAddHistoricalSemester}
                style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium hover:opacity-90 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add semester</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
