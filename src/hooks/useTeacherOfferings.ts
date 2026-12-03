import { useCallback, useState } from "react";
import { useAsyncData } from "./useAsyncData";
import { useAuth } from "./useAuth";
import { offeringsService } from "../services/offerings.service";
import { getDisplayFirstName } from "../utils/user.utils";
import type { FilterBarGroup } from "../components/FilterBar/FilterBar";
import type { ProgressItem } from "../components/ProgressSummary/ProgressSummary";
import type { PeriodType } from "../interfaces/enrollment-period.interface";
import type { IOffering } from "../interfaces/offering.interface";

type OfferingTypeFilter = "ALL" | PeriodType;

function pendingCount(o: IOffering): number {
  return Math.max(0, o._count.enrollments - (o.closedEnrollmentsCount ?? 0));
}

/** Docente: the backend only returns offerings assigned to the authenticated teacher. */
export function useTeacherOfferings() {
  const { user, profile } = useAuth();
  const loader = useCallback(() => offeringsService.getAll(), []);
  const { data, isLoading, error } = useAsyncData(loader);
  const [typeFilter, setTypeFilter] = useState<OfferingTypeFilter>("ALL");

  const allOfferings = data ?? [];
  const cursadaCount = allOfferings.filter((o) => o.period.type === "CURSADA").length;
  const finalCount = allOfferings.filter((o) => o.period.type === "FINAL").length;
  const pendingOfferingsCount = allOfferings.filter((o) => pendingCount(o) > 0).length;
  const completedOfferingsCount = allOfferings.filter(
    (o) => o._count.enrollments > 0 && pendingCount(o) === 0,
  ).length;

  const firstName = getDisplayFirstName(profile, user?.email);

  const summaryItems: ProgressItem[] =
    allOfferings.length > 0
      ? [
          {
            label: "Con notas pendientes",
            value: pendingOfferingsCount,
            status: pendingOfferingsCount > 0 ? "REGULARIZADA" : "APROBADA",
            hint:
              pendingOfferingsCount > 0
                ? "Tienen alumnos por calificar"
                : "Estás al día",
          },
          {
            label: "Actas completas",
            value: completedOfferingsCount,
            status: "APROBADA",
            hint: "Listas para imprimir",
          },
          {
            label: "Total asignadas",
            value: allOfferings.length,
            status: "CURSANDO",
            hint: "Cursadas y mesas activas",
          },
        ]
      : [];

  const filterGroups: FilterBarGroup[] =
    allOfferings.length > 0
      ? [
          {
            id: "type",
            label: "Tipo",
            value: typeFilter,
            onChange: (value: string) => setTypeFilter(value as OfferingTypeFilter),
            options: [
              { value: "ALL", label: "Todas", count: allOfferings.length },
              { value: "CURSADA", label: "Cursadas", count: cursadaCount },
              { value: "FINAL", label: "Mesas de final", count: finalCount },
            ],
          },
        ]
      : [];

  const filtered =
    typeFilter === "ALL"
      ? allOfferings
      : allOfferings.filter((o) => o.period.type === typeFilter);

  const offerings = [...filtered].sort((a, b) => {
    const aHasPending = pendingCount(a) > 0 ? 0 : 1;
    const bHasPending = pendingCount(b) > 0 ? 0 : 1;
    if (aHasPending !== bHasPending) return aHasPending - bHasPending;
    return a.subject.name.localeCompare(b.subject.name, "es");
  });

  return {
    title: firstName ? `Hola, ${firstName}` : "Mis materias y mesas",
    subtitle: "Cursadas y mesas de final a tu cargo · ordenadas por notas pendientes",
    summaryItems,
    offerings,
    hasAny: allOfferings.length > 0,
    filterGroups,
    isLoading: isLoading && !data,
    error,
  };
}
