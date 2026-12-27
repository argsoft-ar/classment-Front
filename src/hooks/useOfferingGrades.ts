import { useCallback, useState } from "react";
import { useAuth } from "./useAuth";
import { useAsyncData } from "./useAsyncData";
import { useNotify } from "./useNotify";
import { useConfirm } from "./useConfirm";
import { useUnsavedChangesWarning } from "./useUnsavedChangesWarning";
import { offeringsService } from "../services/offerings.service";
import { getErrorMessage, getGradeErrors } from "../utils/error.utils";
import { formatDateTime } from "../utils/date.utils";
import {
  attendanceInputToInt,
  decimalToInput,
  evaluateCourseworkPreview,
  gradeInputToInt,
} from "../utils/coursework.utils";
import {
  formatPeriodTitle,
  MODALITY_LABELS,
  PERIOD_TYPE_LABELS,
  yearLabel,
} from "../utils/labels.utils";
import { ROUTES } from "../config/navigation.config";
import { isAdminRole, RoleLevel } from "../types/rbac.types";
import type { IOffering } from "../interfaces/offering.interface";
import type {
  EnrollmentResult,
  GradeEntryDto,
  GradeSaveAction,
  IOfferingEnrollment,
} from "../interfaces/enrollment.interface";
import type { IInstitutionConfig } from "../interfaces/institution.interface";
import type { SelectOption } from "../components/Select/Select";
import type { ProgressItem } from "../components/ProgressSummary/ProgressSummary";
import type { FilterBarGroup } from "../components/FilterBar/FilterBar";
import type { GradeSheetRow } from "../components/GradeSheet/GradeSheet";
import type { TagItem } from "../components/TagList/TagList";

interface LoadedActa {
  offering: IOffering;
  enrollments: IOfferingEnrollment[];
}

interface DraftGrade {
  result: EnrollmentResult | "";
  grade: string;
  firstTerm: string;
  secondTerm: string;
  attendance: string;
  absent: boolean;
}

type ActaStatusFilter = "ALL" | "ACTIVA" | "CERRADA";

function gradeToInput(grade: string | number | null): string {
  return decimalToInput(grade);
}

function attendanceToInput(value: number | null | undefined): string {
  return value === null || value === undefined ? "" : String(value);
}

function buildResultOptions(
  offering: IOffering | undefined,
  config: IInstitutionConfig | undefined,
): SelectOption[] {
  if (!offering) return [];
  if (offering.period.type === "FINAL") {
    return [
      { value: "APROBADA", label: "Aprobada" },
      { value: "DESAPROBADA", label: "Desaprobada" },
      { value: "AUSENTE", label: "Ausente" },
    ];
  }
  const opts: SelectOption[] = [{ value: "REGULARIZADA", label: "Regularizada" }];
  if (config?.allowsPromotion && offering.subject.isPromotable !== false) {
    opts.push({ value: "APROBADA", label: "Promocionada" });
  }
  opts.push(
    { value: "DESAPROBADA", label: "Recursa" },
    { value: "AUSENTE", label: "Ausente" },
  );
  return opts;
}

function suggestFinalResult(
  rawGrade: string,
  config: IInstitutionConfig | undefined,
): EnrollmentResult | null {
  if (!config) return null;
  const parsed = gradeInputToInt(rawGrade);
  if (parsed === null) return null;
  return parsed >= config.passingGrade ? "APROBADA" : "DESAPROBADA";
}

