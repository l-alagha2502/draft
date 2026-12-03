export type EtTab = 'overview' | 'calculators' | 'subjects' | 'exams' | 'settings';

export type ThemeMode = 'light' | 'dark';

export type AccentColorId = 'ink' | 'blue' | 'emerald' | 'amber' | 'violet' | 'custom';

export type SubjectIconId =
  | 'book-open'
  | 'atom'
  | 'calculator'
  | 'flask-conical'
  | 'globe'
  | 'code-2'
  | 'landmark'
  | 'palette'
  | 'music'
  | 'microscope';

export type CalculatorGroupId = 'gpa' | 'grades' | 'quick-tools';

export type CalculatorId =
  | 'semester-gpa'
  | 'cumulative-gpa'
  | 'weighted-grade'
  | 'final-exam'
  | 'percentage-of-number'
  | 'percentage-change'
  | 'percentage-difference'
  | 'average'
  | 'points-to-percentage'
  | 'percentage-to-points';

export interface CalculatorFieldPreview {
  label: string;
  placeholder: string;
  unit?: string;
}

export interface CalculatorDefinition {
  id: CalculatorId;
  group: CalculatorGroupId;
  name: string;
  shortDescription: string;
  iconName:
    | 'graduation-cap'
    | 'layers'
    | 'percent'
    | 'target'
    | 'hash'
    | 'trending-up'
    | 'arrow-left-right'
    | 'sigma'
    | 'divide'
    | 'equal';
  fields: CalculatorFieldPreview[];
  outputLabel: string;
  outputEmptyText: string;
}

export type GradingScalePresetId = '4.0-us' | '5.0' | '10.0' | 'custom';

export interface GradeScaleEntry {
  id: string;
  label: string;
  gradePoints: number;
  minPercent?: number;
  maxPercent?: number;
}

export interface GradingScaleConfig {
  presetId: GradingScalePresetId;
  name: string;
  maxGpa: number;
  entries: GradeScaleEntry[];
}

export interface SemesterCourseRow {
  id: string;
  name: string;
  creditHours: string;
  gradeId: string;
}

export interface CumulativeSemesterRow {
  id: string;
  label: string;
  gpa: string;
  credits: string;
}

export type AssessmentType =
  | 'exam'
  | 'quiz'
  | 'assignment'
  | 'project'
  | 'participation'
  | 'custom';

export interface WeightedAssessmentRow {
  id: string;
  name: string;
  weight: string;
  mode: 'percent' | 'points';
  scorePercent: string;
  pointsEarned: string;
  maxPoints: string;
  ungraded: boolean;
}

export interface SubjectAssessment extends WeightedAssessmentRow {
  type: AssessmentType;
  customTypeLabel?: string;
  notes?: string;
}

export type SemesterKind = 'tracked' | 'historical';

export interface Semester {
  id: string;
  name: string;
  kind: SemesterKind;
  isActive: boolean;
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  historicalGpa?: string;
  historicalCredits?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SemesterInput {
  name: string;
  kind: SemesterKind;
  isActive?: boolean;
  startDate?: string;
  endDate?: string;
  historicalGpa?: string;
  historicalCredits?: string;
}

export interface CalculatorWorkspaceState {
  semesterCourses: SemesterCourseRow[];
  cumulativeMode: 'previous-gpa' | 'previous-semesters';
  cumulativePreviousGpa: string;
  cumulativePreviousCredits: string;
  cumulativeCurrentGpa: string;
  cumulativeCurrentCredits: string;
  cumulativeSemesters: CumulativeSemesterRow[];
  weightedAssessments: WeightedAssessmentRow[];
  selectedWeightedSubjectId?: string | null;
  finalExamMode: 'current-average' | 'weighted-contribution';
  finalExamCurrentValue: string;
  finalExamWeight: string;
  finalExamTarget: string;
  finalExamHypothetical: string;
  pctOfNumPercent: string;
  pctOfNumValue: string;
  pctChangeOriginal: string;
  pctChangeNew: string;
  pctDiffFirst: string;
  pctDiffSecond: string;
  averageValues: string[];
  ptsToPctEarned: string;
  ptsToPctTotal: string;
  pctToPtsPercent: string;
  pctToPtsTotal: string;
}

export interface Subject {
  id: string;
  name: string;
  semesterId?: string;
  color?: string;
  icon?: SubjectIconId;
  teacherName?: string;
  creditHours?: number;
  targetGrade?: string;
  notes?: string;
  assessments?: SubjectAssessment[];
  currentGrade?: number;
  createdAt: string;
  updatedAt: string;
}

export interface SubjectInput {
  name: string;
  semesterId?: string;
  color?: string;
  icon?: SubjectIconId;
  teacherName?: string;
  creditHours?: string;
  targetGrade?: string;
  notes?: string;
}

export interface Exam {
  id: string;
  name: string;
  subjectId?: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
  description?: string;
  color?: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ExamInput {
  name: string;
  subjectId?: string;
  date: string;
  time?: string;
  description?: string;
  color?: string;
}

export interface EtSettings {
  theme: ThemeMode;
  accentColor: AccentColorId;
  customAccentHex: string;
  academic: {
    gradingSystem: 'percentage-standard' | 'letter-us' | 'custom';
    gpaScale: '4.0' | '4.3' | '5.0' | '100';
    decimalPrecision: 1 | 2 | 3;
    gradingScale: GradingScaleConfig;
  };
  calculations: {
    roundingMode: 'nearest' | 'floor' | 'ceil';
    weightValidation: 'strict' | 'flexible';
  };
  overview: {
    showQuickActions: boolean;
    maxUpcomingExams: number;
  };
}

export interface DraftEtBackupPayload {
  app: 'Draft ET';
  schemaVersion: number;
  exportedAt: string;
  settings: EtSettings;
  subjects: Subject[];
  exams: Exam[];
  semesters: Semester[];
  calculatorState: CalculatorWorkspaceState;
}
