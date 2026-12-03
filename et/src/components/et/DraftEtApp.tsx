import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  AccentColorId,
  CalculatorId,
  CalculatorWorkspaceState,
  DraftEtBackupPayload,
  EtSettings,
  EtTab,
  Exam,
  ExamInput,
  Semester,
  SemesterInput,
  Subject,
  SubjectAssessment,
  SubjectInput,
  ThemeMode,
} from '../../types/et';
import {
  DEFAULT_CALCULATOR_STATE,
  clearAllEtData,
  createExam,
  createSemester,
  createSubject,
  partitionExams,
  saveCalculatorState,
  saveExams,
  saveSemesters,
  saveSubjects,
  setActiveSemesterInList,
  updateSubjectAssessments,
} from '../../utils/etStorage';
import {
  type SubjectAcademicSummary,
  buildUnifiedGpaHistory,
  computeCumulativeFromUnifiedSemesters,
  computeSubjectAcademicSummary,
  computeUnifiedSemesterSummaries,
} from '../../utils/calculations';
import {
  type EtRouteState,
  buildEtRouteHash,
  parseEtRouteHash,
} from '../../utils/etNavigation';
import {
  applyBackupBundle,
  buildExportBackup,
  getBackupFilename,
  serializeBackupJson,
} from '../../utils/etBackup';
import { CalculatorsView } from './CalculatorsView';
import { EtSidebar } from './EtSidebar';
import { ExamModal } from './ExamModal';
import { ExamsView } from './ExamsView';
import { OverviewView } from './OverviewView';
import { SettingsPage } from './SettingsPage';
import { SubjectModal } from './SubjectModal';
import { SubjectsView } from './SubjectsView';

interface DraftEtAppProps {
  settings: EtSettings;
  initialSubjects: Subject[];
  initialExams: Exam[];
  initialSemesters: Semester[];
  initialCalculatorState: CalculatorWorkspaceState;
  migrationNotices?: string[];
  onDismissMigrationNotices?: () => void;
  onReplaceSettings: (next: EtSettings) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onChangeAccent: (accent: AccentColorId) => void;
  onChangeCustomAccent: (hex: string) => void;
  onUpdateAcademic: (patch: Partial<EtSettings['academic']>) => void;
  onUpdateCalculations: (patch: Partial<EtSettings['calculations']>) => void;
  onUpdateOverview: (patch: Partial<EtSettings['overview']>) => void;
}

