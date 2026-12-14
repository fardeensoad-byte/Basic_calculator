"use client";

import { useEffect, useState } from "react";
import type { CalculatorState, Operator } from "@/types/calculator";

const INITIAL_STATE: CalculatorState = {
  currentInput: "0",
  previousValue: null,
  operator: null,
  expression: "",
  overwrite: false,
  hasError: false,
};

const OPERATOR_SYMBOLS: Record<Operator, string> = {
  "+": "+",
  "-": "−",
  "*": "×",
  "/": "÷",
};

type KeyVariant = "number" | "utility" | "operator" | "equals";

interface KeyConfig {
  label: string;
  ariaLabel?: string;
  variant: KeyVariant;
  colSpan?: 2;
  action:
    | { type: "digit"; value: string }
    | { type: "decimal" }
    | { type: "operator"; value: Operator }
    | { type: "equals" }
    | { type: "delete" }
    | { type: "clear" };
}

const KEYPAD: KeyConfig[] = [
  { label: "AC", ariaLabel: "All Clear", variant: "utility", colSpan: 2, action: { type: "clear" } },
  { label: "DEL", ariaLabel: "Delete", variant: "utility", action: { type: "delete" } },
  { label: "÷", ariaLabel: "Divide", variant: "operator", action: { type: "operator", value: "/" } },

  { label: "7", variant: "number", action: { type: "digit", value: "7" } },
  { label: "8", variant: "number", action: { type: "digit", value: "8" } },
  { label: "9", variant: "number", action: { type: "digit", value: "9" } },
  { label: "×", ariaLabel: "Multiply", variant: "operator", action: { type: "operator", value: "*" } },

  { label: "4", variant: "number", action: { type: "digit", value: "4" } },
  { label: "5", variant: "number", action: { type: "digit", value: "5" } },
  { label: "6", variant: "number", action: { type: "digit", value: "6" } },
  { label: "−", ariaLabel: "Subtract", variant: "operator", action: { type: "operator", value: "-" } },

  { label: "1", variant: "number", action: { type: "digit", value: "1" } },
  { label: "2", variant: "number", action: { type: "digit", value: "2" } },
  { label: "3", variant: "number", action: { type: "digit", value: "3" } },
  { label: "+", ariaLabel: "Add", variant: "operator", action: { type: "operator", value: "+" } },

  { label: "0", variant: "number", colSpan: 2, action: { type: "digit", value: "0" } },
  { label: ".", ariaLabel: "Decimal point", variant: "number", action: { type: "decimal" } },
  { label: "=", ariaLabel: "Equals", variant: "equals", action: { type: "equals" } },
];

function cleanTrailingDecimal(value: string): string {
  if (value === "-0" || value === "-0.") {
    return "0";
  }
  return value.endsWith(".") ? value.slice(0, -1) : value;
}

function formatResult(value: number): string {
  if (!Number.isFinite(value)) {
    return "Error";
  }
  if (Math.abs(value) >= 1e15) {
    return String(Number(value.toPrecision(12)));
  }
  const rounded = Number(value.toFixed(10));
  if (rounded === 0) {
    return "0";
  }
  return rounded
    .toFixed(10)
    .replace(/\.0+$/, "")
    .replace(/(\.\d*?[1-9])0+$/, "$1");
}

function calculate(
  left: string,
  operator: Operator,
  right: string
): { result: string; error: boolean } {
  const a = Number(left);
  const b = Number(right);

  if (operator === "/" && b === 0) {
    return { result: "Cannot divide by 0", error: true };
  }

  let raw = 0;
  switch (operator) {
    case "+":
      raw = a + b;
      break;
    case "-":
      raw = a - b;
      break;
    case "*":
      raw = a * b;
      break;
    case "/":
      raw = a / b;
      break;
  }

  if (!Number.isFinite(raw)) {
    return { result: "Error", error: true };
  }

  return { result: formatResult(raw), error: false };
}

