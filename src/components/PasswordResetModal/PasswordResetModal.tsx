import { useId, useState, type FormEvent } from "react";
import { Check, Copy, Eye, EyeOff, KeyRound } from "lucide-react";
import { Modal } from "../Modal/Modal";
import { Callout } from "../Callout/Callout";
import { Button } from "../Button/Button";
import type { IUserPublic } from "../../interfaces/user.interface";
import { generateTemporaryPassword } from "../../utils/password.utils";
import styles from "./PasswordResetModal.module.css";

export interface PasswordResetModalProps {
  user: IUserPublic | null;
  isSubmitting: boolean;
  error: string | null;
  savedPassword: string | null;
  onSubmit: (password: string) => void;
  onClose: () => void;
  onCopied?: () => void;
}

export function PasswordResetModal({
  user,
  isSubmitting,
  error,
  savedPassword,
  onSubmit,
  onClose,
  onCopied,
}: PasswordResetModalProps) {
  const inputId = useId();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(true);
  const [localError, setLocalError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleClose = () => {
    setPassword("");
    setLocalError(null);
    setCopied(false);
    setShowPassword(true);
    onClose();
  };

  const handleGenerate = () => {
    const generated = generateTemporaryPassword(12);
    setPassword(generated);
    setShowPassword(true);
    setLocalError(null);
    setCopied(false);
  };

  const handleCopy = async (text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onCopied?.();
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setLocalError("No se pudo copiar automáticamente. Seleccionala y copiala manualmente.");
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setLocalError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (password.length > 72) {
      setLocalError("La contraseña no puede superar los 72 caracteres.");
      return;
    }
    setLocalError(null);
    onSubmit(password);
  };

  const isInvited = user?.status === "INVITED";
  const title = user
    ? isInvited
      ? `Definir clave y activar a ${user.firstName} ${user.lastName}`
      : `Restablecer clave de ${user.firstName} ${user.lastName}`
    : "Restablecer contraseña";

  return (
    <Modal
      isOpen={user !== null}
      title={title}
      onClose={handleClose}
      size="md"
      actions={
        savedPassword
          ? [{ label: "Listo", variant: "primary", onClick: handleClose }]
          : undefined
      }
    >
      {user && (
        <div className={styles.content}>
          <div className={styles.userBanner}>
            <span className={styles.userName}>
              {user.lastName}, {user.firstName}
            </span>
            <span className={styles.userMeta}>
              {user.email} · DNI {user.dni}
            </span>
          </div>

          {savedPassword ? (
            <div className={styles.successBox}>
              <Callout
                variant="success"
                title={isInvited ? "Cuenta activada y clave definida" : "Contraseña actualizada"}
                message="Copiá esta clave y entregásela al usuario por un canal seguro. Por seguridad no volverá a mostrarse al cerrar esta ventana."
              />
              <div className={styles.credentialRow}>
                <code className={styles.credentialValue}>{savedPassword}</code>
                <Button
                  label={copied ? "Copiada" : "Copiar"}
                  size="sm"
                  variant="secondary"
                  icon={copied ? Check : Copy}
                  onClick={() => void handleCopy(savedPassword)}
                />
              </div>
            </div>
          ) : (
            <form className={styles.form} onSubmit={handleFormSubmit} noValidate>
              <Callout
                variant={isInvited ? "info" : "warning"}
                message={
                  isInvited
                    ? "Esta cuenta está en estado Invitado. Al guardar una contraseña se activará automáticamente para que pueda ingresar."
                    : "Al guardar la nueva contraseña se cerrarán de inmediato todas las sesiones abiertas de este usuario."
                }
              />

              {error && <Callout variant="danger" message={error} />}

              <div className={styles.fieldGroup}>
                <label className={styles.label} htmlFor={inputId}>
                  Nueva contraseña
                </label>
                <div className={styles.inputRow}>
                  <input
                    id={inputId}
                    type={showPassword ? "text" : "password"}
                    className={`${styles.input} ${localError ? styles.inputError : ""}`.trim()}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setLocalError(null);
                      setCopied(false);
                    }}
                    placeholder="Mínimo 8 caracteres"
                    autoComplete="new-password"
                    disabled={isSubmitting}
                  />
                  <button
                    type="button"
                    className={styles.iconBtn}
                    aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {localError && <span className={styles.errorText}>{localError}</span>}
              </div>

              <div className={styles.helperActions}>
                <Button
                  label="Generar clave temporal"
                  size="sm"
                  variant="secondary"
                  icon={KeyRound}
                  onClick={handleGenerate}
                  disabled={isSubmitting}
                />
                {password && (
                  <Button
                    label={copied ? "Copiada" : "Copiar"}
                    size="sm"
                    variant="secondary"
                    icon={copied ? Check : Copy}
                    onClick={() => void handleCopy(password)}
                    disabled={isSubmitting}
                  />
                )}
              </div>

              <div className={styles.submitRow}>
                <Button
                  label="Cancelar"
                  variant="secondary"
                  onClick={handleClose}
                  disabled={isSubmitting}
                />
                <Button
                  label={isInvited ? "Guardar y activar cuenta" : "Guardar nueva clave"}
                  type="submit"
                  variant="primary"
                  isLoading={isSubmitting}
                />
              </div>
            </form>
          )}
        </div>
      )}
    </Modal>
  );
}
