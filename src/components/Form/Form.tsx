import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import styles from "./Form.module.css";

export interface FormField {
  name: string;
  label: string;
  type:
    | "text"
    | "email"
    | "password"
    | "select"
    | "textarea"
    | "number"
    | "date"
    | "datetime-local"
    | "checkbox";
  placeholder?: string;
  required?: boolean;
  options?: Array<{ value: string; label: string }>;
  /** Texto aclaratorio debajo del campo */
  helperText?: string;
  /** Valor mínimo (number / date / datetime-local) */
  min?: string | number;
  /** Valor máximo (number / date / datetime-local) */
  max?: string | number;
  /** Deshabilita el campo */
  disabled?: boolean;
  /** Sugerencia de autocompletado del navegador (ej. "new-password", "current-password") */
  autoComplete?: string;
}

interface FormProps {
  fields: FormField[];
  values: Record<string, string>;
  errors: Record<string, string>;
  onChange: (name: string, value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  submitLabel?: string;
  isLoading?: boolean;
}

function describeField(
  name: string,
  hasHelper: boolean,
  hasError: boolean,
): string | undefined {
  const ids: string[] = [];
  if (hasHelper) ids.push(`${name}-helper`);
  if (hasError) ids.push(`${name}-error`);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

export function Form({
  fields,
  values,
  errors,
  onChange,
  onSubmit,
  submitLabel = "Enviar",
  isLoading = false,
}: FormProps) {
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});

  const togglePasswordVisibility = (name: string) => {
    setVisiblePasswords((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      {fields.map((field) => {
        const errorMsg = errors[field.name];
        const describedBy = describeField(
          field.name,
          Boolean(field.helperText),
          Boolean(errorMsg),
        );

        if (field.type === "checkbox") {
          return (
            <div
              key={field.name}
              className={`${styles.fieldGroup} ${styles.checkboxGroup}`}
            >
              <div className={styles.checkboxRow}>
                <input
                  id={field.name}
                  name={field.name}
                  type="checkbox"
                  className={styles.checkbox}
                  checked={values[field.name] === "true"}
                  onChange={(e) =>
                    onChange(field.name, e.target.checked ? "true" : "false")
                  }
                  required={field.required}
                  disabled={field.disabled}
                  aria-invalid={errorMsg ? true : undefined}
                  aria-describedby={describedBy}
                />
                <label className={styles.label} htmlFor={field.name}>
                  {field.label}
                  {field.required && <span className={styles.required}>*</span>}
                </label>
              </div>
              {field.helperText && (
                <span id={`${field.name}-helper`} className={styles.helperText}>
                  {field.helperText}
                </span>
              )}
              {errorMsg && (
                <span id={`${field.name}-error`} className={styles.errorMsg}>
                  {errorMsg}
                </span>
              )}
            </div>
          );
        }

        const isPassword = field.type === "password";
        const showPassword = isPassword && Boolean(visiblePasswords[field.name]);
        const resolvedType = isPassword ? (showPassword ? "text" : "password") : field.type;

        return (
          <div key={field.name} className={styles.fieldGroup}>
            <label className={styles.label} htmlFor={field.name}>
              {field.label}
              {field.required && <span className={styles.required}>*</span>}
            </label>

            {field.type === "select" ? (
              <select
                id={field.name}
                name={field.name}
                className={`${styles.input} ${errorMsg ? styles.inputError : ""}`.trim()}
                value={values[field.name] ?? ""}
                onChange={(e) => onChange(field.name, e.target.value)}
                required={field.required}
                disabled={field.disabled}
                aria-invalid={errorMsg ? true : undefined}
                aria-describedby={describedBy}
              >
                <option value="">Seleccionar...</option>
                {field.options?.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : field.type === "textarea" ? (
              <textarea
                id={field.name}
                name={field.name}
                className={`${styles.input} ${styles.textarea} ${errorMsg ? styles.inputError : ""}`.trim()}
                placeholder={field.placeholder}
                value={values[field.name] ?? ""}
                onChange={(e) => onChange(field.name, e.target.value)}
                required={field.required}
                disabled={field.disabled}
                aria-invalid={errorMsg ? true : undefined}
                aria-describedby={describedBy}
                rows={4}
              />
            ) : isPassword ? (
              <div className={styles.passwordWrapper}>
                <input
                  id={field.name}
                  name={field.name}
                  type={resolvedType}
                  className={`${styles.input} ${styles.passwordInput} ${errorMsg ? styles.inputError : ""}`.trim()}
                  placeholder={field.placeholder}
                  value={values[field.name] ?? ""}
                  onChange={(e) => onChange(field.name, e.target.value)}
                  required={field.required}
                  disabled={field.disabled}
                  aria-invalid={errorMsg ? true : undefined}
                  aria-describedby={describedBy}
                  autoComplete={field.autoComplete ?? "current-password"}
                />
                <button
                  type="button"
                  className={styles.passwordToggle}
                  onClick={() => togglePasswordVisibility(field.name)}
                  disabled={field.disabled}
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
            ) : (
              <input
                id={field.name}
                name={field.name}
                type={field.type}
                className={`${styles.input} ${errorMsg ? styles.inputError : ""}`.trim()}
                placeholder={field.placeholder}
                value={values[field.name] ?? ""}
                onChange={(e) => onChange(field.name, e.target.value)}
                required={field.required}
                disabled={field.disabled}
                min={field.min}
                max={field.max}
                aria-invalid={errorMsg ? true : undefined}
                aria-describedby={describedBy}
                autoComplete={field.autoComplete ?? "on"}
              />
            )}

            {field.helperText && (
              <span id={`${field.name}-helper`} className={styles.helperText}>
                {field.helperText}
              </span>
            )}
            {errorMsg && (
              <span id={`${field.name}-error`} className={styles.errorMsg}>
                {errorMsg}
              </span>
            )}
          </div>
        );
      })}

      <button type="submit" className={styles.submitBtn} disabled={isLoading}>
        {isLoading ? "Cargando..." : submitLabel}
      </button>
    </form>
  );
}