function inputDigit(state: CalculatorState, digit: string): CalculatorState {
  if (state.hasError) {
    return { ...INITIAL_STATE, currentInput: digit };
  }
  if (state.overwrite) {
    return {
      ...state,
      currentInput: digit,
      expression: state.operator ? state.expression : "",
      overwrite: false,
    };
  }
  if (state.currentInput === "0") {
    return { ...state, currentInput: digit };
  }
  return { ...state, currentInput: state.currentInput + digit };
}

function inputDecimal(state: CalculatorState): CalculatorState {
  if (state.hasError) {
    return { ...INITIAL_STATE, currentInput: "0." };
  }
  if (state.overwrite) {
    return {
      ...state,
      currentInput: "0.",
      expression: state.operator ? state.expression : "",
      overwrite: false,
    };
  }
  if (state.currentInput.includes(".")) {
    return state;
  }
  return { ...state, currentInput: `${state.currentInput}.` };
}

function chooseOperator(
  state: CalculatorState,
  nextOperator: Operator
): CalculatorState {
  if (state.hasError) {
    return INITIAL_STATE;
  }

  if (state.operator !== null && state.previousValue !== null && !state.overwrite) {
    const rightOperand = cleanTrailingDecimal(state.currentInput);
    const { result, error } = calculate(
      state.previousValue,
      state.operator,
      rightOperand
    );

    if (error) {
      return { ...INITIAL_STATE, currentInput: result, hasError: true };
    }

    return {
      currentInput: result,
      previousValue: result,
      operator: nextOperator,
      expression: `${result} ${OPERATOR_SYMBOLS[nextOperator]}`,
      overwrite: true,
      hasError: false,
    };
  }

  const normalized = cleanTrailingDecimal(state.currentInput);
  return {
    ...state,
    currentInput: normalized,
    previousValue: normalized,
    operator: nextOperator,
    expression: `${normalized} ${OPERATOR_SYMBOLS[nextOperator]}`,
    overwrite: true,
  };
}

function evaluateCalculation(state: CalculatorState): CalculatorState {
  if (state.hasError) {
    return INITIAL_STATE;
  }
  if (state.operator === null || state.previousValue === null) {
    return state;
  }

  const rightOperand = cleanTrailingDecimal(state.currentInput);
  const { result, error } = calculate(
    state.previousValue,
    state.operator,
    rightOperand
  );

  if (error) {
    return { ...INITIAL_STATE, currentInput: result, hasError: true };
  }

  return {
    currentInput: result,
    previousValue: null,
    operator: null,
    expression: `${state.previousValue} ${OPERATOR_SYMBOLS[state.operator]} ${rightOperand} =`,
    overwrite: true,
    hasError: false,
  };
}

function deleteLast(state: CalculatorState): CalculatorState {
  if (state.hasError) {
    return INITIAL_STATE;
  }
  if (state.overwrite) {
    return state.operator === null ? INITIAL_STATE : state;
  }
  if (
    state.currentInput.includes("e") ||
    state.currentInput.length <= 1 ||
    (state.currentInput.length === 2 && state.currentInput.startsWith("-"))
  ) {
    return { ...state, currentInput: "0" };
  }
  return { ...state, currentInput: state.currentInput.slice(0, -1) };
}

function getDisplaySizeClass(text: string, hasError: boolean): string {
  if (hasError || text.length >= 18) {
    return "text-lg";
  }
  if (text.length >= 15) {
    return "text-xl";
  }
  if (text.length >= 12) {
    return "text-2xl";
  }
  return "text-3xl";
}

