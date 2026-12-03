import type {
  CumulativeSemesterRow,
  EtSettings,
  GradeScaleEntry,
  GradingScaleConfig,
  Semester,
  SemesterCourseRow,
  Subject,
  WeightedAssessmentRow,
} from '../types/et';
import { findGradeEntry, mapPercentToGradeEntry } from './gradingScale';

export type RoundingMode = EtSettings['calculations']['roundingMode'];

export function parseNumberInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

export function roundValue(
  value: number,
  decimals: 1 | 2 | 3 = 2,
  mode: RoundingMode = 'nearest',
): number {
  if (!Number.isFinite(value)) return value;
  const factor = 10 ** decimals;
  let rounded: number;

  if (mode === 'floor') {
    rounded = Math.floor(value * factor + 1e-12) / factor;
  } else if (mode === 'ceil') {
    rounded = Math.ceil(value * factor - 1e-12) / factor;
  } else {
    const sign = value < 0 ? -1 : 1;
    rounded = (sign * Math.round(Math.abs(value) * factor + 1e-12)) / factor;
  }

  return Object.is(rounded, -0) ? 0 : rounded;
}

export function formatCalculatedNumber(
  value: number,
  decimals: 1 | 2 | 3 = 2,
  mode: RoundingMode = 'nearest',
): string {
  const rounded = roundValue(value, decimals, mode);
  return rounded.toFixed(decimals);
}

// ============================================================================
// 1. Semester GPA
// ============================================================================

export interface SemesterGpaResult {
  status: 'empty' | 'incomplete' | 'invalid' | 'valid';
  gpa: number | null;
  totalCredits: number;
  totalQualityPoints: number;
  courseCount: number;
  scaleName: string;
  maxGpa: number;
  message?: string;
  rowErrors: Record<string, string>;
  hasUnmappedGrades: boolean;
}

export function calculateSemesterGpa(
  courses: SemesterCourseRow[],
  scale: GradingScaleConfig,
): SemesterGpaResult {
  if (courses.length === 0) {
    return {
      status: 'empty',
      gpa: null,
      totalCredits: 0,
      totalQualityPoints: 0,
      courseCount: 0,
      scaleName: scale.name,
      maxGpa: scale.maxGpa,
      message: 'Add at least one course to calculate your semester GPA.',
      rowErrors: {},
      hasUnmappedGrades: false,
    };
  }

  const rowErrors: Record<string, string> = {};
  let totalCredits = 0;
  let totalQualityPoints = 0;
  let hasIncomplete = false;
  let hasInvalid = false;
  let hasUnmappedGrades = false;

  for (const course of courses) {
    const credits = parseNumberInput(course.creditHours);
    const gradeEntry = findGradeEntry(scale, course.gradeId);

    if (course.creditHours.trim() === '') {
      hasIncomplete = true;
      rowErrors[course.id] = 'Enter credit hours.';
      continue;
    }

    if (credits === null || credits <= 0) {
      hasInvalid = true;
      rowErrors[course.id] = 'Credit hours must be greater than 0.';
      continue;
    }

    if (!course.gradeId) {
      hasIncomplete = true;
      rowErrors[course.id] = 'Select a grade.';
      continue;
    }

    if (!gradeEntry) {
      hasInvalid = true;
      hasUnmappedGrades = true;
      rowErrors[course.id] = 'Selected grade is not in the active scale. Choose a new grade.';
      continue;
    }

    totalCredits += credits;
    totalQualityPoints += credits * gradeEntry.gradePoints;
  }

  if (hasInvalid) {
    return {
      status: 'invalid',
      gpa: null,
      totalCredits,
      totalQualityPoints,
      courseCount: courses.length,
      scaleName: scale.name,
      maxGpa: scale.maxGpa,
      message: hasUnmappedGrades
        ? 'The active grading scale changed. Select a matching grade for highlighted courses.'
        : 'Fix highlighted course values (credit hours must be greater than 0).',
      rowErrors,
      hasUnmappedGrades,
    };
  }

  if (hasIncomplete || totalCredits <= 0) {
    return {
      status: 'incomplete',
      gpa: null,
      totalCredits,
      totalQualityPoints,
      courseCount: courses.length,
      scaleName: scale.name,
      maxGpa: scale.maxGpa,
      message:
        totalCredits <= 0
          ? 'Total credit hours must be greater than 0 to calculate GPA.'
          : 'Complete all course credit hours and grades to calculate GPA.',
      rowErrors,
      hasUnmappedGrades,
    };
  }

  return {
    status: 'valid',
    gpa: totalQualityPoints / totalCredits,
    totalCredits,
    totalQualityPoints,
    courseCount: courses.length,
    scaleName: scale.name,
    maxGpa: scale.maxGpa,
    rowErrors,
    hasUnmappedGrades,
  };
}

// ============================================================================
// 2. Cumulative GPA
// ============================================================================

export interface CumulativeGpaResult {
  status: 'empty' | 'incomplete' | 'invalid' | 'valid';
  gpa: number | null;
  totalCredits: number;
  totalQualityPoints: number;
  entryCount: number;
  message?: string;
  rowErrors: Record<string, string>;
}

