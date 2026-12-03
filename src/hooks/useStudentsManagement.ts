import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAsyncData } from "./useAsyncData";
import { useConfirm } from "./useConfirm";
import { useModalForm } from "./useModalForm";
import { useNotify } from "./useNotify";
import { usePasswordReset } from "./usePasswordReset";
import { usersService } from "../services/users.service";
import { careersService } from "../services/careers.service";
import { ROUTES } from "../config/navigation.config";
import { getErrorMessage } from "../utils/error.utils";
import { RoleLevel } from "../types/rbac.types";
import type { IUserPublic } from "../interfaces/user.interface";
import type { FilterBarGroup } from "../components/FilterBar/FilterBar";
import type { FormField } from "../components/Form/Form";
import type { FormModalProps } from "../components/FormModal/FormModal";
import {
  buildUserStatusFilterGroup,
  filterUsers,
  formatUserFullName,
  validateBaseUser,
  type UserStatusFilter,
} from "../utils/user.utils";

type StudentFormValues = {
  dni: string;
  firstName: string;
  lastName: string;
  email: string;
  careerId: string;
  cohortYear: string;
  password: string;
};

const CURRENT_YEAR = new Date().getFullYear();

const INITIAL_VALUES: StudentFormValues = {
  dni: "",
  firstName: "",
  lastName: "",
  email: "",
  careerId: "",
  cohortYear: String(CURRENT_YEAR),
  password: "",
};

function parseInitialStatus(raw: string | null): UserStatusFilter {
  if (raw === "INVITED" || raw === "ACTIVE" || raw === "INACTIVE") return raw;
  return "ALL";
}

function validateStudent(values: StudentFormValues, isEditing: boolean): Record<string, string> {
  const errors = validateBaseUser(values, isEditing);
  if (!isEditing) {
    if (!values.careerId) errors.careerId = "Seleccioná la carrera";
    const cohort = Number(values.cohortYear);
    if (!Number.isInteger(cohort) || cohort < 1990 || cohort > 2100) {
      errors.cohortYear = "Año de ingreso inválido";
    }
  }
  return errors;
}

async function loadStudentsData() {
  const [students, careers] = await Promise.all([
    usersService.getAll({ role: RoleLevel.ALUMNO }),
    careersService.getAll(),
  ]);
  return { students, careers };
}

