import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAsyncData } from "./useAsyncData";
import { useAuth } from "./useAuth";
import { careersService } from "../services/careers.service";
import { subjectsService } from "../services/subjects.service";
import { usersService } from "../services/users.service";
import { enrollmentPeriodsService } from "../services/enrollment-periods.service";
import { ROUTES } from "../config/navigation.config";
import { RoleLevel } from "../types/rbac.types";

interface DashboardStats {
  careers: number;
  subjects: number;
  students: number;
  activeStudents: number;
  teachers: number;
  activeTeachers: number;
  openPeriods: string[];
}

export interface StatCardConfig {
  id: string;
  title: string;
  value: string | number;
  description?: string;
}

export interface QuickLinkConfig {
  id: string;
  title: string;
  description: string;
  onClick: () => void;
}

async function loadStats(): Promise<DashboardStats> {
  const [careers, students, teachers, openPeriods] = await Promise.all([
    careersService.getAll(),
    usersService.getAll({ role: RoleLevel.ALUMNO }),
    usersService.getAll({ role: RoleLevel.DOCENTE }),
    enrollmentPeriodsService.getOpen(),
  ]);
  const subjectLists = await Promise.all(careers.map((c) => subjectsService.getByCareer(c.id)));
  return {
    careers: careers.length,
    subjects: subjectLists.reduce((total, list) => total + list.length, 0),
    students: students.length,
    activeStudents: students.filter((s) => s.status === "ACTIVE").length,
    teachers: teachers.length,
    activeTeachers: teachers.filter((t) => t.status === "ACTIVE").length,
    openPeriods: openPeriods.map((p) => p.name),
  };
}

export function useDirectorDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data, isLoading, error } = useAsyncData(loadStats);

  const pending = isLoading && !data ? "…" : "—";

  const stats: StatCardConfig[] = [
    {
      id: "careers",
      title: "Carreras activas",
      value: data?.careers ?? pending,
      description: data ? `${data.subjects} materias en planes activos` : undefined,
    },
    {
      id: "students",
      title: "Alumnos",
      value: data?.students ?? pending,
      description: data ? `${data.activeStudents} activos` : undefined,
    },
    {
      id: "teachers",
      title: "Docentes",
      value: data?.teachers ?? pending,
      description: data ? `${data.activeTeachers} activos` : undefined,
    },
    {
      id: "periods",
      title: "Períodos abiertos",
      value: data?.openPeriods.length ?? pending,
      description: data?.openPeriods.join(" · ") || undefined,
    },
  ];

  const quickLinks = useMemo<QuickLinkConfig[]>(() => {
    const links: QuickLinkConfig[] = [
      {
        id: "careers",
        title: "Carreras y correlatividades",
        description: "Plan de estudios por año y editor de correlatividades.",
        onClick: () => navigate(ROUTES.director.careers),
      },
      {
        id: "students",
        title: "Alumnos e historial (Día Cero)",
        description: "Legajos, credenciales y carga rápida de materias previas.",
        onClick: () => navigate(ROUTES.director.students),
      },
      {
        id: "teachers",
        title: "Cuerpo docente",
        description: "Alta, edición, claves y estado de los profesores.",
        onClick: () => navigate(ROUTES.director.teachers),
      },
      {
        id: "periods",
        title: "Períodos y ofertas",
        description: "Inscripciones a cursadas, mesas, asignación docente y actas.",
        onClick: () => navigate(ROUTES.director.periods),
      },
    ];
    if (user?.role === RoleLevel.SUPER_ADMIN) {
      links.push(
        {
          id: "directors",
          title: "Equipo directivo",
          description: "Cuentas de dirección y secretaría académica.",
          onClick: () => navigate(ROUTES.director.directors),
        },
        {
          id: "institution",
          title: "Configuración institucional",
          description: "Datos del instituto y reglas de aprobación.",
          onClick: () => navigate(ROUTES.director.institution),
        },
      );
    }
    return links;
  }, [navigate, user?.role]);

  return { stats, quickLinks, error, greeting: user?.email ?? "" };
}
