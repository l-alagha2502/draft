import React, { useState } from 'react';
import { AlertCircle, Calculator, FileText, Plus, Target, Trash2 } from 'lucide-react';
import type {
  AssessmentType,
  SubjectAssessment,
} from '../../types/et';
import {
  type RoundingMode,
  type WeightedGradeResult,
  formatCalculatedNumber,
} from '../../utils/calculations';
import { ASSESSMENT_TYPE_OPTIONS, createAssessment } from '../../utils/etStorage';

interface SubjectAssessmentsSectionProps {
  subjectName: string;
  assessments: SubjectAssessment[];
  weightedResult: WeightedGradeResult;
  decimals: 1 | 2 | 3;
  roundingMode: RoundingMode;
  onChangeAssessments: (next: SubjectAssessment[]) => void;
  onOpenInWeightedCalculator: () => void;
  onOpenInFinalExamCalculator: () => void;
}

export function SubjectAssessmentsSection({
  subjectName,
  assessments,
  weightedResult,
  decimals,
  roundingMode,
  onChangeAssessments,
  onOpenInWeightedCalculator,
  onOpenInFinalExamCalculator,
}: SubjectAssessmentsSectionProps) {
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});

  const handleAdd = () => {
    onChangeAssessments([...assessments, createAssessment()]);
  };

  const handleUpdate = (id: string, patch: Partial<SubjectAssessment>) => {
    onChangeAssessments(assessments.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const handleRemove = (id: string) => {
    onChangeAssessments(assessments.filter((a) => a.id !== id));
  };

  const isOver100 = weightedResult.totalDeclaredWeight > 100 + 1e-9;

  return (
    <section
      aria-label="Assessment breakdown"
      className="rounded-lg border border-zinc-200 bg-white p-5 lg:col-span-2 dark:border-zinc-800 dark:bg-zinc-900/70"
    >
      {/* Header & Deep-link Calculator Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3 dark:border-zinc-800">
        <div>
          <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Assessment breakdown
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Track exams, quizzes, assignments, and weighted scores for {subjectName}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenInWeightedCalculator}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Weighted grade calc</span>
          </button>
          <button
            type="button"
            onClick={onOpenInFinalExamCalculator}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <Target className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Final exam calc</span>
          </button>
        </div>
      </div>

      {/* Live Weight & Contribution Summary */}
      {assessments.length > 0 && (
        <div className="mt-4 rounded-md border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/40">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Earned contribution
              </p>
              <p
                data-testid="subject-earned-contribution"
                className="mt-0.5 font-mono text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-100"
              >
                {weightedResult.status !== 'invalid' && weightedResult.gradedWeight > 0
                  ? `${formatCalculatedNumber(weightedResult.earnedContribution, decimals, roundingMode)}%`
                  : '—'}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Graded weight
              </p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                {Number(weightedResult.gradedWeight.toFixed(2))}%
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Ungraded / Unassigned
              </p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                {!isOver100
                  ? `${Number(weightedResult.ungradedWeight.toFixed(2))}% / ${Number(weightedResult.unassignedWeight.toFixed(2))}%`
                  : 'Over 100%'}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Possible final range
              </p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                {weightedResult.status !== 'invalid' && weightedResult.gradedWeight > 0
                  ? `${formatCalculatedNumber(weightedResult.minPossibleFinal, decimals, roundingMode)}–${formatCalculatedNumber(weightedResult.maxPossibleFinal, decimals, roundingMode)}%`
                  : '—'}
              </p>
            </div>
          </div>

          <div className="mt-3 space-y-1 border-t border-zinc-200/80 pt-2.5 dark:border-zinc-800">
            <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>
                Declared weight: {Number(weightedResult.totalDeclaredWeight.toFixed(2))}% / 100%
              </span>
              <span>Remaining weight: {!isOver100 ? `${Number(weightedResult.remainingWeight.toFixed(2))}%` : '—'}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div className="flex h-full">
                <div
                  style={{
                    width: `${Math.min(100, weightedResult.gradedWeight)}%`,
                    backgroundColor: isOver100 ? '#dc2626' : 'var(--et-accent)',
                  }}
                  className="h-full"
                />
                {!isOver100 && weightedResult.ungradedWeight > 0 && (
                  <div
                    style={{
                      width: `${Math.min(100 - weightedResult.gradedWeight, weightedResult.ungradedWeight)}%`,
                    }}
                    className="h-full bg-zinc-400/50 dark:bg-zinc-600"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Validation / Warning Banner */}
      {weightedResult.message && weightedResult.status !== 'empty' && (
        <div
          role={weightedResult.status === 'invalid' ? 'alert' : 'status'}
          className={`mt-3 flex items-start gap-2 rounded-md border px-3 py-2 text-xs ${
            weightedResult.status === 'invalid'
              ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300'
              : 'border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300'
          }`}
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{weightedResult.message}</span>
        </div>
      )}

      {/* Assessment List or Empty State */}
      {assessments.length === 0 ? (
        <div className="mt-4 rounded-md border border-dashed border-zinc-200 bg-zinc-50/70 p-6 text-center dark:border-zinc-800 dark:bg-zinc-950/40">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            No assessments added yet
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Add quizzes, assignments, midterms, or finals with their syllabus weight. Ungraded items
            are tracked separately and never counted as zero.
          </p>
          <button
            type="button"
            onClick={handleAdd}
            style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium transition-opacity hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add assessment</span>
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-2.5">
          {assessments.map((row, idx) => {
            const rowErr = weightedResult.rowErrors[row.id];
            const showNoteInput = Boolean(expandedNotes[row.id] || row.notes);

            return (
              <div
                key={row.id}
                data-testid={`subject-assessment-row-${idx}`}
                className={`rounded-md border p-3 ${
                  rowErr
                    ? 'border-amber-300 bg-amber-50/30 dark:border-amber-900/60 dark:bg-amber-950/15'
                    : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950/40'
                }`}
              >
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-end">
                  {/* Name */}
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                      Assessment
                    </label>
                    <input
                      type="text"
                      aria-label={`Assessment ${idx + 1} name`}
                      value={row.name}
                      onChange={(e) => handleUpdate(row.id, { name: e.target.value })}
                      placeholder={`e.g. ${idx === 0 ? 'Quiz 1' : idx === 1 ? 'Midterm' : 'Final Exam'}`}
                      className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>

                  {/* Type */}
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                      Type
                    </label>
                    <select
                      aria-label={`Assessment ${idx + 1} type`}
                      value={row.type}
                      onChange={(e) =>
                        handleUpdate(row.id, { type: e.target.value as AssessmentType })
                      }
                      className="w-full rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    >
                      {ASSESSMENT_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Weight % */}
                  <div className="sm:col-span-2">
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
                      onChange={(e) => handleUpdate(row.id, { weight: e.target.value })}
                      placeholder="20"
                      className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>

                  {/* Score (% or points) */}
                  <div className="sm:col-span-4">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                        {row.ungraded
                          ? 'Status'
                          : row.mode === 'percent'
                            ? 'Score (%)'
                            : 'Points (earned / max)'}
                      </span>
                      {!row.ungraded && (
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdate(row.id, {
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
                        onChange={(e) => handleUpdate(row.id, { scorePercent: e.target.value })}
                        placeholder="e.g. 91"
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
                          onChange={(e) => handleUpdate(row.id, { pointsEarned: e.target.value })}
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
                          onChange={(e) => handleUpdate(row.id, { maxPoints: e.target.value })}
                          placeholder="Max"
                          className="w-full rounded-md border border-zinc-200 bg-white px-2 py-1.5 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Custom Type Input + Row Controls */}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2 dark:border-zinc-800/80">
                  <div className="flex flex-wrap items-center gap-2">
                    {row.type === 'custom' && (
                      <input
                        type="text"
                        aria-label={`Assessment ${idx + 1} custom type label`}
                        value={row.customTypeLabel ?? ''}
                        onChange={(e) => handleUpdate(row.id, { customTypeLabel: e.target.value })}
                        placeholder="Custom label (e.g. Lab)"
                        className="w-40 rounded border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-800 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                      />
                    )}

                    <button
                      type="button"
                      onClick={() => handleUpdate(row.id, { ungraded: !row.ungraded })}
                      aria-pressed={row.ungraded}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                        row.ungraded
                          ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-200 dark:bg-zinc-100 dark:text-zinc-900'
                          : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                      }`}
                    >
                      Ungraded
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedNotes((prev) => ({
                          ...prev,
                          [row.id]: !showNoteInput,
                        }))
                      }
                      aria-expanded={showNoteInput}
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      <FileText className="h-3 w-3" aria-hidden="true" />
                      <span>{row.notes ? 'Note' : 'Add note'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(row.id)}
                    aria-label={`Remove ${row.name.trim() || `Assessment ${idx + 1}`}`}
                    className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>

                {showNoteInput && (
                  <div className="mt-2">
                    <input
                      type="text"
                      aria-label={`Assessment ${idx + 1} notes`}
                      value={row.notes ?? ''}
                      onChange={(e) => handleUpdate(row.id, { notes: e.target.value })}
                      placeholder="Optional note (e.g. Ch. 1–4, dropped lowest quiz)..."
                      className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-700 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                    />
                  </div>
                )}

                {rowErr && (
                  <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-300">{rowErr}</p>
                )}
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleAdd}
              style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium hover:opacity-90 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add assessment</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
