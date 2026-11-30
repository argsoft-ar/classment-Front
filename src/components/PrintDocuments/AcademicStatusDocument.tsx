import type { IStudentProgress } from "../../interfaces/academic-record.interface";
import type { IInstitutionConfig } from "../../interfaces/institution.interface";
import { STATUS_LABELS } from "../StatusBadge/status";
import { formatDate } from "../../utils/date.utils";
import { ORIGIN_LABELS, formatGrade, yearLabel } from "../../utils/labels.utils";
import { PrintDocumentHeader, PrintSignatureBlock } from "./PrintDocumentHeader";
import styles from "./PrintDocument.module.css";

export interface AcademicStatusDocumentProps {
  progress: IStudentProgress;
  institution: IInstitutionConfig | null | undefined;
}

export function AcademicStatusDocument({
  progress,
  institution,
}: AcademicStatusDocumentProps) {
  const career = progress.careers[0];
  if (!career) return null;

  const allSubjects = career.years.flatMap((y) => y.subjects);
  const gradedApprovals = allSubjects.filter(
    (s) => s.status === "APROBADA" && s.finalGrade !== null,
  );
  const average =
    gradedApprovals.length > 0
      ? (
          gradedApprovals.reduce((sum, s) => sum + Number(s.finalGrade), 0) /
          gradedApprovals.length
        ).toFixed(2)
      : "—";

  return (
    <div className={styles.document}>
      <PrintDocumentHeader
        institution={institution}
        title="Constancia de Estado Académico"
        subtitle="Analítico provisorio de situación curricular"
      />

      <section className={styles.metaGrid} aria-label="Datos del estudiante y carrera">
        <div className={styles.metaItem}>
          <span className={styles.metaLabel}>Alumno/a</span>
          <span className={styles.metaValue}>
            {progress.student.lastName}, {progress.student.firstName}
          </span>
        </div>
        <div className={styles.metaItem}>
          <span className={styles.metaLabel}>DNI</span>
          <span className={styles.metaValue}>{progress.student.dni}</span>
        </div>
        <div className={styles.metaItem}>
          <span className={styles.metaLabel}>Carrera</span>
          <span className={styles.metaValue}>{career.careerName}</span>
        </div>
        <div className={styles.metaItem}>
          <span className={styles.metaLabel}>Cohorte / Ingreso</span>
          <span className={styles.metaValue}>{career.cohortYear}</span>
        </div>
      </section>

      <div className={styles.summaryStrip} aria-label="Resumen de avance">
        <span className={styles.summaryItem}>
          <span className={styles.summaryLabel}>Total materias:</span>
          <span className={styles.summaryValue}>{career.summary.total}</span>
        </span>
        <span className={styles.summaryItem}>
          <span className={styles.summaryLabel}>Aprobadas:</span>
          <span className={styles.summaryValue}>{career.summary.aprobadas}</span>
        </span>
        <span className={styles.summaryItem}>
          <span className={styles.summaryLabel}>Regularizadas:</span>
          <span className={styles.summaryValue}>{career.summary.regularizadas}</span>
        </span>
        <span className={styles.summaryItem}>
          <span className={styles.summaryLabel}>Cursando:</span>
          <span className={styles.summaryValue}>{career.summary.cursando}</span>
        </span>
        <span className={styles.summaryItem}>
          <span className={styles.summaryLabel}>Pendientes:</span>
          <span className={styles.summaryValue}>{career.summary.pendientes}</span>
        </span>
        <span className={styles.summaryItem}>
          <span className={styles.summaryLabel}>Promedio (aprobadas con nota):</span>
          <span className={styles.summaryValue}>{average}</span>
        </span>
      </div>

      <table className={styles.table}>
        <thead>
          <tr>
            <th>Materia</th>
            <th className={styles.cellNowrap}>Estado</th>
            <th className={styles.cellNowrap}>Origen</th>
            <th className={styles.cellCenter}>Nota</th>
            <th className={styles.cellNowrap}>Fecha</th>
          </tr>
        </thead>
        <tbody>
          {career.years.map((yearGroup) => [
            <tr key={`year-${yearGroup.yearLevel}`} className={styles.yearHeaderRow}>
              <td colSpan={5}>{yearLabel(yearGroup.yearLevel)}</td>
            </tr>,
            ...yearGroup.subjects.map((subject) => (
              <tr key={subject.subjectId}>
                <td>{subject.name}</td>
                <td className={styles.cellNowrap}>{STATUS_LABELS[subject.status]}</td>
                <td className={styles.cellNowrap}>
                  {subject.origin ? ORIGIN_LABELS[subject.origin] : "—"}
                </td>
                <td className={`${styles.cellCenter} ${styles.cellNowrap}`}>
                  {formatGrade(subject.finalGrade)}
                </td>
                <td className={styles.cellNowrap}>
                  {formatDate(subject.approvedAt ?? subject.regularizedAt)}
                </td>
              </tr>
            )),
          ])}
        </tbody>
      </table>

      <PrintSignatureBlock
        slots={[{ role: "Dirección / Secretaría Académica", subtitle: "Firma y sello institucional" }]}
      />

      <p className={styles.footnote}>
        Constancia de carácter informativo y provisorio emitida por Classment. Para validez oficial ante organismos externos debe contar con firma y sello de la autoridad institucional.
      </p>
    </div>
  );
}