export function calculateCumulativeFromPrevious(params: {
  previousGpa: string;
  previousCredits: string;
  currentGpa: string;
  currentCredits: string;
  maxGpa: number;
}): CumulativeGpaResult {
  const { previousGpa, previousCredits, currentGpa, currentCredits, maxGpa } = params;
  const allBlank =
    previousGpa.trim() === '' &&
    previousCredits.trim() === '' &&
    currentGpa.trim() === '' &&
    currentCredits.trim() === '';

  if (allBlank) {
    return {
      status: 'empty',
      gpa: null,
      totalCredits: 0,
      totalQualityPoints: 0,
      entryCount: 0,
      message: 'Enter your prior GPA, prior credits, current GPA, and current credits.',
      rowErrors: {},
    };
  }

  if (
    previousGpa.trim() === '' ||
    previousCredits.trim() === '' ||
    currentGpa.trim() === '' ||
    currentCredits.trim() === ''
  ) {
    return {
      status: 'incomplete',
      gpa: null,
      totalCredits: 0,
      totalQualityPoints: 0,
      entryCount: 0,
      message: 'Fill in all four fields to calculate your cumulative GPA.',
      rowErrors: {},
    };
  }

  const prevG = parseNumberInput(previousGpa);
  const prevC = parseNumberInput(previousCredits);
  const currG = parseNumberInput(currentGpa);
  const currC = parseNumberInput(currentCredits);

  if (prevG === null || prevC === null || currG === null || currC === null) {
    return {
      status: 'invalid',
      gpa: null,
      totalCredits: 0,
      totalQualityPoints: 0,
      entryCount: 0,
      message: 'All inputs must be valid numbers.',
      rowErrors: {},
    };
  }

  if (prevC < 0 || currC < 0) {
    return {
      status: 'invalid',
      gpa: null,
      totalCredits: 0,
      totalQualityPoints: 0,
      entryCount: 0,
      message: 'Credit hours cannot be negative.',
      rowErrors: {},
    };
  }

  if (prevG < 0 || currG < 0 || prevG > maxGpa + 1e-9 || currG > maxGpa + 1e-9) {
    return {
      status: 'invalid',
      gpa: null,
      totalCredits: 0,
      totalQualityPoints: 0,
      entryCount: 0,
      message: `GPA values must be between 0 and the active scale maximum (${maxGpa}).`,
      rowErrors: {},
    };
  }

  const totalCredits = prevC + currC;
  if (totalCredits <= 0) {
    return {
      status: 'invalid',
      gpa: null,
      totalCredits: 0,
      totalQualityPoints: 0,
      entryCount: 0,
      message: 'Combined credit hours must be greater than 0.',
      rowErrors: {},
    };
  }

  const totalQualityPoints = prevG * prevC + currG * currC;

  return {
    status: 'valid',
    gpa: totalQualityPoints / totalCredits,
    totalCredits,
    totalQualityPoints,
    entryCount: 2,
    rowErrors: {},
  };
}

export function calculateCumulativeFromSemesters(
  semesters: CumulativeSemesterRow[],
  maxGpa: number,
): CumulativeGpaResult {
  if (semesters.length === 0) {
    return {
      status: 'empty',
      gpa: null,
      totalCredits: 0,
      totalQualityPoints: 0,
      entryCount: 0,
      message: 'Add at least one semester entry to calculate cumulative GPA.',
      rowErrors: {},
    };
  }

  const rowErrors: Record<string, string> = {};
  let totalCredits = 0;
  let totalQualityPoints = 0;
  let hasIncomplete = false;
  let hasInvalid = false;

  for (const sem of semesters) {
    if (sem.gpa.trim() === '' || sem.credits.trim() === '') {
      hasIncomplete = true;
      rowErrors[sem.id] = 'Enter both GPA and credit hours.';
      continue;
    }

    const gpa = parseNumberInput(sem.gpa);
    const credits = parseNumberInput(sem.credits);

    if (gpa === null || gpa < 0 || gpa > maxGpa + 1e-9) {
      hasInvalid = true;
      rowErrors[sem.id] = `GPA must be between 0 and ${maxGpa}.`;
      continue;
    }

    if (credits === null || credits <= 0) {
      hasInvalid = true;
      rowErrors[sem.id] = 'Credit hours must be greater than 0.';
      continue;
    }

    totalCredits += credits;
    totalQualityPoints += gpa * credits;
  }

  if (hasInvalid) {
    return {
      status: 'invalid',
      gpa: null,
      totalCredits,
      totalQualityPoints,
      entryCount: semesters.length,
      message: 'Fix highlighted semester entries before calculating.',
      rowErrors,
    };
  }

  if (hasIncomplete || totalCredits <= 0) {
    return {
      status: 'incomplete',
      gpa: null,
      totalCredits,
      totalQualityPoints,
      entryCount: semesters.length,
      message:
        totalCredits <= 0
          ? 'Total credit hours must be greater than 0.'
          : 'Complete all semester GPA and credit hour fields.',
      rowErrors,
    };
  }

  return {
    status: 'valid',
    gpa: totalQualityPoints / totalCredits,
    totalCredits,
    totalQualityPoints,
    entryCount: semesters.length,
    rowErrors,
  };
}

export interface SemesterGpaHistoryPoint {
  id: string;
  label: string;
  gpa: number;
}

export function buildSemesterGpaHistory(
  semesters: CumulativeSemesterRow[],
  maxGpa: number,
): SemesterGpaHistoryPoint[] {
  const points: SemesterGpaHistoryPoint[] = [];
  for (let i = 0; i < semesters.length; i++) {
    const sem = semesters[i];
    const gpa = parseNumberInput(sem.gpa);
    if (gpa === null || gpa < 0 || gpa > maxGpa + 1e-9) {
      continue;
    }
    if (sem.credits.trim() !== '') {
      const credits = parseNumberInput(sem.credits);
      if (credits === null || credits <= 0) {
        continue;
      }
    }
    points.push({
      id: sem.id,
      label: sem.label.trim() || `Semester ${i + 1}`,
      gpa,
    });
  }
  return points;
}