export function useStudentsManagement() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const notify = useNotify();
  const confirm = useConfirm();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<UserStatusFilter>(() =>
    parseInitialStatus(searchParams.get("estado")),
  );
  const [careerFilter, setCareerFilter] = useState("ALL");

  const { data, isLoading, error, reload } = useAsyncData(loadStudentsData);
  const [isEditingMode, setIsEditingMode] = useState(false);
  const modal = useModalForm<StudentFormValues>(INITIAL_VALUES, (values) =>
    validateStudent(values, isEditingMode),
  );
  const passwordReset = usePasswordReset(reload);

  const careers = useMemo(() => data?.careers ?? [], [data]);
  const allStudents = useMemo(() => data?.students ?? [], [data]);

  const students = useMemo(
    () =>
      filterUsers(allStudents, {
        query: search,
        status: statusFilter,
        careerId: careerFilter,
      }),
    [allStudents, search, statusFilter, careerFilter],
  );

  const filterGroups = useMemo<FilterBarGroup[]>(() => {
    const groups: FilterBarGroup[] = [
      buildUserStatusFilterGroup(allStudents, statusFilter, setStatusFilter),
    ];
    if (careers.length > 1) {
      groups.push({
        id: "career",
        label: "Carrera",
        value: careerFilter,
        onChange: setCareerFilter,
        options: [
          { value: "ALL", label: "Todas", count: allStudents.length },
          ...careers.map((c) => ({
            value: c.id,
            label: c.name,
            count: allStudents.filter((s) => s.careers.some((sc) => sc.careerId === c.id)).length,
          })),
        ],
      });
    }
    return groups;
  }, [allStudents, careers, statusFilter, careerFilter]);

  const fields: FormField[] = [
    { name: "dni", label: "DNI", type: "text", placeholder: "Solo números", required: true },
    { name: "firstName", label: "Nombre", type: "text", required: true },
    { name: "lastName", label: "Apellido", type: "text", required: true },
    { name: "email", label: "Email", type: "email", required: true },
    ...(!modal.isEditing
      ? [
          {
            name: "careerId",
            label: "Carrera",
            type: "select" as const,
            required: true,
            options: careers.map((c) => ({ value: c.id, label: c.name })),
          },
          {
            name: "cohortYear",
            label: "Año de ingreso",
            type: "number" as const,
            min: 1990,
            max: 2100,
            helperText: "Año en que el alumno ingresó a esta carrera.",
          },
          {
            name: "password",
            label: "Contraseña inicial (opcional)",
            type: "password" as const,
            helperText:
              "Si la dejás vacía, el alumno quedará en estado «Sin contraseña» hasta que le asignes una.",
            autoComplete: "new-password",
          },
        ]
      : []),
  ];

  const openCreate = () => {
    setIsEditingMode(false);
    modal.openCreate(careers.length === 1 ? { careerId: careers[0].id } : {});
  };

  const openEdit = (student: IUserPublic) => {
    setIsEditingMode(true);
    modal.openEdit(student.id, {
      dni: student.dni,
      firstName: student.firstName,
      lastName: student.lastName,
      email: student.email,
      careerId: student.careers[0]?.careerId ?? "",
      cohortYear: String(student.careers[0]?.cohortYear ?? CURRENT_YEAR),
      password: "",
    });
  };

  const toggleStatus = (student: IUserPublic) => {
    const fullName = formatUserFullName(student);
    if (student.status === "ACTIVE") {
      confirm.request({
        title: "Desactivar alumno",
        message: `¿Desactivar la cuenta de ${fullName}? Se cerrarán sus sesiones activas y su historial académico permanecerá resguardado.`,
        confirmLabel: "Desactivar",
        variant: "danger",
        onConfirm: async () => {
          try {
            await usersService.deactivate(student.id);
            notify(`Cuenta de ${fullName} desactivada`, "success");
            reload();
          } catch (err) {
            notify(getErrorMessage(err), "error", 6000);
          }
        },
      });
      return;
    }

    confirm.request({
      title: "Reactivar alumno",
      message: `¿Reactivar la cuenta de ${fullName}? Podrá volver a ingresar con su contraseña vigente.`,
      confirmLabel: "Reactivar",
      variant: "primary",
      onConfirm: async () => {
        try {
          await usersService.update(student.id, { status: "ACTIVE" });
          notify(`Cuenta de ${fullName} reactivada`, "success");
          reload();
        } catch (err) {
          notify(getErrorMessage(err), "error", 6000);
        }
      },
    });
  };

  const formModal: FormModalProps = {
    isOpen: modal.isOpen,
    title: modal.isEditing ? "Editar alumno" : "Nuevo alumno",
    onClose: modal.close,
    fields,
    values: modal.values,
    errors: modal.errors,
    onChange: modal.handleChange,
    isLoading: modal.isSubmitting,
    submitLabel: modal.isEditing ? "Guardar cambios" : "Crear alumno",
    onSubmit: modal.bindSubmit(async (values, editingId) => {
      if (editingId) {
        const updated = await usersService.update(editingId, {
          dni: values.dni.trim(),
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          email: values.email.trim(),
        });
        notify(`Datos de ${formatUserFullName(updated)} actualizados`, "success");
      } else {
        const created = await usersService.create({
          role: RoleLevel.ALUMNO,
          dni: values.dni.trim(),
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          email: values.email.trim(),
          careerId: values.careerId,
          cohortYear: Number(values.cohortYear),
          password: values.password || undefined,
        });
        notify(`Alumno ${formatUserFullName(created)} creado`, "success");
      }
      reload();
    }),
  };

  return {
    students,
    totalCount: allStudents.length,
    isLoading,
    error,
    search,
    setSearch,
    filterGroups,
    openCreate,
    openEdit,
    openPasswordReset: passwordReset.open,
    toggleStatus,
    goToHistory: (student: IUserPublic) => navigate(ROUTES.director.studentHistory(student.id)),
    formModal,
    passwordResetModal: passwordReset.modalProps,
    confirmModal: confirm.modalProps,
  };
}
