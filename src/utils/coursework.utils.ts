import type { EnrollmentResult } from "../interfaces/enrollment.interface";
import type { IInstitutionConfig } from "../interfaces/institution.interface";

export interface CourseworkPreviewResult {
  average: number | null;
  result: EnrollmentResult | null;
  error: string | null;
}

export function decimalToInput(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "";
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return "";
  return Number.isInteger(parsed) ? String(parsed) : parsed.toFixed(2);
}

export function gradeInputToInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  if (!/^\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  if (!Number.isInteger(num) || num < 1 || num > 10) return null;
  return num;
}

export function attendanceInputToInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  if (!/^\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  if (!Number.isInteger(num) || num < 0 || num > 100) return null;
  return num;
}

export function computeTermAverage(
  firstTerm: number | null,
  secondTerm: number | null,
): number | null {
  if (firstTerm === null || secondTerm === null) return null;
  return Math.round(((firstTerm + secondTerm) / 2) * 100) / 100;
}

export interface EvaluateCourseworkInput {
  firstTerm: string;
  secondTerm: string;
  attendance: string;
  absent: boolean;
  isPromotable: boolean;
  config: IInstitutionConfig;
}

export function evaluateCourseworkPreview({
  firstTerm,
  secondTerm,
  attendance,
  absent,
  isPromotable,
  config,
}: EvaluateCourseworkInput): CourseworkPreviewResult {
  if (absent) {
    return { average: null, result: "AUSENTE", error: null };
  }

  const trimmedFirst = firstTerm.trim();
  const trimmedSecond = secondTerm.trim();
  const trimmedAttendance = attendance.trim();

  if (trimmedFirst !== "" && gradeInputToInt(trimmedFirst) === null) {
    return {
      average: null,
      result: null,
      error: "La nota del 1° cuatrimestre debe ser un entero entre 1 y 10.",
    };
  }
  if (trimmedSecond !== "" && gradeInputToInt(trimmedSecond) === null) {
    return {
      average: null,
      result: null,
      error: "La nota del 2° cuatrimestre debe ser un entero entre 1 y 10.",
    };
  }
  if (trimmedAttendance !== "" && attendanceInputToInt(trimmedAttendance) === null) {
    return {
      average: null,
      result: null,
      error: "La asistencia debe ser un entero entre 0 y 100%.",
    };
  }

  const t1 = gradeInputToInt(trimmedFirst);
  const t2 = gradeInputToInt(trimmedSecond);
  const att = attendanceInputToInt(trimmedAttendance);
  const average = computeTermAverage(t1, t2);

  if (t1 === null || t2 === null || att === null || average === null) {
    return { average, result: null, error: null };
  }

  const minAttendance = config.minAttendancePercent ?? 80;
  if (att < minAttendance) {
    return { average, result: "DESAPROBADA", error: null };
  }

  const passingGrade = config.passingGrade;
  if (t1 < passingGrade || t2 < passingGrade) {
    return { average, result: "DESAPROBADA", error: null };
  }

  const promoGrade = config.promotionGrade;
  if (
    config.allowsPromotion &&
    isPromotable &&
    promoGrade !== null &&
    t1 >= promoGrade &&
    t2 >= promoGrade
  ) {
    return { average, result: "APROBADA", error: null };
  }

  return { average, result: "REGULARIZADA", error: null };
}
