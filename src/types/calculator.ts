export type Operator = "+" | "-" | "*" | "/";

export interface CalculatorState {
  currentInput: string;
  previousValue: string | null;
  operator: Operator | null;
  expression: string;
  overwrite: boolean;
  hasError: boolean;
}
