import type { IEnrollmentPeriod } from "../interfaces/enrollment-period.interface";
import type { BadgeStatus } from "../components/StatusBadge/status";

export type PeriodState = "OPEN" | "UPCOMING" | "CLOSED" | "INACTIVE";

/** Display-only state of a period window relative to `now`. */
export function getPeriodState(period: IEnrollmentPeriod, now: number): PeriodState {
  if (!period.isActive) return "INACTIVE";
  const starts = new Date(period.startsAt).getTime();
  const ends = new Date(period.endsAt).getTime();
  if (now < starts) return "UPCOMING";
  if (now > ends) return "CLOSED";
  return "OPEN";
}

export const PERIOD_STATE_BADGE: Record<PeriodState, { status: BadgeStatus; label: string }> = {
  OPEN: { status: "HABILITADA", label: "Abierto" },
  UPCOMING: { status: "CURSANDO", label: "Programado" },
  CLOSED: { status: "CERRADA", label: "Finalizado" },
  INACTIVE: { status: "BAJA", label: "Desactivado" },
};

export function formatPeriodStatusLabel(
  period: IEnrollmentPeriod & { state: PeriodState },
): string {
  if (period.state !== "OPEN") return PERIOD_STATE_BADGE[period.state].label;
  const diffMs = new Date(period.endsAt).getTime() - Date.now();
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 0) return "Abierto · cierra hoy";
  if (days === 1) return "Abierto · cierra mañana";
  return `Abierto · cierra en ${days} días`;
}
