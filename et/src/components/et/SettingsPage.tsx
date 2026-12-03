import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Moon,
  Smartphone,
  Sun,
  Upload,
} from 'lucide-react';
import type {
  AccentColorId,
  DraftEtBackupPayload,
  EtSettings,
  GradingScaleConfig,
  Semester,
  SemesterInput,
  Subject,
  ThemeMode,
} from '../../types/et';
import { normalizeHexColor } from '../../utils/accentColor';
import type { UnifiedSemesterSummary } from '../../utils/calculations';
import {
  type BackupSummary,
  parseAndValidateBackup,
} from '../../utils/etBackup';
import { ACCENT_OPTIONS } from '../../utils/etStorage';
import { usePWAInstall } from '../../utils/usePWA';
import { GradingScaleEditor } from './GradingScaleEditor';
import { SemesterManager } from './SemesterManager';

interface SettingsPageProps {
  settings: EtSettings;
  semesters: Semester[];
  semesterSummaries: UnifiedSemesterSummary[];
  subjects?: Subject[];
  migrationNotices?: string[];
  onDismissMigrationNotices?: () => void;
  onBack: () => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onChangeAccent: (accent: AccentColorId) => void;
  onChangeCustomAccent: (hex: string) => void;
  onUpdateAcademic: (patch: Partial<EtSettings['academic']>) => void;
  onUpdateCalculations: (patch: Partial<EtSettings['calculations']>) => void;
  onUpdateOverview: (patch: Partial<EtSettings['overview']>) => void;
  onAddSemester: (input: SemesterInput) => void;
  onUpdateSemester: (semesterId: string, patch: Partial<Semester>) => void;
  onSetActiveSemester: (semesterId: string) => void;
  onDeleteSemester: (semesterId: string) => void;
  onChangeSubjectSemester?: (subjectId: string, semesterId: string | undefined) => void;
  onExportBackup: () => { filename: string; content: string };
  onImportBackup: (payload: DraftEtBackupPayload, mode: 'replace' | 'merge') => void;
  onResetData: () => void;
}

