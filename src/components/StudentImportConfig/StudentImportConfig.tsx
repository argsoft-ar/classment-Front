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

const PASSWORD_MODE_OPTIONS: SelectOption[] = [
  { value: "INVITED", label: "Invitado (sin contraseña; activar luego)" },
  { value: "COMMON", label: "Definir contraseña inicial común para todo el lote" },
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
          Cohorte por defecto (año de ingreso)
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
          Se usa cuando el CSV no trae la columna «cohorte» o está vacía.
        </span>
      </div>

      <Select
        name="importPasswordMode"
        label="Acceso inicial de las cuentas"
        value={passwordMode}
        options={PASSWORD_MODE_OPTIONS}
        disabled={disabled}
        onChange={(v) => onPasswordModeChange(v as ImportPasswordMode)}
      />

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
          {passwordError ? (
            <span className={styles.errorText}>{passwordError}</span>
          ) : (
            <span className={styles.hint}>
              Las cuentas importadas quedarán Activas y cada alumno podrá cambiar su clave desde Mi cuenta.
            </span>
          )}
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
