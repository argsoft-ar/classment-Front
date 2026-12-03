import { CheckCircle2, Info } from "lucide-react";
import styles from "./InstitutionSettingsView.module.css";

export interface InstitutionValues {
  name: string;
  cue: string;
  address: string;
  passingGrade: string;
  allowsPromotion: string;
  promotionGrade: string;
  validateFinalCorrelatives: string;
}

export interface InstitutionSettingsViewProps {
  values: InstitutionValues;
  errors: Record<string, string>;
  onChange: (name: string, value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isSaving?: boolean;
}

function buildLiveSummary(v: InstitutionValues): string {
  const name = v.name.trim() || "el instituto";
  const cuePart = v.cue.trim() ? ` (CUE ${v.cue.trim()})` : "";
  const passGrade = v.passingGrade || "4";

  const promoPart =
    v.allowsPromotion === "true"
      ? `Hay promoción directa en cursadas a partir de nota ${v.promotionGrade || "—"}.`
      : "No hay promoción directa: todas las materias regularizadas requieren examen final.";

  const correlativesPart =
    v.validateFinalCorrelatives === "true"
      ? "Para rendir mesas de final se controlan las correlativas del plan."
      : "Para rendir mesas de final no se exigen correlativas previas.";

  return `En ${name}${cuePart}, la nota mínima para aprobar o regularizar es ${passGrade}. ${promoPart} ${correlativesPart}`;
}

export function InstitutionSettingsView({
  values,
  errors,
  onChange,
  onSubmit,
  isSaving = false,
}: InstitutionSettingsViewProps) {
  const allowsPromotion = values.allowsPromotion === "true";

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <div className={styles.sections}>
        <section className={styles.block}>
          <header className={styles.blockHeader}>
            <h2 className={styles.blockTitle}>1. Datos del instituto</h2>
            <p className={styles.blockDesc}>
              Esta información figura en los encabezados de Actas, Comprobantes de inscripción y Constancias oficiales A4.
            </p>
          </header>

          <div className={styles.grid}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="inst-name">
                Nombre oficial del instituto <span className={styles.required}>*</span>
              </label>
              <input
                id="inst-name"
                type="text"
                className={`${styles.input} ${errors.name ? styles.inputError : ""}`.trim()}
                value={values.name}
                onChange={(e) => onChange("name", e.target.value)}
                disabled={isSaving}
              />
              {errors.name && <span className={styles.errorText}>{errors.name}</span>}
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="inst-cue">
                CUE <span className={styles.required}>*</span>
              </label>
              <input
                id="inst-cue"
                type="text"
                className={`${styles.input} ${errors.cue ? styles.inputError : ""}`.trim()}
                value={values.cue}
                onChange={(e) => onChange("cue", e.target.value)}
                disabled={isSaving}
              />
              <span className={styles.helperText}>
                Código Único de Establecimiento educativo.
              </span>
              {errors.cue && <span className={styles.errorText}>{errors.cue}</span>}
            </div>

            <div className={`${styles.field} ${styles.fullSpan}`}>
              <label className={styles.label} htmlFor="inst-address">
                Dirección postal <span className={styles.required}>*</span>
              </label>
              <input
                id="inst-address"
                type="text"
                className={`${styles.input} ${errors.address ? styles.inputError : ""}`.trim()}
                value={values.address}
                onChange={(e) => onChange("address", e.target.value)}
                disabled={isSaving}
              />
              {errors.address && <span className={styles.errorText}>{errors.address}</span>}
            </div>
          </div>
        </section>

        <section className={styles.block}>
          <header className={styles.blockHeader}>
            <h2 className={styles.blockTitle}>2. Reglas académicas</h2>
            <p className={styles.blockDesc}>
              Definen cómo se validan las notas al cargar actas y las correlatividades al anotarse en mesas.
            </p>
          </header>

          <div className={styles.grid}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="inst-passing">
                Nota mínima de aprobación / regularización <span className={styles.required}>*</span>
              </label>
              <input
                id="inst-passing"
                type="number"
                min={1}
                max={10}
                className={`${styles.input} ${errors.passingGrade ? styles.inputError : ""}`.trim()}
                value={values.passingGrade}
                onChange={(e) => onChange("passingGrade", e.target.value)}
                disabled={isSaving}
              />
              <span className={styles.helperText}>
                Escala entera del 1 al 10. Se exige para aprobar finales o regularizar cursadas.
              </span>
              {errors.passingGrade && (
                <span className={styles.errorText}>{errors.passingGrade}</span>
              )}
            </div>

            {allowsPromotion && (
              <div className={styles.field}>
                <label className={styles.label} htmlFor="inst-promo-grade">
                  Nota mínima de promoción directa <span className={styles.required}>*</span>
                </label>
                <input
                  id="inst-promo-grade"
                  type="number"
                  min={1}
                  max={10}
                  className={`${styles.input} ${errors.promotionGrade ? styles.inputError : ""}`.trim()}
                  value={values.promotionGrade}
                  onChange={(e) => onChange("promotionGrade", e.target.value)}
                  disabled={isSaving}
                />
                <span className={styles.helperText}>
                  Debe ser mayor o igual a la nota mínima de aprobación.
                </span>
                {errors.promotionGrade && (
                  <span className={styles.errorText}>{errors.promotionGrade}</span>
                )}
              </div>
            )}
          </div>

          <div className={styles.checkboxList}>
            <div className={styles.checkboxItem}>
              <label className={styles.checkboxLabel} htmlFor="inst-allows-promo">
                <input
                  id="inst-allows-promo"
                  type="checkbox"
                  className={styles.checkbox}
                  checked={allowsPromotion}
                  onChange={(e) =>
                    onChange("allowsPromotion", e.target.checked ? "true" : "false")
                  }
                  disabled={isSaving}
                />
                <span>Permite promoción directa en cursadas</span>
              </label>
              <span className={styles.helperText}>
                Si está activado, los docentes podrán acreditar la materia sin rendir examen final cuando alcancen la nota de promoción.
              </span>
            </div>

            <div className={styles.checkboxItem}>
              <label className={styles.checkboxLabel} htmlFor="inst-validate-final">
                <input
                  id="inst-validate-final"
                  type="checkbox"
                  className={styles.checkbox}
                  checked={values.validateFinalCorrelatives === "true"}
                  onChange={(e) =>
                    onChange(
                      "validateFinalCorrelatives",
                      e.target.checked ? "true" : "false",
                    )
                  }
                  disabled={isSaving}
                />
                <span>Controlar correlatividades para rendir exámenes finales</span>
              </label>
              <span className={styles.helperText}>
                Impide que un alumno se anote a una mesa de final si adeuda materias correlativas marcadas para rendir final.
              </span>
            </div>
          </div>
        </section>

        <aside className={styles.summaryCard} aria-label="Resumen en vivo">
          <div className={styles.summaryHeader}>
            <Info size={18} aria-hidden="true" className={styles.summaryIcon} />
            <span className={styles.summaryTitle}>Resumen en vivo antes de guardar</span>
          </div>
          <p className={styles.summaryText}>{buildLiveSummary(values)}</p>
        </aside>
      </div>

      <div className={styles.actions}>
        <button type="submit" className={styles.submitBtn} disabled={isSaving}>
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{isSaving ? "Guardando..." : "Guardar configuración"}</span>
        </button>
      </div>
    </form>
  );
}