function getKeyClassName(
  variant: KeyVariant,
  isActiveOperator: boolean,
  colSpan?: 2
): string {
  const base =
    "h-[52px] rounded-xl text-base transition-all duration-75 select-none cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A132]/50";
  const spanClass = colSpan === 2 ? "col-span-2" : "";

  if (variant === "operator") {
    const operatorState = isActiveOperator
      ? "bg-[#F2DA84] border border-[#D6B856] text-[#4A3D16] font-medium translate-y-[1px]"
      : "bg-[#FBF0C9] hover:bg-[#F7E5A8] text-[#4A3D16] font-medium border border-[#EAD99E] border-b-2 border-b-[#D9C379] active:border-b active:translate-y-[1px]";
    return `${base} ${spanClass} ${operatorState}`.trim();
  }

  const tactile =
    "border border-b-2 active:border-b active:translate-y-[1px]";

  switch (variant) {
    case "number":
      return `${base} ${spanClass} ${tactile} bg-[#FFFFFF] hover:bg-[#FCF9F0] text-[#2A251B] font-medium border-[#E6DEC8] border-b-[#D7CCB0]`.trim();
    case "utility":
      return `${base} ${spanClass} ${tactile} bg-[#F3ECDA] hover:bg-[#ECE2C8] text-[#5C533F] font-medium border-[#E2D8BE] border-b-[#CFC3A4]`.trim();
    case "equals":
      return `${base} ${spanClass} ${tactile} bg-[#F2D16B] hover:bg-[#EBC552] text-[#2B230E] font-semibold border-[#DFBA4B] border-b-[#C8A132]`.trim();
  }
}

function applyAction(
  state: CalculatorState,
  action: KeyConfig["action"]
): CalculatorState {
  switch (action.type) {
    case "digit":
      return inputDigit(state, action.value);
    case "decimal":
      return inputDecimal(state);
    case "operator":
      return chooseOperator(state, action.value);
    case "equals":
      return evaluateCalculation(state);
    case "delete":
      return deleteLast(state);
    case "clear":
      return INITIAL_STATE;
  }
}

function getKeyboardAction(key: string): KeyConfig["action"] | null {
  if (/^[0-9]$/.test(key)) return { type: "digit", value: key };
  if (key === ".") return { type: "decimal" };
  if (key === "+" || key === "-" || key === "*" || key === "/") {
    return { type: "operator", value: key };
  }
  if (key === "Enter" || key === "=") return { type: "equals" };
  if (key === "Backspace") return { type: "delete" };
  if (key === "Escape") return { type: "clear" };
  return null;
}

export default function Calculator() {
  const [state, setState] = useState<CalculatorState>(INITIAL_STATE);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      const action = getKeyboardAction(event.key);
      if (!action) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      if (document.activeElement instanceof HTMLButtonElement) {
        document.activeElement.blur();
      }

      setState((prev) => applyAction(prev, action));
    }

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, []);

  const displaySizeClass = getDisplaySizeClass(
    state.currentInput,
    state.hasError
  );

  return (
    <section
      aria-label="Fardeen's Calculator"
      className="w-full max-w-[340px] rounded-2xl border border-[#E6DEC8] bg-[#FFFDF8] p-5 shadow-[0_6px_20px_rgba(92,77,42,0.06)]"
    >
      <p className="mb-3 text-[11px] uppercase tracking-[0.18em] text-[#9A8F76]">
        Fardeen's Calculator
      </p>

      <div className="mb-4 rounded-xl border border-[#E4DAC0] bg-[#F5EFE0] px-4 py-4 text-right">
        <div
          aria-label="Pending expression"
          className="min-h-[18px] overflow-x-auto overflow-y-hidden whitespace-nowrap font-mono text-xs text-[#857A60]"
        >
          {state.expression}
        </div>
        <div className="mt-1 flex min-h-[42px] items-center">
          <div
            role="status"
            aria-live="polite"
            aria-label="Fardeen's Calculator display"
            className={`w-full overflow-x-auto overflow-y-hidden whitespace-nowrap text-right font-mono font-medium leading-snug tabular-nums tracking-tight text-[#2A251B] ${displaySizeClass}`}
          >
            {state.currentInput}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2.5">
        {KEYPAD.map((item) => {
          const isActiveOperator =
            item.action.type === "operator" &&
            state.operator === item.action.value &&
            state.overwrite;

          return (
            <button
              key={item.label}
              type="button"
              aria-label={item.ariaLabel ?? item.label}
              aria-pressed={
                item.action.type === "operator" ? isActiveOperator : undefined
              }
              onClick={(event) => {
                if (event.detail > 0) {
                  event.currentTarget.blur();
                }
                setState((prev) => applyAction(prev, item.action));
              }}
              className={getKeyClassName(
                item.variant,
                isActiveOperator,
                item.colSpan
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
