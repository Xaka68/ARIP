import React, { useMemo, useRef, useState } from "react";
import {
  CalculatorIcon,
  PlusCircleIcon,
  TrashIcon,
  XCircleIcon,
} from "../common/Icons";

type GradeEntry = {
  id: number;
  grade: string;
  weight: string;
};

const formatValue = (value: number | null) =>
  value === null || Number.isNaN(value) ? "—" : value.toFixed(2);

const parseNumber = (value: string) => {
  const cleaned = value.trim();
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
};

const parseFraction = (value: string) => {
  const cleaned = value.trim();
  if (!cleaned) return null;
  if (!cleaned.includes("/")) {
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }
  const parts = cleaned.split("/");
  if (parts.length !== 2) return null;
  const numerator = Number(parts[0].trim());
  const denominator = Number(parts[1].trim());
  if (
    !Number.isFinite(numerator) ||
    !Number.isFinite(denominator) ||
    denominator === 0
  ) {
    return null;
  }
  return numerator / denominator;
};

const GradeCalculatorPopover: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [maxGrade, setMaxGrade] = useState("");
  const [minGrade, setMinGrade] = useState("");
  const [gradeEntries, setGradeEntries] = useState<GradeEntry[]>([
    { id: 1, grade: "", weight: "" },
  ]);
  const nextId = useRef(2);

  const weightTotal = useMemo(
    () =>
      gradeEntries.reduce((sum, entry) => {
        const weight = parseFraction(entry.weight);
        return weight === null ? sum : sum + weight;
      }, 0),
    [gradeEntries]
  );

  const isWeightTotalValid = Math.abs(weightTotal - 1) < 0.01;

  const weightedGrade = useMemo(() => {
    if (!isWeightTotalValid) return null;
    const total = gradeEntries.reduce((sum, entry) => {
      const grade = parseNumber(entry.grade);
      const weight = parseFraction(entry.weight);
      if (grade === null || weight === null) return sum;
      return sum + grade * weight;
    }, 0);
    return total;
  }, [gradeEntries, isWeightTotalValid]);

  const maxValue = parseNumber(maxGrade);
  const minValue = parseNumber(minGrade);
  const denominator =
    maxValue !== null && minValue !== null ? maxValue - minValue : null;
  const denominatorValid =
    denominator !== null && denominator !== 0;

  const resultValue =
    weightedGrade !== null &&
    denominator !== null &&
    denominator !== 0 &&
    maxValue !== null
      ? 1 + (3 * (maxValue - weightedGrade)) / denominator
      : null;

  const updateEntry = (id: number, field: "grade" | "weight", value: string) =>
    setGradeEntries((prev) =>
      prev.map((entry) =>
        entry.id === id ? { ...entry, [field]: value } : entry
      )
    );

  const addEntry = () =>
    setGradeEntries((prev) => [
      ...prev,
      { id: nextId.current++, grade: "", weight: "" },
    ]);

  const removeEntry = (id: number) =>
    setGradeEntries((prev) => {
      if (prev.length === 1) {
        return prev.map((entry) =>
          entry.id === id ? { ...entry, grade: "", weight: "" } : entry
        );
      }
      return prev.filter((entry) => entry.id !== id);
    });

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="p-2 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-blue-600 dark:text-blue-400 shadow-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
        title="Open grade calculator"
        aria-expanded={open}
        aria-label="Open grade calculator"
      >
        <CalculatorIcon className="w-6 h-6" />
      </button>
      {open && (
        <div className="absolute right-0 mt-3 w-[360px] sm:w-[420px] rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-2xl p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                Grade calculator
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                X = 1 + 3 (Nmax - Nd) / (Nmax - Nmin)
              </p>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              aria-label="Close calculator"
            >
              <XCircleIcon className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="text-xs font-medium text-gray-600 dark:text-gray-300">
              Best grade (Nmax)
              <input
                type="number"
                inputMode="decimal"
                value={maxGrade}
                onChange={(event) => setMaxGrade(event.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100"
                placeholder="1.0"
              />
            </label>
            <label className="text-xs font-medium text-gray-600 dark:text-gray-300">
              Passing grade (Nmin)
              <input
                type="number"
                inputMode="decimal"
                value={minGrade}
                onChange={(event) => setMinGrade(event.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100"
                placeholder="4.0"
              />
            </label>
          </div>

          <div className="mt-4 space-y-2">
            <div className="grid grid-cols-[1fr_1fr_auto] gap-2 text-xs font-medium text-gray-500 dark:text-gray-400">
              <span>Course grade (Nd)</span>
              <span>Weight (fraction)</span>
              <span className="sr-only">Remove</span>
            </div>
            {gradeEntries.map((entry) => (
              <div
                key={entry.id}
                className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center"
              >
                <input
                  type="number"
                  inputMode="decimal"
                  value={entry.grade}
                  onChange={(event) =>
                    updateEntry(entry.id, "grade", event.target.value)
                  }
                  className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100"
                  placeholder="2.3"
                  aria-label="Course grade"
                />
                <input
                  type="text"
                  inputMode="text"
                  value={entry.weight}
                  onChange={(event) =>
                    updateEntry(entry.id, "weight", event.target.value)
                  }
                  className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100"
                  placeholder="1/3 or 1.0"
                  aria-label="Grade weight"
                />
                <button
                  onClick={() => removeEntry(entry.id)}
                  className="p-2 text-gray-400 hover:text-red-500"
                  aria-label="Remove grade"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button
              onClick={addEntry}
              className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-500"
            >
              <PlusCircleIcon className="w-4 h-4" />
              Add grade
            </button>
            <div
              className={`text-xs ${
                isWeightTotalValid
                  ? "text-green-600 dark:text-green-400"
                  : "text-orange-600 dark:text-orange-400"
              }`}
            >
              Weight total: {formatValue(weightTotal)}
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 p-3 space-y-2">
            <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-300">
              <span>Weighted grade (Nd)</span>
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                {formatValue(weightedGrade)}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-300">
              <span>Result X</span>
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                {formatValue(resultValue)}
              </span>
            </div>
            {!isWeightTotalValid && (
              <p className="text-[11px] text-orange-600 dark:text-orange-400">
                Weights must add up to 1.0 to calculate.
              </p>
            )}
            {isWeightTotalValid && !denominatorValid && (
              <p className="text-[11px] text-orange-600 dark:text-orange-400">
                Enter different Nmax and Nmin values.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default GradeCalculatorPopover;
