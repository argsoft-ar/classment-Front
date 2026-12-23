import { useCallback, useState } from "react";
import { useAsyncData } from "./useAsyncData";
import { useAuth } from "./useAuth";
import { useNotify } from "./useNotify";
import { useUnsavedChangesWarning } from "./useUnsavedChangesWarning";
import { academicRecordsService } from "../services/academic-records.service";
import { getErrorMessage } from "../utils/error.utils";
import { ORIGIN_LABELS } from "../utils/labels.utils";
import { buildYearFilterGroups } from "../utils/progress.utils";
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
  const { institution } = useAuth();
  const notify = useNotify();
  const loader = useCallback(
    () => academicRecordsService.getByStudent(studentId),
    [studentId],
  );
  const { data: progress, isLoading, error, setData } = useAsyncData(loader);
  const [edits, setEdits] = useState<Record<string, GridChoice>>({});
  const [yearFilter, setYearFilter] = useState<string>("ALL");
  const [isSaving, setIsSaving] = useState(false);
  const [isPrintOpen, setIsPrintOpen] = useState(false);

  const career = progress?.careers[0] ?? null;
  const years = career?.years ?? [];
  const visibleYears =
    yearFilter === "ALL" ? years : years.filter((y) => String(y.yearLevel) === yearFilter);

  const changedCount = Object.keys(edits).length;
  useUnsavedChangesWarning(changedCount > 0);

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
      setData(updated);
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

  return {
    isLoading: isLoading && !progress,
    error,
    title: student
      ? `Historial académico de ${student.firstName} ${student.lastName}`
      : "Historial académico",
    subtitle: career
      ? `${career.careerName} · Año de ingreso ${career.cohortYear} · DNI ${student?.dni ?? ""}`
      : "",
    hasCareer: career !== null,
    summary: career?.summary ?? null,
    progress,
    institution: institution ?? undefined,
    isPrintOpen,
    openPrint: () => setIsPrintOpen(true),
    closePrint: () => setIsPrintOpen(false),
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
