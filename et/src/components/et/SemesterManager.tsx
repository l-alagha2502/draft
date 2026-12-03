import React, { useState } from 'react';
import { Calendar, CheckCircle2, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { Semester, SemesterInput, SemesterKind, Subject } from '../../types/et';
import {
  type RoundingMode,
  type UnifiedSemesterSummary,
  formatCalculatedNumber,
} from '../../utils/calculations';
import { validateSemesterInput } from '../../utils/etStorage';

interface SemesterManagerProps {
  semesters: Semester[];
  semesterSummaries: UnifiedSemesterSummary[];
  subjects?: Subject[];
  maxGpa: number;
  decimals: 1 | 2 | 3;
  roundingMode: RoundingMode;
  onAddSemester: (input: SemesterInput) => void;
  onUpdateSemester: (semesterId: string, patch: Partial<Semester>) => void;
  onSetActiveSemester: (semesterId: string) => void;
  onDeleteSemester: (semesterId: string) => void;
  onChangeSubjectSemester?: (subjectId: string, semesterId: string | undefined) => void;
}

export function SemesterManager({
  semesters,
  semesterSummaries,
  subjects = [],
  maxGpa,
  decimals,
  roundingMode,
  onAddSemester,
  onUpdateSemester,
  onSetActiveSemester,
  onDeleteSemester,
  onChangeSubjectSemester,
}: SemesterManagerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newKind, setNewKind] = useState<SemesterKind>('tracked');
  const [newIsActive, setNewIsActive] = useState(false);
  const [newStartDate, setNewStartDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');
  const [newGpa, setNewGpa] = useState('');
  const [newCredits, setNewCredits] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [editGpa, setEditGpa] = useState('');
  const [editCredits, setEditCredits] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const summaryById = new Map(semesterSummaries.map((s) => [s.semester.id, s]));

  const resetAddForm = () => {
    setNewName('');
    setNewKind('tracked');
    setNewIsActive(false);
    setNewStartDate('');
    setNewEndDate('');
    setNewGpa('');
    setNewCredits('');
    setFormError(null);
    setShowAddForm(false);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const input: SemesterInput = {
      name: newName,
      kind: newKind,
      isActive: newKind === 'tracked' ? newIsActive || !semesters.some((s) => s.isActive) : false,
      startDate: newStartDate || undefined,
      endDate: newEndDate || undefined,
      historicalGpa: newKind === 'historical' ? newGpa : undefined,
      historicalCredits: newKind === 'historical' ? newCredits : undefined,
    };
    const check = validateSemesterInput(input, maxGpa);
    if (!check.valid) {
      setFormError(check.error ?? 'Check semester details.');
      return;
    }
    onAddSemester(input);
    resetAddForm();
  };

  const startEdit = (sem: Semester) => {
    setEditingId(sem.id);
    setEditName(sem.name);
    setEditStartDate(sem.startDate ?? '');
    setEditEndDate(sem.endDate ?? '');
    setEditGpa(sem.historicalGpa ?? '');
    setEditCredits(sem.historicalCredits ?? '');
    setEditError(null);
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = (sem: Semester) => {
    const check = validateSemesterInput(
      {
        name: editName,
        kind: sem.kind,
        startDate: editStartDate || undefined,
        endDate: editEndDate || undefined,
        historicalGpa: sem.kind === 'historical' ? editGpa : undefined,
        historicalCredits: sem.kind === 'historical' ? editCredits : undefined,
      },
      maxGpa,
    );
    if (!check.valid) {
      setEditError(check.error ?? 'Check semester details.');
      return;
    }

    onUpdateSemester(sem.id, {
      name: editName.trim(),
      startDate: editStartDate.trim() || undefined,
      endDate: editEndDate.trim() || undefined,
      ...(sem.kind === 'historical'
        ? {
            historicalGpa: editGpa.trim(),
            historicalCredits: editCredits.trim(),
          }
        : {}),
    });
    setEditingId(null);
    setEditError(null);
  };

  return (
    <div className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/70">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
        <div>
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            Semester management
          </p>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Organize tracked terms and past semester records in one shared GPA timeline.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowAddForm((v) => !v);
            setFormError(null);
          }}
          style={
            !showAddForm
              ? { backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }
              : undefined
          }
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
            showAddForm
              ? 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
              : 'hover:opacity-90'
          }`}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{showAddForm ? 'Close' : 'Add semester'}</span>
        </button>
      </div>

      {/* Add Semester Inline Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="space-y-3 bg-zinc-50/70 px-4 py-4 dark:bg-zinc-950/40"
        >
          {formError && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-semester-name"
                className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Semester name <span className="text-red-500">*</span>
              </label>
              <input
                id="new-semester-name"
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Fall 2026"
                className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>

            <div>
              <label
                htmlFor="new-semester-kind"
                className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Semester type
              </label>
              <select
                id="new-semester-kind"
                value={newKind}
                onChange={(e) => setNewKind(e.target.value as SemesterKind)}
                className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                <option value="tracked">Tracked (auto GPA from subjects)</option>
                <option value="historical">Historical (past GPA &amp; credits)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-semester-start"
                className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Start date <span className="font-normal text-zinc-400">(optional)</span>
              </label>
              <input
                id="new-semester-start"
                type="date"
                value={newStartDate}
                onChange={(e) => setNewStartDate(e.target.value)}
                className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label
                htmlFor="new-semester-end"
                className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                End date <span className="font-normal text-zinc-400">(optional)</span>
              </label>
              <input
                id="new-semester-end"
                type="date"
                value={newEndDate}
                onChange={(e) => setNewEndDate(e.target.value)}
                className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>

          {newKind === 'historical' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="new-semester-gpa"
                  className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Semester GPA (0–{maxGpa})
                </label>
                <input
                  id="new-semester-gpa"
                  type="number"
                  step="0.01"
                  min="0"
                  max={maxGpa}
                  value={newGpa}
                  onChange={(e) => setNewGpa(e.target.value)}
                  placeholder="e.g. 3.65"
                  className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label
                  htmlFor="new-semester-credits"
                  className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Credit hours
                </label>
                <input
                  id="new-semester-credits"
                  type="number"
                  step="0.5"
                  min="0"
                  value={newCredits}
                  onChange={(e) => setNewCredits(e.target.value)}
                  placeholder="e.g. 15"
                  className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>
          ) : (
            <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={newIsActive}
                onChange={(e) => setNewIsActive(e.target.checked)}
                className="rounded border-zinc-300 dark:border-zinc-700"
              />
              <span>Set as active current semester</span>
            </label>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={resetAddForm}
              className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
              className="rounded-md px-3 py-1.5 text-xs font-medium hover:opacity-90 cursor-pointer"
            >
              Create semester
            </button>
          </div>
        </form>
      )}

      {/* Semester List */}
      {semesters.length === 0 ? (
        <div className="px-4 py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
          No semesters configured yet. Add a tracked term for current courses or a historical term for prior GPAs.
        </div>
      ) : (
        semesters.map((sem) => {
          const summary = summaryById.get(sem.id);
          const isEditing = editingId === sem.id;
          const isConfirmDelete = confirmDeleteId === sem.id;

          if (isEditing) {
            return (
              <div
                key={sem.id}
                className="space-y-3 bg-zinc-50/70 px-4 py-3.5 dark:bg-zinc-950/40"
              >
                {editError && (
                  <p className="text-xs text-red-600 dark:text-red-400">{editError}</p>
                )}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                      Name
                    </label>
                    <input
                      type="text"
                      aria-label={`Edit ${sem.name} name`}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                      Start date
                    </label>
                    <input
                      type="date"
                      aria-label={`Edit ${sem.name} start date`}
                      value={editStartDate}
                      onChange={(e) => setEditStartDate(e.target.value)}
                      className="w-full rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                      End date
                    </label>
                    <input
                      type="date"
                      aria-label={`Edit ${sem.name} end date`}
                      value={editEndDate}
                      onChange={(e) => setEditEndDate(e.target.value)}
                      className="w-full rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                </div>

                {sem.kind === 'historical' && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                        GPA (0–{maxGpa})
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max={maxGpa}
                        aria-label={`Edit ${sem.name} GPA`}
                        value={editGpa}
                        onChange={(e) => setEditGpa(e.target.value)}
                        className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-900 tabular-nums focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                        Credits
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        aria-label={`Edit ${sem.name} credits`}
                        value={editCredits}
                        onChange={(e) => setEditCredits(e.target.value)}
                        className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-900 tabular-nums focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="rounded border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveEdit(sem)}
                    style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
                    className="rounded px-2.5 py-1 text-xs font-medium hover:opacity-90 cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            );
          }

          const assignedSubjects =
            sem.kind === 'tracked' ? subjects.filter((s) => s.semesterId === sem.id) : [];
          const assignableSubjects =
            sem.kind === 'tracked' ? subjects.filter((s) => s.semesterId !== sem.id) : [];
          const semesterNameById = new Map(semesters.map((s) => [s.id, s.name]));

          return (
            <div
              key={sem.id}
              data-testid={`semester-row-${sem.id}`}
              className="space-y-2.5 px-4 py-3"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {sem.name}
                    </span>
                    <span className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                      {sem.kind === 'tracked' ? 'Tracked' : 'Historical'}
                    </span>
                    {sem.isActive && (
                      <span
                        style={{
                          backgroundColor: 'var(--et-accent-subtle)',
                          color: 'var(--et-accent-subtle-fg)',
                        }}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold"
                      >
                        <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                        Active
                      </span>
                    )}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                    {summary?.status === 'valid' && summary.gpa !== null ? (
                      <span className="font-mono font-medium text-zinc-700 tabular-nums dark:text-zinc-200">
                        GPA {formatCalculatedNumber(summary.gpa, decimals, roundingMode)} ·{' '}
                        {Number(summary.credits.toFixed(2))} cr
                      </span>
                    ) : (
                      <span>{summary?.message ?? 'No GPA yet'}</span>
                    )}

                    {sem.kind === 'tracked' && summary && (
                      <span>
                        {summary.subjectCount}{' '}
                        {summary.subjectCount === 1 ? 'subject' : 'subjects'}
                      </span>
                    )}

                    {(sem.startDate || sem.endDate) && (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        {sem.startDate || '—'} → {sem.endDate || '—'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {sem.kind === 'tracked' && !sem.isActive && (
                    <button
                      type="button"
                      onClick={() => onSetActiveSemester(sem.id)}
                      className="rounded border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      Set active
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => startEdit(sem)}
                    aria-label={`Edit ${sem.name}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                  </button>

                  {!isConfirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(sem.id)}
                      aria-label={`Delete ${sem.name}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded border border-zinc-200 bg-white text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteSemester(sem.id);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded bg-red-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-red-700 cursor-pointer"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded border border-zinc-200 bg-white px-2 py-1 text-[11px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {sem.kind === 'tracked' && onChangeSubjectSemester && subjects.length > 0 && (
                <div
                  data-testid={`semester-subjects-${sem.id}`}
                  className="flex flex-wrap items-center gap-2 rounded-md border border-zinc-100 bg-zinc-50/70 px-3 py-2 dark:border-zinc-800/80 dark:bg-zinc-950/35"
                >
                  {assignedSubjects.map((subj) => (
                    <span
                      key={subj.id}
                      className="inline-flex max-w-full items-center gap-1 rounded border border-zinc-200 bg-white px-2 py-0.5 text-xs text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                    >
                      <span className="truncate">{subj.name}</span>
                      {subj.creditHours !== undefined && (
                        <span className="shrink-0 font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
                          {subj.creditHours}cr
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onChangeSubjectSemester(subj.id, undefined)}
                        aria-label={`Remove ${subj.name} from ${sem.name}`}
                        title={`Remove ${subj.name} from ${sem.name}`}
                        className="ml-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}

                  {assignableSubjects.length > 0 && (
                    <select
                      aria-label={`Assign subject to ${sem.name}`}
                      value=""
                      onChange={(e) => {
                        if (e.target.value) {
                          onChangeSubjectSemester(e.target.value, sem.id);
                        }
                      }}
                      className="max-w-full rounded border border-zinc-200 bg-white px-2 py-0.5 text-xs text-zinc-700 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                    >
                      <option value="">+ Assign subject...</option>
                      {assignableSubjects.map((subj) => {
                        const currentSemName = subj.semesterId
                          ? semesterNameById.get(subj.semesterId)
                          : undefined;
                        return (
                          <option key={subj.id} value={subj.id}>
                            {subj.name}
                            {currentSemName ? ` (${currentSemName})` : ' (Unassigned)'}
                          </option>
                        );
                      })}
                    </select>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