// ============================================================================
// 3. Weighted Grade Calculator
// ============================================================================

export interface WeightedGradeResult {
  status: 'empty' | 'incomplete' | 'invalid' | 'valid';
  currentAverage: number | null; // Average across graded assessments only (0-100+ scale)
  earnedContribution: number; // Contribution made toward final course grade (out of 100)
  gradedWeight: number;
  ungradedWeight: number; // Sum of weights marked ungraded
  unassignedWeight: number; // 100 - totalDeclaredWeight
  remainingWeight: number; // 100 - gradedWeight
  totalDeclaredWeight: number;
  projectedFinal: number | null; // If remaining matches currentAverage
  minPossibleFinal: number; // If remaining scores 0%
  maxPossibleFinal: number; // If remaining scores 100%
  gradedCount: number;
  ungradedCount: number;
  message?: string;
  rowErrors: Record<string, string>;
}

export function calculateWeightedGrade(
  assessments: WeightedAssessmentRow[],
): WeightedGradeResult {
  if (assessments.length === 0) {
    return {
      status: 'empty',
      currentAverage: null,
      earnedContribution: 0,
      gradedWeight: 0,
      ungradedWeight: 0,
      unassignedWeight: 100,
      remainingWeight: 100,
      totalDeclaredWeight: 0,
      projectedFinal: null,
      minPossibleFinal: 0,
      maxPossibleFinal: 100,
      gradedCount: 0,
      ungradedCount: 0,
      message: 'Add assessments with their weights and scores to calculate your course grade.',
      rowErrors: {},
    };
  }

  const rowErrors: Record<string, string> = {};
  let totalDeclaredWeight = 0;
  let gradedWeight = 0;
  let ungradedWeight = 0;
  let weightedPercentSum = 0; // sum of (weight * percentScore / 100)
  let gradedCount = 0;
  let ungradedCount = 0;
  let hasIncomplete = false;
  let hasInvalid = false;

  for (const row of assessments) {
    const weight = parseNumberInput(row.weight);

    if (row.weight.trim() === '') {
      hasIncomplete = true;
      rowErrors[row.id] = 'Enter weight (%).';
      continue;
    }

    if (weight === null || weight <= 0 || weight > 100) {
      hasInvalid = true;
      rowErrors[row.id] = 'Weight must be greater than 0% and at most 100%.';
      continue;
    }

    totalDeclaredWeight += weight;

    if (row.ungraded) {
      ungradedWeight += weight;
      ungradedCount += 1;
      continue;
    }

    let percentScore: number | null = null;
    if (row.mode === 'percent') {
      if (row.scorePercent.trim() === '') {
        hasIncomplete = true;
        rowErrors[row.id] = 'Enter score (%) or mark as ungraded.';
        continue;
      }
      const parsed = parseNumberInput(row.scorePercent);
      if (parsed === null || parsed < 0) {
        hasInvalid = true;
        rowErrors[row.id] = 'Score must be 0% or higher.';
        continue;
      }
      percentScore = parsed;
    } else {
      if (row.pointsEarned.trim() === '' || row.maxPoints.trim() === '') {
        hasIncomplete = true;
        rowErrors[row.id] = 'Enter points earned and max points, or mark as ungraded.';
        continue;
      }
      const earned = parseNumberInput(row.pointsEarned);
      const max = parseNumberInput(row.maxPoints);
      if (earned === null || earned < 0) {
        hasInvalid = true;
        rowErrors[row.id] = 'Points earned must be 0 or higher.';
        continue;
      }
      if (max === null || max <= 0) {
        hasInvalid = true;
        rowErrors[row.id] = 'Max points must be greater than 0.';
        continue;
      }
      percentScore = (earned / max) * 100;
    }

    gradedWeight += weight;
    gradedCount += 1;
    weightedPercentSum += (weight * percentScore) / 100;
  }

  const unassignedWeight = Math.max(0, 100 - totalDeclaredWeight);
  const remainingWeight = Math.max(0, 100 - gradedWeight);

  if (totalDeclaredWeight > 100 + 1e-9) {
    return {
      status: 'invalid',
      currentAverage: null,
      earnedContribution: 0,
      gradedWeight,
      ungradedWeight,
      unassignedWeight: 0,
      remainingWeight,
      totalDeclaredWeight,
      projectedFinal: null,
      minPossibleFinal: 0,
      maxPossibleFinal: 0,
      gradedCount,
      ungradedCount,
      message: `Total weight is ${Number(totalDeclaredWeight.toFixed(4))}%, which exceeds 100%. Reduce weights so the total does not exceed 100%.`,
      rowErrors,
    };
  }

  if (hasInvalid) {
    return {
      status: 'invalid',
      currentAverage: null,
      earnedContribution: weightedPercentSum,
      gradedWeight,
      ungradedWeight,
      unassignedWeight,
      remainingWeight,
      totalDeclaredWeight,
      projectedFinal: null,
      minPossibleFinal: weightedPercentSum,
      maxPossibleFinal: weightedPercentSum + remainingWeight,
      gradedCount,
      ungradedCount,
      message: 'Fix highlighted assessment entries to calculate.',
      rowErrors,
    };
  }

  if (hasIncomplete) {
    return {
      status: 'incomplete',
      currentAverage: gradedWeight > 0 ? (weightedPercentSum / gradedWeight) * 100 : null,
      earnedContribution: weightedPercentSum,
      gradedWeight,
      ungradedWeight,
      unassignedWeight,
      remainingWeight,
      totalDeclaredWeight,
      projectedFinal: gradedWeight > 0 ? (weightedPercentSum / gradedWeight) * 100 : null,
      minPossibleFinal: weightedPercentSum,
      maxPossibleFinal: weightedPercentSum + remainingWeight,
      gradedCount,
      ungradedCount,
      message: 'Some assessments are missing weights or scores. Enter values or mark them ungraded.',
      rowErrors,
    };
  }

  if (gradedWeight <= 0) {
    return {
      status: 'incomplete',
      currentAverage: null,
      earnedContribution: 0,
      gradedWeight: 0,
      ungradedWeight,
      unassignedWeight,
      remainingWeight: 100,
      totalDeclaredWeight,
      projectedFinal: null,
      minPossibleFinal: 0,
      maxPossibleFinal: 100,
      gradedCount: 0,
      ungradedCount,
      message: 'All assessments are currently ungraded. Grade at least one assessment to compute your average.',
      rowErrors,
    };
  }

  const currentAverage = (weightedPercentSum / gradedWeight) * 100;
  const minPossibleFinal = weightedPercentSum;
  const maxPossibleFinal = weightedPercentSum + remainingWeight;

  return {
    status: 'valid',
    currentAverage,
    earnedContribution: weightedPercentSum,
    gradedWeight,
    ungradedWeight,
    unassignedWeight,
    remainingWeight,
    totalDeclaredWeight,
    projectedFinal: currentAverage,
    minPossibleFinal,
    maxPossibleFinal,
    gradedCount,
    ungradedCount,
    message:
      unassignedWeight > 1e-6
        ? `${Number(totalDeclaredWeight.toFixed(2))}% of course weight is entered (${Number(unassignedWeight.toFixed(2))}% unassigned).`
        : undefined,
    rowErrors,
  };
}

