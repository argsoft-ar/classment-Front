import type { IEnrollment } from "../../interfaces/enrollment.interface";
import type { IInstitutionConfig } from "../../interfaces/institution.interface";
import type { IUserPublic } from "../../interfaces/user.interface";
import { formatDateTime } from "../../utils/date.utils";
import {
  ENROLLMENT_RESULT_LABELS,
  MODALITY_LABELS,
  PERIOD_TYPE_LABELS,
  formatGrade,
  formatPeriodTitle,
  yearLabel,
} from "../../utils/labels.utils";
import { PrintDocumentHeader } from "./PrintDocumentHeader";
import styles from "./PrintDocument.module.css";

export interface EnrollmentReceiptDocumentProps {
  enrollment: IEnrollment;
  student: IUserPublic | null | undefined;
  institution: IInstitutionConfig | null | undefined;
}

export function EnrollmentReceiptDocument({
  enrollment,
  student,
  institution,
}: EnrollmentReceiptDocumentProps) {
  const { offering } = enrollment;
  const isFinal = offering.period.type === "FINAL";
  const careerName = offering.subject.studyPlan?.career.name ?? student?.careers[0]?.careerName ?? "—";
  const planCode = offering.subject.studyPlan?.code ?? student?.careers[0]?.studyPlanCode;
  const teacherName = offering.teacher
    ? `${offering.teacher.lastName}, ${offering.teacher.firstName}`
    : "A confirmar";

  return (
    <div className={styles.document}>
      <PrintDocumentHeader
        institution={institution}
        title="Comprobante de Inscripción"
        subtitle={`${PERIOD_TYPE_LABELS[offering.period.type]} · ${offering.subject.name}`}
      />

      <div className={styles.receiptBox}>
        <div className={styles.receiptCode}>Código de inscripción: {enrollment.id}</div>

        <section className={styles.metaGrid} aria-label="Datos del alumno">
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Alumno/a</span>
            <span className={styles.metaValue}>
              {student ? `${student.lastName}, ${student.firstName}` : "—"}
            </span>
          </div>
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>DNI</span>
            <span className={styles.metaValue}>{student?.dni ?? "—"}</span>
          </div>
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Email</span>
            <span className={styles.metaValue}>{student?.email ?? "—"}</span>
          </div>
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Carrera</span>
            <span className={styles.metaValue}>
              {planCode ? `${careerName} (Plan ${planCode})` : careerName}
            </span>
          </div>
        </section>

        <section className={styles.metaGrid} aria-label="Detalle de la inscripción">
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Materia</span>
            <span className={styles.metaValue}>
              {offering.subject.name} ({yearLabel(offering.subject.yearLevel)})
            </span>
          </div>
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Período / Turno</span>
            <span className={styles.metaValue}>
              {formatPeriodTitle(offering.period)} · Ciclo {offering.period.academicYear}
            </span>
          </div>
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Tipo y modalidad</span>
            <span className={styles.metaValue}>
              {PERIOD_TYPE_LABELS[offering.period.type]} · {MODALITY_LABELS[enrollment.modality]}
            </span>
          </div>
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Docente</span>
            <span className={styles.metaValue}>{teacherName}</span>
          </div>
          {isFinal && (
            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>Fecha y hora de examen</span>
              <span className={styles.metaValue}>{formatDateTime(offering.examDate)}</span>
            </div>
          )}
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Fecha de registro</span>
            <span className={styles.metaValue}>{formatDateTime(enrollment.createdAt)}</span>
          </div>
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Estado de inscripción</span>
            <span className={styles.metaValue}>
              {enrollment.status === "CERRADA" ? "Cerrada (Evaluada)" : "Activa"}
            </span>
          </div>
          {enrollment.status === "CERRADA" && enrollment.result && (
            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>Resultado y nota</span>
              <span className={styles.metaValue}>
                {ENROLLMENT_RESULT_LABELS[enrollment.result]}
                {enrollment.grade !== null ? ` · Nota ${formatGrade(enrollment.grade)}` : ""}
              </span>
            </div>
          )}
        </section>
      </div>

      <p className={styles.footnote}>
        Este comprobante acredita la inscripción registrada en el sistema de gestión académica Classment. Conservalo como constancia ante el tribunal o la secretaría académica.
      </p>
    </div>
  );
}
