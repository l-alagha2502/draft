import type { CalculatorDefinition, CalculatorGroupId } from '../types/et';

export const CALCULATOR_GROUPS: { id: CalculatorGroupId; label: string; description: string }[] = [
  {
    id: 'gpa',
    label: 'GPA',
    description: 'Term and cumulative grade point averages',
  },
  {
    id: 'grades',
    label: 'Grades',
    description: 'Course totals and target final exam scores',
  },
  {
    id: 'quick-tools',
    label: 'Quick Tools',
    description: 'Everyday percentages, averages, and point conversions',
  },
];

export const CALCULATORS: CalculatorDefinition[] = [
  // GPA
  {
    id: 'semester-gpa',
    group: 'gpa',
    name: 'Semester GPA',
    shortDescription: 'Calculate GPA from this term’s courses and credits.',
    iconName: 'graduation-cap',
    fields: [
      { label: 'Courses & grades', placeholder: 'e.g. Biology (A-) · 4 credits' },
      { label: 'Grading scale', placeholder: '4.0 standard scale' },
    ],
    outputLabel: 'Semester GPA',
    outputEmptyText: 'Not calculated yet',
  },
  {
    id: 'cumulative-gpa',
    group: 'gpa',
    name: 'Cumulative GPA',
    shortDescription: 'Combine previous GPA and credits with current courses.',
    iconName: 'layers',
    fields: [
      { label: 'Prior cumulative GPA', placeholder: 'e.g. 3.65' },
      { label: 'Prior total credits', placeholder: 'e.g. 45' },
      { label: 'Current semester GPA & credits', placeholder: 'e.g. 3.80 · 15 credits' },
    ],
    outputLabel: 'Cumulative GPA',
    outputEmptyText: 'Not calculated yet',
  },

  // Grades
  {
    id: 'weighted-grade',
    group: 'grades',
    name: 'Weighted Grade Calculator',
    shortDescription: 'Compute your course grade across weighted assessments.',
    iconName: 'percent',
    fields: [
      { label: 'Assessment name', placeholder: 'e.g. Midterm Exam' },
      { label: 'Score (%)', placeholder: 'e.g. 88', unit: '%' },
      { label: 'Weight (%)', placeholder: 'e.g. 30', unit: '%' },
    ],
    outputLabel: 'Weighted Course Grade',
    outputEmptyText: 'Not calculated yet',
  },
  {
    id: 'final-exam',
    group: 'grades',
    name: 'Final Exam Calculator',
    shortDescription: 'Find the exam score required to hit your target grade.',
    iconName: 'target',
    fields: [
      { label: 'Current grade (%)', placeholder: 'e.g. 84', unit: '%' },
      { label: 'Target course grade (%)', placeholder: 'e.g. 90', unit: '%' },
      { label: 'Final exam weight (%)', placeholder: 'e.g. 25', unit: '%' },
    ],
    outputLabel: 'Required Final Score',
    outputEmptyText: 'Not calculated yet',
  },

  // Quick Tools
  {
    id: 'percentage-of-number',
    group: 'quick-tools',
    name: 'Percentage of a Number',
    shortDescription: 'Find a specific percentage value of any number.',
    iconName: 'hash',
    fields: [
      { label: 'Percentage', placeholder: 'e.g. 15', unit: '%' },
      { label: 'Number', placeholder: 'e.g. 240' },
    ],
    outputLabel: 'Result',
    outputEmptyText: 'Enter values to calculate',
  },
  {
    id: 'percentage-change',
    group: 'quick-tools',
    name: 'Percentage Change',
    shortDescription: 'Measure percentage increase or decrease between values.',
    iconName: 'trending-up',
    fields: [
      { label: 'Original value', placeholder: 'e.g. 74' },
      { label: 'New value', placeholder: 'e.g. 86' },
    ],
    outputLabel: 'Percentage Change',
    outputEmptyText: 'Enter values to calculate',
  },
  {
    id: 'percentage-difference',
    group: 'quick-tools',
    name: 'Percentage Difference',
    shortDescription: 'Compare the relative difference between two values.',
    iconName: 'arrow-left-right',
    fields: [
      { label: 'First value', placeholder: 'e.g. 82' },
      { label: 'Second value', placeholder: 'e.g. 90' },
    ],
    outputLabel: 'Percentage Difference',
    outputEmptyText: 'Enter values to calculate',
  },
  {
    id: 'average',
    group: 'quick-tools',
    name: 'Average Calculator',
    shortDescription: 'Compute the arithmetic mean across a list of scores.',
    iconName: 'sigma',
    fields: [{ label: 'Values', placeholder: 'e.g. 85, 92, 78, 90' }],
    outputLabel: 'Average',
    outputEmptyText: 'Enter values to calculate',
  },
  {
    id: 'points-to-percentage',
    group: 'quick-tools',
    name: 'Points to Percentage',
    shortDescription: 'Convert earned points out of total points to a percent.',
    iconName: 'divide',
    fields: [
      { label: 'Points earned', placeholder: 'e.g. 42' },
      { label: 'Total points', placeholder: 'e.g. 50' },
    ],
    outputLabel: 'Percentage',
    outputEmptyText: 'Enter values to calculate',
  },
  {
    id: 'percentage-to-points',
    group: 'quick-tools',
    name: 'Percentage to Points',
    shortDescription: 'Convert a percentage score into points out of a total.',
    iconName: 'equal',
    fields: [
      { label: 'Percentage', placeholder: 'e.g. 84', unit: '%' },
      { label: 'Total points', placeholder: 'e.g. 50' },
    ],
    outputLabel: 'Points Earned',
    outputEmptyText: 'Enter values to calculate',
  },
];

export function getCalculatorById(id: string): CalculatorDefinition {
  return CALCULATORS.find((calc) => calc.id === id) ?? CALCULATORS[0];
}
