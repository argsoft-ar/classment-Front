import { useCallback, useMemo, useState } from "react";
import { useAsyncData } from "./useAsyncData";
import { useModalForm } from "./useModalForm";
import { useNotify } from "./useNotify";
import { useUnsavedChangesWarning } from "./useUnsavedChangesWarning";
import type { ConfirmRequest } from "./useConfirm";
import { offeringsService } from "../services/offerings.service";
import { careersService } from "../services/careers.service";
import { subjectsService } from "../services/subjects.service";
import { usersService } from "../services/users.service";
import { getErrorMessage } from "../utils/error.utils";
import { fromDateTimeLocal, toDateTimeLocal } from "../utils/date.utils";
import { formatPeriodTitle, yearLabel } from "../utils/labels.utils";
import { RoleLevel } from "../types/rbac.types";
import type { IEnrollmentPeriod } from "../interfaces/enrollment-period.interface";
import type { IOffering, UpdateOfferingDto } from "../interfaces/offering.interface";
import type { FilterBarGroup } from "../components/FilterBar/FilterBar";
import type { FormField } from "../components/Form/Form";
import type { FormModalProps } from "../components/FormModal/FormModal";
import type { SelectOption } from "../components/Select/Select";

type OfferingFormValues = {
  periodId: string;
  careerId: string;
  subjectId: string;
  teacherId: string;
  examDate: string;
  maxCapacity: string;
  keepAdding: string;
};

const INITIAL_VALUES: OfferingFormValues = {
  periodId: "",
  careerId: "",
  subjectId: "",
  teacherId: "",
  examDate: "",
  maxCapacity: "",
  keepAdding: "false",
};

const ALL_PERIODS = "";

type TeacherFilter = "ALL" | "UNASSIGNED";

function validateOffering(values: OfferingFormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!values.periodId) errors.periodId = "Seleccioná el período";
  if (!values.careerId) errors.careerId = "Seleccioná la carrera";
  if (!values.subjectId) errors.subjectId = "Seleccioná la materia";
  if (values.maxCapacity) {
    const cap = Number(values.maxCapacity);
    if (!Number.isInteger(cap) || cap < 1) errors.maxCapacity = "Cupo inválido";
  }
  return errors;
}

async function loadOfferingsData() {
  const [offerings, careers, teachers] = await Promise.all([
    offeringsService.getAll(),
    careersService.getAll(),
    usersService.getAll({ role: RoleLevel.DOCENTE }),
  ]);
  const subjectLists = await Promise.all(careers.map((c) => subjectsService.getByCareer(c.id)));
  const subjectsByCareer: Record<string, SelectOption[]> = {};
  careers.forEach((career, i) => {
    subjectsByCareer[career.id] = subjectLists[i].map((s) => ({
      value: s.id,
      label: `${s.name} (${yearLabel(s.yearLevel)})`,
    }));
  });
  return { offerings, careers, teachers, subjectsByCareer };
}

export const periodOptionLabel = (p: IEnrollmentPeriod) => formatPeriodTitle(p);

export interface UseOfferingsOptions {
  initialPeriodFilter?: string;
  initialUnassignedOnly?: boolean;
}