function validateFinalDraft(
  draftResult: EnrollmentResult | "",
  rawGrade: string,
  config: IInstitutionConfig,
): { error: string | null; parsedGrade: number | null } {
  const trimmed = rawGrade.trim();
  let parsedGrade: number | null = null;
  if (trimmed !== "") {
    if (!/^\d+$/.test(trimmed)) {
      return { error: "La nota debe ser un número entero entre 1 y 10.", parsedGrade: null };
    }
    parsedGrade = Number(trimmed);
    if (parsedGrade < 1 || parsedGrade > 10) {
      return { error: "La nota debe estar entre 1 y 10.", parsedGrade: null };
    }
  }

  if (draftResult === "") {
    return { error: "Seleccioná una condición o resultado.", parsedGrade: null };
  }
  if (draftResult === "AUSENTE") {
    return { error: null, parsedGrade: null };
  }

  if (draftResult === "APROBADA") {
    if (parsedGrade === null || parsedGrade < config.passingGrade) {
      return {
        error: `Para aprobar el final la nota debe estar entre ${config.passingGrade} y 10.`,
        parsedGrade: null,
      };
    }
  } else if (draftResult === "DESAPROBADA") {
    if (parsedGrade === null || parsedGrade >= config.passingGrade) {
      return {
        error: `Para desaprobar el final la nota debe estar entre 1 y ${config.passingGrade - 1}.`,
        parsedGrade: null,
      };
    }
  }
  return { error: null, parsedGrade };
}

function buildSubtitle(offering: IOffering): string {
  const parts = [
    PERIOD_TYPE_LABELS[offering.period.type],
    yearLabel(offering.subject.yearLevel),
    formatPeriodTitle(offering.period),
  ];
  if (offering.period.type === "CURSADA") {
    parts.push(offering.subject.isPromotable ? "Promocionable" : "Final obligatorio");
  }
  if (offering.teacher) {
    parts.push(`Docente: ${offering.teacher.lastName}, ${offering.teacher.firstName}`);
  }
  if (offering.examDate) {
    parts.push(`Mesa: ${formatDateTime(offering.examDate)}`);
  }
  return parts.join(" · ");
}

function buildRuleTags(offering: IOffering, config: IInstitutionConfig): TagItem[] {
  const failMax = config.passingGrade - 1;
  const failLabel = failMax <= 1 ? "1 · Desaprobada" : `1–${failMax} · Desaprobada`;

  if (offering.period.type === "FINAL") {
    return [
      { label: failLabel, tone: "danger" },
      { label: `${config.passingGrade}–10 · Aprobada`, tone: "success" },
      { label: "Ausente · Sin nota", tone: "neutral" },
    ];
  }

  const minAttendance = config.minAttendancePercent ?? 80;
  const isPromotable = Boolean(
    offering.subject.isPromotable && config.allowsPromotion && config.promotionGrade !== null,
  );
  const recursaLabel = failMax <= 1 ? "1 · Recursa" : `1–${failMax} · Recursa`;

  if (isPromotable && config.promotionGrade !== null) {
    const regMax = config.promotionGrade - 1;
    const regRange =
      config.passingGrade === regMax
        ? `${config.passingGrade}`
        : `${config.passingGrade}–${regMax}`;
    return [
      { label: "Promocionable", tone: "info" },
      { label: `Asistencia mín. ${minAttendance}%`, tone: "info" },
      { label: recursaLabel, tone: "danger" },
      { label: `${regRange} · Regularizada`, tone: "warning" },
      { label: `${config.promotionGrade}–10 · Promocionada`, tone: "success" },
      { label: "Ausente · Sin nota", tone: "neutral" },
    ];
  }

  return [
    { label: "Final obligatorio", tone: "neutral" },
    { label: `Asistencia mín. ${minAttendance}%`, tone: "info" },
    { label: recursaLabel, tone: "danger" },
    { label: `${config.passingGrade}–10 · Regularizada`, tone: "warning" },
    { label: "Ausente · Sin nota", tone: "neutral" },
  ];
}

