import { useCallback, useState } from "react";
import { useAsyncData } from "./useAsyncData";
import { useAuth } from "./useAuth";
import { useForm } from "./useForm";
import { useNotify } from "./useNotify";
import { institutionService } from "../services/institution.service";
import { getErrorMessage, getFieldErrors } from "../utils/error.utils";
import type { IInstitutionConfig } from "../interfaces/institution.interface";

type InstitutionFormValues = {
  name: string;
  cue: string;
  address: string;
  allowsPromotion: string;
  passingGrade: string;
  promotionGrade: string;
  minAttendancePercent: string;
  validateFinalCorrelatives: string;
};

const EMPTY_VALUES: InstitutionFormValues = {
  name: "",
  cue: "",
  address: "",
  allowsPromotion: "false",
  passingGrade: "4",
  promotionGrade: "",
  minAttendancePercent: "80",
  validateFinalCorrelatives: "true",
};

function toFormValues(config: IInstitutionConfig): InstitutionFormValues {
  return {
    name: config.name,
    cue: config.cue,
    address: config.address,
    allowsPromotion: String(config.allowsPromotion),
    passingGrade: String(config.passingGrade),
    promotionGrade: config.promotionGrade === null ? "" : String(config.promotionGrade),
    minAttendancePercent: String(config.minAttendancePercent ?? 80),
    validateFinalCorrelatives: String(config.validateFinalCorrelatives),
  };
}

const isGrade = (value: number) => Number.isInteger(value) && value >= 1 && value <= 10;
const isPercent = (value: number) => Number.isInteger(value) && value >= 0 && value <= 100;

function validateInstitution(values: InstitutionFormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!values.name.trim()) errors.name = "Ingresá el nombre del instituto";
  if (!values.cue.trim()) errors.cue = "Ingresá el CUE";
  if (!values.address.trim()) errors.address = "Ingresá la dirección";
  if (!isGrade(Number(values.passingGrade))) errors.passingGrade = "Debe ser un número entero entre 1 y 10";
  if (values.minAttendancePercent.trim() === "" || !isPercent(Number(values.minAttendancePercent))) {
    errors.minAttendancePercent = "Debe ser un número entero entre 0 y 100";
  }
  if (values.allowsPromotion === "true") {
    const promo = Number(values.promotionGrade);
    if (!values.promotionGrade) {
      errors.promotionGrade = "Requerida si habilitás promoción directa";
    } else if (!isGrade(promo)) {
      errors.promotionGrade = "Debe ser un número entero entre 1 y 10";
    } else if (isGrade(Number(values.passingGrade)) && promo < Number(values.passingGrade)) {
      errors.promotionGrade = "Debe ser mayor o igual a la nota mínima de aprobación";
    }
  }
  return errors;
}

export function useInstitutionSettings() {
  const { refreshSessionInfo } = useAuth();
  const notify = useNotify();
  const form = useForm<InstitutionFormValues>(EMPTY_VALUES, validateInstitution);
  const [isSaving, setIsSaving] = useState(false);
  const { reset, setErrors, handleSubmit } = form;

  const loader = useCallback(async () => {
    const config = await institutionService.getConfig();
    reset(toFormValues(config));
    return config;
  }, [reset]);
  const { data, isLoading, error, setData } = useAsyncData(loader);

  const onChange = (name: string, value: string) => {
    form.handleChange(name, value);
    if (name === "allowsPromotion" && value === "false") {
      form.handleChange("promotionGrade", "");
    }
  };

  const onSubmit = handleSubmit(async (values) => {
    setIsSaving(true);
    try {
      const allowsPromo = values.allowsPromotion === "true";
      const updated = await institutionService.update({
        name: values.name.trim(),
        cue: values.cue.trim(),
        address: values.address.trim(),
        allowsPromotion: allowsPromo,
        passingGrade: Number(values.passingGrade),
        promotionGrade: allowsPromo && values.promotionGrade ? Number(values.promotionGrade) : null,
        minAttendancePercent: Number(values.minAttendancePercent),
        validateFinalCorrelatives: values.validateFinalCorrelatives === "true",
      });
      setData(updated);
      reset(toFormValues(updated));
      await refreshSessionInfo();
      notify("Configuración institucional guardada", "success");
    } catch (err) {
      setErrors(getFieldErrors(err));
      notify(getErrorMessage(err), "error", 6000);
    } finally {
      setIsSaving(false);
    }
  });

  return {
    isLoading: isLoading && !data,
    error,
    values: form.values,
    errors: form.errors,
    onChange,
    onSubmit,
    isSaving,
  };
}
