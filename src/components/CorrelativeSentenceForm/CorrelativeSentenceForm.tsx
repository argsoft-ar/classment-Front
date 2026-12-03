import type { FormEvent } from "react";
import { Plus } from "lucide-react";
import { Button } from "../Button/Button";
import { yearLabel } from "../../utils/labels.utils";
import styles from "./CorrelativeSentenceForm.module.css";

export interface CorrelativeSubjectOption {
  id: string;
  name: string;
  yearLevel: number;
}

export interface CorrelativeSentenceFormProps {
  targetSubjectName: string;
  subjects: CorrelativeSubjectOption[];
  values: {
    appliesTo: string;
    requiredStatus: string;
    requiredSubjectId: string;
  };
  errors: Record<string, string>;
  onChange: (name: string, value: string) => void;
  onSubmit: (e: FormEvent) => void;
  isLoading?: boolean;
}

export function CorrelativeSentenceForm({
  targetSubjectName,
  subjects,
  values,
  errors,
  onChange,
  onSubmit,
  isLoading = false,
}: CorrelativeSentenceFormProps) {
  const years = [...new Set(subjects.map((s) => s.yearLevel))].sort((a, b) => a - b);

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <div className={styles.sentence}>
        <span className={styles.phrase}>Para</span>
        <select
          name="appliesTo"
          aria-label="A qué aplica la correlatividad"
          className={`${styles.select} ${errors.appliesTo ? styles.selectError : ""}`.trim()}
          value={values.appliesTo}
          onChange={(e) => onChange("appliesTo", e.target.value)}
          disabled={isLoading}
        >
          <option value="CURSADA">cursar</option>
          <option value="FINAL">rendir final de</option>
        </select>

        <strong className={styles.targetSubject}>{targetSubjectName || "esta materia"}</strong>

        <span className={styles.phrase}>, el alumno necesita tener</span>

        <select
          name="requiredStatus"
          aria-label="Estado requerido en la correlativa"
          className={`${styles.select} ${errors.requiredStatus ? styles.selectError : ""}`.trim()}
          value={values.requiredStatus}
          onChange={(e) => onChange("requiredStatus", e.target.value)}
          disabled={isLoading}
        >
          <option value="REGULARIZADA">Regularizada</option>
          <option value="APROBADA">Aprobada</option>
        </select>

        <span className={styles.phrase}>la materia</span>

        <select
          name="requiredSubjectId"
          aria-label="Materia requerida"
          className={`${styles.select} ${styles.subjectSelect} ${
            errors.requiredSubjectId ? styles.selectError : ""
          }`.trim()}
          value={values.requiredSubjectId}
          onChange={(e) => onChange("requiredSubjectId", e.target.value)}
          disabled={isLoading}
        >
          <option value="">Seleccionar materia...</option>
          {years.map((year) => (
            <optgroup key={year} label={yearLabel(year)}>
              {subjects
                .filter((s) => s.yearLevel === year)
                .sort((a, b) => a.name.localeCompare(b.name, "es"))
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <span className={styles.phrase}>.</span>
      </div>

      {Object.values(errors).length > 0 && (
        <div className={styles.errors}>
          {Object.entries(errors).map(([key, msg]) => (
            <span key={key} className={styles.errorText}>
              {msg}
            </span>
          ))}
        </div>
      )}

      <div className={styles.actions}>
        <Button
          type="submit"
          label="Agregar correlatividad"
          icon={Plus}
          isLoading={isLoading}
          loadingLabel="Agregando..."
        />
      </div>
    </form>
  );
}
