import type { RoleLevel } from "../types/rbac.types";

export type UserStatus = "INVITED" | "ACTIVE" | "INACTIVE";
export type CreatableRole = Exclude<RoleLevel, "SuperAdmin">;

export interface IUserCareer {
  studyPlanId: string;
  studyPlanCode: string;
  careerId: string;
  careerName: string;
  cohortYear: number;
}

export interface IUserPublic {
  id: string;
  email: string;
  dni: string;
  firstName: string;
  lastName: string;
  role: RoleLevel;
  status: UserStatus;
  careers: IUserCareer[];
  taughtOfferingsCount: number;
  createdAt: string;
}

export interface ChangeOwnPasswordDto {
  currentPassword: string;
  newPassword: string;
}

export interface ChangeOwnPasswordResult {
  token: string;
}

export type StudentImportRowStatus =
  | "VALID"
  | "INVALID"
  | "DUPLICATE_IN_FILE"
  | "DUPLICATE_IN_DB";

export interface StudentImportRowDto {
  rowNumber: number;
  dni: string;
  firstName: string;
  lastName: string;
  email: string;
  cohortYear?: number | null;
}

export interface ImportStudentsDto {
  careerId: string;
  defaultCohortYear: number;
  initialPassword?: string | null;
  dryRun: boolean;
  rows: StudentImportRowDto[];
}

export interface IStudentImportRowResult {
  rowNumber: number;
  dni: string;
  firstName: string;
  lastName: string;
  email: string;
  cohortYear: number;
  status: StudentImportRowStatus;
  errors: string[];
}

export interface IStudentImportSummary {
  total: number;
  valid: number;
  invalid: number;
  duplicateInFile: number;
  duplicateInDb: number;
}

export interface IStudentImportResult {
  dryRun: boolean;
  careerId: string;
  studyPlanCode: string;
  createdCount: number;
  skippedCount: number;
  summary: IStudentImportSummary;
  rows: IStudentImportRowResult[];
}

export interface CreateUserDto {
  email: string;
  dni: string;
  firstName: string;
  lastName: string;
  role: CreatableRole;
  /** Without password the user stays INVITED. */
  password?: string;
  /** Required when role = Alumno. */
  careerId?: string;
  cohortYear?: number;
}

export type UpdateUserDto = Partial<
  Pick<IUserPublic, "email" | "dni" | "firstName" | "lastName" | "status">
> & { password?: string };

export interface UsersQuery {
  role?: RoleLevel;
  status?: UserStatus;
  careerId?: string;
}
