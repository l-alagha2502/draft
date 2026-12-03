import type {
  GradeScaleEntry,
  GradingScaleConfig,
  GradingScalePresetId,
} from '../types/et';

const PRESET_DEFINITIONS: Record<GradingScalePresetId, GradingScaleConfig> = {
  '4.0-us': {
    presetId: '4.0-us',
    name: '4.0 Scale (Example)',
    maxGpa: 4.0,
    entries: [
      { id: 'g_a', label: 'A', gradePoints: 4.0, minPercent: 93, maxPercent: 100 },
      { id: 'g_am', label: 'A-', gradePoints: 3.7, minPercent: 90, maxPercent: 92.99 },
      { id: 'g_bp', label: 'B+', gradePoints: 3.3, minPercent: 87, maxPercent: 89.99 },
      { id: 'g_b', label: 'B', gradePoints: 3.0, minPercent: 83, maxPercent: 86.99 },
      { id: 'g_bm', label: 'B-', gradePoints: 2.7, minPercent: 80, maxPercent: 82.99 },
      { id: 'g_cp', label: 'C+', gradePoints: 2.3, minPercent: 77, maxPercent: 79.99 },
      { id: 'g_c', label: 'C', gradePoints: 2.0, minPercent: 73, maxPercent: 76.99 },
      { id: 'g_cm', label: 'C-', gradePoints: 1.7, minPercent: 70, maxPercent: 72.99 },
      { id: 'g_dp', label: 'D+', gradePoints: 1.3, minPercent: 67, maxPercent: 69.99 },
      { id: 'g_d', label: 'D', gradePoints: 1.0, minPercent: 60, maxPercent: 66.99 },
      { id: 'g_f', label: 'F', gradePoints: 0.0, minPercent: 0, maxPercent: 59.99 },
    ],
  },
  '5.0': {
    presetId: '5.0',
    name: '5.0 Scale (Example)',
    maxGpa: 5.0,
    entries: [
      { id: 'g5_a', label: 'A', gradePoints: 5.0, minPercent: 90, maxPercent: 100 },
      { id: 'g5_b', label: 'B', gradePoints: 4.0, minPercent: 80, maxPercent: 89.99 },
      { id: 'g5_c', label: 'C', gradePoints: 3.0, minPercent: 70, maxPercent: 79.99 },
      { id: 'g5_d', label: 'D', gradePoints: 2.0, minPercent: 60, maxPercent: 69.99 },
      { id: 'g5_e', label: 'E', gradePoints: 1.0, minPercent: 50, maxPercent: 59.99 },
      { id: 'g5_f', label: 'F', gradePoints: 0.0, minPercent: 0, maxPercent: 49.99 },
    ],
  },
  '10.0': {
    presetId: '10.0',
    name: '10.0 Scale (Example)',
    maxGpa: 10.0,
    entries: [
      { id: 'g10_10', label: '10', gradePoints: 10.0, minPercent: 90, maxPercent: 100 },
      { id: 'g10_9', label: '9', gradePoints: 9.0, minPercent: 80, maxPercent: 89.99 },
      { id: 'g10_8', label: '8', gradePoints: 8.0, minPercent: 70, maxPercent: 79.99 },
      { id: 'g10_7', label: '7', gradePoints: 7.0, minPercent: 60, maxPercent: 69.99 },
      { id: 'g10_6', label: '6', gradePoints: 6.0, minPercent: 50, maxPercent: 59.99 },
      { id: 'g10_5', label: '5', gradePoints: 5.0, minPercent: 40, maxPercent: 49.99 },
      { id: 'g10_0', label: 'Fail', gradePoints: 0.0, minPercent: 0, maxPercent: 39.99 },
    ],
  },
  custom: {
    presetId: 'custom',
    name: 'Custom Scale',
    maxGpa: 4.0,
    entries: [
      { id: 'gc_a', label: 'A', gradePoints: 4.0, minPercent: 90, maxPercent: 100 },
      { id: 'gc_b', label: 'B', gradePoints: 3.0, minPercent: 80, maxPercent: 89.99 },
      { id: 'gc_c', label: 'C', gradePoints: 2.0, minPercent: 70, maxPercent: 79.99 },
      { id: 'gc_d', label: 'D', gradePoints: 1.0, minPercent: 60, maxPercent: 69.99 },
      { id: 'gc_f', label: 'F', gradePoints: 0.0, minPercent: 0, maxPercent: 59.99 },
    ],
  },
};

