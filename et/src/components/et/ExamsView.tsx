import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  List,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import type { Exam, Subject } from '../../types/et';
import {
  formatDaysUntilLabel,
  formatExamDate,
  getDaysUntilExam,
  partitionExams,
} from '../../utils/etStorage';

interface ExamsViewProps {
  exams: Exam[];
  subjects: Subject[];
  onOpenAddExam: () => void;
  onOpenEditExam: (exam: Exam) => void;
  onToggleComplete: (examId: string) => void;
  onDeleteExam: (examId: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function ExamsView({
  exams,
  subjects,
  onOpenAddExam,
  onOpenEditExam,
  onToggleComplete,
  onDeleteExam,
}: ExamsViewProps) {
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const subjectById = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const { upcoming, completed } = useMemo(() => partitionExams(exams), [exams]);

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: { dateStr: string | null; dayNum: number | null }[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ dateStr: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ dateStr: `${year}-${mm}-${dd}`, dayNum: d });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ dateStr: null, dayNum: null });
    }
    return cells;
  }, [calendarMonth]);

  const examsByDate = useMemo(() => {
    const map = new Map<string, Exam[]>();
    for (const exam of exams) {
      const list = map.get(exam.date) ?? [];
      list.push(exam);
      map.set(exam.date, list);
    }
    return map;
  }, [exams]);

  const renderExamRow = (exam: Exam) => {
    const subject = exam.subjectId ? subjectById.get(exam.subjectId) : undefined;
    const daysLeft = getDaysUntilExam(exam.date);
    const accentHex = exam.color || subject?.color;

    return (
      <li
        key={exam.id}
        className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-start gap-3">
          <button
            type="button"
            onClick={() => onToggleComplete(exam.id)}
            aria-label={
              exam.completed
                ? `Mark ${exam.name} as upcoming`
                : `Mark ${exam.name} as completed`
            }
            aria-pressed={exam.completed}
            className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
              exam.completed
                ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                : 'border-zinc-300 bg-white text-transparent hover:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:border-zinc-500'
            }`}
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {accentHex && (
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: accentHex }}
                  className="h-2 w-2 shrink-0 rounded-full"
                />
              )}
              <p
                className={`truncate text-sm font-medium ${
                  exam.completed
                    ? 'text-zinc-400 line-through dark:text-zinc-500'
                    : 'text-zinc-900 dark:text-zinc-100'
                }`}
              >
                {exam.name}
              </p>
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
              {!exam.completed && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums font-medium text-zinc-700 dark:text-zinc-300">
                    {formatDaysUntilLabel(daysLeft)}
                  </span>
                </>
              )}
            </p>
            {exam.description && (
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{exam.description}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
          <button
            type="button"
            onClick={() => onOpenEditExam(exam)}
            aria-label={`Edit ${exam.name}`}
            title="Edit exam"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteExam(exam.id)}
            aria-label={`Delete ${exam.name}`}
            title="Delete exam"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-zinc-400 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </li>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Exams
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Keep upcoming exam dates organized and check them off as you finish.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* List / Calendar toggle */}
          <div
            role="group"
            aria-label="Exam view mode"
            className="inline-flex items-center rounded-md border border-zinc-200 bg-zinc-100 p-0.5 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              aria-pressed={viewMode === 'calendar'}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                viewMode === 'calendar'
                  ? 'bg-white text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Calendar</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenAddExam}
            style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
            className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-opacity hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add exam</span>
          </button>
        </div>
      </div>

      {viewMode === 'list' ? (
        exams.length === 0 ? (
          <div className="rounded-lg border border-dashed border-zinc-200 bg-white p-10 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
            <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-3 font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
              No exams scheduled yet
            </h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
              Add an exam date to see upcoming deadlines and track completed tests.
            </p>
            <button
              type="button"
              onClick={onOpenAddExam}
              style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
              className="mt-5 inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add your first exam</span>
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Upcoming Exams */}
            <section aria-label="Upcoming exams" className="space-y-2.5">
              <div className="flex items-baseline justify-between px-1">
                <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Upcoming exams
                </h2>
                <span className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                  {upcoming.length}
                </span>
              </div>

              {upcoming.length === 0 ? (
                <div className="rounded-lg border border-zinc-200 bg-white px-4 py-6 text-center dark:border-zinc-800 dark:bg-zinc-900/70">
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    No upcoming exams remaining.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-zinc-200 overflow-hidden rounded-lg border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/70">
                  {upcoming.map(renderExamRow)}
                </ul>
              )}
            </section>

            {/* Completed Exams */}
            <section aria-label="Completed exams" className="space-y-2.5">
              <div className="flex items-baseline justify-between px-1">
                <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Completed exams
                </h2>
                <span className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                  {completed.length}
                </span>
              </div>

              {completed.length === 0 ? (
                <div className="rounded-lg border border-zinc-200 bg-white px-4 py-5 text-center dark:border-zinc-800 dark:bg-zinc-900/70">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Completed exams will appear here once checked off.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-zinc-200 overflow-hidden rounded-lg border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/70">
                  {completed.map(renderExamRow)}
                </ul>
              )}
            </section>
          </div>
        )
      ) : (
        /* Simple Month Calendar View */
        <section
          aria-label="Exam calendar"
          className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70"
        >
          <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
            <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1),
                  )
                }
                aria-label="Previous month"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                }}
                className="rounded-md border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1),
                  )
                }
                aria-label="Next month"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-zinc-200 bg-zinc-50 text-center text-[11px] font-medium text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/50 dark:text-zinc-400">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-2">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-zinc-200 dark:divide-zinc-800">
            {calendarDays.map((cell, idx) => {
              const dayExams = cell.dateStr ? examsByDate.get(cell.dateStr) ?? [] : [];
              return (
                <div
                  key={idx}
                  className={`min-h-[84px] min-w-0 p-1.5 sm:min-h-[96px] sm:p-2 ${
                    cell.dayNum === null ? 'bg-zinc-50/50 dark:bg-zinc-950/30' : ''
                  }`}
                >
                  {cell.dayNum !== null && (
                    <>
                      <span className="block text-xs font-medium text-zinc-500 tabular-nums dark:text-zinc-400">
                        {cell.dayNum}
                      </span>
                      <div className="mt-1 space-y-1">
                        {dayExams.map((exam) => (
                          <button
                            key={exam.id}
                            type="button"
                            onClick={() => onOpenEditExam(exam)}
                            className={`block w-full truncate rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-left text-[11px] font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:hover:bg-zinc-700 cursor-pointer ${
                              exam.completed
                                ? 'text-zinc-400 line-through dark:text-zinc-500'
                                : 'text-zinc-800 dark:text-zinc-200'
                            }`}
                          >
                            {exam.name}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
