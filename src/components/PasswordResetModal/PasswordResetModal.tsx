import { useState, type FormEvent } from "react";
import { Check, Copy } from "lucide-react";
import { Modal } from "../Modal/Modal";
import { Callout } from "../Callout/Callout";
import { Button } from "../Button/Button";
import { PasswordGeneratorField } from "../PasswordGeneratorField/PasswordGeneratorField";
import { useClipboardCopy } from "../../hooks/useClipboardCopy";
import type { IUserPublic } from "../../interfaces/user.interface";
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
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const { copied, copy, resetCopied } = useClipboardCopy({
    onCopied,
    onError: () =>
      setLocalError("No se pudo copiar automáticamente. Seleccionala y copiala manualmente."),
  });

  const handleClose = () => {
    setPassword("");
    setLocalError(null);
    resetCopied();
    onClose();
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
      ? `Crear clave y activar a ${user.firstName} ${user.lastName}`
      : `Cambiar clave de ${user.firstName} ${user.lastName}`
    : "Cambiar contraseña";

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
                  onClick={() => void copy(savedPassword)}
                />
              </div>
            </div>
          ) : (
            <form className={styles.form} onSubmit={handleFormSubmit} noValidate>
              <Callout
                variant={isInvited ? "info" : "warning"}
                message={
                  isInvited
                    ? "Esta cuenta todavía no tiene contraseña. Al guardarla se activará automáticamente para que pueda ingresar."
                    : "Al guardar la nueva contraseña se cerrarán de inmediato todas las sesiones abiertas de este usuario."
                }
              />

              {error && <Callout variant="danger" message={error} />}

              <PasswordGeneratorField
                label="Nueva contraseña"
                value={password}
                onChange={(nextValue) => {
                  setPassword(nextValue);
                  setLocalError(null);
                }}
                error={localError}
                generateLabel="Generar clave temporal"
                disabled={isSubmitting}
                belowActions
                onCopied={onCopied}
                onCopyError={() =>
                  setLocalError("No se pudo copiar automáticamente. Seleccionala y copiala manualmente.")
                }
              />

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