export function SettingsPage({
  settings,
  semesters,
  semesterSummaries,
  subjects = [],
  migrationNotices = [],
  onDismissMigrationNotices,
  onBack,
  onChangeTheme,
  onChangeAccent,
  onChangeCustomAccent,
  onUpdateAcademic,
  onUpdateCalculations,
  onUpdateOverview,
  onAddSemester,
  onUpdateSemester,
  onSetActiveSemester,
  onDeleteSemester,
  onChangeSubjectSemester,
  onExportBackup,
  onImportBackup,
  onResetData,
}: SettingsPageProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [hexInput, setHexInput] = useState(settings.customAccentHex);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    payload: DraftEtBackupPayload;
    summary: BackupSummary;
  } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [dataFeedback, setDataFeedback] = useState<string | null>(null);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    setHexInput(settings.customAccentHex);
  }, [settings.customAccentHex]);

  const handleColorPickerChange = (value: string) => {
    setHexInput(value);
    onChangeCustomAccent(value);
  };

  const handleHexTextChange = (value: string) => {
    setHexInput(value);
    const normalized = normalizeHexColor(value);
    if (normalized) {
      onChangeCustomAccent(normalized);
    }
  };

  const handleExportClick = () => {
    const { filename, content } = onExportBackup();
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    setImportError(null);
    setResetDone(false);
    setDataFeedback(`Exported backup to ${filename}.`);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setDataFeedback(null);
    setImportError(null);
    setResetDone(false);
    try {
      const text = await file.text();
      const parsed = parseAndValidateBackup(text);
      if (!parsed.ok) {
        setPendingImport(null);
        setImportError(parsed.error);
        return;
      }
      setPendingImport({ payload: parsed.payload, summary: parsed.summary });
    } catch {
      setPendingImport(null);
      setImportError('Could not read the selected file.');
    }
  };

  const handleConfirmImport = (mode: 'replace' | 'merge') => {
    if (!pendingImport) return;
    onImportBackup(pendingImport.payload, mode);
    setPendingImport(null);
    setImportError(null);
    setResetDone(false);
    setDataFeedback(
      mode === 'replace'
        ? 'Backup restored (existing data replaced).'
        : 'Backup merged into your existing data without duplicates.',
    );
  };

  const isCustomActive = settings.accentColor === 'custom';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-zinc-200 pb-5 sm:flex-row sm:items-end sm:justify-between dark:border-zinc-800">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to overview</span>
          </button>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Settings
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Customize Draft ET appearance, academic scales, semesters, and local backups.
          </p>
        </div>
      </div>

      {/* Migration Quarantine Notice (only shown if malformed JSON was safely preserved) */}
      {migrationNotices.length > 0 && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300"
        >
          <div className="space-y-1">
            {migrationNotices.map((notice, i) => (
              <p key={i}>{notice}</p>
            ))}
          </div>
          {onDismissMigrationNotices && (
            <button
              type="button"
              onClick={onDismissMigrationNotices}
              className="shrink-0 font-medium underline cursor-pointer"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* 1. Appearance */}
      <section aria-label="Appearance settings" className="space-y-2.5">
        <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Appearance
        </h2>
        <div className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/70">
          {/* Theme */}
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Theme</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Light mode is default. Saved automatically across visits.
              </p>
            </div>
            <div
              role="group"
              aria-label="Theme mode"
              className="inline-flex items-center self-start rounded-md border border-zinc-200 bg-zinc-100 p-0.5 sm:self-auto dark:border-zinc-800 dark:bg-zinc-950"
            >
              <button
                type="button"
                onClick={() => onChangeTheme('light')}
                aria-pressed={settings.theme === 'light'}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  settings.theme === 'light'
                    ? 'bg-white text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('dark')}
                aria-pressed={settings.theme === 'dark'}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  settings.theme === 'dark'
                    ? 'bg-white text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dark</span>
              </button>
            </div>
          </div>

          {/* Accent colour presets + Custom colour picker */}
          <div className="space-y-3 p-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Accent colour
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Choose a restrained preset or pick any custom accent colour.
                </p>
              </div>
              <span
                style={{
                  backgroundColor: 'var(--et-accent)',
                  color: 'var(--et-accent-fg)',
                }}
                className="inline-flex items-center self-start rounded-md px-2.5 py-1 text-xs font-medium sm:self-auto"
              >
                Preview button
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {ACCENT_OPTIONS.map((opt) => {
                const selected = settings.accentColor === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeAccent(opt.id)}
                    aria-pressed={selected}
                    className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      selected
                        ? 'border-zinc-900 bg-zinc-50 text-zinc-900 dark:border-zinc-200 dark:bg-zinc-800 dark:text-zinc-50'
                        : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: opt.swatch }}
                      className="h-2.5 w-2.5 rounded-full ring-1 ring-zinc-300 dark:ring-zinc-600"
                    />
                    <span>{opt.label}</span>
                  </button>
                );
              })}

              {/* Custom colour control */}
              <div
                className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs font-medium ${
                  isCustomActive
                    ? 'border-zinc-900 bg-zinc-50 text-zinc-900 dark:border-zinc-200 dark:bg-zinc-800 dark:text-zinc-50'
                    : 'border-zinc-200 bg-white text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400'
                }`}
              >
                <label
                  htmlFor="custom-accent-picker"
                  className="inline-flex items-center gap-2 cursor-pointer"
                >
                  <input
                    id="custom-accent-picker"
                    type="color"
                    aria-label="Custom colour picker"
                    value={settings.customAccentHex}
                    onChange={(e) => handleColorPickerChange(e.target.value)}
                    className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                  <span>Custom colour</span>
                </label>
                <input
                  type="text"
                  aria-label="Custom accent hex code"
                  value={hexInput}
                  onChange={(e) => handleHexTextChange(e.target.value)}
                  onFocus={() => {
                    if (!isCustomActive) {
                      onChangeCustomAccent(settings.customAccentHex);
                    }
                  }}
                  maxLength={7}
                  className="w-16 rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-mono text-[11px] text-zinc-800 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Academic (Precision + Custom Grading Scale Editor) */}
      <section aria-label="Academic settings" className="space-y-2.5">
        <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Academic
        </h2>
        <div className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                Decimal precision
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Displayed decimal places across all calculators (calculations keep full internal precision)
              </p>
            </div>
            <div
              role="group"
              aria-label="Decimal precision"
              className="inline-flex items-center self-start rounded-md border border-zinc-200 bg-zinc-100 p-0.5 sm:self-auto dark:border-zinc-800 dark:bg-zinc-950"
            >
              {([1, 2, 3] as const).map((dec) => {
                const active = settings.academic.decimalPrecision === dec;
                return (
                  <button
                    key={dec}
                    type="button"
                    onClick={() => onUpdateAcademic({ decimalPrecision: dec })}
                    aria-pressed={active}
                    className={`rounded px-3 py-1 text-xs font-medium tabular-nums cursor-pointer ${
                      active
                        ? 'bg-white text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                        : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    {dec} {dec === 1 ? 'decimal' : 'decimals'}
                  </button>
                );
              })}
            </div>
          </div>

          <GradingScaleEditor
            scale={settings.academic.gradingScale}
            onSaveScale={(gradingScale: GradingScaleConfig) =>
              onUpdateAcademic({ gradingScale })
            }
          />
        </div>
      </section>

      {/* 3. Semesters */}
      <section aria-label="Semester settings" className="space-y-2.5">
        <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Semesters
        </h2>
        <SemesterManager
          semesters={semesters}
          semesterSummaries={semesterSummaries}
          subjects={subjects}
          maxGpa={settings.academic.gradingScale.maxGpa}
          decimals={settings.academic.decimalPrecision}
          roundingMode={settings.calculations.roundingMode}
          onAddSemester={onAddSemester}
          onUpdateSemester={onUpdateSemester}
          onSetActiveSemester={onSetActiveSemester}
          onDeleteSemester={onDeleteSemester}
          onChangeSubjectSemester={onChangeSubjectSemester}
        />
      </section>

      {/* 4. Calculations & 5. Overview */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section aria-label="Calculation settings" className="space-y-2.5">
          <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Calculations
          </h2>
          <div className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Rounding mode
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Applied to displayed calculator results
                </p>
              </div>
              <div
                role="group"
                aria-label="Rounding mode"
                className="inline-flex items-center self-start rounded-md border border-zinc-200 bg-zinc-100 p-0.5 sm:self-auto dark:border-zinc-800 dark:bg-zinc-950"
              >
                {(
                  [
                    { id: 'nearest', label: 'Nearest' },
                    { id: 'floor', label: 'Floor' },
                    { id: 'ceil', label: 'Ceil' },
                  ] as const
                ).map((opt) => {
                  const active = settings.calculations.roundingMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateCalculations({ roundingMode: opt.id })}
                      aria-pressed={active}
                      className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                        active
                          ? 'bg-white text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                          : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Overview settings" className="space-y-2.5">
          <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Overview
          </h2>
          <div className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Quick actions panel
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Show shortcut links beside upcoming exams
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.overview.showQuickActions}
                aria-label="Toggle quick actions panel on Overview"
                onClick={() =>
                  onUpdateOverview({ showQuickActions: !settings.overview.showQuickActions })
                }
                className={`rounded-md border px-3 py-1 text-xs font-medium cursor-pointer ${
                  settings.overview.showQuickActions
                    ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-200 dark:bg-zinc-100 dark:text-zinc-900'
                    : 'border-zinc-200 bg-white text-zinc-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-400'
                }`}
              >
                {settings.overview.showQuickActions ? 'Shown' : 'Hidden'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <div>
                <label
                  htmlFor="overview-max-exams"
                  className="text-sm font-medium text-zinc-900 dark:text-zinc-100"
                >
                  Upcoming exams shown
                </label>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Maximum items in Overview timeline
                </p>
              </div>
              <select
                id="overview-max-exams"
                aria-label="Upcoming exams shown on Overview"
                value={settings.overview.maxUpcomingExams}
                onChange={(e) =>
                  onUpdateOverview({ maxUpcomingExams: Number(e.target.value) })
                }
                className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                {[2, 4, 6, 8].map((count) => (
                  <option key={count} value={count}>
                    {count} exams
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>
      </div>

      {/* 6. Data & Offline App */}
      <section aria-label="Data settings" className="space-y-2.5">
        <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Data &amp; Backups
        </h2>
        <div className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/70">
          {/* Export / Import */}
          <div className="space-y-3 px-4 py-3.5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Export / Import JSON
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Save a local JSON backup of settings, grading scales, semesters, subjects, assessments, exams, and calculators.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleExportClick}
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Export JSON</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  aria-label="Import backup JSON file"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
                  className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium hover:opacity-90 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Import JSON</span>
                </button>
              </div>
            </div>

            {importError && (
              <div
                role="alert"
                data-testid="backup-import-error"
                className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{importError}</span>
              </div>
            )}

            {pendingImport && (
              <div
                data-testid="backup-import-confirm"
                className="space-y-3 rounded-md border border-zinc-200 bg-zinc-50/80 p-3 dark:border-zinc-700 dark:bg-zinc-950/50"
              >
                <div>
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    Backup ready to import
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                    Contains {pendingImport.summary.subjectCount} subjects,{' '}
                    {pendingImport.summary.assessmentCount} assessments,{' '}
                    {pendingImport.summary.examCount} exams, and{' '}
                    {pendingImport.summary.semesterCount} semesters.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleConfirmImport('replace')}
                    style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
                    className="rounded-md px-3 py-1.5 text-xs font-medium hover:opacity-90 cursor-pointer"
                  >
                    Replace current data
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConfirmImport('merge')}
                    className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    Merge with existing
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingImport(null)}
                    className="rounded-md px-2.5 py-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {dataFeedback && (
              <p
                data-testid="backup-data-feedback"
                className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dataFeedback}</span>
              </p>
            )}
          </div>

          {/* Install PWA row (shown only when installable or iOS Safari) */}
          {(isInstallable || (isIOS && !isInstalled)) && (
            <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Install Draft ET for offline use
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {isInstallable
                    ? 'Install Draft ET on your device for standalone offline access.'
                    : 'In Safari, tap Share then "Add to Home Screen" for standalone offline access.'}
                </p>
              </div>
              {isInstallable && (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="inline-flex items-center gap-1.5 self-start rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 sm:self-auto dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 cursor-pointer"
                >
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Install app</span>
                </button>
              )}
            </div>
          )}

          {/* Reset Data */}
          <div className="px-4 py-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Reset data
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Clear all locally saved subjects, assessments, exams, semesters, and calculator inputs
                </p>
              </div>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 hover:border-red-200 hover:bg-red-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-red-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 cursor-pointer"
                >
                  Reset data
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetData();
                      setConfirmReset(false);
                      setResetDone(true);
                    }}
                    className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700 cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
            {resetDone && (
              <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
                All local subjects, assessments, exams, semesters, and calculator inputs have been cleared.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
