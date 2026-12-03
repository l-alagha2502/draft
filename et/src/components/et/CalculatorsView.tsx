import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Calculator,
  Divide,
  Equal,
  GraduationCap,
  Hash,
  Layers,
  Percent,
  Sigma,
  Target,
  TrendingUp,
} from 'lucide-react';
import { CALCULATORS, CALCULATOR_GROUPS, getCalculatorById } from '../../data/calculators';
import type {
  CalculatorDefinition,
  CalculatorId,
  CalculatorWorkspaceState,
  EtSettings,
  Semester,
  SemesterInput,
  Subject,
  SubjectAssessment,
} from '../../types/et';
import type {
  SubjectAcademicSummary,
  UnifiedCumulativeSummary,
  UnifiedSemesterSummary,
} from '../../utils/calculations';
import { CumulativeGpaCalculator, SemesterGpaCalculator } from './calculators/GpaCalculators';
import { FinalExamCalculator, WeightedGradeCalculator } from './calculators/GradeCalculators';
import { QuickToolsCalculator } from './calculators/QuickToolsCalculators';

interface CalculatorsViewProps {
  selectedCalculatorId: CalculatorId;
  onSelectCalculator: (id: CalculatorId) => void;
  initialMobileWorkspace?: boolean;
  mobileShowWorkspace?: boolean;
  onChangeMobileWorkspace?: (open: boolean) => void;
  calculatorState: CalculatorWorkspaceState;
  onChangeCalculatorState: (patch: Partial<CalculatorWorkspaceState>) => void;
  settings: EtSettings;
  subjects: Subject[];
  subjectSummaries: Map<string, SubjectAcademicSummary>;
  semesters: Semester[];
  semesterSummaries: UnifiedSemesterSummary[];
  unifiedCumulative: UnifiedCumulativeSummary;
  onChangeSubjectAssessments: (subjectId: string, assessments: SubjectAssessment[]) => void;
  onViewSubject: (subjectId: string) => void;
  onAddSemester: (input: SemesterInput) => void;
  onUpdateSemester: (id: string, patch: Partial<Semester>) => void;
  onDeleteSemester: (id: string) => void;
  onOpenSettings: () => void;
}

function renderCalculatorIcon(iconName: CalculatorDefinition['iconName'], className = 'h-4 w-4') {
  switch (iconName) {
    case 'graduation-cap':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'layers':
      return <Layers className={className} aria-hidden="true" />;
    case 'percent':
      return <Percent className={className} aria-hidden="true" />;
    case 'target':
      return <Target className={className} aria-hidden="true" />;
    case 'hash':
      return <Hash className={className} aria-hidden="true" />;
    case 'trending-up':
      return <TrendingUp className={className} aria-hidden="true" />;
    case 'arrow-left-right':
      return <ArrowLeftRight className={className} aria-hidden="true" />;
    case 'sigma':
      return <Sigma className={className} aria-hidden="true" />;
    case 'divide':
      return <Divide className={className} aria-hidden="true" />;
    case 'equal':
      return <Equal className={className} aria-hidden="true" />;
    default:
      return <Calculator className={className} aria-hidden="true" />;
  }
}

