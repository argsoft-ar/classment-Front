import {
  BookMarked,
  BookOpen,
  Building2,
  CalendarRange,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  ReceiptText,
  ShieldCheck,
  UserCheck,
  UserCog,
  Users,
} from "lucide-react";
import { RoleLevel, isValidRole } from "../types/rbac.types";
import type { NavbarItem } from "../interfaces/navigation.interface";

/** Centralized route paths (keep URLs stable while improving UI labels). */
export const ROUTES = {
  login: "/",
  account: "/cuenta",
  director: {
    dashboard: "/director",
    careers: "/director/carreras",
    careerSubjects: (careerId: string) =>
      `/director/carreras/${encodeURIComponent(careerId)}/materias`,
    students: "/director/alumnos",
    studentImport: "/director/alumnos/importar",
    studentHistory: (studentId: string) =>
      `/director/alumnos/${encodeURIComponent(studentId)}/historial`,
    teachers: "/director/docentes",
    preceptors: "/director/preceptores",
    directors: "/director/directivos",
    periods: "/director/periodos",
    offeringGrades: (offeringId: string) =>
      `/director/ofertas/${encodeURIComponent(offeringId)}`,
    institution: "/director/institucion",
  },
  student: {
    progress: "/alumno",
    enrollment: "/alumno/inscripciones",
    myEnrollments: "/alumno/mis-inscripciones",
  },
  teacher: {
    offerings: "/docente",
    offeringGrades: (offeringId: string) =>
      `/docente/ofertas/${encodeURIComponent(offeringId)}`,
  },
} as const;

/** Sidebar entry (alias of the shared NavbarItem contract). */
export type NavItem = NavbarItem;

const DIRECTOR_ITEMS: NavItem[] = [
  {
    label: "Inicio",
    to: ROUTES.director.dashboard,
    icon: LayoutDashboard,
    end: true,
    section: "Gestión académica",
  },
  {
    label: "Carreras",
    to: ROUTES.director.careers,
    icon: BookOpen,
    section: "Gestión académica",
  },
  {
    label: "Inscripciones y mesas",
    to: ROUTES.director.periods,
    icon: CalendarRange,
    section: "Gestión académica",
  },
  {
    label: "Alumnos",
    to: ROUTES.director.students,
    icon: Users,
    section: "Personas",
  },
  {
    label: "Docentes",
    to: ROUTES.director.teachers,
    icon: UserCheck,
    section: "Personas",
  },
  {
    label: "Preceptores",
    to: ROUTES.director.preceptors,
    icon: UserCog,
    section: "Personas",
  },
];

const PRECEPTOR_ITEMS: NavItem[] = [
  {
    label: "Inicio",
    to: ROUTES.director.dashboard,
    icon: LayoutDashboard,
    end: true,
    section: "Gestión académica",
  },
  {
    label: "Carreras",
    to: ROUTES.director.careers,
    icon: BookOpen,
    section: "Gestión académica",
  },
  {
    label: "Inscripciones y mesas",
    to: ROUTES.director.periods,
    icon: CalendarRange,
    section: "Gestión académica",
  },
  {
    label: "Alumnos",
    to: ROUTES.director.students,
    icon: Users,
    section: "Personas",
  },
];

export const NAV_ITEMS: Record<RoleLevel, NavItem[]> = {
  [RoleLevel.SUPER_ADMIN]: [
    ...DIRECTOR_ITEMS,
    {
      label: "Directivos",
      to: ROUTES.director.directors,
      icon: ShieldCheck,
      section: "Administración",
    },
    {
      label: "Institución",
      to: ROUTES.director.institution,
      icon: Building2,
      section: "Administración",
    },
  ],
  [RoleLevel.DIRECTIVO]: DIRECTOR_ITEMS,
  [RoleLevel.PRECEPTOR]: PRECEPTOR_ITEMS,
  [RoleLevel.DOCENTE]: [
    {
      label: "Mis materias y mesas",
      mobileLabel: "Mis materias",
      to: ROUTES.teacher.offerings,
      icon: BookMarked,
      end: true,
    },
  ],
  [RoleLevel.ALUMNO]: [
    { label: "Mi carrera", to: ROUTES.student.progress, icon: GraduationCap, end: true },
    { label: "Anotarme", to: ROUTES.student.enrollment, icon: ClipboardList },
    {
      label: "Mis comprobantes",
      mobileLabel: "Comprobantes",
      to: ROUTES.student.myEnrollments,
      icon: ReceiptText,
    },
  ],
};

const HOME_BY_ROLE: Record<RoleLevel, string> = {
  [RoleLevel.SUPER_ADMIN]: ROUTES.director.dashboard,
  [RoleLevel.DIRECTIVO]: ROUTES.director.dashboard,
  [RoleLevel.PRECEPTOR]: ROUTES.director.dashboard,
  [RoleLevel.DOCENTE]: ROUTES.teacher.offerings,
  [RoleLevel.ALUMNO]: ROUTES.student.progress,
};

/** Landing route after login for a given role (unknown roles go back to login). */
export function getHomePath(role: string | null | undefined): string {
  return isValidRole(role) ? HOME_BY_ROLE[role] : ROUTES.login;
}

export function getNavItems(role: string | null | undefined): NavItem[] {
  return isValidRole(role) ? NAV_ITEMS[role] : [];
}
