import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAsyncData } from "./useAsyncData";
import { useAuth } from "./useAuth";
import { academicRecordsService } from "../services/academic-records.service";
import { enrollmentPeriodsService } from "../services/enrollment-periods.service";
import { formatDate } from "../utils/date.utils";
import { formatPeriodTitle, PERIOD_TYPE_LABELS } from "../utils/labels.utils";
import {
  buildYearFilterGroups,
  toStatusGroups,
} from "../utils/progress.utils";
import { ROUTES } from "../config/navigation.config";
import type { IEnrollmentPeriod } from "../interfaces/enrollment-period.interface";

function buildOpenPeriodBanner(openPeriods: IEnrollmentPeriod[]) {
  if (openPeriods.length === 0) return null;
  const sorted = [...openPeriods].sort(
    (a, b) => new Date(a.endsAt).getTime() - new Date(b.endsAt).getTime(),
  );
  const nearest = sorted[0];
  const types = [...new Set(openPeriods.map((p) => PERIOD_TYPE_LABELS[p.type]))];
  const title =
    openPeriods.length === 1
      ? `Inscripciones abiertas · ${formatPeriodTitle(nearest)}`
      : `Hay inscripciones abiertas (${types.join(" y ")})`;
  const message =
    openPeriods.length === 1
      ? `Podés anotarte hasta el ${formatDate(nearest.endsAt)}.`
      : `El cierre más próximo es el ${formatDate(nearest.endsAt)}.`;

  return { title, message, ctaLabel: "Anotarme ahora" };
}

export function useMyProgress() {
  const { institution } = useAuth();
  const navigate = useNavigate();
  const loader = useCallback(async () => {
    const [progress, openPeriods] = await Promise.all([
      academicRecordsService.getMine(),
      enrollmentPeriodsService.getOpen().catch(() => [] as IEnrollmentPeriod[]),
    ]);
    return { progress, openPeriods };
  }, []);
  const { data, isLoading, error } = useAsyncData(loader);
  const [yearFilter, setYearFilter] = useState<string>("ALL");
  const [isPrintOpen, setIsPrintOpen] = useState(false);

  const progress = data?.progress;
  const career = progress?.careers[0] ?? null;
  const years = career?.years ?? [];
  const visibleYears =
    yearFilter === "ALL" ? years : years.filter((y) => String(y.yearLevel) === yearFilter);

  return {
    isLoading: isLoading && !data,
    error,
    title: progress ? `Hola, ${progress.student.firstName}` : "Mi carrera",
    subtitle: career ? `${career.careerName} · Año de ingreso ${career.cohortYear}` : "",
    hasCareer: career !== null,
    summary: career?.summary ?? null,
    progress,
    institution: institution ?? undefined,
    openBanner: buildOpenPeriodBanner(data?.openPeriods ?? []),
    isPrintOpen,
    openPrint: () => setIsPrintOpen(true),
    closePrint: () => setIsPrintOpen(false),
    filterGroups: buildYearFilterGroups(years, yearFilter, setYearFilter),
    groups: career ? toStatusGroups(visibleYears) : [],
    goToEnrollment: () => navigate(ROUTES.student.enrollment),
  };
}