export function CalculatorsView({
  selectedCalculatorId,
  onSelectCalculator,
  initialMobileWorkspace = false,
  mobileShowWorkspace: controlledMobileShowWorkspace,
  onChangeMobileWorkspace,
  calculatorState,
  onChangeCalculatorState,
  settings,
  subjects,
  subjectSummaries,
  semesters,
  semesterSummaries,
  unifiedCumulative,
  onChangeSubjectAssessments,
  onViewSubject,
  onAddSemester,
  onUpdateSemester,
  onDeleteSemester,
  onOpenSettings,
}: CalculatorsViewProps) {
  const [internalMobileShowWorkspace, setInternalMobileShowWorkspace] =
    useState(initialMobileWorkspace);

  useEffect(() => {
    if (initialMobileWorkspace) {
      setInternalMobileShowWorkspace(true);
    }
  }, [initialMobileWorkspace, selectedCalculatorId]);

  const mobileShowWorkspace =
    controlledMobileShowWorkspace !== undefined
      ? controlledMobileShowWorkspace
      : internalMobileShowWorkspace;

  const activeCalc = getCalculatorById(selectedCalculatorId);
  const activeGroup = CALCULATOR_GROUPS.find((g) => g.id === activeCalc.group);
  const decimals = settings.academic.decimalPrecision;
  const roundingMode = settings.calculations.roundingMode;
  const gradingScale = settings.academic.gradingScale;

  const handleSelectTool = (id: CalculatorId) => {
    onSelectCalculator(id);
    if (onChangeMobileWorkspace) {
      onChangeMobileWorkspace(true);
    } else {
      setInternalMobileShowWorkspace(true);
    }
  };

  const handleBackToAllCalculators = () => {
    if (onChangeMobileWorkspace) {
      onChangeMobileWorkspace(false);
    } else {
      setInternalMobileShowWorkspace(false);
    }
  };

  const renderActiveCalculator = () => {
    switch (activeCalc.id) {
      case 'semester-gpa':
        return (
          <SemesterGpaCalculator
            state={calculatorState}
            onChangeState={onChangeCalculatorState}
            gradingScale={gradingScale}
            decimals={decimals}
            roundingMode={roundingMode}
            onOpenSettings={onOpenSettings}
            semesters={semesters}
            subjects={subjects}
            subjectSummaries={subjectSummaries}
          />
        );
      case 'cumulative-gpa':
        return (
          <CumulativeGpaCalculator
            state={calculatorState}
            onChangeState={onChangeCalculatorState}
            gradingScale={gradingScale}
            decimals={decimals}
            roundingMode={roundingMode}
            semesters={semesters}
            semesterSummaries={semesterSummaries}
            unifiedCumulative={unifiedCumulative}
            onAddSemester={onAddSemester}
            onUpdateSemester={onUpdateSemester}
            onDeleteSemester={onDeleteSemester}
          />
        );
      case 'weighted-grade':
        return (
          <WeightedGradeCalculator
            state={calculatorState}
            onChangeState={onChangeCalculatorState}
            decimals={decimals}
            roundingMode={roundingMode}
            subjects={subjects}
            onChangeSubjectAssessments={onChangeSubjectAssessments}
            onViewSubject={onViewSubject}
          />
        );
      case 'final-exam':
        return (
          <FinalExamCalculator
            state={calculatorState}
            onChangeState={onChangeCalculatorState}
            decimals={decimals}
            roundingMode={roundingMode}
            subjects={subjects}
            subjectSummaries={subjectSummaries}
          />
        );
      case 'percentage-of-number':
      case 'percentage-change':
      case 'percentage-difference':
      case 'average':
      case 'points-to-percentage':
      case 'percentage-to-points':
        return (
          <QuickToolsCalculator
            calculatorId={activeCalc.id}
            state={calculatorState}
            onChangeState={onChangeCalculatorState}
            decimals={decimals}
            roundingMode={roundingMode}
          />
        );
    }
  };

  return (
    <div className="flex flex-col gap-4 lg:h-[calc(100vh-4rem)]">
      {/* Compact Top Header */}
      <div className="shrink-0">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Calculators
        </h1>
        <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
          Choose a GPA, grade, or quick percentage tool on the left to calculate on the right.
        </p>
      </div>

      {/* Two-panel split workspace */}
      <div className="flex min-h-0 flex-1 flex-col gap-5 lg:flex-row">
        {/* Left panel: Independent scrollable calculator selector */}
        <aside
          aria-label="Calculator selector"
          className={`flex min-h-0 flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white lg:w-72 xl:w-[330px] lg:shrink-0 dark:border-zinc-800 dark:bg-zinc-900/70 ${
            mobileShowWorkspace ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="shrink-0 border-b border-zinc-100 px-3.5 py-2.5 dark:border-zinc-800">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              All tools ({CALCULATORS.length})
            </p>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-3">
            {CALCULATOR_GROUPS.map((group) => {
              const items = CALCULATORS.filter((c) => c.group === group.id);
              return (
                <section key={group.id} aria-label={group.label} className="space-y-1.5">
                  <div className="flex items-baseline justify-between px-1.5">
                    <h2 className="font-display text-xs font-semibold tracking-wide text-zinc-500 dark:text-zinc-400">
                      {group.label}
                    </h2>
                    <span className="text-[11px] text-zinc-400 tabular-nums dark:text-zinc-500">
                      {items.length}
                    </span>
                  </div>

                  <div className="space-y-1">
                    {items.map((calc) => {
                      const isSelected = calc.id === activeCalc.id;
                      return (
                        <button
                          key={calc.id}
                          type="button"
                          onClick={() => handleSelectTool(calc.id)}
                          aria-pressed={isSelected}
                          style={
                            isSelected
                              ? { backgroundColor: 'var(--et-accent-subtle)' }
                              : undefined
                          }
                          className={`flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--et-accent)] ${
                            isSelected
                              ? ''
                              : 'hover:bg-zinc-100/80 dark:hover:bg-zinc-800/50'
                          }`}
                        >
                          <span
                            style={
                              isSelected
                                ? {
                                    backgroundColor: 'var(--et-accent)',
                                    color: 'var(--et-accent-fg)',
                                  }
                                : undefined
                            }
                            className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${
                              isSelected
                                ? 'border-transparent'
                                : 'border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400'
                            }`}
                          >
                            {renderCalculatorIcon(calc.iconName, 'h-3.5 w-3.5')}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span
                              style={
                                isSelected ? { color: 'var(--et-accent-subtle-fg)' } : undefined
                              }
                              className={`block truncate text-sm ${
                                isSelected
                                  ? 'font-semibold'
                                  : 'font-medium text-zinc-900 dark:text-zinc-100'
                              }`}
                            >
                              {calc.name}
                            </span>
                            <span className="mt-0.5 line-clamp-1 block text-xs text-zinc-500 dark:text-zinc-400">
                              {calc.shortDescription}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </aside>

        {/* Right panel: Active calculator workspace */}
        <section
          aria-label={`${activeCalc.name} workspace`}
          className={`flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto rounded-lg border border-zinc-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900/70 ${
            mobileShowWorkspace ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Mobile & Tablet back to selector */}
          <div className="mb-4 lg:hidden">
            <button
              type="button"
              onClick={handleBackToAllCalculators}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>All calculators</span>
            </button>
          </div>

          <div className="flex items-start justify-between gap-4 border-b border-zinc-100 pb-4 dark:border-zinc-800">
            <div className="flex items-start gap-3">
              <div
                style={{
                  backgroundColor: 'var(--et-accent-subtle)',
                  color: 'var(--et-accent-subtle-fg)',
                }}
                className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md"
              >
                {renderCalculatorIcon(activeCalc.iconName, 'h-5 w-5')}
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  {activeGroup?.label}
                </p>
                <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  {activeCalc.name}
                </h2>
                <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
                  {activeCalc.shortDescription}
                </p>
              </div>
            </div>
          </div>

          {/* Functional Calculator Body */}
          <div className="mt-5 flex-1">{renderActiveCalculator()}</div>
        </section>
      </div>
    </div>
  );
}
