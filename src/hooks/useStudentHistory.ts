import { useCallback, useEffect, useState } from "react";
import { useAsyncData } from "./useAsyncData";
import { useNotify } from "./useNotify";
import { academicRecordsService } from "../services/academic-records.service";
import { institutionService } from "../services/institution.service";
import { getErrorMessage } from "../utils/error.utils";
import { ORIGIN_LABELS } from "../utils/labels.utils";
import {
  buildProgressItems,
  buildYearFilterGroups,
} from "../utils/progress.utils";
import type {
  GridStatus,
  IGridEntry,
  ISubjectProgress,
  ProgressStatus,
} from "../interfaces/academic-record.interface";
import type {
  BulkYearAction,
  StatusGridGroup,
} from "../components/SubjectStatusGrid/SubjectStatusGrid";
import type { SelectOption } from "../components/Select/Select";
import type { SubjectStatus } from "../components/StatusBadge/status";

export type GridChoice = GridStatus | "APROBADA_EQUIVALENCIA";

export const HISTORY_EDIT_OPTIONS: SelectOption[] = [
  { value: "SIN_CURSAR", label: "Sin cursar" },
  { value: "REGULARIZADA", label: "Regularizada" },
  { value: "APROBADA", label: "Aprobada" },
  { value: "APROBADA_EQUIVALENCIA", label: "Aprobada por equivalencia" },
  { value: "DESAPROBADA", label: "Desaprobada" },
  { value: "LIBRE", label: "Libre" },
];

export const BULK_YEAR_ACTIONS: BulkYearAction[] = [
  { value: "APROBADA", label: "Todo aprobado" },
  { value: "REGULARIZADA", label: "Todo regularizado" },
];

function initialChoiceFor(s: ISubjectProgress): ProgressStatus | "APROBADA_EQUIVALENCIA" {
  if (s.status === "APROBADA" && s.origin === "EQUIVALENCIA") {
    return "APROBADA_EQUIVALENCIA";
  }
  return s.status;
}

function visualStatusFromChoice(choice: ProgressStatus | "APROBADA_EQUIVALENCIA"): SubjectStatus {
  return choice === "APROBADA_EQUIVALENCIA" ? "APROBADA" : choice;
}

function formatSubjectMeta(subject: ISubjectProgress, isModified: boolean): string | undefined {
  if (isModified) return "Modificada (sin guardar)";
  if (subject.status === "SIN_CURSAR" || !subject.origin) return undefined;
  if (subject.origin === "EQUIVALENCIA") return "Aprobada por equivalencia";
  if (subject.finalGrade !== null) {
    return `Nota ${subject.finalGrade} · ${ORIGIN_LABELS[subject.origin]}`;
  }
  if (subject.origin === "CARGA_INICIAL") return ORIGIN_LABELS[subject.origin];
  return undefined;
}

function isGridChoice(value: string): value is GridChoice {
  return HISTORY_EDIT_OPTIONS.some((o) => o.value === value);
}