function buildRulesBanner(
  offering: IOffering,
  config: IInstitutionConfig,
  canEditGrades: boolean,
  canRectify: boolean,
): string {
  if (!canEditGrades) {
    return "Modo lectura: como Preceptor/a podés consultar el estado del acta e imprimir la planilla, pero no cargar ni cerrar calificaciones.";
  }

  if (offering.period.type === "CURSADA") {
    const minAttendance = config.minAttendancePercent ?? 80;
    const promoText =
      offering.subject.isPromotable && config.allowsPromotion && config.promotionGrade !== null
        ? `Esta materia es promocionable (mín. ${config.promotionGrade} en ambos cuatrimestres y ${minAttendance}% de asistencia).`
        : `Esta materia requiere examen final obligatorio (mín. ${config.passingGrade} en ambos cuatrimestres y ${minAttendance}% de asistencia para regularizar).`;
    const saveText = canRectify
      ? "Podés guardar avances parciales sin cerrar el acta o cerrarla cuando estén completas. Modo Dirección: podés rectificar filas cerradas."
      : "Usá «Guardar parciales» para avanzar sin cerrar, y «Cerrar acta» cuando todos los datos estén completos.";
    return `${promoText} ${saveText}`;
  }

  return canRectify
    ? "Escribí la nota (1–10) y el sistema sugiere automáticamente la condición. Modo Dirección: podés cargar o rectificar notas cerradas."
    : "Escribí la nota (1–10) y el sistema sugiere automáticamente la condición. Al guardar, las actas cerradas solo pueden ser rectificadas por Dirección.";
}

function isSameDraft(a: DraftGrade, b: DraftGrade, isCursada: boolean): boolean {
  if (isCursada) {
    return (
      a.firstTerm === b.firstTerm &&
      a.secondTerm === b.secondTerm &&
      a.attendance === b.attendance &&
      a.absent === b.absent
    );
  }
  return a.result === b.result && a.grade === b.grade;
}

