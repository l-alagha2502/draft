import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Exam, ExamInput, Subject } from '../../types/et';
import { SUBJECT_COLORS, validateExamInput } from '../../utils/etStorage';

interface ExamModalProps {
  isOpen: boolean;
  editingExam?: Exam | null;
  defaultSubjectId?: string;
  subjects: Subject[];
  onClose: () => void;
  onSave: (input: ExamInput, existingId?: string) => void;
}

export function ExamModal({
  isOpen,
  editingExam,
  defaultSubjectId,
  subjects,
  onClose,
  onSave,
}: ExamModalProps) {
  const [name, setName] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingExam) {
      setName(editingExam.name);
      setSubjectId(editingExam.subjectId ?? '');
      setDate(editingExam.date);
      setTime(editingExam.time ?? '');
      setDescription(editingExam.description ?? '');
      setColor(editingExam.color ?? '');
    } else {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      setName('');
      setSubjectId(defaultSubjectId ?? '');
      setDate(`${yyyy}-${mm}-${dd}`);
      setTime('');
      setDescription('');
      setColor('');
    }
  }, [isOpen, editingExam, defaultSubjectId]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const input: ExamInput = {
      name,
      subjectId: subjectId || undefined,
      date,
      time: time || undefined,
      description: description || undefined,
      color: color || undefined,
    };
    const result = validateExamInput(input);
    if (!result.valid) {
      setError(result.error ?? 'Please check your input.');
      return;
    }
    onSave(input, editingExam?.id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exam-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-4 dark:border-zinc-800">
          <div>
            <h2
              id="exam-modal-title"
              className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-50"
            >
              {editingExam ? 'Edit exam' : 'Add exam'}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Schedule an upcoming exam or test date.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {/* Exam Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="exam-name-input"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Exam name <span className="text-red-600 dark:text-red-400">*</span>
            </label>
            <input
              id="exam-name-input"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Midterm Exam"
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500"
            />
          </div>

          {/* Subject selection (optional) */}
          <div className="space-y-1.5">
            <label
              htmlFor="exam-subject-select"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Subject <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <select
              id="exam-subject-select"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-500"
            >
              <option value="">
                {subjects.length === 0 ? 'No subjects yet (optional)' : 'None'}
              </option>
              {subjects.map((subj) => (
                <option key={subj.id} value={subj.id}>
                  {subj.name}
                </option>
              ))}
            </select>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="exam-date-input"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Date <span className="text-red-600 dark:text-red-400">*</span>
              </label>
              <input
                id="exam-date-input"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-500"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="exam-time-input"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Time <span className="font-normal text-zinc-400">(optional)</span>
              </label>
              <input
                id="exam-time-input"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-500"
              />
            </div>
          </div>

          {/* Colour (optional) */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Colour <span className="font-normal text-zinc-400">(optional)</span>
            </span>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {SUBJECT_COLORS.map((swatch) => {
                const selected = color === swatch.hex;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    onClick={() => setColor(selected ? '' : swatch.hex)}
                    title={swatch.label}
                    aria-label={`Colour ${swatch.label}`}
                    aria-pressed={selected}
                    style={{ backgroundColor: swatch.hex }}
                    className={`h-6 w-6 rounded-full transition-transform cursor-pointer ${
                      selected
                        ? 'ring-2 ring-zinc-900 ring-offset-2 dark:ring-zinc-100 dark:ring-offset-zinc-900 scale-105'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Description (optional) */}
          <div className="space-y-1.5">
            <label
              htmlFor="exam-desc-input"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Description <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <textarea
              id="exam-desc-input"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Room number, chapters covered, or reminders..."
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
              className="rounded-md px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90 cursor-pointer"
            >
              {editingExam ? 'Save changes' : 'Add exam'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
