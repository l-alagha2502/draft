import { CALCULATORS } from '../data/calculators';
import type { CalculatorId, EtTab } from '../types/et';

export interface EtRouteState {
  tab: EtTab;
  calculatorId: CalculatorId;
  mobileCalcWorkspace: boolean;
  subjectId: string | null;
}

const VALID_CALCULATOR_IDS = new Set<string>(CALCULATORS.map((c) => c.id));

export function parseEtRouteHash(
  hash: string,
  fallbackCalculatorId: CalculatorId = 'semester-gpa',
): EtRouteState {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned || cleaned === 'overview') {
    return {
      tab: 'overview',
      calculatorId: fallbackCalculatorId,
      mobileCalcWorkspace: false,
      subjectId: null,
    };
  }

  const slashIdx = cleaned.indexOf('/');
  const segment = slashIdx === -1 ? cleaned : cleaned.slice(0, slashIdx);
  const sub = slashIdx === -1 ? '' : decodeURIComponent(cleaned.slice(slashIdx + 1));

  if (segment === 'calculators') {
    if (sub && VALID_CALCULATOR_IDS.has(sub)) {
      return {
        tab: 'calculators',
        calculatorId: sub as CalculatorId,
        mobileCalcWorkspace: true,
        subjectId: null,
      };
    }
    return {
      tab: 'calculators',
      calculatorId: fallbackCalculatorId,
      mobileCalcWorkspace: false,
      subjectId: null,
    };
  }

  if (segment === 'subjects') {
    return {
      tab: 'subjects',
      calculatorId: fallbackCalculatorId,
      mobileCalcWorkspace: false,
      subjectId: sub ? sub : null,
    };
  }

  if (segment === 'exams') {
    return {
      tab: 'exams',
      calculatorId: fallbackCalculatorId,
      mobileCalcWorkspace: false,
      subjectId: null,
    };
  }

  if (segment === 'settings') {
    return {
      tab: 'settings',
      calculatorId: fallbackCalculatorId,
      mobileCalcWorkspace: false,
      subjectId: null,
    };
  }

  return {
    tab: 'overview',
    calculatorId: fallbackCalculatorId,
    mobileCalcWorkspace: false,
    subjectId: null,
  };
}

export function buildEtRouteHash(state: {
  tab: EtTab;
  calculatorId?: CalculatorId;
  mobileCalcWorkspace?: boolean;
  subjectId?: string | null;
}): string {
  switch (state.tab) {
    case 'calculators':
      if (state.mobileCalcWorkspace === false && !state.calculatorId) {
        return '#calculators';
      }
      return state.calculatorId && state.mobileCalcWorkspace !== false
        ? `#calculators/${encodeURIComponent(state.calculatorId)}`
        : '#calculators';
    case 'subjects':
      return state.subjectId ? `#subjects/${encodeURIComponent(state.subjectId)}` : '#subjects';
    case 'exams':
      return '#exams';
    case 'settings':
      return '#settings';
    case 'overview':
    default:
      return '#overview';
  }
}