export function useOfferingGrades(offeringId: string) {
  const { user, institution, isSessionLoading } = useAuth();
  const notify = useNotify();
  const confirm = useConfirm();

  const canEditGrades = user?.role !== RoleLevel.PRECEPTOR;
  const canRectify = isAdminRole(user?.role);
  const backPath =
    user?.role === RoleLevel.DOCENTE ? ROUTES.teacher.offerings : ROUTES.director.periods;

  const loader = useCallback(async (): Promise<LoadedActa> => {
    const [offering, enrollments] = await Promise.all([
      offeringsService.getById(offeringId),
      offeringsService.getEnrollments(offeringId),
    ]);
    return { offering, enrollments };
  }, [offeringId]);

  const { data, isLoading, error, reload, setData } = useAsyncData(loader);
  const [drafts, setDrafts] = useState<Record<string, DraftGrade>>({});
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [statusFilter, setStatusFilter] = useState<ActaStatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isPrintOpen, setIsPrintOpen] = useState(false);

  const offering = data?.offering;
  const enrollments = data?.enrollments ?? [];
  const config = institution ?? undefined;
  const periodType = offering?.period.type ?? "FINAL";
  const isCursada = periodType === "CURSADA";

  const modifiedEnrollments = canEditGrades
    ? enrollments.filter((e) => {
        if (e.status === "CERRADA" && !canRectify) return false;
        return e.id in drafts;
      })
    : [];
  const draftableEnrollments = modifiedEnrollments.filter((e) => e.status === "ACTIVA");
  const changedCount = modifiedEnrollments.length;
  const draftableCount = draftableEnrollments.length;

  useUnsavedChangesWarning(changedCount > 0);

  const findSaved = (enrollmentId: string): DraftGrade => {
    const found = enrollments.find((e) => e.id === enrollmentId);
    return {
      result: found?.result ?? "",
      grade: gradeToInput(found?.grade ?? null),
      firstTerm: gradeToInput(found?.firstTermGrade ?? null),
      secondTerm: gradeToInput(found?.secondTermGrade ?? null),
      attendance: attendanceToInput(found?.attendancePercent),
      absent: found?.result === "AUSENTE",
    };
  };

  const clearErrorFor = (enrollmentId: string) => {
    setRowErrors((prev) => {
      if (!(enrollmentId in prev)) return prev;
      const next = { ...prev };
      delete next[enrollmentId];
      return next;
    });
  };

  const updateDraft = (
    enrollmentId: string,
    updater: (current: DraftGrade, saved: DraftGrade) => DraftGrade,
  ) => {
    if (!canEditGrades) return;
    const saved = findSaved(enrollmentId);
    setDrafts((prev) => {
      const current = prev[enrollmentId] ?? saved;
      const updated = updater(current, saved);
      const next = { ...prev };
      if (isSameDraft(updated, saved, isCursada)) {
        delete next[enrollmentId];
      } else {
        next[enrollmentId] = updated;
      }
      return next;
    });
    clearErrorFor(enrollmentId);
  };

  const onResultChange = (enrollmentId: string, nextResult: EnrollmentResult | "") => {
    updateDraft(enrollmentId, (current) => ({
      ...current,
      result: nextResult,
      grade: nextResult === "AUSENTE" || nextResult === "" ? "" : current.grade,
      absent: nextResult === "AUSENTE",
    }));
  };

  const onGradeChange = (enrollmentId: string, nextGrade: string) => {
    const suggested = suggestFinalResult(nextGrade, config);
    updateDraft(enrollmentId, (current, saved) => {
      let nextResult: EnrollmentResult | "";
      if (suggested !== null) {
        nextResult = suggested;
      } else if (nextGrade.trim() === "" && saved.result === "") {
        nextResult = "";
      } else {
        nextResult = current.result === "AUSENTE" ? "" : current.result;
      }
      return {
        ...current,
        result: nextResult,
        grade: nextGrade,
        absent: false,
      };
    });
  };

  const onFirstTermChange = (enrollmentId: string, value: string) => {
    updateDraft(enrollmentId, (current) => ({
      ...current,
      firstTerm: value,
      absent: false,
    }));
  };

  const onSecondTermChange = (enrollmentId: string, value: string) => {
    updateDraft(enrollmentId, (current) => ({
      ...current,
      secondTerm: value,
      absent: false,
    }));
  };

  const onAttendanceChange = (enrollmentId: string, value: string) => {
    updateDraft(enrollmentId, (current) => ({
      ...current,
      attendance: value,
      absent: false,
    }));
  };

  const onMarkAbsent = (enrollmentId: string) => {
    if (isCursada) {
      updateDraft(enrollmentId, (current) => {
        if (current.absent) {
          return { ...current, absent: false };
        }
        return {
          ...current,
          firstTerm: "",
          secondTerm: "",
          attendance: "",
          absent: true,
        };
      });
      return;
    }

    updateDraft(enrollmentId, (current) => {
      if (current.result === "AUSENTE") {
        return { ...current, result: "", grade: "", absent: false };
      }
      return { ...current, result: "AUSENTE", grade: "", absent: true };
    });
  };

  const discard = () => {
    setDrafts({});
    setRowErrors({});
  };

  const submitEntries = async (
    entries: GradeEntryDto[],
    action: GradeSaveAction,
    savedIds: string[],
  ) => {
    const isDraft = action === "SAVE_DRAFT";
    if (isDraft) {
      setIsSavingDraft(true);
    } else {
      setIsSaving(true);
    }
    try {
      const updatedEnrollments = await offeringsService.recordGrades(offeringId, {
        action,
        entries,
      });
      if (data) {
        setData({
          ...data,
          enrollments: updatedEnrollments,
          offering: {
            ...data.offering,
            closedEnrollmentsCount: updatedEnrollments.filter((e) => e.status === "CERRADA")
              .length,
          },
        });
      }
      setDrafts((prev) => {
        if (savedIds.length === Object.keys(prev).length) return {};
        const next = { ...prev };
        for (const id of savedIds) delete next[id];
        return next;
      });
      setRowErrors((prev) => {
        const next = { ...prev };
        for (const id of savedIds) delete next[id];
        return next;
      });
      notify(
        isDraft
          ? `Avances guardados: ${entries.length} ${
              entries.length === 1 ? "alumno actualizado" : "alumnos actualizados"
            } (el acta continúa abierta).`
          : `Acta actualizada: ${entries.length} ${
              entries.length === 1 ? "calificación cerrada" : "calificaciones cerradas"
            }.`,
        "success",
      );
    } catch (err) {
      const perRow = getGradeErrors(err);
      if (Object.keys(perRow).length > 0) setRowErrors(perRow);
      notify(getErrorMessage(err, "No se pudieron guardar las calificaciones."), "error", 6000);
      if (Object.keys(perRow).length === 0) reload();
    } finally {
      if (isDraft) {
        setIsSavingDraft(false);
      } else {
        setIsSaving(false);
      }
    }
  };

  const requestSaveDraft = () => {
    if (!offering || !config || !isCursada || draftableEnrollments.length === 0) return;

    const nextErrors: Record<string, string> = {};
    const entries: GradeEntryDto[] = [];

    for (const enrollment of draftableEnrollments) {
      const saved = findSaved(enrollment.id);
      const draft = drafts[enrollment.id] ?? saved;

      if (draft.absent) {
        entries.push({
          enrollmentId: enrollment.id,
          absent: true,
          firstTermGrade: null,
          secondTermGrade: null,
          attendancePercent: null,
        });
        continue;
      }

      const preview = evaluateCourseworkPreview({
        firstTerm: draft.firstTerm,
        secondTerm: draft.secondTerm,
        attendance: draft.attendance,
        absent: false,
        isPromotable: Boolean(offering.subject.isPromotable),
        config,
      });

      if (preview.error) {
        nextErrors[enrollment.id] = preview.error;
        continue;
      }

      entries.push({
        enrollmentId: enrollment.id,
        firstTermGrade: gradeInputToInt(draft.firstTerm),
        secondTermGrade: gradeInputToInt(draft.secondTerm),
        attendancePercent: attendanceInputToInt(draft.attendance),
        absent: false,
      });
    }

    if (Object.keys(nextErrors).length > 0) {
      setRowErrors(nextErrors);
      notify("Revisá los valores marcados antes de guardar los parciales.", "error");
      return;
    }

    void submitEntries(
      entries,
      "SAVE_DRAFT",
      entries.map((entry) => entry.enrollmentId),
    );
  };

  const requestSave = () => {
    if (!offering || !config || modifiedEnrollments.length === 0) return;

    const nextErrors: Record<string, string> = {};
    const entries: GradeEntryDto[] = [];

    if (isCursada) {
      for (const enrollment of modifiedEnrollments) {
        const saved = findSaved(enrollment.id);
        const draft = drafts[enrollment.id] ?? saved;

        if (draft.absent) {
          entries.push({
            enrollmentId: enrollment.id,
            absent: true,
            firstTermGrade: null,
            secondTermGrade: null,
            attendancePercent: null,
          });
          continue;
        }

        const preview = evaluateCourseworkPreview({
          firstTerm: draft.firstTerm,
          secondTerm: draft.secondTerm,
          attendance: draft.attendance,
          absent: false,
          isPromotable: Boolean(offering.subject.isPromotable),
          config,
        });

        if (preview.error) {
          nextErrors[enrollment.id] = preview.error;
          continue;
        }

        const t1 = gradeInputToInt(draft.firstTerm);
        const t2 = gradeInputToInt(draft.secondTerm);
        const att = attendanceInputToInt(draft.attendance);

        if (t1 === null || t2 === null || att === null) {
          nextErrors[enrollment.id] =
            "Completá 1° cuatrimestre, 2° cuatrimestre y asistencia %, o marcá Ausente.";
          continue;
        }

        entries.push({
          enrollmentId: enrollment.id,
          firstTermGrade: t1,
          secondTermGrade: t2,
          attendancePercent: att,
          absent: false,
        });
      }
    } else {
      for (const enrollment of modifiedEnrollments) {
        const saved = findSaved(enrollment.id);
        const draft = drafts[enrollment.id] ?? saved;
        const check = validateFinalDraft(draft.result, draft.grade, config);
        if (check.error || draft.result === "") {
          nextErrors[enrollment.id] = check.error ?? "Seleccioná un resultado válido.";
        } else {
          entries.push({
            enrollmentId: enrollment.id,
            result: draft.result,
            grade: check.parsedGrade,
          });
        }
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setRowErrors(nextErrors);
      notify(
        isCursada
          ? "Completá las notas y asistencia marcadas (o marcá Ausente) antes de cerrar el acta."
          : "Revisá las calificaciones marcadas antes de guardar.",
        "error",
      );
      return;
    }

    const hasRectification = modifiedEnrollments.some((e) => e.status === "CERRADA");
    const savedIds = entries.map((e) => e.enrollmentId);
    confirm.request({
      title: hasRectification
        ? "Confirmar calificaciones y rectificaciones"
        : isCursada
          ? "Confirmar cierre de acta de cursada"
          : "Confirmar cierre de calificaciones",
      message: hasRectification
        ? `Vas a cerrar/rectificar ${entries.length} ${
            entries.length === 1 ? "calificación" : "calificaciones"
          } (incluyendo rectificaciones sobre filas cerradas). Se actualizará el historial académico correspondiente.`
        : `Vas a cerrar la calificación de ${entries.length} ${
            entries.length === 1 ? "alumno" : "alumnos"
          } y actualizar su historial académico. ${
            canRectify
              ? ""
              : "Una vez cerrada el acta, solo Dirección podrá rectificar estas notas."
          }`,
      confirmLabel: isCursada ? "Cerrar acta" : "Guardar calificaciones",
      onConfirm: () => submitEntries(entries, "CLOSE", savedIds),
    });
  };

  const activeCount = enrollments.filter((e) => e.status === "ACTIVA").length;
  const closedCount = enrollments.filter((e) => e.status === "CERRADA").length;
  const approvedCount = enrollments.filter((e) => e.result === "APROBADA").length;
  const regularizedCount = enrollments.filter((e) => e.result === "REGULARIZADA").length;
  const failedOrAbsentCount = enrollments.filter(
    (e) => e.result === "DESAPROBADA" || e.result === "AUSENTE",
  ).length;

  const summaryItems: ProgressItem[] = isCursada
    ? [
        { label: "Total inscriptos", value: enrollments.length },
        { label: "Pendientes", value: activeCount, status: "ACTIVA" },
        { label: "Promocionadas", value: approvedCount, status: "APROBADA" },
        { label: "Regularizadas", value: regularizedCount, status: "REGULARIZADA" },
        { label: "Recursa / Aus.", value: failedOrAbsentCount, status: "DESAPROBADA" },
      ]
    : [
        { label: "Total inscriptos", value: enrollments.length },
        { label: "Pendientes", value: activeCount, status: "ACTIVA" },
        { label: "Aprobadas", value: approvedCount, status: "APROBADA" },
        { label: "Desaprob. / Aus.", value: failedOrAbsentCount, status: "DESAPROBADA" },
      ];

  const filterGroups: FilterBarGroup[] =
    enrollments.length > 0
      ? [
          {
            id: "acta-status",
            label: "Estado",
            value: statusFilter,
            onChange: (value: string) => setStatusFilter(value as ActaStatusFilter),
            options: [
              { value: "ALL", label: "Todos", count: enrollments.length },
              { value: "ACTIVA", label: "Pendientes", count: activeCount },
              { value: "CERRADA", label: "Cerradas", count: closedCount },
            ],
          },
        ]
      : [];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleEnrollments = enrollments.filter((e) => {
    if (statusFilter !== "ALL" && e.status !== statusFilter) return false;
    if (!normalizedQuery) return true;
    const haystack =
      `${e.student.firstName} ${e.student.lastName} ${e.student.lastName}, ${e.student.firstName} ${e.student.dni}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const rows: GradeSheetRow[] = visibleEnrollments.map((e) => {
    const saved: DraftGrade = {
      result: e.result ?? "",
      grade: gradeToInput(e.grade),
      firstTerm: gradeToInput(e.firstTermGrade),
      secondTerm: gradeToInput(e.secondTermGrade),
      attendance: attendanceToInput(e.attendancePercent),
      absent: e.result === "AUSENTE",
    };
    const isReadOnly = !canEditGrades || (e.status === "CERRADA" && !canRectify);
    const draft = isReadOnly ? undefined : drafts[e.id];
    const current = draft ?? saved;
    const isModified = !isReadOnly && e.id in drafts;

    let liveError: string | undefined;
    let previewAverage: number | null = null;
    let previewResult: EnrollmentResult | null = null;

    if (isCursada && offering && config) {
      const preview = evaluateCourseworkPreview({
        firstTerm: current.firstTerm,
        secondTerm: current.secondTerm,
        attendance: current.attendance,
        absent: current.absent,
        isPromotable: Boolean(offering.subject.isPromotable),
        config,
      });
      previewAverage = preview.average;
      previewResult = preview.result;
      if (isModified && preview.error) {
        liveError = preview.error;
      }
    } else if (!isCursada && isModified && config && (current.result !== "" || current.grade.trim() !== "")) {
      const check = validateFinalDraft(current.result, current.grade, config);
      if (check.error && !(current.result === "" && current.grade.trim() === "")) {
        liveError = check.error;
      }
    }

    return {
      enrollmentId: e.id,
      studentName: `${e.student.lastName}, ${e.student.firstName}`,
      dni: e.student.dni,
      modalityLabel: MODALITY_LABELS[e.modality],
      enrollmentStatus: e.status,
      savedResult: e.result,
      savedGrade: e.grade,
      savedFirstTermGrade: e.firstTermGrade,
      savedSecondTermGrade: e.secondTermGrade,
      savedAttendancePercent: e.attendancePercent,
      draftResult: current.result,
      draftGrade: current.grade,
      draftFirstTermGrade: current.firstTerm,
      draftSecondTermGrade: current.secondTerm,
      draftAttendancePercent: current.attendance,
      draftAbsent: current.absent,
      previewAverage,
      previewResult,
      isReadOnly,
      isModified,
      error: rowErrors[e.id] ?? liveError,
    };
  });

  const breadcrumbs =
    user?.role === RoleLevel.DOCENTE
      ? [
          { label: "Mis materias y mesas", href: ROUTES.teacher.offerings },
          { label: offering?.subject.name ?? "Acta y calificaciones" },
        ]
      : [
          { label: "Inicio", href: ROUTES.director.dashboard },
          { label: "Inscripciones y mesas", href: ROUTES.director.periods },
          { label: offering?.subject.name ?? "Acta y calificaciones" },
        ];

  return {
    breadcrumbs,
    backPath,
    periodType,
    canEditGrades,
    title: offering ? `Acta — ${offering.subject.name}` : "Acta de calificaciones",
    subtitle: offering ? buildSubtitle(offering) : undefined,
    ruleTags: offering && config ? buildRuleTags(offering, config) : [],
    rulesBanner:
      offering && config
        ? buildRulesBanner(offering, config, canEditGrades, canRectify)
        : null,
    hasOffering: Boolean(offering),
    offering,
    persistedEnrollments: enrollments,
    institution: config,
    isPrintOpen,
    openPrint: () => setIsPrintOpen(true),
    closePrint: () => setIsPrintOpen(false),
    summaryItems,
    filterGroups,
    searchQuery,
    setSearchQuery,
    rows,
    resultOptions: buildResultOptions(offering, config),
    hasAnyEnrollments: enrollments.length > 0,
    changedCount,
    draftableCount,
    isLoading: (isLoading && !data) || (isSessionLoading && !config),
    isSaving,
    isSavingDraft,
    error,
    onResultChange,
    onGradeChange,
    onFirstTermChange,
    onSecondTermChange,
    onAttendanceChange,
    onMarkAbsent,
    requestSaveDraft,
    requestSave,
    discard,
    confirmModal: confirm.modalProps,
  };
}
