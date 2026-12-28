import type { CorrelativeScope, RequiredStatus } from "../interfaces/correlative.interface";
import type { PeriodType } from "../interfaces/enrollment-period.interface";
import type { EnrollmentModality } from "../interfaces/offering.interface";
import type { EnrollmentResult } from "../interfaces/enrollment.interface";
import type { RecordOrigin } from "../interfaces/academic-record.interface";
import type { UserStatus } from "../interfaces/user.interface";

export interface Option<V extends string = string> {
  value: V;
  label: string;
}

export const PERIOD_TYPE_LABELS: Record<PeriodType, string> = {
  CURSADA: "Cursada",
  FINAL: "Mesa de final",
};

export const MODALITY_LABELS: Record<EnrollmentModality, string> = {
  REGULAR: "Regular",
  LIBRE: "Libre",
};

export const ENROLLMENT_RESULT_LABELS: Record<EnrollmentResult, string> = {
  REGULARIZADA: "Regularizada",
  APROBADA: "Aprobada",
  DESAPROBADA: "Desaprobada",
  AUSENTE: "Ausente",
};

export const SCOPE_LABELS: Record<CorrelativeScope, string> = {
  CURSADA: "Para cursar",
  FINAL: "Para rendir final",
};

export const REQUIRED_STATUS_LABELS: Record<RequiredStatus, string> = {
  REGULARIZADA: "Regularizada",
  APROBADA: "Aprobada",
};

export const ORIGIN_LABELS: Record<RecordOrigin, string> = {
  CURSADA: "Cursada",
  FINAL: "Final",
  EQUIVALENCIA: "Equivalencia",
  CARGA_INICIAL: "Historial previo",
};

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  INVITED: "Sin contraseña",
  ACTIVE: "Activo",
  INACTIVE: "Inactivo",
};

export const toOptions = <V extends string>(labels: Record<V, string>): Option<V>[] =>
  (Object.keys(labels) as V[]).map((value) => ({ value, label: labels[value] }));

export const yearLabel = (yearLevel: number): string => `${yearLevel}° Año`;

export const callLabel = (callNumber: number | null): string =>
  callNumber ? `${callNumber}° llamado` : "—";

export function formatPeriodTitle(period: { name: string; callNumber: number | null }): string {
  if (period.callNumber && !period.name.toLowerCase().includes("llamado")) {
    return `${period.name} · ${callLabel(period.callNumber)}`;
  }
  return period.name;
}

export function formatEnrollmentResultLabel(
  result: EnrollmentResult,
  periodType: PeriodType,
): string {
  if (periodType === "CURSADA") {
    if (result === "APROBADA") return "Promocionada";
    if (result === "DESAPROBADA") return "Recursa";
  }
  return ENROLLMENT_RESULT_LABELS[result];
}

/** Normalizes serialized Prisma Decimal grades: integers as "8", decimals with 2 digits ("7.50"). */
export function formatGrade(grade: string | number | null | undefined): string {
  if (grade === null || grade === undefined || grade === "") return "—";
  const parsed = Number(grade);
  if (!Number.isFinite(parsed)) return "—";
  return Number.isInteger(parsed) ? String(parsed) : parsed.toFixed(2);
}

export function formatOfferingEnrollmentCount(offering: {
  _count: { enrollments: number };
  closedEnrollmentsCount?: number;
}): string {
  const total = offering._count.enrollments;
  const closed = offering.closedEnrollmentsCount ?? 0;
  if (total === 0 || closed === 0) return String(total);
  return `${total} (${closed} ${closed === 1 ? "cerrada" : "cerradas"})`;
}