// ============================================================================
// 4. Final Exam Calculator
// ============================================================================

export interface FinalExamResult {
  status: 'empty' | 'incomplete' | 'invalid' | 'valid';
  outcome?: 'achievable' | 'impossible' | 'achieved';
  requiredScore: number | null;
  completedWeight: number;
  examWeight: number;
  targetGrade: number | null;
  minPossibleGrade: number | null;
  maxPossibleGrade: number | null;
  hypotheticalOverall: number | null;
  hypotheticalError?: string;
  whatIfRows: { examScore: number; overallGrade: number }[];
  message?: string;
}

export function calculateFinalExam(params: {
  mode: 'current-average' | 'weighted-contribution';
  currentValue: string;
  examWeight: string;
  targetGrade: string;
  hypotheticalScore?: string;
}): FinalExamResult {
  const { mode, currentValue, examWeight, targetGrade, hypotheticalScore = '' } = params;

  if (
    currentValue.trim() === '' &&
    examWeight.trim() === '' &&
    targetGrade.trim() === ''
  ) {
    return {
      status: 'empty',
      requiredScore: null,
      completedWeight: 0,
      examWeight: 0,
      targetGrade: null,
      minPossibleGrade: null,
      maxPossibleGrade: null,
      hypotheticalOverall: null,
      whatIfRows: [],
      message: 'Enter your current grade, exam weight, and desired overall grade.',
    };
  }

  if (
    currentValue.trim() === '' ||
    examWeight.trim() === '' ||
    targetGrade.trim() === ''
  ) {
    return {
      status: 'incomplete',
      requiredScore: null,
      completedWeight: 0,
      examWeight: 0,
      targetGrade: null,
      minPossibleGrade: null,
      maxPossibleGrade: null,
      hypotheticalOverall: null,
      whatIfRows: [],
      message: 'Enter all three required values to see the score you need.',
    };
  }

  const curr = parseNumberInput(currentValue);
  const weight = parseNumberInput(examWeight);
  const target = parseNumberInput(targetGrade);

  if (curr === null || weight === null || target === null) {
    return {
      status: 'invalid',
      requiredScore: null,
      completedWeight: 0,
      examWeight: 0,
      targetGrade: null,
      minPossibleGrade: null,
      maxPossibleGrade: null,
      hypotheticalOverall: null,
      whatIfRows: [],
      message: 'Please enter valid numbers in all fields.',
    };
  }

  if (weight <= 0 || weight > 100) {
    return {
      status: 'invalid',
      requiredScore: null,
      completedWeight: 0,
      examWeight: 0,
      targetGrade: null,
      minPossibleGrade: null,
      maxPossibleGrade: null,
      hypotheticalOverall: null,
      whatIfRows: [],
      message: 'Final exam weight must be greater than 0% and at most 100%.',
    };
  }

  const completedWeight = 100 - weight;

  if (target < 0 || target > 100) {
    return {
      status: 'invalid',
      requiredScore: null,
      completedWeight,
      examWeight: weight,
      targetGrade: null,
      minPossibleGrade: null,
      maxPossibleGrade: null,
      hypotheticalOverall: null,
      whatIfRows: [],
      message: 'Desired overall course grade must be between 0% and 100%.',
    };
  }

  if (mode === 'current-average' && (curr < 0 || curr > 100)) {
    return {
      status: 'invalid',
      requiredScore: null,
      completedWeight,
      examWeight: weight,
      targetGrade: target,
      minPossibleGrade: null,
      maxPossibleGrade: null,
      hypotheticalOverall: null,
      whatIfRows: [],
      message: 'Current average must be between 0% and 100%.',
    };
  }

  if (mode === 'weighted-contribution' && (curr < 0 || curr > completedWeight + 1e-9)) {
    return {
      status: 'invalid',
      requiredScore: null,
      completedWeight,
      examWeight: weight,
      targetGrade: target,
      minPossibleGrade: null,
      maxPossibleGrade: null,
      hypotheticalOverall: null,
      whatIfRows: [],
      message: `Current weighted contribution must be between 0% and ${Number(completedWeight.toFixed(2))}% (the completed course weight).`,
    };
  }

  const earnedSoFar = mode === 'current-average' ? (curr * completedWeight) / 100 : curr;
  const requiredScore = ((target - earnedSoFar) * 100) / weight;
  const minPossibleGrade = earnedSoFar;
  const maxPossibleGrade = earnedSoFar + weight;

  let outcome: 'achievable' | 'impossible' | 'achieved' = 'achievable';
  let message: string | undefined;

  if (requiredScore > 100 + 1e-9) {
    outcome = 'impossible';
    message = `This target is mathematically impossible without extra credit: scoring 100% on the exam yields ${maxPossibleGrade.toFixed(2)}% overall.`;
  } else if (requiredScore <= 1e-9) {
    outcome = 'achieved';
    message = `Target already achieved: even scoring 0% on the exam keeps your overall grade at ${minPossibleGrade.toFixed(2)}%.`;
  }

  let hypotheticalOverall: number | null = null;
  let hypotheticalError: string | undefined;
  if (hypotheticalScore.trim() !== '') {
    const hyp = parseNumberInput(hypotheticalScore);
    if (hyp === null || hyp < 0 || hyp > 100) {
      hypotheticalError = 'Enter a hypothetical score between 0% and 100%.';
    } else {
      hypotheticalOverall = earnedSoFar + (hyp * weight) / 100;
    }
  }

  const whatIfRows = [60, 70, 80, 90, 100].map((examScore) => ({
    examScore,
    overallGrade: earnedSoFar + (examScore * weight) / 100,
  }));

  return {
    status: 'valid',
    outcome,
    requiredScore: outcome === 'achieved' ? Math.min(0, requiredScore) : requiredScore,
    completedWeight,
    examWeight: weight,
    targetGrade: target,
    minPossibleGrade,
    maxPossibleGrade,
    hypotheticalOverall,
    hypotheticalError,
    whatIfRows,
    message,
  };
}

