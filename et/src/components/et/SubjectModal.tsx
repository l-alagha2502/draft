import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Semester, Subject, SubjectIconId, SubjectInput } from '../../types/et';
import { SUBJECT_COLORS, validateSubjectInput } from '../../utils/etStorage';
import { SUBJECT_ICON_OPTIONS, SubjectIcon } from './SubjectIcon';

interface SubjectModalProps {
  isOpen: boolean;
  editingSubject?: Subject | null;
  semesters?: Semester[];
  defaultSemesterId?: string;
  onClose: () => void;
  onSave: (input: SubjectInput, existingId?: string) => void;
}

export function SubjectModal({
  isOpen,
  editingSubject,
  semesters = [],
  defaultSemesterId,
  onClose,
  onSave,
}: SubjectModalProps) {
  const [name, setName] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [color, setColor] = useState<string>('');
  const [icon, setIcon] = useState<SubjectIconId>('book-open');
  const [teacherName, setTeacherName] = useState('');
  const [creditHours, setCreditHours] = useState('');
  const [targetGrade, setTargetGrade] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const trackedSemesters = semesters.filter((s) => s.kind === 'tracked');
  const activeTrackedId =
    trackedSemesters.find((s) => s.isActive)?.id ?? trackedSemesters[0]?.id ?? '';

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingSubject) {
      setName(editingSubject.name);
      const validSemester = editingSubject.semesterId
        ? trackedSemesters.some((s) => s.id === editingSubject.semesterId)
        : false;
      setSemesterId(validSemester && editingSubject.semesterId ? editingSubject.semesterId : '');
      setColor(editingSubject.color ?? '');
      setIcon(editingSubject.icon ?? 'book-open');
      setTeacherName(editingSubject.teacherName ?? '');
      setCreditHours(
        editingSubject.creditHours !== undefined ? String(editingSubject.creditHours) : '',
      );
      setTargetGrade(editingSubject.targetGrade ?? '');
      setNotes(editingSubject.notes ?? '');
    } else {
      setName('');
      setSemesterId(defaultSemesterId ?? activeTrackedId);
      setColor('');
      setIcon('book-open');
      setTeacherName('');
      setCreditHours('');
      setTargetGrade('');
      setNotes('');
    }
  }, [isOpen, editingSubject, defaultSemesterId, activeTrackedId]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const input: SubjectInput = {
      name,
      semesterId: semesterId || undefined,
      color: color || undefined,
      icon,
      teacherName,
      creditHours,
      targetGrade,
      notes,
    };
    const result = validateSubjectInput(input);
    if (!result.valid) {
      setError(result.error ?? 'Please check your input.');
      return;
    }
    onSave(input, editingSubject?.id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subject-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-4 dark:border-zinc-800">
          <div>
            <h2
              id="subject-modal-title"
              className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-50"
            >
              {editingSubject ? 'Edit subject' : 'Add subject'}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Only the subject name is required. Everything else is optional.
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

          {/* Subject Name (Required) */}
          <div className="space-y-1.5">
            <label
              htmlFor="subject-name-input"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Subject name <span className="text-red-600 dark:text-red-400">*</span>
            </label>
            <input
              id="subject-name-input"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Organic Chemistry"
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500"
            />
          </div>

          {trackedSemesters.length > 0 && (
            <div className="space-y-1.5">
              <label
                htmlFor="subject-semester-input"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Semester <span className="font-normal text-zinc-400">(optional)</span>
              </label>
              <select
                id="subject-semester-input"
                value={semesterId}
                onChange={(e) => setSemesterId(e.target.value)}
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-500"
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
          )}

          {/* Optional Colour & Icon */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Icon <span className="font-normal text-zinc-400">(optional)</span>
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {SUBJECT_ICON_OPTIONS.map((opt) => {
                  const selected = icon === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setIcon(opt.id)}
                      title={opt.label}
                      aria-label={`Icon ${opt.label}`}
                      aria-pressed={selected}
                      className={`inline-flex h-8 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                        selected
                          ? 'border-zinc-900 bg-zinc-100 text-zinc-900 dark:border-zinc-200 dark:bg-zinc-800 dark:text-zinc-50'
                          : 'border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <SubjectIcon icon={opt.id} className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Optional Teacher & Credits */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="subject-teacher-input"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Teacher name <span className="font-normal text-zinc-400">(optional)</span>
              </label>
              <input
                id="subject-teacher-input"
                type="text"
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                placeholder="e.g. Dr. Patel"
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="subject-credits-input"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Credit hours <span className="font-normal text-zinc-400">(optional)</span>
              </label>
              <input
                id="subject-credits-input"
                type="number"
                step="0.5"
                min="0"
                max="30"
                value={creditHours}
                onChange={(e) => setCreditHours(e.target.value)}
                placeholder="e.g. 4"
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 tabular-nums placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500"
              />
            </div>
          </div>

          {/* Optional Target Grade */}
          <div className="space-y-1.5">
            <label
              htmlFor="subject-target-input"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Target grade <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <input
              id="subject-target-input"
              type="text"
              value={targetGrade}
              onChange={(e) => setTargetGrade(e.target.value)}
              placeholder="e.g. 90% or A-"
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500"
            />
          </div>

          {/* Optional Notes */}
          <div className="space-y-1.5">
            <label
              htmlFor="subject-notes-input"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Notes <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <textarea
              id="subject-notes-input"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Office hours, textbook notes, or syllabus reminders..."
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
              {editingSubject ? 'Save changes' : 'Add subject'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
