import type { IOffering } from "../../interfaces/offering.interface";
import type { IOfferingEnrollment } from "../../interfaces/enrollment.interface";
import type { IInstitutionConfig } from "../../interfaces/institution.interface";
import { formatDateTime } from "../../utils/date.utils";
import {
  MODALITY_LABELS,
  formatEnrollmentResultLabel,
  formatGrade,
  formatPeriodTitle,
  yearLabel,
} from "../../utils/labels.utils";
import { PrintDocumentHeader, PrintSignatureBlock } from "./PrintDocumentHeader";
import styles from "./PrintDocument.module.css";

export interface OfferingActaDocumentProps {
  offering: IOffering;
  enrollments: IOfferingEnrollment[];
  institution: IInstitutionConfig | null | undefined;
}

export function OfferingActaDocument({
  offering,
  enrollments,
  institution,
}: OfferingActaDocumentProps) {
  const isFinal = offering.period.type === "FINAL";
  const docTitle = isFinal ? "Acta de Examen Final" : "Planilla de Cursada";

  const careerName = offering.subject.studyPlan?.career.name ?? "—";
  const planCode = offering.subject.studyPlan?.code;
  const teacherName = offering.teacher
    ? `${offering.teacher.lastName}, ${offering.teacher.firstName}`
    : "Sin asignar";

  const total = enrollments.length;
  const closedCount = enrollments.filter((e) => e.status === "CERRADA").length;
  const pendingCount = total - closedCount;
  const approvedCount = enrollments.filter((e) => e.result === "APROBADA").length;
  const regularizedCount = enrollments.filter((e) => e.result === "REGULARIZADA").length;
  const failedCount = enrollments.filter((e) => e.result === "DESAPROBADA").length;
  const absentCount = enrollments.filter((e) => e.result === "AUSENTE").length;

  const actaStateLabel =
    total === 0
      ? "Sin inscriptos"
      : closedCount === 0
        ? "Abierta (en blanco)"
        : closedCount === total
          ? "Cerrada"
          : `Parcial (${closedCount} de ${total} cerradas)`;

  return (
    <div className={styles.document}>
      <PrintDocumentHeader
        institution={institution}
        title={docTitle}
        subtitle={`${offering.subject.name} · ${yearLabel(offering.subject.yearLevel)}`}
      />

      <section className={styles.metaGrid} aria-label="Datos de la oferta">
        <div className={styles.metaItem}>
          <span className={styles.metaLabel}>Carrera</span>
          <span className={styles.metaValue}>
            {planCode ? `${careerName} (Plan ${planCode})` : careerName}
          </span>
        </div>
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
          <span className={styles.metaLabel}>Docente</span>
          <span className={styles.metaValue}>{teacherName}</span>
        </div>
        {isFinal ? (
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Fecha y hora de mesa</span>
            <span className={styles.metaValue}>{formatDateTime(offering.examDate)}</span>
          </div>
        ) : (
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Régimen de aprobación</span>
            <span className={styles.metaValue}>
              {offering.subject.isPromotable ? "Promocionable" : "Final obligatorio"}
            </span>
          </div>
        )}
        <div className={styles.metaItem}>
          <span className={styles.metaLabel}>Estado del acta</span>
          <span className={styles.metaValue}>{actaStateLabel}</span>
        </div>
      </section>

      {enrollments.length === 0 ? (
        <div className={styles.emptyNotice}>
          No se registran alumnos inscriptos en esta oferta.
        </div>
      ) : (
        <table className={styles.table}>
          <thead>
            {isFinal ? (
              <tr>
                <th className={styles.cellCenter}>#</th>
                <th>Apellido y Nombre</th>
                <th className={styles.cellNowrap}>DNI</th>
                <th className={styles.cellCenter}>Modalidad</th>
                <th className={styles.cellCenter}>Nota</th>
                <th>Resultado / Condición</th>
              </tr>
            ) : (
              <tr>
                <th className={styles.cellCenter}>#</th>
                <th>Apellido y Nombre</th>
                <th className={styles.cellNowrap}>DNI</th>
                <th className={styles.cellCenter}>1° Cuat.</th>
                <th className={styles.cellCenter}>2° Cuat.</th>
                <th className={styles.cellCenter}>Asist. %</th>
                <th className={styles.cellCenter}>Promedio</th>
                <th>Condición</th>
              </tr>
            )}
          </thead>
          <tbody>
            {enrollments.map((enrollment, index) => {
              const isGraded = enrollment.status === "CERRADA" && enrollment.result !== null;

              if (!isFinal) {
                const isAbsent = enrollment.result === "AUSENTE";
                const t1Text = isAbsent
                  ? "—"
                  : enrollment.firstTermGrade !== null
                    ? formatGrade(enrollment.firstTermGrade)
                    : "";
                const t2Text = isAbsent
                  ? "—"
                  : enrollment.secondTermGrade !== null
                    ? formatGrade(enrollment.secondTermGrade)
                    : "";
                const attText = isAbsent
                  ? "—"
                  : enrollment.attendancePercent !== null
                    ? `${enrollment.attendancePercent}%`
                    : "";
                const avgText = isAbsent
                  ? "—"
                  : enrollment.grade !== null
                    ? formatGrade(enrollment.grade)
                    : "";
                const conditionText =
                  isGraded && enrollment.result
                    ? formatEnrollmentResultLabel(enrollment.result, "CURSADA")
                    : "";

                return (
                  <tr key={enrollment.id}>
                    <td className={`${styles.cellCenter} ${styles.cellNowrap}`}>{index + 1}</td>
                    <td>
                      {enrollment.student.lastName}, {enrollment.student.firstName}
                    </td>
                    <td className={styles.cellNowrap}>{enrollment.student.dni}</td>
                    <td className={`${styles.cellCenter} ${styles.blankCell}`}>{t1Text}</td>
                    <td className={`${styles.cellCenter} ${styles.blankCell}`}>{t2Text}</td>
                    <td className={`${styles.cellCenter} ${styles.blankCell}`}>{attText}</td>
                    <td className={`${styles.cellCenter} ${styles.blankCell}`}>{avgText}</td>
                    <td className={styles.blankCell}>{conditionText}</td>
                  </tr>
                );
              }

              const gradeText = isGraded
                ? enrollment.result === "AUSENTE"
                  ? "—"
                  : formatGrade(enrollment.grade)
                : "";
              const resultText =
                isGraded && enrollment.result
                  ? formatEnrollmentResultLabel(enrollment.result, "FINAL")
                  : "";

              return (
                <tr key={enrollment.id}>
                  <td className={`${styles.cellCenter} ${styles.cellNowrap}`}>{index + 1}</td>
                  <td>
                    {enrollment.student.lastName}, {enrollment.student.firstName}
                  </td>
                  <td className={styles.cellNowrap}>{enrollment.student.dni}</td>
                  <td className={`${styles.cellCenter} ${styles.cellNowrap}`}>
                    {MODALITY_LABELS[enrollment.modality]}
                  </td>
                  <td className={`${styles.cellCenter} ${styles.blankCell}`}>{gradeText}</td>
                  <td className={styles.blankCell}>{resultText}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <div className={styles.summaryStrip} aria-label="Resumen de resultados">
        <span className={styles.summaryItem}>
          <span className={styles.summaryLabel}>Inscriptos:</span>
          <span className={styles.summaryValue}>{total}</span>
        </span>
        <span className={styles.summaryItem}>
          <span className={styles.summaryLabel}>
            {isFinal ? "Aprobados:" : "Promocionados:"}
          </span>
          <span className={styles.summaryValue}>{approvedCount}</span>
        </span>
        {!isFinal && (
          <span className={styles.summaryItem}>
            <span className={styles.summaryLabel}>Regularizados:</span>
            <span className={styles.summaryValue}>{regularizedCount}</span>
          </span>
        )}
        <span className={styles.summaryItem}>
          <span className={styles.summaryLabel}>{isFinal ? "Desaprobados:" : "Recursa:"}</span>
          <span className={styles.summaryValue}>{failedCount}</span>
        </span>
        <span className={styles.summaryItem}>
          <span className={styles.summaryLabel}>Ausentes:</span>
          <span className={styles.summaryValue}>{absentCount}</span>
        </span>
        {pendingCount > 0 && (
          <span className={styles.summaryItem}>
            <span className={styles.summaryLabel}>Pendientes:</span>
            <span className={styles.summaryValue}>{pendingCount}</span>
          </span>
        )}
      </div>

      <PrintSignatureBlock
        slots={[
          { role: "Firma del Docente", subtitle: teacherName !== "Sin asignar" ? teacherName : "Aclaración" },
          { role: "Firma de Dirección", subtitle: "Sello institucional" },
        ]}
      />
    </div>
  );
}
