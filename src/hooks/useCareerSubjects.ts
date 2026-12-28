import { useCallback, useMemo, useState } from "react";
import { useAsyncData } from "./useAsyncData";
import { useAuth } from "./useAuth";
import { useModalForm } from "./useModalForm";
import { useNotify } from "./useNotify";
import { useCorrelativesEditor } from "./useCorrelativesEditor";
import { careersService } from "../services/careers.service";
import { subjectsService } from "../services/subjects.service";
import { usersService } from "../services/users.service";
import { yearLabel } from "../utils/labels.utils";
import { hasPermission, RoleLevel } from "../types/rbac.types";
import type { ISubjectSummary } from "../interfaces/subject.interface";
import type { IUserPublic } from "../interfaces/user.interface";
import type { FormField } from "../components/Form/Form";
import type { FormModalProps } from "../components/FormModal/FormModal";
import type { TabItem } from "../components/Tabs/Tabs";

type SubjectFormValues = {
  name: string;
  yearLevel: string;
  isPromotable: string;
  defaultTeacherId: string;
};

const INITIAL_VALUES: SubjectFormValues = {
  name: "",
  yearLevel: "1",
  isPromotable: "false",
  defaultTeacherId: "",
};

function validateSubject(values: SubjectFormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!values.name.trim()) errors.name = "El nombre es requerido";
  if (!values.yearLevel) errors.yearLevel = "Seleccioná el año";
  return errors;
}

export function useCareerSubjects(careerId: string) {
  const { user } = useAuth();
  const canEditSubjects = hasPermission(user?.role, "subjects:write");
  const canEditCorrelatives = hasPermission(user?.role, "correlatives:write");
  const notify = useNotify();

  const loader = useCallback(async () => {
    const [curriculum, teachers] = await Promise.all([
      careersService.getCurriculum(careerId),
      canEditSubjects
        ? usersService.getAll({ role: RoleLevel.DOCENTE }).catch(() => [] as IUserPublic[])
        : Promise.resolve([] as IUserPublic[]),
    ]);
    return { curriculum, teachers };
  }, [careerId, canEditSubjects]);

  const { data, isLoading, error, reload } = useAsyncData(loader);
  const curriculum = data?.curriculum;
  const teachers = useMemo(() => data?.teachers ?? [], [data]);
  const [selectedYear, setSelectedYear] = useState<string>("1");
  const [editingSubject, setEditingSubject] = useState<ISubjectSummary | null>(null);
  const modal = useModalForm<SubjectFormValues>(INITIAL_VALUES, validateSubject);

  const years = useMemo(() => curriculum?.years ?? [], [curriculum]);
  const allSubjects = useMemo(() => years.flatMap((y) => y.subjects), [years]);
  const editor = useCorrelativesEditor(allSubjects, reload);

  const tabs: TabItem[] = years.map((y) => ({
    id: String(y.yearLevel),
    label: yearLabel(y.yearLevel),
    count: y.subjects.length,
  }));
  const activeYear = years.some((y) => String(y.yearLevel) === selectedYear)
    ? selectedYear
    : (tabs[0]?.id ?? "1");
  const activeSubjects = years.find((y) => String(y.yearLevel) === activeYear)?.subjects ?? [];

  const teacherOptions = useMemo(() => {
    const eligible = teachers
      .filter((t) => t.status !== "INACTIVE")
      .map((t) => ({
        value: t.id,
        label:
          t.status === "INVITED"
            ? `${t.lastName}, ${t.firstName} (Sin contraseña)`
            : `${t.lastName}, ${t.firstName}`,
      }));

    if (editingSubject?.defaultTeacherId) {
      const assigned = teachers.find((t) => t.id === editingSubject.defaultTeacherId);
      if (assigned && assigned.status === "INACTIVE") {
        eligible.unshift({
          value: assigned.id,
          label: `${assigned.lastName}, ${assigned.firstName} (Inactivo)`,
        });
      }
    }
    return eligible;
  }, [teachers, editingSubject]);

  const durationYears = curriculum?.career.durationYears ?? 1;
  const subjectFields: FormField[] = [
    { name: "name", label: "Nombre de la materia", type: "text", required: true },
    {
      name: "yearLevel",
      label: "Año de la carrera",
      type: "select",
      required: true,
      options: Array.from({ length: durationYears }, (_, i) => ({
        value: String(i + 1),
        label: yearLabel(i + 1),
      })),
    },
    {
      name: "isPromotable",
      label: "Promocionable (aprueba sin final con 7+ en ambos cuatrimestres)",
      type: "checkbox",
      helperText:
        "Si está desmarcada, la materia requiere examen final obligatorio aunque el alumno alcance la nota de promoción.",
    },
    {
      name: "defaultTeacherId",
      label: "Docente titular por defecto (opcional)",
      type: "select",
      options: teacherOptions,
      helperText:
        "Se asigna automáticamente al abrir nuevos períodos de inscripción para esta carrera.",
    },
  ];

  const openCreate = () => {
    setEditingSubject(null);
    modal.openCreate({ yearLevel: activeYear, isPromotable: "false", defaultTeacherId: "" });
  };

  const openEdit = (subject: ISubjectSummary) => {
    setEditingSubject(subject);
    modal.openEdit(subject.id, {
      name: subject.name,
      yearLevel: String(subject.yearLevel),
      isPromotable: subject.isPromotable ? "true" : "false",
      defaultTeacherId: subject.defaultTeacherId ?? "",
    });
  };

  const formModal: FormModalProps = {
    isOpen: modal.isOpen,
    title: modal.isEditing ? "Editar materia" : "Nueva materia",
    onClose: () => {
      setEditingSubject(null);
      modal.close();
    },
    fields: subjectFields,
    values: modal.values,
    errors: modal.errors,
    onChange: modal.handleChange,
    isLoading: modal.isSubmitting,
    submitLabel: modal.isEditing ? "Guardar cambios" : "Crear materia",
    onSubmit: modal.bindSubmit(async (values, editingId) => {
      const nextTeacherId = values.defaultTeacherId || null;
      const teacherUnchanged = nextTeacherId === (editingSubject?.defaultTeacherId ?? null);
      const assignedTeacher = nextTeacherId
        ? teachers.find((t) => t.id === nextTeacherId)
        : null;

      const dto = {
        name: values.name.trim(),
        yearLevel: Number(values.yearLevel),
        isPromotable: values.isPromotable === "true",
        ...(!(teacherUnchanged && assignedTeacher?.status === "INACTIVE") && {
          defaultTeacherId: nextTeacherId,
        }),
      };
      if (editingId) {
        await subjectsService.update(editingId, dto);
        notify("Materia actualizada", "success");
      } else {
        await subjectsService.create({ careerId, ...dto });
        notify("Materia creada", "success");
      }
      setEditingSubject(null);
      setSelectedYear(values.yearLevel);
      reload();
    }),
  };

  return {
    careerName: curriculum?.career.name ?? "",
    planLabel: curriculum ? `${curriculum.studyPlan.code} · ${durationYears} años` : "",
    canEditSubjects,
    canEditCorrelatives,
    isLoading: isLoading && !curriculum,
    error,
    tabs,
    activeYear,
    setActiveYear: setSelectedYear,
    activeSubjects,
    openCreate,
    openEdit,
    formModal,
    editor,
  };
}
