import type { IEnrollmentPeriod } from "./enrollment-period.interface";
import type {
  EnrollmentModality,
  IOfferingSubjectStudyPlan,
  IOfferingTeacher,
} from "./offering.interface";

export type EnrollmentStatus = "ACTIVA" | "BAJA" | "CERRADA";
export type EnrollmentResult = "REGULARIZADA" | "APROBADA" | "DESAPROBADA" | "AUSENTE";

/** GET /enrollments/me, POST /enrollments, PATCH /enrollments/:id/drop */
export interface IEnrollment {
  id: string;
  offeringId: string;
  studentId: string;
  modality: EnrollmentModality;
  status: EnrollmentStatus;
  /** Prisma Decimal serialized as string. */
  grade: string | null;
  firstTermGrade: string | null;
  secondTermGrade: string | null;
  attendancePercent: number | null;
  result: EnrollmentResult | null;
  createdAt: string;
  updatedAt: string;
  offering: {
    id: string;
    examDate: string | null;
    maxCapacity: number | null;
    period: IEnrollmentPeriod;
    subject: {
      id: string;
      name: string;
      yearLevel: number;
      isPromotable?: boolean;
      studyPlan?: IOfferingSubjectStudyPlan;
    };
    teacher: IOfferingTeacher | null;
  };
}

/** GET /offerings/:id/enrollments (Directivo / Preceptor / Docente) */
export interface IOfferingEnrollment {
  id: string;
  offeringId: string;
  studentId: string;
  modality: EnrollmentModality;
  status: EnrollmentStatus;
  grade: string | null;
  firstTermGrade: string | null;
  secondTermGrade: string | null;
  attendancePercent: number | null;
  result: EnrollmentResult | null;
  createdAt: string;
  updatedAt: string;
  student: {
    id: string;
    dni: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

/** studentId is never sent: the backend takes it from the JWT. */
export interface CreateEnrollmentDto {
  offeringId: string;
  modality: EnrollmentModality;
}

export type GradeSaveAction = "SAVE_DRAFT" | "CLOSE";

/** PUT /offerings/:id/grades (Directivo / SuperAdmin / Docente) */
export interface GradeEntryDto {
  enrollmentId: string;
  result?: EnrollmentResult;
  grade?: number | null;
  firstTermGrade?: number | null;
  secondTermGrade?: number | null;
  attendancePercent?: number | null;
  absent?: boolean;
}

export interface RecordOfferingGradesDto {
  action?: GradeSaveAction;
  entries: GradeEntryDto[];
}
