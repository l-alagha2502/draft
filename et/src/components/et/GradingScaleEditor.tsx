import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { GradeScaleEntry, GradingScaleConfig, GradingScalePresetId } from '../../types/et';
import {
  GRADING_PRESET_OPTIONS,
  cloneGradingScale,
  createPresetScale,
  moveGradeEntry,
  validateGradingScale,
} from '../../utils/gradingScale';

interface GradingScaleEditorProps {
  scale: GradingScaleConfig;
  onSaveScale: (nextScale: GradingScaleConfig) => void;
}

export function GradingScaleEditor({ scale, onSaveScale }: GradingScaleEditorProps) {
  const [draft, setDraft] = useState<GradingScaleConfig>(() => cloneGradingScale(scale));
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    setDraft(cloneGradingScale(scale));
  }, [scale]);

  const validation = validateGradingScale(draft);
  const isDirty = JSON.stringify(draft) !== JSON.stringify(scale);

  const handleSelectPreset = (presetId: GradingScalePresetId) => {
    const next = createPresetScale(presetId);
    setDraft(next);
    onSaveScale(next);
    setJustSaved(true);
  };

  const handleChangeMaxGpa = (raw: string) => {
    setJustSaved(false);
    const parsed = raw.trim() === '' ? NaN : Number(raw);
    setDraft((prev) => ({ ...prev, maxGpa: parsed }));
  };

  const handleUpdateEntry = (
    id: string,
    patch: Partial<GradeScaleEntry>,
  ) => {
    setJustSaved(false);
    setDraft((prev) => ({
      ...prev,
      entries: prev.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  };

  const handleAddEntry = () => {
    setJustSaved(false);
    const id = `grade_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    setDraft((prev) => ({
      ...prev,
      entries: [
        ...prev.entries,
        {
          id,
          label: '',
          gradePoints: 0,
          minPercent: undefined,
          maxPercent: undefined,
        },
      ],
    }));
  };

  const handleRemoveEntry = (id: string) => {
    setJustSaved(false);
    setDraft((prev) => ({
      ...prev,
      entries: prev.entries.filter((e) => e.id !== id),
    }));
  };

  const handleMoveEntry = (index: number, direction: 'up' | 'down') => {
    setJustSaved(false);
    setDraft((prev) => ({
      ...prev,
      entries: moveGradeEntry(prev.entries, index, direction),
    }));
  };

  const handleApply = () => {
    if (!validation.valid) return;
    const cleaned: GradingScaleConfig = {
      ...draft,
      name: draft.name.trim(),
      entries: draft.entries.map((e) => ({
        ...e,
        label: e.label.trim(),
      })),
    };
    onSaveScale(cleaned);
    setJustSaved(true);
  };

  const handleDiscard = () => {
    setDraft(cloneGradingScale(scale));
    setJustSaved(false);
  };

  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            Grading scale editor
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Starting presets are editable examples. Customize grade labels, points, and optional percentage ranges.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {justSaved && !isDirty && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Saved</span>
            </span>
          )}
          {isDirty && (
            <button
              type="button"
              onClick={handleDiscard}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleApply}
            disabled={!validation.valid || !isDirty}
            style={
              validation.valid && isDirty
                ? { backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }
                : undefined
            }
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-opacity ${
              validation.valid && isDirty
                ? 'hover:opacity-90 cursor-pointer'
                : 'border border-zinc-200 bg-zinc-100 text-zinc-400 cursor-not-allowed dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-600'
            }`}
          >
            Save scale
          </button>
        </div>
      </div>

      {/* Presets */}
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
          Editable starting presets
        </p>
        <div className="flex flex-wrap gap-2">
          {GRADING_PRESET_OPTIONS.map((preset) => {
            const active = draft.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                aria-pressed={active}
                className={`rounded-md border px-3 py-1.5 text-left text-xs font-medium cursor-pointer ${
                  active
                    ? 'border-zinc-900 bg-zinc-50 text-zinc-900 dark:border-zinc-200 dark:bg-zinc-800 dark:text-zinc-50'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scale name & Max GPA */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label
            htmlFor="scale-name-input"
            className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
          >
            Scale name
          </label>
          <input
            id="scale-name-input"
            type="text"
            value={draft.name}
            onChange={(e) => {
              setJustSaved(false);
              setDraft((prev) => ({ ...prev, name: e.target.value }));
            }}
            placeholder="e.g. University 4.0 Scale"
            className="w-full rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>
        <div>
          <label
            htmlFor="scale-max-gpa-input"
            className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
          >
            Maximum GPA
          </label>
          <input
            id="scale-max-gpa-input"
            type="number"
            step="0.1"
            min="0.1"
            max="100"
            value={Number.isFinite(draft.maxGpa) ? draft.maxGpa : ''}
            onChange={(e) => handleChangeMaxGpa(e.target.value)}
            className="w-full rounded-md border border-zinc-200 bg-white px-3 py-1.5 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>
      </div>

      {/* Validation summary */}
      {!validation.valid && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          <p className="font-medium">Fix scale errors before saving:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {validation.errors.slice(0, 4).map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Entries list */}
      <div className="space-y-2">
        <div className="hidden grid-cols-12 gap-2 px-1 text-[11px] font-medium text-zinc-500 sm:grid dark:text-zinc-400">
          <span className="col-span-3">Grade label</span>
          <span className="col-span-2">Points</span>
          <span className="col-span-2">Min % (opt)</span>
          <span className="col-span-2">Max % (opt)</span>
          <span className="col-span-3 text-right">Order / Remove</span>
        </div>

        <div className="space-y-1.5">
          {draft.entries.map((entry, idx) => {
            const rowErr = validation.entryErrors[entry.id];
            return (
              <div
                key={entry.id}
                className={`rounded-md border p-2 ${
                  rowErr
                    ? 'border-red-300 bg-red-50/40 dark:border-red-900/70 dark:bg-red-950/20'
                    : 'border-zinc-200 bg-zinc-50/60 dark:border-zinc-800 dark:bg-zinc-950/40'
                }`}
              >
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-12 sm:items-center">
                  <div className="col-span-1 sm:col-span-3">
                    <label className="mb-0.5 block text-[11px] text-zinc-500 sm:hidden">
                      Label
                    </label>
                    <input
                      type="text"
                      aria-label={`Grade label ${idx + 1}`}
                      value={entry.label}
                      onChange={(e) => handleUpdateEntry(entry.id, { label: e.target.value })}
                      placeholder="e.g. A"
                      className="w-full rounded border border-zinc-200 bg-white px-2.5 py-1 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                  <div className="col-span-1 sm:col-span-2">
                    <label className="mb-0.5 block text-[11px] text-zinc-500 sm:hidden">
                      Points
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      aria-label={`Grade points for ${entry.label || idx + 1}`}
                      value={Number.isFinite(entry.gradePoints) ? entry.gradePoints : ''}
                      onChange={(e) =>
                        handleUpdateEntry(entry.id, {
                          gradePoints: e.target.value === '' ? NaN : Number(e.target.value),
                        })
                      }
                      className="w-full rounded border border-zinc-200 bg-white px-2 py-1 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                  <div className="col-span-1 sm:col-span-2">
                    <label className="mb-0.5 block text-[11px] text-zinc-500 sm:hidden">
                      Min %
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      aria-label={`Min percent for ${entry.label || idx + 1}`}
                      placeholder="—"
                      value={
                        entry.minPercent !== undefined && Number.isFinite(entry.minPercent)
                          ? entry.minPercent
                          : ''
                      }
                      onChange={(e) =>
                        handleUpdateEntry(entry.id, {
                          minPercent: e.target.value === '' ? undefined : Number(e.target.value),
                        })
                      }
                      className="w-full rounded border border-zinc-200 bg-white px-2 py-1 font-mono text-sm text-zinc-900 tabular-nums placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                  <div className="col-span-1 sm:col-span-2">
                    <label className="mb-0.5 block text-[11px] text-zinc-500 sm:hidden">
                      Max %
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      aria-label={`Max percent for ${entry.label || idx + 1}`}
                      placeholder="—"
                      value={
                        entry.maxPercent !== undefined && Number.isFinite(entry.maxPercent)
                          ? entry.maxPercent
                          : ''
                      }
                      onChange={(e) =>
                        handleUpdateEntry(entry.id, {
                          maxPercent: e.target.value === '' ? undefined : Number(e.target.value),
                        })
                      }
                      className="w-full rounded border border-zinc-200 bg-white px-2 py-1 font-mono text-sm text-zinc-900 tabular-nums placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                  <div className="col-span-2 flex items-center justify-end gap-1 sm:col-span-3">
                    <button
                      type="button"
                      onClick={() => handleMoveEntry(idx, 'up')}
                      disabled={idx === 0}
                      aria-label={`Move ${entry.label || `grade ${idx + 1}`} up`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveEntry(idx, 'down')}
                      disabled={idx === draft.entries.length - 1}
                      aria-label={`Move ${entry.label || `grade ${idx + 1}`} down`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveEntry(entry.id)}
                      disabled={draft.entries.length <= 1}
                      aria-label={`Remove grade ${entry.label || idx + 1}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded border border-zinc-200 bg-white text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 disabled:cursor-not-allowed dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                {rowErr && (
                  <p className="mt-1 text-[11px] text-red-600 dark:text-red-400">{rowErr}</p>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleAddEntry}
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add grade entry</span>
        </button>
      </div>
    </div>
  );
}
