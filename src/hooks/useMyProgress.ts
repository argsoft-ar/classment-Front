import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAsyncData } from "./useAsyncData";
import { academicRecordsService } from "../services/academic-records.service";
import { institutionService } from "../services/institution.service";
import {
  buildProgressItems,
  buildYearFilterGroups,
  toStatusGroups,
} from "../utils/progress.utils";
import { ROUTES } from "../config/navigation.config";

export function useMyProgress() {
  const navigate = useNavigate();
  const loader = useCallback(async () => {
    const [progress, institution] = await Promise.all([
      academicRecordsService.getMine(),
      institutionService.getConfig(),
    ]);
    return { progress, institution };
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
    title: progress ? `Hola, ${progress.student.firstName}` : "Mi avance",
    subtitle: career ? `${career.careerName} · Cohorte ${career.cohortYear}` : "",
    hasCareer: career !== null,
    progress,
    institution: data?.institution,
    isPrintOpen,
    openPrint: () => setIsPrintOpen(true),
    closePrint: () => setIsPrintOpen(false),
    summaryItems: career ? buildProgressItems(career.summary) : [],
    filterGroups: buildYearFilterGroups(years, yearFilter, setYearFilter),
    groups: career ? toStatusGroups(visibleYears) : [],
    goToEnrollment: () => navigate(ROUTES.student.enrollment),
  };
}
