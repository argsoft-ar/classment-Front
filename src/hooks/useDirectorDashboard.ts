import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAsyncData } from "./useAsyncData";
import { useAuth } from "./useAuth";
import { careersService } from "../services/careers.service";
import { subjectsService } from "../services/subjects.service";
import { usersService } from "../services/users.service";
import { enrollmentPeriodsService } from "../services/enrollment-periods.service";
import { offeringsService } from "../services/offerings.service";
import { ROUTES } from "../config/navigation.config";
import { RoleLevel } from "../types/rbac.types";
import { formatDate } from "../utils/date.utils";
import { formatPeriodTitle } from "../utils/labels.utils";
import { getDisplayFirstName } from "../utils/user.utils";
import { getPeriodState } from "../utils/period.utils";
import type { AttentionItem } from "../components/DashboardWidgets/DashboardAttentionList";
import type { StepperStep } from "../components/Stepper/Stepper";
import type { IEnrollmentPeriod } from "../interfaces/enrollment-period.interface";

interface DashboardStats {
  careers: number;
  subjects: number;
  students: number;
  activeStudents: number;
  invitedStudents: number;
  teachers: number;
  activeTeachers: number;
  invitedTeachers: number;
  periodsCount: number;
  openPeriods: IEnrollmentPeriod[];
  unassignedOfferingsCount: number;
}

export interface StatCardConfig {
  id: string;
  title: string;
  value: string | number;
  description?: string;
  onClick?: () => void;
}

export interface QuickLinkConfig {
  id: string;
  title: string;
  description: string;
  onClick: () => void;
}

function daysUntil(dateIso: string): string {
  const diffMs = new Date(dateIso).getTime() - Date.now();
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 0) return "Cierra hoy";
  if (days === 1) return "Cierra mañana";
  return `Cierra en ${days} días`;
}

async function loadStats(): Promise<DashboardStats> {
  const [careers, students, teachers, periods, offerings] = await Promise.all([
    careersService.getAll(),
    usersService.getAll({ role: RoleLevel.ALUMNO }),
    usersService.getAll({ role: RoleLevel.DOCENTE }),
    enrollmentPeriodsService.getAll(),
    offeringsService.getAll().catch(() => []),
  ]);
  const subjectLists = await Promise.all(careers.map((c) => subjectsService.getByCareer(c.id)));
  const now = Date.now();
  const openPeriods = periods.filter((p) => getPeriodState(p, now) === "OPEN");

  return {
    careers: careers.length,
    subjects: subjectLists.reduce((total, list) => total + list.length, 0),
    students: students.length,
    activeStudents: students.filter((s) => s.status === "ACTIVE").length,
    invitedStudents: students.filter((s) => s.status === "INVITED").length,
    teachers: teachers.length,
    activeTeachers: teachers.filter((t) => t.status === "ACTIVE").length,
    invitedTeachers: teachers.filter((t) => t.status === "INVITED").length,
    periodsCount: periods.length,
    openPeriods,
    unassignedOfferingsCount: offerings.filter((o) => o.teacherId === null).length,
  };
}

