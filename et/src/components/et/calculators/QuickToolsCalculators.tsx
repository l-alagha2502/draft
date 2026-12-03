import React from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Divide,
  Equal,
  Hash,
  Plus,
  Sigma,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type { CalculatorId, CalculatorWorkspaceState } from '../../../types/et';
import {
  type RoundingMode,
  calculateAverage,
  calculatePercentageChange,
  calculatePercentageDifference,
  calculatePercentageOfNumber,
  calculatePercentageToPoints,
  calculatePointsToPercentage,
  formatCalculatedNumber,
  roundValue,
} from '../../../utils/calculations';

interface QuickToolProps {
  calculatorId: Extract<
    CalculatorId,
    | 'percentage-of-number'
    | 'percentage-change'
    | 'percentage-difference'
    | 'average'
    | 'points-to-percentage'
    | 'percentage-to-points'
  >;
  state: CalculatorWorkspaceState;
  onChangeState: (patch: Partial<CalculatorWorkspaceState>) => void;
  decimals: 1 | 2 | 3;
  roundingMode: RoundingMode;
}

export function QuickToolsCalculator({
  calculatorId,
  state,
  onChangeState,
  decimals,
  roundingMode,
}: QuickToolProps) {
  if (calculatorId === 'average') {
    const avgResult = calculateAverage(state.averageValues);

    const handleAddValue = () => {
      onChangeState({ averageValues: [...state.averageValues, ''] });
    };

    const handleUpdateValue = (idx: number, val: string) => {
      const copy = [...state.averageValues];
      copy[idx] = val;
      onChangeState({ averageValues: copy });
    };

    const handleRemoveValue = (idx: number) => {
      const next = state.averageValues.filter((_, i) => i !== idx);
      onChangeState({ averageValues: next.length > 0 ? next : [''] });
    };

    return (
      <div className="space-y-5">
        {/* Prominent Average Result */}
        <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/50">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                <Sigma className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Arithmetic mean</span>
              </div>
              <p
                data-testid="quick-result-value"
                className="mt-1 font-display text-3xl font-semibold tracking-tight text-zinc-900 tabular-nums dark:text-zinc-50"
              >
                {avgResult.status === 'valid' && avgResult.mean !== null
                  ? formatCalculatedNumber(avgResult.mean, decimals, roundingMode)
                  : '—'}
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {avgResult.status === 'valid'
                  ? `Calculated across ${avgResult.count} entered value${avgResult.count === 1 ? '' : 's'} (blank fields ignored)`
                  : avgResult.message}
              </p>
            </div>

            {avgResult.status === 'valid' &&
              avgResult.sum !== null &&
              avgResult.min !== null &&
              avgResult.max !== null && (
                <div className="grid grid-cols-3 gap-4 border-t border-zinc-200/80 pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5 dark:border-zinc-800">
                  <div>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Count</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                      {avgResult.count}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Sum</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                      {formatCalculatedNumber(avgResult.sum, decimals, roundingMode)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Min / Max</p>
                    <p className="mt-0.5 font-mono text-xs font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                      {avgResult.min} – {avgResult.max}
                    </p>
                  </div>
                </div>
              )}
          </div>
        </div>

        {/* Values List */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {state.averageValues.map((val, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <label className="w-16 shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
                  Value {idx + 1}
                </label>
                <input
                  type="number"
                  step="any"
                  aria-label={`Average value ${idx + 1}`}
                  value={val}
                  onChange={(e) => handleUpdateValue(idx, e.target.value)}
                  placeholder="Enter number"
                  className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-sm text-zinc-900 tabular-nums focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveValue(idx)}
                  aria-label={`Remove value ${idx + 1}`}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleAddValue}
              style={{ backgroundColor: 'var(--et-accent)', color: 'var(--et-accent-fg)' }}
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium hover:opacity-90 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add value</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeState({ averageValues: ['', '', ''] })}
              className="rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
            >
              Clear values
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Two-input quick calculators
  let firstLabel = '';
  let secondLabel = '';
  let firstPlaceholder = '';
  let secondPlaceholder = '';
  let firstValue = '';
  let secondValue = '';
  let firstUnit: string | undefined;
  let secondUnit: string | undefined;
  let onFirstChange: (val: string) => void = () => {};
  let onSecondChange: (val: string) => void = () => {};
  let outputLabel = 'Result';
  let suffix = '';
  let Icon = Hash;
  let result = calculatePercentageOfNumber('', '');

  switch (calculatorId) {
    case 'percentage-of-number':
      firstLabel = 'Percentage';
      firstPlaceholder = 'e.g. 20';
      firstUnit = '%';
      firstValue = state.pctOfNumPercent;
      onFirstChange = (v) => onChangeState({ pctOfNumPercent: v });
      secondLabel = 'Number';
      secondPlaceholder = 'e.g. 150';
      secondValue = state.pctOfNumValue;
      onSecondChange = (v) => onChangeState({ pctOfNumValue: v });
      outputLabel = 'Result';
      Icon = Hash;
      result = calculatePercentageOfNumber(state.pctOfNumPercent, state.pctOfNumValue);
      break;

    case 'percentage-change':
      firstLabel = 'Original value';
      firstPlaceholder = 'e.g. 80';
      firstValue = state.pctChangeOriginal;
      onFirstChange = (v) => onChangeState({ pctChangeOriginal: v });
      secondLabel = 'New value';
      secondPlaceholder = 'e.g. 100';
      secondValue = state.pctChangeNew;
      onSecondChange = (v) => onChangeState({ pctChangeNew: v });
      outputLabel = 'Percentage change';
      suffix = '%';
      Icon = TrendingUp;
      result = calculatePercentageChange(state.pctChangeOriginal, state.pctChangeNew);
      break;

    case 'percentage-difference':
      firstLabel = 'First value';
      firstPlaceholder = 'e.g. 82';
      firstValue = state.pctDiffFirst;
      onFirstChange = (v) => onChangeState({ pctDiffFirst: v });
      secondLabel = 'Second value';
      secondPlaceholder = 'e.g. 90';
      secondValue = state.pctDiffSecond;
      onSecondChange = (v) => onChangeState({ pctDiffSecond: v });
      outputLabel = 'Percentage difference';
      suffix = '%';
      Icon = ArrowLeftRight;
      result = calculatePercentageDifference(state.pctDiffFirst, state.pctDiffSecond);
      break;

    case 'points-to-percentage':
      firstLabel = 'Points earned';
      firstPlaceholder = 'e.g. 42';
      firstValue = state.ptsToPctEarned;
      onFirstChange = (v) => onChangeState({ ptsToPctEarned: v });
      secondLabel = 'Total possible points';
      secondPlaceholder = 'e.g. 50';
      secondValue = state.ptsToPctTotal;
      onSecondChange = (v) => onChangeState({ ptsToPctTotal: v });
      outputLabel = 'Percentage score';
      suffix = '%';
      Icon = Divide;
      result = calculatePointsToPercentage(state.ptsToPctEarned, state.ptsToPctTotal);
      break;

    case 'percentage-to-points':
      firstLabel = 'Desired percentage';
      firstPlaceholder = 'e.g. 84';
      firstUnit = '%';
      firstValue = state.pctToPtsPercent;
      onFirstChange = (v) => onChangeState({ pctToPtsPercent: v });
      secondLabel = 'Total possible points';
      secondPlaceholder = 'e.g. 50';
      secondValue = state.pctToPtsTotal;
      onSecondChange = (v) => onChangeState({ pctToPtsTotal: v });
      outputLabel = 'Points earned';
      suffix = ' pts';
      Icon = Equal;
      result = calculatePercentageToPoints(state.pctToPtsPercent, state.pctToPtsTotal);
      break;
  }

  const formattedValue =
    result.status === 'valid' && result.value !== null
      ? `${
          calculatorId === 'percentage-change' && roundValue(result.value, decimals, roundingMode) > 0
            ? '+'
            : ''
        }${formatCalculatedNumber(result.value, decimals, roundingMode)}${suffix}`
      : '—';

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`quick-first-${calculatorId}`}
            className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
          >
            {firstLabel}
          </label>
          <div className="relative">
            <input
              id={`quick-first-${calculatorId}`}
              type="number"
              step="any"
              value={firstValue}
              onChange={(e) => onFirstChange(e.target.value)}
              placeholder={firstPlaceholder}
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 font-mono text-sm text-zinc-900 tabular-nums placeholder:font-sans placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
            {firstUnit && (
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-zinc-400">
                {firstUnit}
              </span>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor={`quick-second-${calculatorId}`}
            className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
          >
            {secondLabel}
          </label>
          <div className="relative">
            <input
              id={`quick-second-${calculatorId}`}
              type="number"
              step="any"
              value={secondValue}
              onChange={(e) => onSecondChange(e.target.value)}
              placeholder={secondPlaceholder}
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 font-mono text-sm text-zinc-900 tabular-nums placeholder:font-sans placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
            {secondUnit && (
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-zinc-400">
                {secondUnit}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Result Card */}
      <div
        className={`rounded-lg border p-5 ${
          result.status === 'invalid'
            ? 'border-red-200 bg-red-50/60 dark:border-red-900/60 dark:bg-red-950/25'
            : 'border-zinc-200 bg-zinc-50/70 dark:border-zinc-800 dark:bg-zinc-950/50'
        }`}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              {result.status === 'invalid' ? (
                <AlertCircle className="h-3.5 w-3.5 text-red-600 dark:text-red-400" aria-hidden="true" />
              ) : (
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{outputLabel}</span>
            </div>
            <p
              data-testid="quick-result-value"
              className="mt-1 font-display text-3xl font-semibold tracking-tight text-zinc-900 tabular-nums dark:text-zinc-50"
            >
              {formattedValue}
            </p>
          </div>

          <div className="text-xs text-zinc-600 sm:text-right dark:text-zinc-400">
            {result.status === 'valid' ? (
              <div className="space-y-0.5">
                {result.explanation && (
                  <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    {result.explanation}
                  </p>
                )}
                {calculatorId === 'percentage-change' && result.meta?.direction && (
                  <p>
                    {result.meta.direction === 'increase'
                      ? `Increase of ${formatCalculatedNumber(Number(result.meta.diff), decimals, roundingMode)}`
                      : result.meta.direction === 'decrease'
                        ? `Decrease of ${formatCalculatedNumber(Math.abs(Number(result.meta.diff)), decimals, roundingMode)}`
                        : 'No change'}
                  </p>
                )}
              </div>
            ) : (
              <p className={result.status === 'invalid' ? 'text-red-700 dark:text-red-300' : ''}>
                {result.message}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
