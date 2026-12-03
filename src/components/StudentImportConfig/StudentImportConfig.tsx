import { useId, useState } from "react";
import { Check, Copy, Eye, EyeOff, KeyRound } from "lucide-react";
import { Select, type SelectOption } from "../Select/Select";
import { Button } from "../Button/Button";
import { generateTemporaryPassword } from "../../utils/password.utils";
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
  const passId = useId();
  const [showPassword, setShowPassword] = useState(true);
  const [copied, setCopied] = useState(false);

  const handleGenerate = () => {
    onInitialPasswordChange(generateTemporaryPassword(12));
    setShowPassword(true);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!initialPassword) return;
    try {
      await navigator.clipboard.writeText(initialPassword);
      setCopied(true);
      onCopied?.();
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard API may be unavailable; input remains visible for manual copy.
    }
  };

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
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor={passId}>
            Contraseña inicial común
          </label>
          <div className={styles.passwordRow}>
            <div className={styles.inputWrap}>
              <input
                id={passId}
                type={showPassword ? "text" : "password"}
                className={`${styles.input} ${styles.passwordInput} ${passwordError ? styles.inputError : ""}`.trim()}
                value={initialPassword}
                onChange={(e) => {
                  onInitialPasswordChange(e.target.value);
                  setCopied(false);
                }}
                placeholder="Mínimo 8 caracteres"
                autoComplete="new-password"
                disabled={disabled}
              />
              <button
                type="button"
                className={styles.eyeBtn}
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <Button
              label="Generar"
              size="sm"
              variant="secondary"
              icon={KeyRound}
              disabled={disabled}
              onClick={handleGenerate}
            />
            {initialPassword && (
              <Button
                label={copied ? "Copiada" : "Copiar"}
                size="sm"
                variant="secondary"
                icon={copied ? Check : Copy}
                disabled={disabled}
                onClick={() => void handleCopy()}
              />
            )}
          </div>
          {passwordError && <span className={styles.errorText}>{passwordError}</span>}
        </div>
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
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      onCopied?.();
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  };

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
        onClick={() => void handleCopy()}
      />
    </div>
  );
}