export function useDirectorDashboard() {
  const navigate = useNavigate();
  const { user, profile, institution } = useAuth();
  const { data, isLoading, error } = useAsyncData(loadStats);

  const pending = isLoading && !data ? "…" : "—";
  const firstName = getDisplayFirstName(profile, user?.email);

  const stats: StatCardConfig[] = [
    {
      id: "careers",
      title: "Carreras activas",
      value: data?.careers ?? pending,
      description: data ? `${data.subjects} materias en planes vigentes` : undefined,
      onClick: () => navigate(ROUTES.director.careers),
    },
    {
      id: "students",
      title: "Alumnos",
      value: data?.students ?? pending,
      description: data ? `${data.activeStudents} activos` : undefined,
      onClick: () => navigate(ROUTES.director.students),
    },
    {
      id: "teachers",
      title: "Docentes",
      value: data?.teachers ?? pending,
      description: data ? `${data.activeTeachers} activos` : undefined,
      onClick: () => navigate(ROUTES.director.teachers),
    },
    {
      id: "periods",
      title: "Períodos abiertos",
      value: data?.openPeriods.length ?? pending,
      description:
        data && data.openPeriods.length > 0
          ? data.openPeriods.map((p) => formatPeriodTitle(p)).join(" · ")
          : "Sin ventanas activas hoy",
      onClick: () => navigate(ROUTES.director.periods),
    },
  ];

  const attentionItems = useMemo<AttentionItem[]>(() => {
    if (!data) return [];
    const items: AttentionItem[] = [];

    if (data.invitedStudents > 0) {
      items.push({
        id: "invited-students",
        tone: "warning",
        title: `${data.invitedStudents} ${
          data.invitedStudents === 1 ? "alumno sin contraseña" : "alumnos sin contraseña"
        }`,
        description:
          "Todavía no pueden ingresar al sistema. Podés asignarles una clave desde su legajo.",
        actionLabel: "Ver alumnos",
        onAction: () => navigate(`${ROUTES.director.students}?estado=INVITED`),
      });
    }

    if (data.invitedTeachers > 0) {
      items.push({
        id: "invited-teachers",
        tone: "warning",
        title: `${data.invitedTeachers} ${
          data.invitedTeachers === 1 ? "docente sin contraseña" : "docentes sin contraseña"
        }`,
        description:
          "Creales una clave temporal para que puedan cargar notas de sus actas.",
        actionLabel: "Ver docentes",
        onAction: () => navigate(`${ROUTES.director.teachers}?estado=INVITED`),
      });
    }

    if (data.unassignedOfferingsCount > 0) {
      items.push({
        id: "unassigned-offerings",
        tone: "warning",
        title: `${data.unassignedOfferingsCount} ${
          data.unassignedOfferingsCount === 1
            ? "materia o mesa sin docente"
            : "materias o mesas sin docente"
        }`,
        description:
          "Asigná un profesor titular para que pueda acceder a la planilla de calificaciones.",
        actionLabel: "Asignar docente",
        onAction: () => navigate(`${ROUTES.director.periods}?tab=offerings&sinDocente=1`),
      });
    }

    for (const period of data.openPeriods) {
      items.push({
        id: `open-period-${period.id}`,
        tone: "info",
        title: `Período abierto: ${formatPeriodTitle(period)}`,
        description: `${daysUntil(period.endsAt)} (${formatDate(period.endsAt)}).`,
        actionLabel: "Ver mesas",
        onAction: () => navigate(`${ROUTES.director.periods}?tab=offerings&periodo=${encodeURIComponent(period.id)}`),
      });
    }

    return items;
  }, [data, navigate]);

  const showOnboarding = Boolean(data && (data.careers === 0 || data.students === 0));

  const onboardingSteps = useMemo<StepperStep[]>(() => {
    if (!data) return [];
    const instDone = Boolean(institution?.name && institution?.cue);
    const careersDone = data.careers > 0 && data.subjects > 0;
    const peopleDone = data.students > 0 && data.teachers > 0;
    const periodsDone = data.periodsCount > 0;

    return [
      {
        id: "step-inst",
        title: "Revisá el instituto y las reglas",
        description: "Nombre, CUE, nota mínima de aprobación y promoción.",
        status: instDone ? "done" : "current",
        ...(user?.role === RoleLevel.SUPER_ADMIN && {
          actionLabel: "Configurar",
          onAction: () => navigate(ROUTES.director.institution),
        }),
      },
      {
        id: "step-careers",
        title: "Cargá carreras y materias",
        description: "Definí el plan por año y las correlatividades.",
        status: careersDone ? "done" : instDone ? "current" : "pending",
        actionLabel: "Ir a Carreras",
        onAction: () => navigate(ROUTES.director.careers),
      },
      {
        id: "step-people",
        title: "Sumá docentes y alumnos",
        description: "Podés importarlos masivamente desde una planilla Excel.",
        status: peopleDone ? "done" : careersDone ? "current" : "pending",
        actionLabel: "Importar alumnos",
        onAction: () => navigate(ROUTES.director.studentImport),
      },
      {
        id: "step-periods",
        title: "Abrí inscripciones y mesas",
        description: "Habilitá el período y asigná materias o mesas de examen.",
        status: periodsDone ? "done" : peopleDone ? "current" : "pending",
        actionLabel: "Ir a Inscripciones",
        onAction: () => navigate(ROUTES.director.periods),
      },
    ];
  }, [data, institution?.cue, institution?.name, navigate, user?.role]);

  const taskShortcuts = useMemo<QuickLinkConfig[]>(
    () => [
      {
        id: "new-student",
        title: "Cargar o buscar alumno",
        description: "Alta individual, credenciales e historial académico.",
        onClick: () => navigate(ROUTES.director.students),
      },
      {
        id: "import-excel",
        title: "Importar planilla Excel",
        description: "Subí alumnos masivamente desde un archivo CSV.",
        onClick: () => navigate(ROUTES.director.studentImport),
      },
      {
        id: "open-period",
        title: "Abrir período o mesa",
        description: "Configurá fechas de inscripción, materias y actas.",
        onClick: () => navigate(ROUTES.director.periods),
      },
    ],
    [navigate],
  );

  return {
    title: firstName ? `Hola, ${firstName}` : "Panel de Dirección",
    subtitle: institution?.name ?? "Resumen general del instituto",
    stats,
    attentionItems,
    showOnboarding,
    onboardingSteps,
    taskShortcuts,
    isLoading: isLoading && !data,
    error,
  };
}
