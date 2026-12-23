import type { IUserPublic, UserStatus } from "../interfaces/user.interface";
import type { FilterBarGroup } from "../components/FilterBar/FilterBar";
import { USER_STATUS_LABELS } from "./labels.utils";

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const DNI_PATTERN = /^\d{7,10}$/;

export interface BaseUserFormValues {
  dni: string;
  firstName: string;
  lastName: string;
  email: string;
  password?: string;
}

export function validateBaseUser(
  values: BaseUserFormValues,
  isEditing: boolean,
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!DNI_PATTERN.test(values.dni.trim())) {
    errors.dni = "El DNI debe tener entre 7 y 10 dígitos";
  }
  if (!values.firstName.trim()) errors.firstName = "El nombre es requerido";
  if (!values.lastName.trim()) errors.lastName = "El apellido es requerido";
  if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = "Ingresá un email válido";
  if (!isEditing && values.password && values.password.length < 8) {
    errors.password = "Mínimo 8 caracteres";
  }
  return errors;
}

export function formatUserFullName(user: Pick<IUserPublic, "firstName" | "lastName">): string {
  return `${user.firstName} ${user.lastName}`.trim();
}

export function getUserInitials(
  firstName?: string | null,
  lastName?: string | null,
  fallback?: string | null,
): string {
  const first = firstName?.trim().charAt(0) ?? "";
  const last = lastName?.trim().charAt(0) ?? "";
  if (first || last) return `${first}${last}`.toUpperCase();
  const alt = fallback?.trim().charAt(0) ?? "U";
  return alt.toUpperCase();
}

export function getDisplayFirstName(
  profile?: Pick<IUserPublic, "firstName"> | null,
  fallbackEmail?: string | null,
): string {
  if (profile?.firstName?.trim()) return profile.firstName.trim();
  if (fallbackEmail?.includes("@")) return fallbackEmail.split("@")[0];
  return "";
}

export type UserStatusFilter = "ALL" | UserStatus;

/** Parses `?estado=` query parameters safely into a valid UserStatusFilter. */
export function parseUserStatusFilter(raw: string | null): UserStatusFilter {
  if (raw === "INVITED" || raw === "ACTIVE" || raw === "INACTIVE") return raw;
  return "ALL";
}

export function filterUsers(
  users: IUserPublic[],
  options: { query: string; status: UserStatusFilter; careerId?: string },
): IUserPublic[] {
  const normalizedQuery = options.query.trim().toLowerCase();
  return users.filter((u) => {
    if (options.status !== "ALL" && u.status !== options.status) return false;
    if (
      options.careerId &&
      options.careerId !== "ALL" &&
      !u.careers.some((c) => c.careerId === options.careerId)
    ) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = `${u.firstName} ${u.lastName} ${u.lastName}, ${u.firstName} ${u.dni} ${u.email}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export function buildUserStatusFilterGroup(
  users: IUserPublic[],
  statusFilter: UserStatusFilter,
  onChange: (value: UserStatusFilter) => void,
): FilterBarGroup {
  const statuses: UserStatus[] = ["ACTIVE", "INVITED", "INACTIVE"];
  return {
    id: "status",
    label: "Estado",
    value: statusFilter,
    onChange: (val) => onChange(val as UserStatusFilter),
    options: [
      { value: "ALL", label: "Todos", count: users.length },
      ...statuses.map((st) => ({
        value: st,
        label: USER_STATUS_LABELS[st],
        count: users.filter((u) => u.status === st).length,
      })),
    ],
  };
}
