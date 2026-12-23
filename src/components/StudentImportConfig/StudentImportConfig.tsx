import { useId } from "react";
import { Check, Copy } from "lucide-react";
import { Select, type SelectOption } from "../Select/Select";
import { Button } from "../Button/Button";
import { PasswordGeneratorField } from "../PasswordGeneratorField/PasswordGeneratorField";
import { useClipboardCopy } from "../../hooks/useClipboardCopy";
import styles from "./StudentImportConfig.module.css";

export type ImportPasswordMode = "INVITED" | "COMMON";

export interface StudentImportConfigProps {
  careerId: string;
  careerOptions: SelectOption[];
  defaultCohortYear: string;
  passwordMode: ImportPasswordMode;
  initialPassword: string;
  passwordError?: string | null;
  disabled?: boolean;
  onCareerChange: (careerId: string) => void;
  onCohortChange: (cohortYear: string) => void;
  onPasswordModeChange: (mode: ImportPasswordMode) => void;
  onInitialPasswordChange: (password: string) => void;
  onCopied?: () => void;
}

interface ModeCardOption {
  mode: ImportPasswordMode;
  title: string;
  description: string;
  recommended?: boolean;
}

const MODE_CARDS: ModeCardOption[] = [
  {
    mode: "COMMON",
    title: "Asignar contraseña inicial común",
    description:
      "Los alumnos quedan Activos y pueden ingresar directo con esa clave (luego la cambian desde Mi cuenta).",
    recommended: true,
  },
  {
    mode: "INVITED",
    title: "Dejar cuentas sin contraseña",
    description:
      "Se crean como «Sin contraseña» y Dirección define la clave de cada alumno más adelante.",
  },
];

export function StudentImportConfig({
  careerId,
  careerOptions,
  defaultCohortYear,
  passwordMode,
  initialPassword,
  passwordError,
  disabled = false,
  onCareerChange,
  onCohortChange,
  onPasswordModeChange,
  onInitialPasswordChange,
  onCopied,
}: StudentImportConfigProps) {
  const cohortId = useId();

  return (
    <div className={styles.stack}>
      <div className={styles.grid}>
        <Select
          name="importCareerId"
          label="Carrera destino"
          value={careerId}
          options={careerOptions}
          placeholder="Seleccionar carrera..."
          disabled={disabled}
          onChange={onCareerChange}
        />

        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor={cohortId}>
            Año de ingreso por defecto
          </label>
          <input
            id={cohortId}
            type="number"
            min={1990}
            max={2100}
            className={styles.input}
            value={defaultCohortYear}
            onChange={(e) => onCohortChange(e.target.value)}
            disabled={disabled}
          />
          <span className={styles.hint}>
            Se usa si la planilla no incluye año de ingreso o tiene celdas vacías.
          </span>
        </div>
      </div>

      <div className={styles.fieldGroup}>
        <span className={styles.label}>¿Cómo ingresan estos alumnos?</span>
        <div className={styles.modeGrid} role="radiogroup" aria-label="Modo de acceso inicial">
          {MODE_CARDS.map((card) => {
            const selected = passwordMode === card.mode;
            return (
              <button
                key={card.mode}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={disabled}
                className={`${styles.modeCard} ${selected ? styles.modeCardActive : ""}`.trim()}
                onClick={() => onPasswordModeChange(card.mode)}
              >
                <div className={styles.modeCardHeader}>
                  <span className={styles.modeCardTitle}>{card.title}</span>
                  {card.recommended && (
                    <span className={styles.recommendedTag}>Recomendado</span>
                  )}
                </div>
                <span className={styles.modeCardDesc}>{card.description}</span>
              </button>
            );
          })}
        </div>
      </div>

      {passwordMode === "COMMON" && (
        <PasswordGeneratorField
          label="Contraseña inicial común"
          value={initialPassword}
          onChange={onInitialPasswordChange}
          error={passwordError}
          disabled={disabled}
          onCopied={onCopied}
        />
      )}
    </div>
  );
}

export function ImportCredentialBox({
  password,
  onCopied,
}: {
  password: string;
  onCopied?: () => void;
}) {
  const { copied, copy } = useClipboardCopy({ onCopied });

  return (
    <div className={styles.credentialBox}>
      <div className={styles.credentialMeta}>
        <span className={styles.label}>Contraseña inicial común asignada al lote</span>
        <code className={styles.credentialCode}>{password}</code>
      </div>
      <Button
        label={copied ? "Copiada" : "Copiar clave"}
        size="sm"
        variant="secondary"
        icon={copied ? Check : Copy}
        onClick={() => void copy(password)}
      />
    </div>
  );
}