export const GRADING_PRESET_OPTIONS: {
  id: GradingScalePresetId;
  label: string;
  description: string;
}[] = [
  { id: '4.0-us', label: '4.0 GPA scale', description: 'Editable 4.0 letter example' },
  { id: '5.0', label: '5.0 GPA scale', description: 'Editable 5.0 example' },
  { id: '10.0', label: '10.0 GPA scale', description: 'Editable 10-point example' },
  { id: 'custom', label: 'Custom scale', description: 'Editable starting template' },
];

export function cloneGradingScale(scale: GradingScaleConfig): GradingScaleConfig {
  return {
    presetId: scale.presetId,
    name: scale.name,
    maxGpa: scale.maxGpa,
    entries: scale.entries.map((e) => ({ ...e })),
  };
}

export function createPresetScale(presetId: GradingScalePresetId): GradingScaleConfig {
  const base = PRESET_DEFINITIONS[presetId] ?? PRESET_DEFINITIONS['4.0-us'];
  return cloneGradingScale(base);
}

export interface GradingScaleValidationResult {
  valid: boolean;
  errors: string[];
  entryErrors: Record<string, string>;
}

export function validateGradingScale(scale: GradingScaleConfig): GradingScaleValidationResult {
  const errors: string[] = [];
  const entryErrors: Record<string, string> = {};

  if (!scale.name.trim()) {
    errors.push('Scale name is required.');
  }

  if (!Number.isFinite(scale.maxGpa) || scale.maxGpa <= 0 || scale.maxGpa > 100) {
    errors.push('Maximum GPA must be a number greater than 0 and at most 100.');
  }

  if (!Array.isArray(scale.entries) || scale.entries.length === 0) {
    errors.push('At least one grade entry is required.');
    return { valid: false, errors, entryErrors };
  }

  const seenLabels = new Map<string, string>();
  const rangeEntries: {
    id: string;
    label: string;
    min: number;
    max: number;
  }[] = [];

  for (const entry of scale.entries) {
    const trimmedLabel = entry.label.trim();
    if (!trimmedLabel) {
      entryErrors[entry.id] = 'Grade label is required.';
      continue;
    }

    const labelKey = trimmedLabel.toLowerCase();
    const existingId = seenLabels.get(labelKey);
    if (existingId) {
      entryErrors[entry.id] = `Duplicate grade label "${trimmedLabel}".`;
      if (!entryErrors[existingId]) {
        entryErrors[existingId] = `Duplicate grade label "${trimmedLabel}".`;
      }
    } else {
      seenLabels.set(labelKey, entry.id);
    }

    if (!Number.isFinite(entry.gradePoints) || entry.gradePoints < 0) {
      entryErrors[entry.id] = 'Grade points must be 0 or higher.';
      continue;
    }

    if (Number.isFinite(scale.maxGpa) && scale.maxGpa > 0 && entry.gradePoints > scale.maxGpa + 1e-9) {
      entryErrors[entry.id] = `Grade points (${entry.gradePoints}) cannot exceed max GPA (${scale.maxGpa}).`;
      continue;
    }

    const hasMin = entry.minPercent !== undefined && !Number.isNaN(entry.minPercent);
    const hasMax = entry.maxPercent !== undefined && !Number.isNaN(entry.maxPercent);

    if (hasMin !== hasMax) {
      entryErrors[entry.id] = 'Enter both minimum and maximum % or leave both blank.';
      continue;
    }

    if (hasMin && hasMax) {
      const min = entry.minPercent as number;
      const max = entry.maxPercent as number;
      if (!Number.isFinite(min) || !Number.isFinite(max) || min < 0 || max > 100) {
        entryErrors[entry.id] = 'Percentage range must be between 0% and 100%.';
        continue;
      }
      if (min > max) {
        entryErrors[entry.id] = 'Minimum % cannot exceed maximum %.';
        continue;
      }
      rangeEntries.push({ id: entry.id, label: trimmedLabel, min, max });
    }
  }

  for (let i = 0; i < rangeEntries.length; i++) {
    for (let j = i + 1; j < rangeEntries.length; j++) {
      const a = rangeEntries[i];
      const b = rangeEntries[j];
      if (a.min <= b.max + 1e-9 && b.min <= a.max + 1e-9) {
        if (!entryErrors[a.id]) {
          entryErrors[a.id] = `Range overlaps with "${b.label}" (${b.min}–${b.max}%).`;
        }
        if (!entryErrors[b.id]) {
          entryErrors[b.id] = `Range overlaps with "${a.label}" (${a.min}–${a.max}%).`;
        }
      }
    }
  }

  const entryErrorMessages = Object.values(entryErrors);
  if (entryErrorMessages.length > 0) {
    for (const msg of entryErrorMessages) {
      if (!errors.includes(msg)) {
        errors.push(msg);
      }
    }
  }

  return {
    valid: errors.length === 0 && Object.keys(entryErrors).length === 0,
    errors,
    entryErrors,
  };
}

