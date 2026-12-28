import { Select, type SelectOption } from "../Select/Select";
import { StatusBadge } from "../StatusBadge/StatusBadge";
import { EmptyState } from "../EmptyState/EmptyState";
import { formatEnrollmentResultLabel, formatGrade } from "../../utils/labels.utils";
import type { PeriodType } from "../../interfaces/enrollment-period.interface";
import type { EnrollmentResult, EnrollmentStatus } from "../../interfaces/enrollment.interface";
import styles from "./GradeSheet.module.css";

export interface GradeSheetRow {
  enrollmentId: string;
  studentName: string;
  dni: string;
  modalityLabel: string;
  enrollmentStatus: EnrollmentStatus;
  savedResult: EnrollmentResult | null;
  savedGrade: string | null;
  savedFirstTermGrade: string | null;
  savedSecondTermGrade: string | null;
  savedAttendancePercent: number | null;
  draftResult: EnrollmentResult | "";
  draftGrade: string;
  draftFirstTermGrade: string;
  draftSecondTermGrade: string;
  draftAttendancePercent: string;
  draftAbsent: boolean;
  previewAverage: number | null;
  previewResult: EnrollmentResult | null;
  isReadOnly: boolean;
  isModified: boolean;
  error?: string;
}

export interface GradeSheetProps {
  periodType: PeriodType;
  canEditGrades?: boolean;
  rows: GradeSheetRow[];
  resultOptions: SelectOption[];
  gradePlaceholder?: string;
  onResultChange: (enrollmentId: string, result: EnrollmentResult | "") => void;
  onGradeChange: (enrollmentId: string, grade: string) => void;
  onFirstTermChange: (enrollmentId: string, value: string) => void;
  onSecondTermChange: (enrollmentId: string, value: string) => void;
  onAttendanceChange: (enrollmentId: string, value: string) => void;
  onMarkAbsent: (enrollmentId: string) => void;
  disabled?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

const VALID_RESULTS: EnrollmentResult[] = [
  "REGULARIZADA",
  "APROBADA",
  "DESAPROBADA",
  "AUSENTE",
];

function parseResult(value: string): EnrollmentResult | "" {
  return VALID_RESULTS.find((r) => r === value) ?? "";
}

function formatAttendance(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return `${value}%`;
}

export function GradeSheet({
  periodType,
  canEditGrades = true,
  rows,
  resultOptions,
  gradePlaceholder = "1–10",
  onResultChange,
  onGradeChange,
  onFirstTermChange,
  onSecondTermChange,
  onAttendanceChange,
  onMarkAbsent,
  disabled = false,
  emptyTitle = "Sin alumnos para mostrar",
  emptyDescription = "Todavía no hay inscripciones activas ni cerradas para esta vista.",
}: GradeSheetProps) {
  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  const isCursada = periodType === "CURSADA";

  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <caption className={styles.caption}>Planilla de calificaciones y cierre de acta</caption>
        <thead className={styles.thead}>
          {isCursada ? (
            <tr>
              <th className={styles.th} scope="col">Alumno</th>
              <th className={`${styles.th} ${styles.thCenter}`} scope="col">1° Cuat.</th>
              <th className={`${styles.th} ${styles.thCenter}`} scope="col">2° Cuat.</th>
              <th className={`${styles.th} ${styles.thCenter}`} scope="col">Asist. %</th>
              <th className={`${styles.th} ${styles.thCenter}`} scope="col">Promedio</th>
              <th className={styles.th} scope="col">Condición</th>
              <th className={styles.th} scope="col">Estado</th>
            </tr>
          ) : (
            <tr>
              <th className={styles.th} scope="col">Alumno</th>
              <th className={styles.th} scope="col">Modalidad</th>
              <th className={`${styles.th} ${styles.thCenter}`} scope="col">Nota (1–10)</th>
              <th className={styles.th} scope="col">Condición / Resultado</th>
              <th className={styles.th} scope="col">Estado</th>
            </tr>
          )}
        </thead>
        <tbody className={styles.tbody}>
          {rows.map((row) => {
            const isClosed = row.enrollmentStatus === "CERRADA";
            const readOnly = row.isReadOnly || !canEditGrades;
            const isAbsent = isCursada ? row.draftAbsent : row.draftResult === "AUSENTE";

            const rowClasses = [
              styles.row,
              isClosed && !row.isModified ? styles.rowClosed : "",
              row.isModified ? styles.rowModified : "",
              row.error ? styles.rowInvalid : "",
            ]
              .filter(Boolean)
              .join(" ");

            if (isCursada) {
              const displayedResult = readOnly ? row.savedResult : row.previewResult;
              const displayedAverage = readOnly
                ? row.savedResult === "AUSENTE"
                  ? null
                  : (row.savedGrade ?? row.previewAverage)
                : row.previewAverage;

              return (
                <tr key={row.enrollmentId} className={rowClasses}>
                  <td className={styles.cell} data-label="Alumno">
                    <div className={styles.studentBlock}>
                      <span className={styles.studentName}>{row.studentName}</span>
                      <span className={styles.studentMeta}>DNI {row.dni}</span>
                      {row.isModified && (
                        <span className={styles.modifiedTag}>Modificado · sin guardar</span>
                      )}
                      {row.error && !readOnly && (
                        <span className={styles.rowErrorText}>{row.error}</span>
                      )}
                    </div>
                  </td>

                  <td className={`${styles.cell} ${styles.gradeCell}`} data-label="1° Cuat.">
                    {readOnly ? (
                      <span className={styles.readOnlyGrade}>
                        {formatGrade(row.savedFirstTermGrade)}
                      </span>
                    ) : (
                      <input
                        type="number"
                        min={1}
                        max={10}
                        step={1}
                        inputMode="numeric"
                        aria-label={`Nota 1° cuatrimestre de ${row.studentName}`}
                        placeholder={isAbsent ? "Aus." : "1–10"}
                        value={isAbsent ? "" : row.draftFirstTermGrade}
                        disabled={disabled || isAbsent}
                        onChange={(e) => onFirstTermChange(row.enrollmentId, e.target.value)}
                        className={[
                          styles.compactInput,
                          row.error ? styles.gradeInputError : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      />
                    )}
                  </td>

                  <td className={`${styles.cell} ${styles.gradeCell}`} data-label="2° Cuat.">
                    {readOnly ? (
                      <span className={styles.readOnlyGrade}>
                        {formatGrade(row.savedSecondTermGrade)}
                      </span>
                    ) : (
                      <input
                        type="number"
                        min={1}
                        max={10}
                        step={1}
                        inputMode="numeric"
                        aria-label={`Nota 2° cuatrimestre de ${row.studentName}`}
                        placeholder={isAbsent ? "Aus." : "1–10"}
                        value={isAbsent ? "" : row.draftSecondTermGrade}
                        disabled={disabled || isAbsent}
                        onChange={(e) => onSecondTermChange(row.enrollmentId, e.target.value)}
                        className={[
                          styles.compactInput,
                          row.error ? styles.gradeInputError : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      />
                    )}
                  </td>

                  <td className={`${styles.cell} ${styles.gradeCell}`} data-label="Asist. %">
                    {readOnly ? (
                      <span className={styles.readOnlyGrade}>
                        {formatAttendance(row.savedAttendancePercent)}
                      </span>
                    ) : (
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={1}
                        inputMode="numeric"
                        aria-label={`Porcentaje de asistencia de ${row.studentName}`}
                        placeholder={isAbsent ? "Aus." : "0–100"}
                        value={isAbsent ? "" : row.draftAttendancePercent}
                        disabled={disabled || isAbsent}
                        onChange={(e) => onAttendanceChange(row.enrollmentId, e.target.value)}
                        className={[
                          styles.compactInput,
                          row.error ? styles.gradeInputError : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      />
                    )}
                  </td>

                  <td className={`${styles.cell} ${styles.gradeCell}`} data-label="Promedio">
                    <span className={styles.averageValue}>
                      {formatGrade(displayedAverage)}
                    </span>
                  </td>

                  <td className={styles.cell} data-label="Condición">
                    <div className={styles.cursadaConditionCell}>
                      {displayedResult ? (
                        <StatusBadge
                          status={displayedResult}
                          label={formatEnrollmentResultLabel(displayedResult, "CURSADA")}
                          size="sm"
                        />
                      ) : (
                        <span className={styles.pendingLabel}>
                          {isClosed ? "—" : "Pendiente"}
                        </span>
                      )}
                      {!readOnly && (
                        <button
                          type="button"
                          disabled={disabled}
                          aria-pressed={isAbsent}
                          aria-label={`Marcar ausente a ${row.studentName}`}
                          className={`${styles.absentBtn} ${styles.absentBtnCompact} ${
                            isAbsent ? styles.absentBtnActive : ""
                          }`.trim()}
                          onClick={() => onMarkAbsent(row.enrollmentId)}
                        >
                          Ausente
                        </button>
                      )}
                      {isClosed && canEditGrades && row.isReadOnly && (
                        <span className={styles.readOnlyHint}>
                          Acta cerrada (rectifica Dirección)
                        </span>
                      )}
                    </div>
                  </td>

                  <td className={styles.cell} data-label="Estado">
                    <StatusBadge status={row.enrollmentStatus} size="sm" />
                  </td>
                </tr>
              );
            }

            return (
              <tr key={row.enrollmentId} className={rowClasses}>
                <td className={styles.cell} data-label="Alumno">
                  <div className={styles.studentBlock}>
                    <span className={styles.studentName}>{row.studentName}</span>
                    <span className={styles.studentMeta}>DNI {row.dni}</span>
                    {row.isModified && (
                      <span className={styles.modifiedTag}>Modificado · sin guardar</span>
                    )}
                  </div>
                </td>

                <td className={styles.cell} data-label="Modalidad">
                  {row.modalityLabel}
                </td>

                <td className={`${styles.cell} ${styles.gradeCell}`} data-label="Nota (1–10)">
                  {readOnly ? (
                    <span className={styles.readOnlyGrade}>{formatGrade(row.savedGrade)}</span>
                  ) : (
                    <div className={styles.gradeControls}>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        step={1}
                        inputMode="numeric"
                        aria-label={`Nota para ${row.studentName}`}
                        placeholder={isAbsent ? "Aus." : gradePlaceholder}
                        value={isAbsent ? "" : row.draftGrade}
                        disabled={disabled}
                        onChange={(e) => onGradeChange(row.enrollmentId, e.target.value)}
                        className={[
                          styles.gradeInput,
                          row.error ? styles.gradeInputError : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      />
                      <button
                        type="button"
                        disabled={disabled}
                        aria-pressed={isAbsent}
                        aria-label={`Marcar ausente a ${row.studentName}`}
                        className={`${styles.absentBtn} ${
                          isAbsent ? styles.absentBtnActive : ""
                        }`.trim()}
                        onClick={() => onMarkAbsent(row.enrollmentId)}
                      >
                        Ausente
                      </button>
                    </div>
                  )}
                </td>

                <td className={styles.cell} data-label="Condición">
                  <div className={styles.controlCell}>
                    {readOnly ? (
                      <>
                        {row.savedResult ? (
                          <StatusBadge
                            status={row.savedResult}
                            label={formatEnrollmentResultLabel(row.savedResult, "FINAL")}
                            size="sm"
                          />
                        ) : (
                          <span>—</span>
                        )}
                        {isClosed && canEditGrades && row.isReadOnly && (
                          <span className={styles.readOnlyHint}>
                            Acta cerrada (rectifica Dirección)
                          </span>
                        )}
                      </>
                    ) : (
                      <Select
                        name={`result-${row.enrollmentId}`}
                        label={`Resultado para ${row.studentName}`}
                        hideLabel
                        size="sm"
                        placeholder="Seleccionar..."
                        value={row.draftResult}
                        options={resultOptions}
                        onChange={(val) => onResultChange(row.enrollmentId, parseResult(val))}
                        disabled={disabled}
                        error={row.error}
                      />
                    )}
                  </div>
                </td>

                <td className={styles.cell} data-label="Estado">
                  <StatusBadge status={row.enrollmentStatus} size="sm" />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