export function DraftEtApp({
  settings,
  initialSubjects,
  initialExams,
  initialSemesters,
  initialCalculatorState,
  migrationNotices = [],
  onDismissMigrationNotices,
  onReplaceSettings,
  onChangeTheme,
  onChangeAccent,
  onChangeCustomAccent,
  onUpdateAcademic,
  onUpdateCalculations,
  onUpdateOverview,
}: DraftEtAppProps) {
  const [initialRoute] = useState<EtRouteState>(() =>
    typeof window !== 'undefined'
      ? parseEtRouteHash(window.location.hash, 'semester-gpa')
      : {
          tab: 'overview',
          calculatorId: 'semester-gpa',
          mobileCalcWorkspace: false,
          subjectId: null,
        },
  );
  const [activeTab, setActiveTab] = useState<EtTab>(initialRoute.tab);
  const [selectedCalculatorId, setSelectedCalculatorId] = useState<CalculatorId>(
    initialRoute.calculatorId,
  );
  const [openCalcWorkspaceMobile, setOpenCalcWorkspaceMobile] = useState(
    initialRoute.mobileCalcWorkspace,
  );
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(
    initialRoute.subjectId,
  );

  const selectedCalcRef = useRef<CalculatorId>(selectedCalculatorId);
  selectedCalcRef.current = selectedCalculatorId;

  const [subjects, setSubjects] = useState<Subject[]>(initialSubjects);
  const [exams, setExams] = useState<Exam[]>(initialExams);
  const [semesters, setSemesters] = useState<Semester[]>(initialSemesters);
  const [calculatorState, setCalculatorState] = useState<CalculatorWorkspaceState>(
    initialCalculatorState,
  );

  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);

  const [examModalOpen, setExamModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [defaultExamSubjectId, setDefaultExamSubjectId] = useState<string | undefined>(undefined);

  useEffect(() => {
    const syncFromHash = () => {
      const parsed = parseEtRouteHash(window.location.hash, selectedCalcRef.current);
      selectedCalcRef.current = parsed.calculatorId;
      setActiveTab(parsed.tab);
      setSelectedCalculatorId(parsed.calculatorId);
      setOpenCalcWorkspaceMobile(parsed.mobileCalcWorkspace);
      setSelectedSubjectId(parsed.subjectId);
    };
    window.addEventListener('popstate', syncFromHash);
    window.addEventListener('hashchange', syncFromHash);
    return () => {
      window.removeEventListener('popstate', syncFromHash);
      window.removeEventListener('hashchange', syncFromHash);
    };
  }, []);

  useEffect(() => {
    if (
      activeTab === 'subjects' &&
      selectedSubjectId &&
      !subjects.some((s) => s.id === selectedSubjectId)
    ) {
      setSelectedSubjectId(null);
      if (typeof window !== 'undefined' && window.location.hash !== '#subjects') {
        window.history.replaceState(null, '', '#subjects');
      }
    }
  }, [activeTab, selectedSubjectId, subjects]);

  useEffect(() => {
    saveSubjects(subjects);
  }, [subjects]);

  useEffect(() => {
    saveExams(exams);
  }, [exams]);

  useEffect(() => {
    saveSemesters(semesters);
  }, [semesters]);

  useEffect(() => {
    saveCalculatorState(calculatorState);
  }, [calculatorState]);

  const handleChangeCalculatorState = (patch: Partial<CalculatorWorkspaceState>) => {
    setCalculatorState((prev) => ({ ...prev, ...patch }));
  };

  const { upcoming: upcomingExams } = useMemo(() => partitionExams(exams), [exams]);

  // Unified Academic Computations (Single Source of Truth)
  const subjectSummaries = useMemo(() => {
    const map = new Map<string, SubjectAcademicSummary>();
    for (const subj of subjects) {
      map.set(subj.id, computeSubjectAcademicSummary(subj, settings.academic.gradingScale));
    }
    return map;
  }, [subjects, settings.academic.gradingScale]);

  const semesterSummaries = useMemo(
    () =>
      computeUnifiedSemesterSummaries(
        semesters,
        subjects,
        settings.academic.gradingScale,
        subjectSummaries,
      ),
    [semesters, subjects, settings.academic.gradingScale, subjectSummaries],
  );

  const activeSemesterSummary = useMemo(() => {
    return (
      semesterSummaries.find((s) => s.semester.isActive && s.semester.kind === 'tracked') ??
      semesterSummaries.find((s) => s.semester.isActive) ??
      semesterSummaries.find((s) => s.semester.kind === 'tracked') ??
      null
    );
  }, [semesterSummaries]);

  const cumulativeSummary = useMemo(
    () => computeCumulativeFromUnifiedSemesters(semesterSummaries),
    [semesterSummaries],
  );

  const semesterGpaHistory = useMemo(
    () => buildUnifiedGpaHistory(semesterSummaries),
    [semesterSummaries],
  );

  // Subject Handlers
  const handleSaveSubject = (input: SubjectInput, existingId?: string) => {
    if (existingId) {
      setSubjects((prev) =>
        prev.map((s) => (s.id === existingId ? createSubject(input, s) : s)),
      );
    } else {
      const created = createSubject(input);
      setSubjects((prev) => [created, ...prev]);
    }
  };

  const handleDeleteSubject = (subjectId: string) => {
    setSubjects((prev) => prev.filter((s) => s.id !== subjectId));
    setExams((prev) =>
      prev.map((e) => (e.subjectId === subjectId ? { ...e, subjectId: undefined } : e)),
    );
    setCalculatorState((prev) =>
      prev.selectedWeightedSubjectId === subjectId
        ? { ...prev, selectedWeightedSubjectId: null }
        : prev,
    );
    if (selectedSubjectId === subjectId) {
      navigateTo({ tab: 'subjects', subjectId: null, replace: true });
    }
  };

  const handleChangeSubjectAssessments = (
    subjectId: string,
    assessments: SubjectAssessment[],
  ) => {
    setSubjects((prev) =>
      prev.map((subj) =>
        subj.id === subjectId ? updateSubjectAssessments(subj, assessments) : subj,
      ),
    );
  };

  const handleChangeSubjectSemester = (subjectId: string, semesterId: string | undefined) => {
    setSubjects((prev) =>
      prev.map((subj) =>
        subj.id === subjectId
          ? { ...subj, semesterId, updatedAt: new Date().toISOString() }
          : subj,
      ),
    );
  };

  // Semester Handlers
  const handleAddSemester = (input: SemesterInput) => {
    const created = createSemester(input);
    setSemesters((prev) => {
      const next = [...prev, created];
      return created.isActive ? setActiveSemesterInList(next, created.id) : next;
    });
  };

  const handleUpdateSemester = (semesterId: string, patch: Partial<Semester>) => {
    setSemesters((prev) =>
      prev.map((sem) =>
        sem.id === semesterId
          ? { ...sem, ...patch, updatedAt: new Date().toISOString() }
          : sem,
      ),
    );
  };

  const handleSetActiveSemester = (semesterId: string) => {
    setSemesters((prev) => setActiveSemesterInList(prev, semesterId));
  };

  const handleDeleteSemester = (semesterId: string) => {
    setSemesters((prev) => {
      const remaining = prev.filter((s) => s.id !== semesterId);
      const deleted = prev.find((s) => s.id === semesterId);
      if (deleted?.isActive) {
        const nextTracked = remaining.find((s) => s.kind === 'tracked');
        if (nextTracked) {
          return setActiveSemesterInList(remaining, nextTracked.id);
        }
      }
      return remaining;
    });
    // Safely unassign subjects that belonged to the deleted semester without deleting them
    setSubjects((prev) =>
      prev.map((subj) =>
        subj.semesterId === semesterId
          ? { ...subj, semesterId: undefined, updatedAt: new Date().toISOString() }
          : subj,
      ),
    );
  };

  // Exam Handlers
  const handleSaveExam = (input: ExamInput, existingId?: string) => {
    if (existingId) {
      setExams((prev) => prev.map((e) => (e.id === existingId ? createExam(input, e) : e)));
    } else {
      const created = createExam(input);
      setExams((prev) => [...prev, created]);
    }
  };

  const handleToggleExamComplete = (examId: string) => {
    setExams((prev) =>
      prev.map((e) =>
        e.id === examId
          ? { ...e, completed: !e.completed, updatedAt: new Date().toISOString() }
          : e,
      ),
    );
  };

  const handleDeleteExam = (examId: string) => {
    setExams((prev) => prev.filter((e) => e.id !== examId));
  };

  // Backup Export / Import / Reset
  const handleExportBackup = () => {
    const payload = buildExportBackup({
      settings,
      subjects,
      exams,
      semesters,
      calculatorState,
    });
    return {
      filename: getBackupFilename(),
      content: serializeBackupJson(payload),
    };
  };

  const handleImportBackup = (
    payload: DraftEtBackupPayload,
    mode: 'replace' | 'merge',
  ) => {
    const applied = applyBackupBundle(
      { settings, subjects, exams, semesters, calculatorState },
      payload,
      mode,
    );
    onReplaceSettings(applied.settings);
    setSubjects(applied.subjects);
    setExams(applied.exams);
    setSemesters(applied.semesters);
    setCalculatorState(applied.calculatorState);
    setSelectedSubjectId(null);
  };

  const handleResetAllData = () => {
    clearAllEtData();
    setSubjects([]);
    setExams([]);
    setSemesters([]);
    setCalculatorState({ ...DEFAULT_CALCULATOR_STATE });
    setSelectedSubjectId(null);
  };

  const navigateTo = (next: {
    tab: EtTab;
    calculatorId?: CalculatorId;
    mobileCalcWorkspace?: boolean;
    subjectId?: string | null;
    replace?: boolean;
  }) => {
    const calcId = next.calculatorId ?? selectedCalcRef.current;
    if (next.calculatorId !== undefined) {
      selectedCalcRef.current = next.calculatorId;
      setSelectedCalculatorId(next.calculatorId);
    }
    const mobileWs =
      next.tab === 'calculators' ? (next.mobileCalcWorkspace ?? false) : false;
    const subjId = next.tab === 'subjects' ? (next.subjectId ?? null) : null;

    setActiveTab(next.tab);
    setOpenCalcWorkspaceMobile(mobileWs);
    setSelectedSubjectId(subjId);

    if (typeof window !== 'undefined') {
      const nextHash = buildEtRouteHash({
        tab: next.tab,
        calculatorId: calcId,
        mobileCalcWorkspace: mobileWs,
        subjectId: subjId,
      });
      if (window.location.hash !== nextHash) {
        if (next.replace) {
          window.history.replaceState(null, '', nextHash);
        } else {
          window.history.pushState(null, '', nextHash);
        }
      }
    }
  };

  // Navigation & Modal Helpers
  const openAddSubjectModal = () => {
    setEditingSubject(null);
    setSubjectModalOpen(true);
  };

  const openEditSubjectModal = (subject: Subject) => {
    setEditingSubject(subject);
    setSubjectModalOpen(true);
  };

  const openAddExamModal = (subjectId?: string) => {
    setEditingExam(null);
    setDefaultExamSubjectId(subjectId);
    setExamModalOpen(true);
  };

  const openEditExamModal = (exam: Exam) => {
    setEditingExam(exam);
    setDefaultExamSubjectId(undefined);
    setExamModalOpen(true);
  };

  const handleSelectTab = (tab: EtTab) => {
    navigateTo({
      tab,
      mobileCalcWorkspace: false,
      subjectId: null,
    });
  };

  const handleOpenInWeightedCalculator = (subjectId: string) => {
    setCalculatorState((prev) => ({ ...prev, selectedWeightedSubjectId: subjectId }));
    navigateTo({
      tab: 'calculators',
      calculatorId: 'weighted-grade',
      mobileCalcWorkspace: true,
    });
  };

  const handleOpenInFinalExamCalculator = (
    subject: Subject,
    summary: SubjectAcademicSummary,
  ) => {
    const ungradedExam = (subject.assessments ?? []).find(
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
    const parsedNumericTarget = subject.targetGrade
      ? Number(subject.targetGrade.replace('%', '').trim())
      : NaN;

    setCalculatorState((prev) => ({
      ...prev,
      ...(summary.currentGrade !== null
        ? {
            finalExamMode: useContribution ? 'weighted-contribution' : 'current-average',
            finalExamCurrentValue: useContribution
              ? Number(summary.weightedResult.earnedContribution.toFixed(2)).toString()
              : Number(summary.currentGrade.toFixed(2)).toString(),
          }
        : {
            finalExamMode: 'current-average',
            finalExamCurrentValue: '',
          }),
      finalExamWeight: Number(examWeight.toFixed(2)).toString(),
      ...(Number.isFinite(parsedNumericTarget) &&
      parsedNumericTarget >= 0 &&
      parsedNumericTarget <= 100
        ? { finalExamTarget: String(parsedNumericTarget) }
        : {}),
    }));
    navigateTo({
      tab: 'calculators',
      calculatorId: 'final-exam',
      mobileCalcWorkspace: true,
    });
  };

  return (
    <div className="min-h-screen bg-zinc-50 pb-20 text-zinc-900 md:pb-8 md:pl-56 dark:bg-zinc-950 dark:text-zinc-100">
      <EtSidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        theme={settings.theme}
        onToggleTheme={() => onChangeTheme(settings.theme === 'light' ? 'dark' : 'light')}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'overview' && (
          <OverviewView
            subjects={subjects}
            subjectSummaries={subjectSummaries}
            upcomingExams={upcomingExams}
            semesterGpaHistory={semesterGpaHistory}
            activeSemesterSummary={activeSemesterSummary}
            cumulativeSummary={cumulativeSummary}
            maxGpa={settings.academic.gradingScale.maxGpa}
            decimals={settings.academic.decimalPrecision}
            roundingMode={settings.calculations.roundingMode}
            showQuickActions={settings.overview.showQuickActions}
            maxUpcomingExams={settings.overview.maxUpcomingExams}
            onNavigateTab={handleSelectTab}
            onOpenCalculator={(calcId) => {
              navigateTo({
                tab: 'calculators',
                calculatorId: calcId,
                mobileCalcWorkspace: true,
              });
            }}
            onOpenSubject={(subjId) => {
              navigateTo({ tab: 'subjects', subjectId: subjId });
            }}
            onOpenEditExam={openEditExamModal}
            onOpenAddSubject={openAddSubjectModal}
            onOpenAddExam={() => openAddExamModal()}
          />
        )}

        {activeTab === 'calculators' && (
          <CalculatorsView
            selectedCalculatorId={selectedCalculatorId}
            onSelectCalculator={(calcId) => {
              navigateTo({
                tab: 'calculators',
                calculatorId: calcId,
                mobileCalcWorkspace: true,
              });
            }}
            initialMobileWorkspace={openCalcWorkspaceMobile}
            mobileShowWorkspace={openCalcWorkspaceMobile}
            onChangeMobileWorkspace={(open) => {
              navigateTo({
                tab: 'calculators',
                calculatorId: selectedCalcRef.current,
                mobileCalcWorkspace: open,
              });
            }}
            calculatorState={calculatorState}
            onChangeCalculatorState={handleChangeCalculatorState}
            settings={settings}
            subjects={subjects}
            subjectSummaries={subjectSummaries}
            semesters={semesters}
            semesterSummaries={semesterSummaries}
            unifiedCumulative={cumulativeSummary}
            onChangeSubjectAssessments={handleChangeSubjectAssessments}
            onViewSubject={(subjId) => {
              navigateTo({ tab: 'subjects', subjectId: subjId });
            }}
            onAddSemester={handleAddSemester}
            onUpdateSemester={handleUpdateSemester}
            onDeleteSemester={handleDeleteSemester}
            onOpenSettings={() => handleSelectTab('settings')}
          />
        )}

        {activeTab === 'subjects' && (
          <SubjectsView
            subjects={subjects}
            subjectSummaries={subjectSummaries}
            semesters={semesters}
            exams={exams}
            gradingScale={settings.academic.gradingScale}
            decimals={settings.academic.decimalPrecision}
            roundingMode={settings.calculations.roundingMode}
            selectedSubjectId={selectedSubjectId}
            onSelectSubject={(subjId) => {
              navigateTo({ tab: 'subjects', subjectId: subjId });
            }}
            onOpenAddSubject={openAddSubjectModal}
            onOpenEditSubject={openEditSubjectModal}
            onDeleteSubject={handleDeleteSubject}
            onChangeSubjectAssessments={handleChangeSubjectAssessments}
            onChangeSubjectSemester={handleChangeSubjectSemester}
            onAddExamForSubject={(subjId) => openAddExamModal(subjId)}
            onOpenEditExam={openEditExamModal}
            onOpenInWeightedCalculator={handleOpenInWeightedCalculator}
            onOpenInFinalExamCalculator={handleOpenInFinalExamCalculator}
          />
        )}

        {activeTab === 'exams' && (
          <ExamsView
            exams={exams}
            subjects={subjects}
            onOpenAddExam={() => openAddExamModal()}
            onOpenEditExam={openEditExamModal}
            onToggleComplete={handleToggleExamComplete}
            onDeleteExam={handleDeleteExam}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsPage
            settings={settings}
            semesters={semesters}
            semesterSummaries={semesterSummaries}
            subjects={subjects}
            migrationNotices={migrationNotices}
            onDismissMigrationNotices={onDismissMigrationNotices}
            onBack={() => handleSelectTab('overview')}
            onChangeTheme={onChangeTheme}
            onChangeAccent={onChangeAccent}
            onChangeCustomAccent={onChangeCustomAccent}
            onUpdateAcademic={onUpdateAcademic}
            onUpdateCalculations={onUpdateCalculations}
            onUpdateOverview={onUpdateOverview}
            onAddSemester={handleAddSemester}
            onUpdateSemester={handleUpdateSemester}
            onSetActiveSemester={handleSetActiveSemester}
            onDeleteSemester={handleDeleteSemester}
            onChangeSubjectSemester={handleChangeSubjectSemester}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onResetData={handleResetAllData}
          />
        )}
      </main>

      <SubjectModal
        isOpen={subjectModalOpen}
        editingSubject={editingSubject}
        semesters={semesters}
        onClose={() => setSubjectModalOpen(false)}
        onSave={handleSaveSubject}
      />

      <ExamModal
        isOpen={examModalOpen}
        editingExam={editingExam}
        defaultSubjectId={defaultExamSubjectId}
        subjects={subjects}
        onClose={() => setExamModalOpen(false)}
        onSave={handleSaveExam}
      />
    </div>
  );
}
