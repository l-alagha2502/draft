import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Percent,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import type {
  CalculatorWorkspaceState,
  Subject,
  SubjectAssessment,
  WeightedAssessmentRow,
} from '../../../types/et';
import {
  type RoundingMode,
  type SubjectAcademicSummary,
  calculateFinalExam,
  calculateWeightedGrade,
  formatCalculatedNumber,
  roundValue,
} from '../../../utils/calculations';
import { createAssessment } from '../../../utils/etStorage';

interface WeightedGradeCalculatorProps {
  state: CalculatorWorkspaceState;
  onChangeState: (patch: Partial<CalculatorWorkspaceState>) => void;
  decimals: 1 | 2 | 3;
  roundingMode: RoundingMode;
  subjects?: Subject[];
  onChangeSubjectAssessments?: (subjectId: string, assessments: SubjectAssessment[]) => void;
  onViewSubject?: (subjectId: string) => void;
}

export function WeightedGradeCalculator({
  state,
  onChangeState,
  decimals,
  roundingMode,
  subjects = [],
  onChangeSubjectAssessments,
  onViewSubject,
}: WeightedGradeCalculatorProps) {
  const selectedSubject =
    state.selectedWeightedSubjectId && onChangeSubjectAssessments
      ? subjects.find((s) => s.id === state.selectedWeightedSubjectId) ?? null
      : null;

  const activeRows: (WeightedAssessmentRow | SubjectAssessment)[] = selectedSubject
    ? selectedSubject.assessments ?? []
    : state.weightedAssessments;

  const setActiveRows = (nextRows: WeightedAssessmentRow[]) => {
    if (selectedSubject && onChangeSubjectAssessments) {
      const normalized: SubjectAssessment[] = nextRows.map((row) =>
        'type' in row && typeof (row as SubjectAssessment).type === 'string'
          ? (row as SubjectAssessment)
          : createAssessment(row),
      );
      onChangeSubjectAssessments(selectedSubject.id, normalized);
    } else {
      onChangeState({ weightedAssessments: nextRows });
    }
  };

  const result = calculateWeightedGrade(activeRows);

  const handleAddAssessment = () => {
    const next = selectedSubject
      ? createAssessment()
      : {
          id: `assess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          name: '',
          weight: '',
          mode: 'percent' as const,
          scorePercent: '',
          pointsEarned: '',
          maxPoints: '',
          ungraded: false,
        };
    setActiveRows([...activeRows, next]);
  };

  const handleUpdateAssessment = (id: string, patch: Partial<WeightedAssessmentRow>) => {
    setActiveRows(activeRows.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const handleRemoveAssessment = (id: string) => {
    setActiveRows(activeRows.filter((a) => a.id !== id));
  };

  const isOver100 = result.totalDeclaredWeight > 100 + 1e-9;

  return (
    <div className="space-y-5">
      {/* Subject Link / Scratchpad Selector */}
      {subjects.length > 0 && onChangeSubjectAssessments && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-200/80 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
          <div className="flex flex-wrap items-center gap-2">
            <BookOpen className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
            <label
              htmlFor="weighted-subject-select"
              className="font-medium text-zinc-600 dark:text-zinc-400"
            >
              Working on:
            </label>
            <select
              id="weighted-subject-select"
              aria-label="Select subject for weighted grade calculator"
              value={selectedSubject?.id ?? ''}
              onChange={(e) =>
                onChangeState({
                  selectedWeightedSubjectId: e.target.value || null,
                })
              }
              className="rounded border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <option value="">Standalone scratchpad</option>
              {subjects.map((subj) => (
                <option key={subj.id} value={subj.id}>
                  {subj.name}
                </option>
              ))}
            </select>
          </div>

          {selectedSubject ? (
            <div className="flex items-center gap-3">
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Changes sync directly to subject assessments
              </span>
              {onViewSubject && (
                <button
                  type="button"
                  onClick={() => onViewSubject(selectedSubject.id)}
                  className="inline-flex items-center gap-1 font-medium text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-zinc-100 cursor-pointer"
                >
                  <span>Open subject</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>
          ) : (
            <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
              Scratchpad mode (select a subject to edit saved assessments)
            </span>
          )}
        </div>
      )}

      {/* Prominent 4-part result breakdown */}
      <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/50">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <Percent className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Current average</span>
            </p>
            <p
              data-testid="weighted-current-average"
              className="mt-1 font-display text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums dark:text-zinc-50"
            >
              {result.currentAverage !== null && result.status !== 'invalid'
                ? `${formatCalculatedNumber(result.currentAverage, decimals, roundingMode)}%`
                : '—'}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              Across {result.gradedWeight}% graded
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Earned toward final
            </p>
            <p
              data-testid="weighted-earned-contribution"
              className="mt-1 font-display text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums dark:text-zinc-50"
            >
              {result.status === 'valid'
                ? `${formatCalculatedNumber(result.earnedContribution, decimals, roundingMode)}%`
                : '—'}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              Out of 100% course total
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Remaining weight
            </p>
            <p
              data-testid="weighted-remaining-weight"
              className="mt-1 font-display text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums dark:text-zinc-50"
            >
              {!isOver100 ? `${Number(result.remainingWeight.toFixed(2))}%` : '—'}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              {result.ungradedWeight > 0 && result.unassignedWeight > 1e-6
                ? `${Number(result.ungradedWeight.toFixed(2))}% ungraded · ${Number(result.unassignedWeight.toFixed(2))}% unassigned`
                : result.ungradedWeight > 0
                  ? `${Number(result.ungradedWeight.toFixed(2))}% ungraded`
                  : result.unassignedWeight > 1e-6
                    ? `${Number(result.unassignedWeight.toFixed(2))}% unassigned`
                    : 'All work graded'}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Possible final range
            </p>
            <p className="mt-1 font-display text-lg font-semibold tracking-tight text-zinc-900 tabular-nums dark:text-zinc-50">
              {result.status === 'valid'
                ? `${formatCalculatedNumber(result.minPossibleFinal, decimals, roundingMode)}% – ${formatCalculatedNumber(result.maxPossibleFinal, decimals, roundingMode)}%`
                : '—'}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              {result.projectedFinal !== null && result.status === 'valid'
                ? `Projected pace: ${formatCalculatedNumber(result.projectedFinal, decimals, roundingMode)}%`
                : 'Assumes 0% to 100% remaining'}
            </p>
          </div>
        </div>

        {/* Weight allocation bar */}
        {activeRows.length > 0 && (
          <div className="mt-4 space-y-1.5 border-t border-zinc-200/80 pt-3 dark:border-zinc-800">
            <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>
                Declared weight: {Number(result.totalDeclaredWeight.toFixed(2))}% / 100%
              </span>
              <span>
                {result.gradedWeight}% graded · {result.ungradedWeight}% ungraded
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div className="flex h-full">
                <div
                  style={{
                    width: `${Math.min(100, result.gradedWeight)}%`,
                    backgroundColor: isOver100 ? '#dc2626' : 'var(--et-accent)',
                  }}
                  className="h-full"
                />
                {!isOver100 && result.ungradedWeight > 0 && (
                  <div
                    style={{ width: `${Math.min(100 - result.gradedWeight, result.ungradedWeight)}%` }}
                    className="h-full bg-zinc-400/50 dark:bg-zinc-600"
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Warning / Guidance Banner */}
      {result.message && result.status !== 'empty' && (
        <div
          role={result.status === 'invalid' ? 'alert' : 'status'}
          className={`flex items-start gap-2 rounded-md border px-3 py-2 text-xs ${
            result.status === 'invalid'
              ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300'
              : 'border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300'
          }`}
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{result.message}</span>
        </div>
      )}

      {/* Assessments list */}
      {activeRows.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-200 bg-zinc-50/50 px-4 py-10 text-center dark:border-zinc-800 dark:bg-zinc-950/30">
          <Percent className="h-6 w-6 text-zinc-400" aria-hidden="true" />
          <p className="mt-2 text-sm font-medium text-zinc-900 dark:text-zinc-100">
            No assessments added yet
          </p>
          <p className="mt-0.5 max-w-sm text-xs text-zinc-500 dark:text-zinc-400">
            Add assignments, quizzes, midterms, or finals with their weights. Ungraded items are never treated as zero.
          </p>
          <button
            type="button"
            onClick={handleAddAssessment}
            style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add assessment</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {activeRows.map((row, idx) => {
            const rowErr = result.rowErrors[row.id];
            return (
              <div
                key={row.id}
                className={`rounded-md border p-3 ${
                  rowErr
                    ? 'border-amber-300 bg-amber-50/30 dark:border-amber-900/60 dark:bg-amber-950/15'
                    : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950/40'
                }`}
              >
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.4fr)_96px_minmax(0,1.5fr)_auto] lg:items-end">
                  {/* Name */}
                  <div className="min-w-0">
                    <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                      Assessment
                    </label>
                    <input
                      type="text"
                      aria-label={`Assessment ${idx + 1} name`}
                      value={row.name}
                      onChange={(e) => handleUpdateAssessment(row.id, { name: e.target.value })}
                      placeholder={`e.g. ${idx === 0 ? 'Homework' : idx === 1 ? 'Midterm' : 'Final Exam'}`}
                      className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>

                  {/* Weight */}
                  <div className="min-w-0">
                    <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                      Weight (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      aria-label={`Assessment ${idx + 1} weight`}
                      value={row.weight}
                      onChange={(e) => handleUpdateAssessment(row.id, { weight: e.target.value })}
                      placeholder="20"
                      className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>

                  {/* Score input(s) */}
                  <div className="min-w-0">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                        {row.ungraded ? 'Status' : row.mode === 'percent' ? 'Score (%)' : 'Points (earned / max)'}
                      </span>
                      {!row.ungraded && (
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateAssessment(row.id, {
                              mode: row.mode === 'percent' ? 'points' : 'percent',
                            })
                          }
                          className="text-[11px] font-medium text-zinc-600 underline decoration-zinc-300 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
                        >
                          {row.mode === 'percent' ? 'Use points' : 'Use %'}
                        </button>
                      )}
                    </div>

                    {row.ungraded ? (
                      <div className="flex h-[34px] items-center truncate rounded-md border border-dashed border-zinc-200 bg-zinc-50 px-2.5 text-xs text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900/70 dark:text-zinc-400">
                        Not graded yet
                      </div>
                    ) : row.mode === 'percent' ? (
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        aria-label={`Assessment ${idx + 1} score percentage`}
                        value={row.scorePercent}
                        onChange={(e) =>
                          handleUpdateAssessment(row.id, { scorePercent: e.target.value })
                        }
                        placeholder="e.g. 88"
                        className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                      />
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          aria-label={`Assessment ${idx + 1} points earned`}
                          value={row.pointsEarned}
                          onChange={(e) =>
                            handleUpdateAssessment(row.id, { pointsEarned: e.target.value })
                          }
                          placeholder="Earned"
                          className="w-full rounded-md border border-zinc-200 bg-white px-2 py-1.5 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                        <span className="text-xs text-zinc-400">/</span>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          aria-label={`Assessment ${idx + 1} max points`}
                          value={row.maxPoints}
                          onChange={(e) =>
                            handleUpdateAssessment(row.id, { maxPoints: e.target.value })
                          }
                          placeholder="Max"
                          className="w-full rounded-md border border-zinc-200 bg-white px-2 py-1.5 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                      </div>
                    )}
                  </div>

                  {/* Ungraded toggle & delete */}
                  <div className="flex items-center justify-between gap-2 shrink-0 lg:justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateAssessment(row.id, { ungraded: !row.ungraded })
                      }
                      aria-pressed={row.ungraded}
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                        row.ungraded
                          ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-200 dark:bg-zinc-100 dark:text-zinc-900'
                          : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                      }`}
                    >
                      Ungraded
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveAssessment(row.id)}
                      aria-label={`Remove ${row.name.trim() || `Assessment ${idx + 1}`}`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                {rowErr && (
                  <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-300">{rowErr}</p>
                )}
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleAddAssessment}
              style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium hover:opacity-90 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add assessment</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveRows([])}
              className="rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
            >
              Clear assessments
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface FinalExamCalculatorProps {
  state: CalculatorWorkspaceState;
  onChangeState: (patch: Partial<CalculatorWorkspaceState>) => void;
  decimals: 1 | 2 | 3;
  roundingMode: RoundingMode;
  subjects?: Subject[];
  subjectSummaries?: Map<string, SubjectAcademicSummary>;
}