export function useOfferingsManagement(
  periods: IEnrollmentPeriod[],
  onPeriodsChanged: () => void,
  requestConfirm: (req: ConfirmRequest) => void,
  options: UseOfferingsOptions = {},
) {
  const notify = useNotify();
  const { data, isLoading, error, reload } = useAsyncData(loadOfferingsData);
  const [periodFilter, setPeriodFilter] = useState<string>(
    options.initialPeriodFilter ?? ALL_PERIODS,
  );
  const [careerFilter, setCareerFilter] = useState<string>("ALL");
  const [yearFilter, setYearFilter] = useState<string>("ALL");
  const [teacherFilter, setTeacherFilter] = useState<TeacherFilter>(
    options.initialUnassignedOnly ? "UNASSIGNED" : "ALL",
  );
  const [draftExamDates, setDraftExamDates] = useState<Record<string, string>>({});
  const [isSavingDates, setIsSavingDates] = useState(false);
  const [editingOffering, setEditingOffering] = useState<IOffering | null>(null);
  const modal = useModalForm<OfferingFormValues>(INITIAL_VALUES, validateOffering);

  const dirtyDateCount = Object.keys(draftExamDates).length;
  useUnsavedChangesWarning(dirtyDateCount > 0);

  const careers = useMemo(() => data?.careers ?? [], [data]);
  const teachers = useMemo(() => data?.teachers ?? [], [data]);

  const getCareerForOffering = useCallback(
    (offering: IOffering): { id: string; name: string } | null => {
      if (offering.subject.studyPlan?.career) {
        return offering.subject.studyPlan.career;
      }
      const found = careers.find((c) =>
        c.studyPlans.some((sp) => sp.id === offering.subject.studyPlanId),
      );
      return found ? { id: found.id, name: found.name } : null;
    },
    [careers],
  );
  const selectedPeriod = periods.find((p) => p.id === modal.values.periodId);
  const isFinalPeriod = selectedPeriod?.type === "FINAL";

  const periodOptions: SelectOption[] = periods.map((p) => ({
    value: p.id,
    label: periodOptionLabel(p),
  }));

  const teacherOptions = useMemo<SelectOption[]>(() => {
    const eligible = teachers
      .filter((t) => t.status !== "INACTIVE")
      .map((t) => ({
        value: t.id,
        label:
          t.status === "INVITED"
            ? `${t.lastName}, ${t.firstName} (Sin contraseña)`
            : `${t.lastName}, ${t.firstName}`,
      }));

    if (editingOffering?.teacherId) {
      const assigned = teachers.find((t) => t.id === editingOffering.teacherId);
      if (assigned && assigned.status === "INACTIVE") {
        eligible.unshift({
          value: assigned.id,
          label: `${assigned.lastName}, ${assigned.firstName} (Inactivo)`,
        });
      }
    }
    return eligible;
  }, [teachers, editingOffering]);

  const fields: FormField[] = [
    {
      name: "periodId",
      label: "Período",
      type: "select",
      required: true,
      disabled: modal.isEditing,
      options: periodOptions,
    },
    {
      name: "careerId",
      label: "Carrera",
      type: "select",
      required: true,
      disabled: modal.isEditing,
      options: careers.map((c) => ({ value: c.id, label: c.name })),
    },
    {
      name: "subjectId",
      label: "Materia",
      type: "select",
      required: true,
      disabled: modal.isEditing || !modal.values.careerId,
      options: data?.subjectsByCareer[modal.values.careerId] ?? [],
    },
    {
      name: "teacherId",
      label: "Docente a cargo (opcional)",
      type: "select",
      options: teacherOptions,
      helperText: "Podés asignarlo ahora o dejarlo pendiente para asignarlo después.",
    },
    ...(isFinalPeriod
      ? [{ name: "examDate", label: "Fecha y hora del examen", type: "datetime-local" as const }]
      : []),
    { name: "maxCapacity", label: "Cupo máximo (opcional)", type: "number", min: 1 },
    ...(!modal.isEditing
      ? [
          {
            name: "keepAdding",
            label: "Seguir agregando otra materia al guardar",
            type: "checkbox" as const,
            helperText:
              "Mantiene elegidos este período y esta carrera para cargar varias materias o mesas seguidas.",
          },
        ]
      : []),
  ];

  const onChange = (name: string, value: string) => {
    modal.handleChange(name, value);
    if (name === "careerId") modal.handleChange("subjectId", "");
  };

  const openCreate = () => {
    setEditingOffering(null);
    modal.openCreate({
      periodId: periodFilter,
      careerId: careers.length === 1 ? careers[0].id : "",
      keepAdding: "false",
    });
  };

  const openEdit = (offering: IOffering) => {
    const career = careers.find((c) =>
      c.studyPlans.some((sp) => sp.id === offering.subject.studyPlanId),
    );
    setEditingOffering(offering);
    modal.openEdit(offering.id, {
      periodId: offering.periodId,
      careerId: career?.id ?? "",
      subjectId: offering.subjectId,
      teacherId: offering.teacherId ?? "",
      examDate: toDateTimeLocal(offering.examDate),
      maxCapacity: offering.maxCapacity !== null ? String(offering.maxCapacity) : "",
      keepAdding: "false",
    });
  };

  const shouldKeepOpen = !modal.isEditing && modal.values.keepAdding === "true";

  const formModal: FormModalProps = {
    isOpen: modal.isOpen,
    title: modal.isEditing ? "Editar materia / mesa" : "Agregar materia / mesa",
    onClose: () => {
      setEditingOffering(null);
      modal.close();
    },
    fields,
    values: modal.values,
    errors: modal.errors,
    onChange,
    isLoading: modal.isSubmitting,
    submitLabel: modal.isEditing ? "Guardar cambios" : "Guardar materia / mesa",
    onSubmit: modal.bindSubmit(async (values, editingId) => {
      if (editingId) {
        const nextTeacherId = values.teacherId || null;
        const teacherUnchanged = nextTeacherId === (editingOffering?.teacherId ?? null);
        const assignedTeacher = nextTeacherId
          ? teachers.find((t) => t.id === nextTeacherId)
          : null;

        const dto: UpdateOfferingDto = {
          maxCapacity: values.maxCapacity ? Number(values.maxCapacity) : null,
          ...(isFinalPeriod && { examDate: fromDateTimeLocal(values.examDate) }),
          ...(!(teacherUnchanged && assignedTeacher?.status === "INACTIVE") && {
            teacherId: nextTeacherId,
          }),
        };

        await offeringsService.update(editingId, dto);
        notify("Materia / mesa actualizada", "success");
        setEditingOffering(null);
      } else {
        await offeringsService.create({
          periodId: values.periodId,
          subjectId: values.subjectId,
          teacherId: values.teacherId || null,
          examDate: isFinalPeriod ? fromDateTimeLocal(values.examDate) : null,
          maxCapacity: values.maxCapacity ? Number(values.maxCapacity) : null,
        });
        notify("Materia / mesa agregada al período", "success");
        if (values.keepAdding === "true") {
          modal.reset({
            ...INITIAL_VALUES,
            periodId: values.periodId,
            careerId: values.careerId,
            keepAdding: "true",
          });
        }
        setEditingOffering(null);
      }
      reload();
      onPeriodsChanged();
    }, shouldKeepOpen),
  };

  const remove = (offering: IOffering) =>
    requestConfirm({
      title: "Eliminar materia / mesa",
      message: `¿Eliminar ${offering.subject.name} del período ${offering.period.name}?`,
      confirmLabel: "Eliminar",
      variant: "danger",
      onConfirm: async () => {
        try {
          await offeringsService.delete(offering.id);
          notify("Materia / mesa eliminada", "success");
          reload();
          onPeriodsChanged();
        } catch (err) {
          notify(getErrorMessage(err), "error", 6000);
        }
      },
    });

  const byPeriod = (data?.offerings ?? []).filter(
    (o) => periodFilter === ALL_PERIODS || o.periodId === periodFilter,
  );
  const byCareer = byPeriod.filter((o) => {
    if (careerFilter === "ALL") return true;
    return getCareerForOffering(o)?.id === careerFilter;
  });
  const unassignedCount = byCareer.filter((o) => o.teacherId === null).length;
  const years = [...new Set(byCareer.map((o) => o.subject.yearLevel))].sort((a, b) => a - b);

  const filterGroups: FilterBarGroup[] = [
    ...(careers.length > 1 && byPeriod.length > 0
      ? [
          {
            id: "career",
            label: "Carrera",
            value: careerFilter,
            onChange: (value: string) => {
              setCareerFilter(value);
              setYearFilter("ALL");
            },
            options: [
              { value: "ALL", label: "Todas", count: byPeriod.length },
              ...careers.map((c) => ({
                value: c.id,
                label: c.name,
                count: byPeriod.filter((o) => getCareerForOffering(o)?.id === c.id).length,
              })),
            ],
          },
        ]
      : []),
    ...(years.length > 1
      ? [
          {
            id: "year",
            label: "Año",
            value: yearFilter,
            onChange: setYearFilter,
            options: [
              { value: "ALL", label: "Todos", count: byCareer.length },
              ...years.map((y) => ({
                value: String(y),
                label: yearLabel(y),
                count: byCareer.filter((o) => o.subject.yearLevel === y).length,
              })),
            ],
          },
        ]
      : []),
    ...(byCareer.length > 0
      ? [
          {
            id: "teacher-assigned",
            label: "Docente",
            value: teacherFilter,
            onChange: (value: string) =>
              setTeacherFilter(value === "UNASSIGNED" ? "UNASSIGNED" : "ALL"),
            options: [
              { value: "ALL", label: "Todas", count: byCareer.length },
              { value: "UNASSIGNED", label: "Sin docente", count: unassignedCount },
            ],
          },
        ]
      : []),
  ];

  const offerings = byCareer
    .filter((o) => {
      const matchesYear = yearFilter === "ALL" || String(o.subject.yearLevel) === yearFilter;
      const matchesTeacher = teacherFilter === "ALL" || o.teacherId === null;
      return matchesYear && matchesTeacher;
    })
    .sort((a, b) => {
      const careerA = getCareerForOffering(a)?.name ?? "";
      const careerB = getCareerForOffering(b)?.name ?? "";
      const careerCmp = careerA.localeCompare(careerB, "es");
      if (careerCmp !== 0) return careerCmp;
      const yearCmp = a.subject.yearLevel - b.subject.yearLevel;
      if (yearCmp !== 0) return yearCmp;
      return a.subject.name.localeCompare(b.subject.name, "es");
    });

  const handlePeriodFilterChange = (value: string) => {
    setPeriodFilter(value);
    setYearFilter("ALL");
  };

  const getDraftExamDate = (offering: IOffering): string =>
    offering.id in draftExamDates
      ? draftExamDates[offering.id]
      : toDateTimeLocal(offering.examDate);

  const isDateDirty = (offeringId: string): boolean => offeringId in draftExamDates;

  const onExamDateChange = (offering: IOffering, value: string) => {
    const saved = toDateTimeLocal(offering.examDate);
    setDraftExamDates((prev) => {
      const next = { ...prev };
      if (value === saved) {
        delete next[offering.id];
      } else {
        next[offering.id] = value;
      }
      return next;
    });
  };

  const discardExamDates = () => setDraftExamDates({});

  const saveExamDates = async () => {
    const entries = Object.entries(draftExamDates);
    if (entries.length === 0) return;
    setIsSavingDates(true);
    try {
      await offeringsService.batchUpdate({
        items: entries.map(([id, value]) => ({
          id,
          examDate: value ? fromDateTimeLocal(value) : null,
        })),
      });
      setDraftExamDates({});
      notify(
        `Se guardaron ${entries.length} ${
          entries.length === 1 ? "fecha de examen" : "fechas de examen"
        }`,
        "success",
      );
      reload();
      onPeriodsChanged();
    } catch (err) {
      notify(getErrorMessage(err, "No se pudieron guardar las fechas."), "error", 6000);
    } finally {
      setIsSavingDates(false);
    }
  };

  const selectedFilterPeriod = periods.find((p) => p.id === periodFilter) ?? null;

  return {
    offerings,
    isLoading,
    error,
    reload,
    yearFilterGroups: filterGroups,
    selectedFilterPeriod,
    filter: {
      name: "periodFilter",
      label: "Período",
      value: periodFilter,
      options: periodOptions,
      placeholder: "Todos los períodos",
      onChange: handlePeriodFilterChange,
    },
    setPeriodFilter: handlePeriodFilterChange,
    dirtyDateCount,
    isSavingDates,
    getDraftExamDate,
    isDateDirty,
    onExamDateChange,
    saveExamDates,
    discardExamDates,
    openCreate,
    openEdit,
    remove,
    formModal,
  };
}
