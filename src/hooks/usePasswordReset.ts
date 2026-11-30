import { useCallback, useState } from "react";
import { usersService } from "../services/users.service";
import { useNotify } from "./useNotify";
import { getErrorMessage } from "../utils/error.utils";
import type { IUserPublic } from "../interfaces/user.interface";
import type { PasswordResetModalProps } from "../components/PasswordResetModal/PasswordResetModal";

/** Manages the admin password reset / invite activation modal flow. */
export function usePasswordReset(onSuccess: () => void) {
  const notify = useNotify();
  const [targetUser, setTargetUser] = useState<IUserPublic | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedPassword, setSavedPassword] = useState<string | null>(null);

  const open = useCallback((user: IUserPublic) => {
    setTargetUser(user);
    setError(null);
    setSavedPassword(null);
  }, []);

  const close = useCallback(() => {
    if (isSubmitting) return;
    setTargetUser(null);
    setError(null);
    setSavedPassword(null);
  }, [isSubmitting]);

  const submit = useCallback(
    async (password: string) => {
      if (!targetUser) return;
      setIsSubmitting(true);
      setError(null);
      try {
        const wasInvited = targetUser.status === "INVITED";
        await usersService.update(targetUser.id, { password });
        setSavedPassword(password);
        notify(
          wasInvited
            ? `Cuenta de ${targetUser.firstName} ${targetUser.lastName} activada`
            : `Contraseña de ${targetUser.firstName} ${targetUser.lastName} actualizada`,
          "success",
        );
        onSuccess();
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setIsSubmitting(false);
      }
    },
    [targetUser, notify, onSuccess],
  );

  const modalProps: PasswordResetModalProps = {
    user: targetUser,
    isSubmitting,
    error,
    savedPassword,
    onSubmit: (password) => void submit(password),
    onClose: close,
    onCopied: () => notify("Contraseña copiada al portapapeles", "info", 2500),
  };

  return { open, modalProps };
}