export function findGradeEntry(
  scale: GradingScaleConfig,
  gradeIdOrLabel: string,
): GradeScaleEntry | undefined {
  if (!gradeIdOrLabel) return undefined;
  return scale.entries.find((e) => e.id === gradeIdOrLabel);
}

export function moveGradeEntry(
  entries: GradeScaleEntry[],
  index: number,
  direction: 'up' | 'down',
): GradeScaleEntry[] {
  const target = direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || index >= entries.length || target < 0 || target >= entries.length) {
    return entries;
  }
  const copy = [...entries];
  const [moved] = copy.splice(index, 1);
  copy.splice(target, 0, moved);
  return copy;
}

export function mapPercentToGradeEntry(
  percent: number,
  scale: GradingScaleConfig,
): GradeScaleEntry | undefined {
  if (!Number.isFinite(percent)) return undefined;
  const ranged = scale.entries
    .filter(
      (e): e is GradeScaleEntry & { minPercent: number; maxPercent: number } =>
        typeof e.minPercent === 'number' &&
        Number.isFinite(e.minPercent) &&
        typeof e.maxPercent === 'number' &&
        Number.isFinite(e.maxPercent),
    )
    .sort((a, b) => b.minPercent - a.minPercent || b.gradePoints - a.gradePoints);

  if (ranged.length === 0) return undefined;

  // Exact match (with tiny float tolerance)
  const exact = ranged.find((e) => percent >= e.minPercent - 1e-9 && percent <= e.maxPercent + 1e-9);
  if (exact) return exact;

  // Extra credit above highest defined maxPercent maps to top band
  const top = ranged[0];
  if (percent > top.maxPercent) return top;

  // Boundary between e.g. 92.99 and 93.00 -> check 2-decimal rounded value
  const rounded2 = Math.round(percent * 100) / 100;
  const roundedMatch = ranged.find(
    (e) => rounded2 >= e.minPercent - 1e-9 && rounded2 <= e.maxPercent + 1e-9,
  );
  if (roundedMatch) return roundedMatch;

  // Otherwise match the highest band whose minPercent <= percent
  const floorBand = ranged.find((e) => percent >= e.minPercent - 1e-9);
  if (floorBand) return floorBand;

  return undefined;
}