// ============================================================================
// 5. Quick Tools
// ============================================================================

export interface QuickToolResult {
  status: 'empty' | 'incomplete' | 'invalid' | 'valid';
  value: number | null;
  explanation?: string;
  message?: string;
  meta?: Record<string, number | string>;
}

export function calculatePercentageOfNumber(
  percentStr: string,
  numberStr: string,
): QuickToolResult {
  if (percentStr.trim() === '' && numberStr.trim() === '') {
    return { status: 'empty', value: null, message: 'Enter a percentage and a number.' };
  }
  if (percentStr.trim() === '' || numberStr.trim() === '') {
    return { status: 'incomplete', value: null, message: 'Enter both a percentage and a number.' };
  }
  const pct = parseNumberInput(percentStr);
  const num = parseNumberInput(numberStr);
  if (pct === null || num === null) {
    return { status: 'invalid', value: null, message: 'Both inputs must be valid numbers.' };
  }
  const value = (pct / 100) * num;
  return {
    status: 'valid',
    value,
    explanation: `(${pct} ÷ 100) × ${num}`,
  };
}

export function calculatePercentageChange(
  originalStr: string,
  newStr: string,
): QuickToolResult {
  if (originalStr.trim() === '' && newStr.trim() === '') {
    return { status: 'empty', value: null, message: 'Enter an original value and a new value.' };
  }
  if (originalStr.trim() === '' || newStr.trim() === '') {
    return { status: 'incomplete', value: null, message: 'Enter both values.' };
  }
  const orig = parseNumberInput(originalStr);
  const next = parseNumberInput(newStr);
  if (orig === null || next === null) {
    return { status: 'invalid', value: null, message: 'Both inputs must be valid numbers.' };
  }
  if (orig === 0) {
    return {
      status: 'invalid',
      value: null,
      message: 'Percentage change is undefined when the original value is 0 (division by zero).',
    };
  }
  const diff = next - orig;
  const pctChange = (diff / Math.abs(orig)) * 100;
  const direction = diff > 0 ? 'increase' : diff < 0 ? 'decrease' : 'no-change';
  return {
    status: 'valid',
    value: pctChange,
    explanation: `((${next} − ${orig}) ÷ |${orig}|) × 100`,
    meta: { diff, direction },
  };
}

