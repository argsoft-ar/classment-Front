import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAsyncData } from "./useAsyncData";
import { useAuth } from "./useAuth";
import { useConfirm } from "./useConfirm";
import { useModalForm } from "./useModalForm";
import { useNotify } from "./useNotify";
import { usePasswordReset } from "./usePasswordReset";
import { usersService } from "../services/users.service";
import { getErrorMessage } from "../utils/error.utils";
import { RoleLevel } from "../types/rbac.types";
import type { IUserPublic } from "../interfaces/user.interface";
import type { FormField } from "../components/Form/Form";
import type { FormModalProps } from "../components/FormModal/FormModal";
import {
  buildUserStatusFilterGroup,
  filterUsers,
  formatUserFullName,
  validateBaseUser,
  type UserStatusFilter,
} from "../utils/user.utils";

type StaffRole = typeof RoleLevel.DOCENTE | typeof RoleLevel.DIRECTIVO;

type StaffFormValues = {
  dni: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

const INITIAL_VALUES: StaffFormValues = {
  dni: "",
  firstName: "",
  lastName: "",
  email: "",
  password: "",
};

interface UseStaffManagementOptions {
  role: StaffRole;
  singularLabel: string;
}

function parseInitialStatus(raw: string | null): UserStatusFilter {
  if (raw === "INVITED" || raw === "ACTIVE" || raw === "INACTIVE") return raw;
  return "ALL";
}

export function useStaffManagement({ role, singularLabel }: UseStaffManagementOptions) {
  const { user: currentUser } = useAuth();
  const [searchParams] = useSearchParams();
  const notify = useNotify();
  const confirm = useConfirm();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<UserStatusFilter>(() =>
    parseInitialStatus(searchParams.get("estado")),
  );

  const fetcher = useCallback(() => usersService.getAll({ role }), [role]);
  const { data, isLoading, error, reload } = useAsyncData(fetcher);

  const modal = useModalForm<StaffFormValues>(INITIAL_VALUES, (values) =>
    validateBaseUser(values, false),
  );
  const passwordReset = usePasswordReset(reload);

  const allUsers = useMemo(() => data ?? [], [data]);
  const filteredUsers = useMemo(
    () => filterUsers(allUsers, { query: search, status: statusFilter }),
    [allUsers, search, statusFilter],
  );
  const filterGroups = useMemo(
    () => [buildUserStatusFilterGroup(allUsers, statusFilter, setStatusFilter)],
    [allUsers, statusFilter],
  );

  const fields: FormField[] = [
    { name: "dni", label: "DNI", type: "text", placeholder: "Solo números", required: true },
    { name: "firstName", label: "Nombre", type: "text", required: true },
    { name: "lastName", label: "Apellido", type: "text", required: true },
    { name: "email", label: "Email", type: "email", required: true },
    ...(!modal.isEditing
      ? [
          {
            name: "password",
            label: "Contraseña inicial (opcional)",
            type: "password" as const,
            helperText:
              "Si la dejás vacía, la cuenta quedará en estado «Sin contraseña» hasta que le asignes una.",
            autoComplete: "new-password",
          },
        ]
      : []),
  ];

  const openEdit = (target: IUserPublic) =>
    modal.openEdit(target.id, {
      dni: target.dni,
      firstName: target.firstName,
      lastName: target.lastName,
      email: target.email,
      password: "",
    });

  const formModal: FormModalProps = {
    isOpen: modal.isOpen,
    title: modal.isEditing ? `Editar ${singularLabel}` : `Nuevo ${singularLabel}`,
    onClose: modal.close,
    fields,
    values: modal.values,
    errors: modal.errors,
    onChange: modal.handleChange,
    isLoading: modal.isSubmitting,
    submitLabel: modal.isEditing ? "Guardar cambios" : `Crear ${singularLabel}`,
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
          role,
          dni: values.dni.trim(),
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          email: values.email.trim(),
          password: values.password || undefined,
        });
        notify(
          `${singularLabel[0].toUpperCase()}${singularLabel.slice(1)} ${formatUserFullName(created)} creado`,
          "success",
        );
      }
      reload();
    }),
  };

  const toggleStatus = (target: IUserPublic) => {
    const fullName = formatUserFullName(target);
    if (target.status === "ACTIVE") {
      const offeringsNote =
        role === RoleLevel.DOCENTE && target.taughtOfferingsCount > 0
          ? ` Tiene ${target.taughtOfferingsCount} materia(s) o mesa(s) asignada(s); podrás reasignarlas desde Inscripciones y mesas.`
          : "";
      confirm.request({
        title: `Desactivar ${singularLabel}`,
        message: `¿Desactivar la cuenta de ${fullName}? Se cerrarán sus sesiones activas y no podrá ingresar hasta reactivarla.${offeringsNote}`,
        confirmLabel: "Desactivar",
        variant: "danger",
        onConfirm: async () => {
          try {
            await usersService.deactivate(target.id);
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
      title: `Reactivar ${singularLabel}`,
      message: `¿Reactivar la cuenta de ${fullName}? Podrá volver a iniciar sesión con su contraseña vigente.`,
      confirmLabel: "Reactivar",
      variant: "primary",
      onConfirm: async () => {
        try {
          await usersService.update(target.id, { status: "ACTIVE" });
          notify(`Cuenta de ${fullName} reactivada`, "success");
          reload();
        } catch (err) {
          notify(getErrorMessage(err), "error", 6000);
        }
      },
    });
  };

  return {
    users: filteredUsers,
    totalCount: allUsers.length,
    currentUserId: currentUser?.userId ?? null,
    isLoading,
    error,
    search,
    setSearch,
    filterGroups,
    openCreate: () => modal.openCreate(),
    openEdit,
    openPasswordReset: passwordReset.open,
    toggleStatus,
    formModal,
    passwordResetModal: passwordReset.modalProps,
    confirmModal: confirm.modalProps,
  };
}