export function FinalExamCalculator({
  state,
  onChangeState,
  decimals,
  roundingMode,
  subjects = [],
  subjectSummaries,
}: FinalExamCalculatorProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [selectedLoaderId, setSelectedLoaderId] = useState('');
  const [loadedSubjectLabel, setLoadedSubjectLabel] = useState<string | null>(null);

  const loadableSubjects = subjects.filter((s) => {
    const summary = subjectSummaries?.get(s.id);
    return summary && summary.currentGrade !== null && summary.weightedResult.gradedWeight > 0;
  });

  const handleLoadFromSubject = (subjectId: string) => {
    setSelectedLoaderId(subjectId);
    if (!subjectId) {
      setLoadedSubjectLabel(null);
      return;
    }
    const subj = subjects.find((s) => s.id === subjectId);
    const summary = subjectSummaries?.get(subjectId);
    if (!subj || !summary || summary.currentGrade === null) return;

    const ungradedExam = (subj.assessments ?? []).find(
      (a) => a.ungraded && a.type === 'exam' && Number(a.weight) > 0,
    );
    const remainingWeight = summary.weightedResult.remainingWeight;
    const examWeight = ungradedExam
      ? Number(ungradedExam.weight)
      : remainingWeight > 0 && remainingWeight < 100
        ? remainingWeight
        : 25;

    const useContribution =
      remainingWeight > 0 &&
      remainingWeight < 100 &&
      Math.abs(remainingWeight - examWeight) < 1e-6;

    const parsedNumericTarget = subj.targetGrade
      ? Number(subj.targetGrade.replace('%', '').trim())
      : NaN;

    onChangeState({
      finalExamMode: useContribution ? 'weighted-contribution' : 'current-average',
      finalExamCurrentValue: useContribution
        ? Number(summary.weightedResult.earnedContribution.toFixed(2)).toString()
        : Number(summary.currentGrade.toFixed(2)).toString(),
      finalExamWeight: Number(examWeight.toFixed(2)).toString(),
      ...(Number.isFinite(parsedNumericTarget) &&
      parsedNumericTarget >= 0 &&
      parsedNumericTarget <= 100
        ? { finalExamTarget: String(parsedNumericTarget) }
        : {}),
    });
    setLoadedSubjectLabel(subj.name);
  };

  const result = calculateFinalExam({
    mode: state.finalExamMode,
    currentValue: state.finalExamCurrentValue,
    examWeight: state.finalExamWeight,
    targetGrade: state.finalExamTarget,
    hypotheticalScore: state.finalExamHypothetical,
  });

  return (
    <div className="space-y-5">
      {/* Load from Subject */}
      {loadableSubjects.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-200/80 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
          <div className="flex flex-wrap items-center gap-2">
            <BookOpen className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
            <label
              htmlFor="final-exam-subject-loader"
              className="font-medium text-zinc-600 dark:text-zinc-400"
            >
              Load from subject:
            </label>
            <select
              id="final-exam-subject-loader"
              aria-label="Prefill final exam calculator from subject"
              value={loadableSubjects.some((s) => s.id === selectedLoaderId) ? selectedLoaderId : ''}
              onChange={(e) => handleLoadFromSubject(e.target.value)}
              className="rounded border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <option value="">Manual entry</option>
              {loadableSubjects.map((subj) => {
                const summary = subjectSummaries?.get(subj.id);
                return (
                  <option key={subj.id} value={subj.id}>
                    {subj.name} (
                    {summary?.currentGrade !== null && summary?.currentGrade !== undefined
                      ? `${formatCalculatedNumber(summary.currentGrade, decimals, roundingMode)}%`
                      : ''}
                    )
                  </option>
                );
              })}
            </select>
          </div>
          {loadedSubjectLabel && (
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Prefilled from {loadedSubjectLabel} — edit any field below freely
            </span>
          )}
        </div>
      )}

      {/* Primary Inputs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="final-current-input"
            className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
          >
            {state.finalExamMode === 'current-average'
              ? 'Current grade (%)'
              : 'Current weighted points (%)'}
          </label>
          <input
            id="final-current-input"
            type="number"
            step="0.1"
            min="0"
            max="100"
            value={state.finalExamCurrentValue}
            onChange={(e) => onChangeState({ finalExamCurrentValue: e.target.value })}
            placeholder={state.finalExamMode === 'current-average' ? 'e.g. 84' : 'e.g. 54.5'}
            className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>

        <div>
          <label
            htmlFor="final-weight-input"
            className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
          >
            Final exam weight (%)
          </label>
          <input
            id="final-weight-input"
            type="number"
            step="0.1"
            min="0"
            max="100"
            value={state.finalExamWeight}
            onChange={(e) => onChangeState({ finalExamWeight: e.target.value })}
            placeholder="e.g. 25"
            className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>

        <div>
          <label
            htmlFor="final-target-input"
            className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
          >
            Desired course grade (%)
          </label>
          <input
            id="final-target-input"
            type="number"
            step="0.1"
            min="0"
            max="100"
            value={state.finalExamTarget}
            onChange={(e) => onChangeState({ finalExamTarget: e.target.value })}
            placeholder="e.g. 90"
            className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>
      </div>

      {/* Collapsible Advanced Input Mode */}
      <div>
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          aria-expanded={showAdvanced}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
        >
          {showAdvanced ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>Advanced options</span>
        </button>

        {showAdvanced && (
          <div className="mt-2.5 rounded-md border border-zinc-200 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/40">
            <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Completed work input type
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onChangeState({ finalExamMode: 'current-average' })}
                aria-pressed={state.finalExamMode === 'current-average'}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  state.finalExamMode === 'current-average'
                    ? 'border-zinc-900 bg-white text-zinc-900 dark:border-zinc-200 dark:bg-zinc-800 dark:text-zinc-100'
                    : 'border-zinc-200 bg-white text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400'
                }`}
              >
                Current average (%)
              </button>
              <button
                type="button"
                onClick={() => onChangeState({ finalExamMode: 'weighted-contribution' })}
                aria-pressed={state.finalExamMode === 'weighted-contribution'}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  state.finalExamMode === 'weighted-contribution'
                    ? 'border-zinc-900 bg-white text-zinc-900 dark:border-zinc-200 dark:bg-zinc-800 dark:text-zinc-100'
                    : 'border-zinc-200 bg-white text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400'
                }`}
              >
                Current weighted contribution (pts)
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              Use &ldquo;Current weighted contribution&rdquo; if entering earned percentage points directly (e.g. 54.5 out of 65 completed %).
            </p>
          </div>
        )}
      </div>

      {/* Prominent Result Display */}
      <div
        className={`rounded-lg border p-4 ${
          result.status === 'valid' && result.outcome === 'impossible'
            ? 'border-red-200 bg-red-50/60 dark:border-red-900/60 dark:bg-red-950/25'
            : result.status === 'valid' && result.outcome === 'achieved'
              ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/60 dark:bg-emerald-950/25'
              : result.status === 'invalid'
                ? 'border-red-200 bg-red-50/60 dark:border-red-900/60 dark:bg-red-950/25'
                : 'border-zinc-200 bg-zinc-50/70 dark:border-zinc-800 dark:bg-zinc-950/50'
        }`}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
              {result.outcome === 'achieved' ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              ) : result.outcome === 'impossible' || result.status === 'invalid' ? (
                <AlertCircle className="h-3.5 w-3.5 text-red-600 dark:text-red-400" aria-hidden="true" />
              ) : (
                <Target className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Required final exam score</span>
            </div>

            <div className="mt-1 flex items-baseline gap-2.5">
              <span
                data-testid="final-exam-required-score"
                className="font-display text-3xl font-semibold tracking-tight text-zinc-900 tabular-nums dark:text-zinc-50"
              >
                {result.status === 'valid' && result.requiredScore !== null
                  ? result.outcome === 'achieved'
                    ? '0%'
                    : result.outcome === 'impossible' &&
                        roundValue(result.requiredScore, decimals, roundingMode) <= 100
                      ? '> 100%'
                      : `${formatCalculatedNumber(result.requiredScore, decimals, roundingMode)}%`
                  : '—'}
              </span>
              {result.outcome === 'impossible' && (
                <span
                  data-testid="final-exam-impossible-badge"
                  className="text-xs font-semibold text-red-700 dark:text-red-300"
                >
                  Target impossible (&gt; 100%)
                </span>
              )}
              {result.outcome === 'achieved' && (
                <span
                  data-testid="final-exam-achieved-badge"
                  className="text-xs font-semibold text-emerald-700 dark:text-emerald-300"
                >
                  Already achieved
                </span>
              )}
            </div>

            <p
              data-testid="final-exam-message"
              className="mt-1 text-xs text-zinc-600 dark:text-zinc-400"
            >
              {result.status === 'valid' &&
              result.outcome === 'impossible' &&
              result.maxPossibleGrade !== null
                ? `This target is mathematically impossible without extra credit: scoring 100% on the exam yields ${formatCalculatedNumber(result.maxPossibleGrade, decimals, roundingMode)}% overall.`
                : result.status === 'valid' &&
                    result.outcome === 'achieved' &&
                    result.minPossibleGrade !== null
                  ? `Target already achieved: even scoring 0% on the exam keeps your overall grade at ${formatCalculatedNumber(result.minPossibleGrade, decimals, roundingMode)}%.`
                  : (result.message ??
                    `Completed weight: ${Number(result.completedWeight.toFixed(2))}% · Exam weight: ${Number(result.examWeight.toFixed(2))}%`)}
            </p>
          </div>

          {result.status === 'valid' &&
            result.minPossibleGrade !== null &&
            result.maxPossibleGrade !== null && (
              <div className="grid grid-cols-2 gap-4 border-t border-zinc-200/80 pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5 dark:border-zinc-800">
                <div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">If 0% on exam</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                    {formatCalculatedNumber(result.minPossibleGrade, decimals, roundingMode)}%
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">If 100% on exam</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                    {formatCalculatedNumber(result.maxPossibleGrade, decimals, roundingMode)}%
                  </p>
                </div>
              </div>
            )}
        </div>
      </div>

      {/* Hypothetical "What-if" simulator */}
      {result.status === 'valid' && (
        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950/40">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <label
                htmlFor="final-hypothetical-input"
                className="block text-xs font-medium text-zinc-800 dark:text-zinc-200"
              >
                What-if exam score simulator (%)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="final-hypothetical-input"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={state.finalExamHypothetical}
                  onChange={(e) => onChangeState({ finalExamHypothetical: e.target.value })}
                  placeholder="e.g. 85"
                  className="w-28 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[60, 75, 85, 95].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onChangeState({ finalExamHypothetical: String(preset) })}
                      className="rounded border border-zinc-200 bg-zinc-50 px-2 py-1 font-mono text-[11px] text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      {preset}%
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="sm:text-right">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Resulting course grade
              </p>
              <p
                data-testid="final-exam-whatif-result"
                className="font-display text-xl font-semibold text-zinc-900 tabular-nums dark:text-zinc-50"
              >
                {result.hypotheticalOverall !== null
                  ? `${formatCalculatedNumber(result.hypotheticalOverall, decimals, roundingMode)}%`
                  : '—'}
              </p>
            </div>
          </div>

          {result.hypotheticalError && (
            <p
              role="alert"
              data-testid="final-exam-whatif-error"
              className="mt-2 text-xs text-red-600 dark:text-red-400"
            >
              {result.hypotheticalError}
            </p>
          )}

          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-zinc-100 pt-3 sm:grid-cols-5 dark:border-zinc-800/80">
            {result.whatIfRows.map((item) => (
              <div
                key={item.examScore}
                className="rounded border border-zinc-100 bg-zinc-50/70 px-2 py-1.5 text-center dark:border-zinc-800 dark:bg-zinc-900/50"
              >
                <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
                  {item.examScore}% exam
                </p>
                <p className="mt-0.5 font-mono text-xs font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                  {formatCalculatedNumber(item.overallGrade, decimals, roundingMode)}%
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