export function calculatePercentageDifference(
  firstStr: string,
  secondStr: string,
): QuickToolResult {
  if (firstStr.trim() === '' && secondStr.trim() === '') {
    return { status: 'empty', value: null, message: 'Enter two values to compare.' };
  }
  if (firstStr.trim() === '' || secondStr.trim() === '') {
    return { status: 'incomplete', value: null, message: 'Enter both values.' };
  }
  const first = parseNumberInput(firstStr);
  const second = parseNumberInput(secondStr);
  if (first === null || second === null) {
    return { status: 'invalid', value: null, message: 'Both inputs must be valid numbers.' };
  }
  const average = (first + second) / 2;
  if (average === 0) {
    return {
      status: 'invalid',
      value: null,
      message: 'Percentage difference is undefined when the average of the two values is 0.',
    };
  }
  const diff = Math.abs(first - second);
  const pctDiff = (diff / Math.abs(average)) * 100;
  return {
    status: 'valid',
    value: pctDiff,
    explanation: `(|${first} − ${second}| ÷ |(${first} + ${second}) ÷ 2|) × 100`,
    meta: { diff, average },
  };
}

export interface AverageResult {
  status: 'empty' | 'invalid' | 'valid';
  mean: number | null;
  sum: number | null;
  min: number | null;
  max: number | null;
  count: number;
  message?: string;
}

export function calculateAverage(values: string[]): AverageResult {
  const nonBlank = values.map((v) => v.trim()).filter((v) => v !== '');
  if (nonBlank.length === 0) {
    return {
      status: 'empty',
      mean: null,
      sum: null,
      min: null,
      max: null,
      count: 0,
      message: 'Enter one or more numbers (blank fields are ignored).',
    };
  }

  const parsed: number[] = [];
  for (const raw of nonBlank) {
    const num = Number(raw);
    if (!Number.isFinite(num)) {
      return {
        status: 'invalid',
        mean: null,
        sum: null,
        min: null,
        max: null,
        count: 0,
        message: `"${raw}" is not a valid number.`,
      };
    }
    parsed.push(num);
  }

  const sum = parsed.reduce((acc, n) => acc + n, 0);
  const min = Math.min(...parsed);
  const max = Math.max(...parsed);

  return {
    status: 'valid',
    mean: sum / parsed.length,
    sum,
    min,
    max,
    count: parsed.length,
  };
}

export function calculatePointsToPercentage(
  earnedStr: string,
  totalStr: string,
): QuickToolResult {
  if (earnedStr.trim() === '' && totalStr.trim() === '') {
    return { status: 'empty', value: null, message: 'Enter points earned and total possible points.' };
  }
  if (earnedStr.trim() === '' || totalStr.trim() === '') {
    return { status: 'incomplete', value: null, message: 'Enter both points earned and total points.' };
  }
  const earned = parseNumberInput(earnedStr);
  const total = parseNumberInput(totalStr);
  if (earned === null || total === null) {
    return { status: 'invalid', value: null, message: 'Both inputs must be valid numbers.' };
  }
  if (total <= 0) {
    return {
      status: 'invalid',
      value: null,
      message: 'Total possible points must be greater than 0.',
    };
  }
  if (earned < 0) {
    return {
      status: 'invalid',
      value: null,
      message: 'Points earned cannot be negative.',
    };
  }
  const pct = (earned / total) * 100;
  return {
    status: 'valid',
    value: pct,
    explanation: `(${earned} ÷ ${total}) × 100`,
  };
}

export function calculatePercentageToPoints(
  percentStr: string,
  totalStr: string,
): QuickToolResult {
  if (percentStr.trim() === '' && totalStr.trim() === '') {
    return { status: 'empty', value: null, message: 'Enter a percentage and total possible points.' };
  }
  if (percentStr.trim() === '' || totalStr.trim() === '') {
    return { status: 'incomplete', value: null, message: 'Enter both percentage and total points.' };
  }
  const pct = parseNumberInput(percentStr);
  const total = parseNumberInput(totalStr);
  if (pct === null || total === null) {
    return { status: 'invalid', value: null, message: 'Both inputs must be valid numbers.' };
  }
  if (total <= 0) {
    return {
      status: 'invalid',
      value: null,
      message: 'Total possible points must be greater than 0.',
    };
  }
  if (pct < 0) {
    return {
      status: 'invalid',
      value: null,
      message: 'Percentage cannot be negative.',
    };
  }
  const pts = (pct / 100) * total;
  return {
    status: 'valid',
    value: pts,
    explanation: `(${pct} ÷ 100) × ${total}`,
  };
}

// ============================================================================
// 6. Shared Subject, Unified Semester & Cumulative Academic Engine
// ============================================================================

export type SubjectGradeStatus = 'not-graded' | 'in-progress' | 'graded' | 'invalid';

export interface SubjectAcademicSummary {
  subjectId: string;
  status: SubjectGradeStatus;
  weightedResult: WeightedGradeResult;
  currentGrade: number | null;
  gradeEntry?: GradeScaleEntry;
  gpaPoints: number | null;
  gpaReason?: string;
}

