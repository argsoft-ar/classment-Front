import { Header } from "../../components/Header/Header";
import { Breadcrumbs } from "../../components/Breadcrumbs/Breadcrumbs";
import { Stack } from "../../components/Stack/Stack";
import { Callout } from "../../components/Callout/Callout";
import { LoadingState } from "../../components/LoadingState/LoadingState";
import { InstitutionSettingsView } from "../../components/InstitutionSettingsView/InstitutionSettingsView";
import { useInstitutionSettings } from "../../hooks/useInstitutionSettings";
import { ROUTES } from "../../config/navigation.config";

export function InstitutionPage() {
  const settings = useInstitutionSettings();

  return (
    <Stack gap="lg">
      <Breadcrumbs
        items={[{ label: "Inicio", href: ROUTES.director.dashboard }, { label: "Institución" }]}
      />
      <Header
        title="Configuración institucional"
        subtitle="Datos del instituto y reglas académicas · Solo administrador principal"
      />
      {settings.error && <Callout variant="danger" message={settings.error} />}

      {settings.isLoading ? (
        <LoadingState message="Cargando configuración del instituto..." />
      ) : (
        <InstitutionSettingsView
          values={settings.values}
          errors={settings.errors}
          onChange={settings.onChange}
          onSubmit={settings.onSubmit}
          isSaving={settings.isSaving}
        />
      )}
    </Stack>
  );
}
