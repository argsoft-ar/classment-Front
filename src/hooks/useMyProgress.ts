import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAsyncData } from "./useAsyncData";
import { academicRecordsService } from "../services/academic-records.service";
import { institutionService } from "../services/institution.service";
import { enrollmentPeriodsService } from "../services/enrollment-periods.service";
import { formatDate } from "../utils/date.utils";
import { formatPeriodTitle, PERIOD_TYPE_LABELS } from "../utils/labels.utils";
import {
  buildProgressItems,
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
  const navigate = useNavigate();
  const loader = useCallback(async () => {
    const [progress, institution, openPeriods] = await Promise.all([
      academicRecordsService.getMine(),
      institutionService.getConfig(),
      enrollmentPeriodsService.getOpen().catch(() => [] as IEnrollmentPeriod[]),
    ]);
    return { progress, institution, openPeriods };
  }, []);
  const { data, isLoading, error } = useAsyncData(loader);
  const [yearFilter, setYearFilter] = useState<string>("ALL");
  const [isPrintOpen, setIsPrintOpen] = useState(false);

  const progress = data?.progress;
  const career = progress?.careers[0] ?? null;
  const years = career?.years ?? [];
  const visibleYears =
    yearFilter === "ALL" ? years : years.filter((y) => String(y.yearLevel) === yearFilter);

  const totalSubjects = career?.summary.total ?? 0;
  const approvedSubjects = career?.summary.aprobadas ?? 0;
  const completionPct =
    totalSubjects > 0 ? Math.round((approvedSubjects / totalSubjects) * 100) : 0;

  return {
    isLoading: isLoading && !data,
    error,
    title: progress ? `Hola, ${progress.student.firstName}` : "Mi carrera",
    subtitle: career ? `${career.careerName} · Año de ingreso ${career.cohortYear}` : "",
    hasCareer: career !== null,
    progress,
    institution: data?.institution,
    openBanner: buildOpenPeriodBanner(data?.openPeriods ?? []),
    approvedSubjects,
    totalSubjects,
    completionPct,
    isPrintOpen,
    openPrint: () => setIsPrintOpen(true),
    closePrint: () => setIsPrintOpen(false),
    summaryItems: career ? buildProgressItems(career.summary) : [],
    filterGroups: buildYearFilterGroups(years, yearFilter, setYearFilter),
    groups: career ? toStatusGroups(visibleYears) : [],
    goToEnrollment: () => navigate(ROUTES.student.enrollment),
  };
}