export function computeSubjectAcademicSummary(
  subject: Subject,
  scale: GradingScaleConfig,
): SubjectAcademicSummary {
  const assessments = subject.assessments;

  // Legacy numeric fallback only if assessments array has not been initialized
  if (
    assessments === undefined &&
    typeof subject.currentGrade === 'number' &&
    Number.isFinite(subject.currentGrade)
  ) {
    const pct = subject.currentGrade;
    const gradeEntry = mapPercentToGradeEntry(pct, scale);
    const hasValidCredits = subject.creditHours !== undefined && subject.creditHours > 0;
    return {
      subjectId: subject.id,
      status: 'graded',
      weightedResult: {
        status: 'valid',
        currentAverage: pct,
        earnedContribution: pct,
        gradedWeight: 100,
        ungradedWeight: 0,
        unassignedWeight: 0,
        remainingWeight: 0,
        totalDeclaredWeight: 100,
        projectedFinal: pct,
        minPossibleFinal: pct,
        maxPossibleFinal: pct,
        gradedCount: 1,
        ungradedCount: 0,
        rowErrors: {},
      },
      currentGrade: pct,
      gradeEntry,
      gpaPoints: gradeEntry ? gradeEntry.gradePoints : null,
      gpaReason: !gradeEntry
        ? 'Active grading scale has no matching percentage range.'
        : !hasValidCredits
          ? 'Add credit hours (> 0) to include this subject in semester GPA.'
          : undefined,
    };
  }

  const rows = assessments ?? [];
  const weightedResult = calculateWeightedGrade(rows);

  if (rows.length === 0) {
    return {
      subjectId: subject.id,
      status: 'not-graded',
      weightedResult,
      currentGrade: null,
      gpaPoints: null,
      gpaReason: 'No assessments added yet.',
    };
  }

  if (weightedResult.status === 'invalid') {
    return {
      subjectId: subject.id,
      status: 'invalid',
      weightedResult,
      currentGrade: null,
      gpaPoints: null,
      gpaReason: weightedResult.message ?? 'Fix invalid assessment entries.',
    };
  }

  if (weightedResult.currentAverage === null) {
    return {
      subjectId: subject.id,
      status: 'in-progress',
      weightedResult,
      currentGrade: null,
      gpaPoints: null,
      gpaReason: 'No graded assessments yet.',
    };
  }

  const currentGrade = weightedResult.currentAverage;
  const isFullyGraded =
    weightedResult.status === 'valid' &&
    weightedResult.ungradedWeight === 0 &&
    weightedResult.unassignedWeight <= 1e-6;
  const status: SubjectGradeStatus = isFullyGraded ? 'graded' : 'in-progress';

  const gradeEntry = mapPercentToGradeEntry(currentGrade, scale);
  const hasValidCredits = subject.creditHours !== undefined && subject.creditHours > 0;

  let gpaReason: string | undefined;
  if (!gradeEntry) {
    gpaReason = 'Active grading scale has no matching percentage range for this score.';
  } else if (!hasValidCredits) {
    gpaReason = 'Add credit hours (> 0) to include this subject in semester GPA.';
  }

  return {
    subjectId: subject.id,
    status,
    weightedResult,
    currentGrade,
    gradeEntry,
    gpaPoints: gradeEntry ? gradeEntry.gradePoints : null,
    gpaReason,
  };
}

export interface UnifiedSemesterSummary {
  semester: Semester;
  status: 'empty' | 'incomplete' | 'invalid' | 'valid';
  gpa: number | null;
  credits: number;
  qualityPoints: number;
  subjectCount: number;
  includedSubjectCount: number;
  excludedSubjects: { subjectId: string; name: string; reason: string }[];
  message?: string;
}

export function computeUnifiedSemesterSummaries(
  semesters: Semester[],
  subjects: Subject[],
  scale: GradingScaleConfig,
  subjectSummaryMap?: Map<string, SubjectAcademicSummary>,
): UnifiedSemesterSummary[] {
  const summariesBySubjectId =
    subjectSummaryMap ??
    new Map(subjects.map((s) => [s.id, computeSubjectAcademicSummary(s, scale)]));

  return semesters.map((semester) => {
    if (semester.kind === 'historical') {
      const rawGpa = (semester.historicalGpa ?? '').trim();
      const rawCredits = (semester.historicalCredits ?? '').trim();

      if (rawGpa === '' && rawCredits === '') {
        return {
          semester,
          status: 'empty',
          gpa: null,
          credits: 0,
          qualityPoints: 0,
          subjectCount: 0,
          includedSubjectCount: 0,
          excludedSubjects: [],
          message: 'Enter GPA and credit hours to include this semester.',
        };
      }

      if (rawGpa === '' || rawCredits === '') {
        return {
          semester,
          status: 'incomplete',
          gpa: null,
          credits: 0,
          qualityPoints: 0,
          subjectCount: 0,
          includedSubjectCount: 0,
          excludedSubjects: [],
          message: 'Enter both GPA and credit hours.',
        };
      }

      const gpa = parseNumberInput(rawGpa);
      const credits = parseNumberInput(rawCredits);

      if (gpa === null || gpa < 0 || gpa > scale.maxGpa + 1e-9) {
        return {
          semester,
          status: 'invalid',
          gpa: null,
          credits: 0,
          qualityPoints: 0,
          subjectCount: 0,
          includedSubjectCount: 0,
          excludedSubjects: [],
          message: `GPA must be between 0 and ${scale.maxGpa}.`,
        };
      }

      if (credits === null || credits <= 0) {
        return {
          semester,
          status: 'invalid',
          gpa: null,
          credits: 0,
          qualityPoints: 0,
          subjectCount: 0,
          includedSubjectCount: 0,
          excludedSubjects: [],
          message: 'Credit hours must be greater than 0.',
        };
      }

      return {
        semester,
        status: 'valid',
        gpa,
        credits,
        qualityPoints: gpa * credits,
        subjectCount: 0,
        includedSubjectCount: 0,
        excludedSubjects: [],
      };
    }

    // Tracked semester: dynamically computed from assigned subjects
    const assigned = subjects.filter((s) => s.semesterId === semester.id);
    if (assigned.length === 0) {
      return {
        semester,
        status: 'empty',
        gpa: null,
        credits: 0,
        qualityPoints: 0,
        subjectCount: 0,
        includedSubjectCount: 0,
        excludedSubjects: [],
        message: 'Assign subjects to this semester to compute its GPA.',
      };
    }

    let credits = 0;
    let qualityPoints = 0;
    let includedSubjectCount = 0;
    const excludedSubjects: { subjectId: string; name: string; reason: string }[] = [];

    for (const subj of assigned) {
      const subjSummary =
        summariesBySubjectId.get(subj.id) ?? computeSubjectAcademicSummary(subj, scale);

      if (subj.creditHours === undefined || subj.creditHours <= 0) {
        excludedSubjects.push({
          subjectId: subj.id,
          name: subj.name,
          reason: 'Missing credit hours (> 0)',
        });
        continue;
      }

      if (subjSummary.status === 'invalid') {
        excludedSubjects.push({
          subjectId: subj.id,
          name: subj.name,
          reason: 'Invalid assessment weights or scores',
        });
        continue;
      }

      if (subjSummary.currentGrade === null || subjSummary.gpaPoints === null) {
        excludedSubjects.push({
          subjectId: subj.id,
          name: subj.name,
          reason: subjSummary.gpaReason ?? 'No graded assessments yet',
        });
        continue;
      }

      credits += subj.creditHours;
      qualityPoints += subj.creditHours * subjSummary.gpaPoints;
      includedSubjectCount += 1;
    }

    if (includedSubjectCount === 0 || credits <= 0) {
      return {
        semester,
        status: 'incomplete',
        gpa: null,
        credits: 0,
        qualityPoints: 0,
        subjectCount: assigned.length,
        includedSubjectCount: 0,
        excludedSubjects,
        message: 'Grade at least one credited subject in this semester to calculate GPA.',
      };
    }

    return {
      semester,
      status: 'valid',
      gpa: qualityPoints / credits,
      credits,
      qualityPoints,
      subjectCount: assigned.length,
      includedSubjectCount,
      excludedSubjects,
    };
  });
}

