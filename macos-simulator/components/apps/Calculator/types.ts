export type { CalcMode } from "../../../store/useWindowStore";

export type CalcResult = {
  value: number | string;
  formatted: string;
  error?: string;
};
