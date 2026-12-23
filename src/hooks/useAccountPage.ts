import { useState } from "react";
import { useAuth } from "./useAuth";
import { useForm } from "./useForm";
import { useNotify } from "./useNotify";
import { usersService } from "../services/users.service";
import { getHomePath } from "../config/navigation.config";
import { getErrorMessage, getFieldErrors } from "../utils/error.utils";
import type { FormField } from "../components/Form/Form";

type PasswordFormValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

const INITIAL_VALUES: PasswordFormValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

function validatePasswordChange(values: PasswordFormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!values.currentPassword) errors.currentPassword = "Ingresá tu contraseña actual";
  if (values.newPassword.length < 8) {
    errors.newPassword = "La nueva contraseña debe tener al menos 8 caracteres";
  } else if (values.newPassword.length > 72) {
    errors.newPassword = "La contraseña no puede superar los 72 caracteres";
  } else if (values.newPassword === values.currentPassword) {
    errors.newPassword = "La nueva contraseña debe ser distinta de la actual";
  }
  if (!values.confirmPassword) {
    errors.confirmPassword = "Confirmá la nueva contraseña";
  } else if (values.confirmPassword !== values.newPassword) {
    errors.confirmPassword = "Las contraseñas no coinciden";
  }
  return errors;
}

const PASSWORD_FIELDS: FormField[] = [
  {
    name: "currentPassword",
    label: "Contraseña actual",
    type: "password",
    required: true,
    autoComplete: "current-password",
  },
  {
    name: "newPassword",
    label: "Nueva contraseña",
    type: "password",
    placeholder: "Mínimo 8 caracteres",
    helperText: "Debe tener entre 8 y 72 caracteres y ser distinta a tu clave actual.",
    required: true,
    autoComplete: "new-password",
  },
  {
    name: "confirmPassword",
    label: "Repetir nueva contraseña",
    type: "password",
    helperText: "Escribí la misma clave nueva para evitar errores de tipeo.",
    required: true,
    autoComplete: "new-password",
  },
];

export function useAccountPage() {
  const { user: tokenUser, profile, isSessionLoading, login } = useAuth();
  const notify = useNotify();
  const [isSaving, setIsSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const form = useForm<PasswordFormValues>(INITIAL_VALUES, validatePasswordChange);

  const onSubmit = form.handleSubmit(async (values) => {
    setIsSaving(true);
    setSubmitError(null);
    try {
      const result = await usersService.changeOwnPassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      login(result.token);
      form.reset(INITIAL_VALUES);
      notify("Contraseña actualizada. Se cerraron las demás sesiones activas.", "success");
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) form.setErrors(fieldErrors);
      const message = getErrorMessage(err);
      setSubmitError(message);
      notify(message, "error", 6000);
    } finally {
      setIsSaving(false);
    }
  });

  const error =
    !isSessionLoading && !profile
      ? "No se pudieron cargar los datos personales."
      : null;

  return {
    homePath: getHomePath(tokenUser?.role),
    profile,
    isLoading: isSessionLoading && !profile,
    error,
    fields: PASSWORD_FIELDS,
    values: form.values,
    errors: form.errors,
    onChange: (name: string, value: string) => {
      setSubmitError(null);
      form.handleChange(name, value);
    },
    onSubmit,
    isSaving,
    submitError,
  };
}