export interface UnifiedCumulativeSummary {
  status: 'empty' | 'incomplete' | 'valid';
  gpa: number | null;
  totalCredits: number;
  totalQualityPoints: number;
  includedSemesterCount: number;
  trackedIncludedCount: number;
  historicalIncludedCount: number;
  message?: string;
}

export function computeCumulativeFromUnifiedSemesters(
  summaries: UnifiedSemesterSummary[],
  options?: { excludeActiveSemester?: boolean },
): UnifiedCumulativeSummary {
  const excludeActive = options?.excludeActiveSemester ?? false;
  let totalCredits = 0;
  let totalQualityPoints = 0;
  let includedSemesterCount = 0;
  let trackedIncludedCount = 0;
  let historicalIncludedCount = 0;

  for (const item of summaries) {
    if (excludeActive && item.semester.isActive) {
      continue;
    }
    if (item.status !== 'valid' || item.gpa === null || item.credits <= 0) {
      continue;
    }
    totalCredits += item.credits;
    totalQualityPoints += item.qualityPoints;
    includedSemesterCount += 1;
    if (item.semester.kind === 'tracked') {
      trackedIncludedCount += 1;
    } else {
      historicalIncludedCount += 1;
    }
  }

  if (summaries.length === 0) {
    return {
      status: 'empty',
      gpa: null,
      totalCredits: 0,
      totalQualityPoints: 0,
      includedSemesterCount: 0,
      trackedIncludedCount: 0,
      historicalIncludedCount: 0,
      message: 'Add semesters or grade credited subjects to calculate cumulative GPA.',
    };
  }

  if (includedSemesterCount === 0 || totalCredits <= 0) {
    return {
      status: 'incomplete',
      gpa: null,
      totalCredits: 0,
      totalQualityPoints: 0,
      includedSemesterCount: 0,
      trackedIncludedCount: 0,
      historicalIncludedCount: 0,
      message: 'At least one semester needs valid credits and grades to compute cumulative GPA.',
    };
  }

  return {
    status: 'valid',
    gpa: totalQualityPoints / totalCredits,
    totalCredits,
    totalQualityPoints,
    includedSemesterCount,
    trackedIncludedCount,
    historicalIncludedCount,
  };
}

export function buildUnifiedGpaHistory(
  summaries: UnifiedSemesterSummary[],
): SemesterGpaHistoryPoint[] {
  const valid = summaries.filter(
    (item) => item.status === 'valid' && item.gpa !== null && item.credits > 0,
  );

  // Preserve chronological order: explicit startDate first, otherwise historical terms before tracked, active term last
  const ordered = valid
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      const aDate = a.item.semester.startDate?.trim();
      const bDate = b.item.semester.startDate?.trim();
      if (aDate && bDate && aDate !== bDate) {
        return aDate.localeCompare(bDate);
      }
      const aRank = a.item.semester.kind === 'historical' ? 0 : a.item.semester.isActive ? 2 : 1;
      const bRank = b.item.semester.kind === 'historical' ? 0 : b.item.semester.isActive ? 2 : 1;
      if (aRank !== bRank) return aRank - bRank;
      return a.idx - b.idx;
    });

  return ordered.map(({ item }) => ({
    id: item.semester.id,
    label: item.semester.name.trim() || 'Semester',
    gpa: item.gpa as number,
  }));
}

