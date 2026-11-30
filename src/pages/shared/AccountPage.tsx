import { Header } from "../../components/Header/Header";
import { Breadcrumbs } from "../../components/Breadcrumbs/Breadcrumbs";
import { Stack } from "../../components/Stack/Stack";
import { Callout } from "../../components/Callout/Callout";
import { LoadingState } from "../../components/LoadingState/LoadingState";
import { PageSection } from "../../components/PageSection/PageSection";
import { ProfileSummary } from "../../components/ProfileSummary/ProfileSummary";
import { Form } from "../../components/Form/Form";
import { useAccountPage } from "../../hooks/useAccountPage";

export function AccountPage() {
  const account = useAccountPage();

  return (
    <Stack gap="lg">
      <Breadcrumbs
        items={[{ label: "Inicio", href: account.homePath }, { label: "Mi cuenta" }]}
      />
      <Header
        title="Mi cuenta"
        subtitle="Datos personales y seguridad de acceso"
      />
      {account.error && <Callout variant="danger" message={account.error} />}

      {account.isLoading ? (
        <LoadingState message="Cargando datos de la cuenta..." />
      ) : (
        <>
          {account.profile && (
            <PageSection title="Mis datos">
              <ProfileSummary user={account.profile} />
            </PageSection>
          )}

          <PageSection
            variant="surface"
            title="Cambiar contraseña"
            description="Al actualizar tu contraseña se cerrarán automáticamente las sesiones abiertas en otros dispositivos, manteniendo activa la actual."
          >
            {account.submitError && <Callout variant="danger" message={account.submitError} />}
            <Form
              fields={account.fields}
              values={account.values}
              errors={account.errors}
              onChange={account.onChange}
              onSubmit={account.onSubmit}
              submitLabel="Actualizar contraseña"
              isLoading={account.isSaving}
            />
          </PageSection>
        </>
      )}
    </Stack>
  );
}