export function useStudentHistory(studentId: string) {
  const notify = useNotify();
  const loader = useCallback(async () => {
    const [progress, institution] = await Promise.all([
      academicRecordsService.getByStudent(studentId),
      institutionService.getConfig(),
    ]);
    return { progress, institution };
  }, [studentId]);
  const { data, isLoading, error, setData } = useAsyncData(loader);
  const [edits, setEdits] = useState<Record<string, GridChoice>>({});
  const [yearFilter, setYearFilter] = useState<string>("ALL");
  const [isSaving, setIsSaving] = useState(false);
  const [isPrintOpen, setIsPrintOpen] = useState(false);

  const progress = data?.progress;
  const career = progress?.careers[0] ?? null;
  const years = career?.years ?? [];
  const visibleYears =
    yearFilter === "ALL" ? years : years.filter((y) => String(y.yearLevel) === yearFilter);

  const changedCount = Object.keys(edits).length;

  useEffect(() => {
    if (changedCount === 0) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [changedCount]);

  const findSubject = (subjectId: string): ISubjectProgress | undefined =>
    years.flatMap((y) => y.subjects).find((s) => s.subjectId === subjectId);

  const onEditChange = (subjectId: string, rawValue: string) => {
    if (!isGridChoice(rawValue)) return;
    const subject = findSubject(subjectId);
    const original = subject ? initialChoiceFor(subject) : undefined;
    setEdits((prev) => {
      const next = { ...prev };
      if (original === rawValue) delete next[subjectId];
      else next[subjectId] = rawValue;
      return next;
    });
  };

  const onBulkYearAction = (yearLevel: number, rawValue: string) => {
    if (!isGridChoice(rawValue)) return;
    const year = years.find((y) => y.yearLevel === yearLevel);
    if (!year) return;

    setEdits((prev) => {
      const next = { ...prev };
      for (const subject of year.subjects) {
        const original = initialChoiceFor(subject);
        if (original === rawValue) {
          delete next[subject.subjectId];
        } else {
          next[subject.subjectId] = rawValue;
        }
      }
      return next;
    });
  };

  const records: IGridEntry[] = Object.entries(edits).map(([subjectId, choice]) =>
    choice === "APROBADA_EQUIVALENCIA"
      ? { subjectId, status: "APROBADA", origin: "EQUIVALENCIA" }
      : { subjectId, status: choice, origin: "CARGA_INICIAL" },
  );

  const save = async () => {
    if (records.length === 0) return;
    setIsSaving(true);
    try {
      const updated = await academicRecordsService.bulkUpsert(studentId, { records });
      if (data) setData({ ...data, progress: updated });
      setEdits({});
      notify(
        `Historial guardado: ${records.length} ${records.length === 1 ? "materia actualizada" : "materias actualizadas"}`,
        "success",
      );
    } catch (err) {
      notify(getErrorMessage(err, "No se pudo guardar el historial."), "error", 6000);
    } finally {
      setIsSaving(false);
    }
  };

  const groups: StatusGridGroup[] = visibleYears.map((year) => ({
    yearLevel: year.yearLevel,
    subjects: year.subjects.map((s) => {
      const isModified = s.subjectId in edits;
      const choice = edits[s.subjectId] ?? initialChoiceFor(s);
      return {
        id: s.subjectId,
        name: s.name,
        status: visualStatusFromChoice(choice),
        editValue: choice,
        meta: formatSubjectMeta(s, isModified),
        isModified,
      };
    }),
  }));

  const student = progress?.student;
  const totalSubjects = career?.summary.total ?? 0;
  const approvedSubjects = career?.summary.aprobadas ?? 0;
  const completionPct =
    totalSubjects > 0 ? Math.round((approvedSubjects / totalSubjects) * 100) : 0;

  return {
    isLoading: isLoading && !data,
    error,
    title: student
      ? `Historial académico de ${student.firstName} ${student.lastName}`
      : "Historial académico",
    subtitle: career
      ? `${career.careerName} · Año de ingreso ${career.cohortYear} · DNI ${student?.dni ?? ""}`
      : "",
    hasCareer: career !== null,
    progress,
    institution: data?.institution,
    approvedSubjects,
    totalSubjects,
    completionPct,
    isPrintOpen,
    openPrint: () => setIsPrintOpen(true),
    closePrint: () => setIsPrintOpen(false),
    summaryItems: career ? buildProgressItems(career.summary) : [],
    filterGroups: buildYearFilterGroups(years, yearFilter, setYearFilter),
    groups,
    editOptions: HISTORY_EDIT_OPTIONS,
    bulkActions: BULK_YEAR_ACTIONS,
    onEditChange,
    onBulkYearAction,
    changedCount: records.length,
    isSaving,
    save: () => void save(),
    discard: () => setEdits({}),
  };
}
