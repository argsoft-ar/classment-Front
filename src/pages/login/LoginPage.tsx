import { Navigate } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { FormWrapper } from "../../components/FormWrapper/FormWrapper";
import { Form } from "../../components/Form/Form";
import { Callout } from "../../components/Callout/Callout";
import { useLogin } from "../../hooks/useLogin";

export function LoginPage() {
  const { redirectTo, fields, values, errors, onChange, onSubmit, isLoading } = useLogin();

  if (redirectTo) return <Navigate to={redirectTo} replace />;

  return (
    <FormWrapper
      title="Ingresá a Classment"
      subtitle="Portal académico institucional"
      icon={GraduationCap}
      footer={
        <Callout
          variant="info"
          message="¿Es tu primera vez o te olvidaste tu contraseña? Pedí tu clave en Dirección o Secretaría del instituto."
        />
      }
    >
      <Form
        fields={fields}
        values={values}
        errors={errors}
        onChange={onChange}
        onSubmit={onSubmit}
        submitLabel="Ingresar"
        isLoading={isLoading}
      />
    </FormWrapper>
  );
}
