import { useId, useState } from "react";
import { Check, Copy, Eye, EyeOff, KeyRound } from "lucide-react";
import { Button } from "../Button/Button";
import { useClipboardCopy } from "../../hooks/useClipboardCopy";
import { generateTemporaryPassword } from "../../utils/password.utils";
import styles from "./PasswordGeneratorField.module.css";

export interface PasswordGeneratorFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  helperText?: string;
  placeholder?: string;
  generateLabel?: string;
  disabled?: boolean;
  defaultVisible?: boolean;
  onCopied?: () => void;
  onCopyError?: () => void;
  belowActions?: boolean;
}

export function PasswordGeneratorField({
  label,
  value,
  onChange,
  error,
  helperText,
  placeholder = "Mínimo 8 caracteres",
  generateLabel = "Generar",
  disabled = false,
  defaultVisible = true,
  onCopied,
  onCopyError,
  belowActions = false,
}: PasswordGeneratorFieldProps) {
  const inputId = useId();
  const [showPassword, setShowPassword] = useState(defaultVisible);
  const { copied, copy, resetCopied } = useClipboardCopy({
    onCopied,
    onError: onCopyError,
  });

  const handleGenerate = () => {
    onChange(generateTemporaryPassword(12));
    setShowPassword(true);
    resetCopied();
  };

  const actionButtons = (
    <>
      <Button
        label={generateLabel}
        size="sm"
        variant="secondary"
        icon={KeyRound}
        disabled={disabled}
        onClick={handleGenerate}
      />
      {value && (
        <Button
          label={copied ? "Copiada" : "Copiar"}
          size="sm"
          variant="secondary"
          icon={copied ? Check : Copy}
          disabled={disabled}
          onClick={() => void copy(value)}
        />
      )}
    </>
  );

  return (
    <div className={styles.fieldGroup}>
      <label className={styles.label} htmlFor={inputId}>
        {label}
      </label>

      <div className={belowActions ? styles.columnWrap : styles.inlineWrap}>
        <div className={styles.inputWrap}>
          <input
            id={inputId}
            type={showPassword ? "text" : "password"}
            className={`${styles.input} ${error ? styles.inputError : ""}`.trim()}
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              resetCopied();
            }}
            placeholder={placeholder}
            autoComplete="new-password"
            disabled={disabled}
          />
          <button
            type="button"
            className={styles.eyeBtn}
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            disabled={disabled}
            onClick={() => setShowPassword((v) => !v)}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>

        {!belowActions && <div className={styles.actionsRow}>{actionButtons}</div>}
      </div>

      {belowActions && <div className={styles.actionsRow}>{actionButtons}</div>}

      {error ? (
        <span className={styles.errorText}>{error}</span>
      ) : helperText ? (
        <span className={styles.hint}>{helperText}</span>
      ) : null}
    </div>
  );
}
