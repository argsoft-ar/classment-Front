import { Header } from "../../components/Header/Header";
import { Stack } from "../../components/Stack/Stack";
import { Card } from "../../components/Card/Card";
import { CardWrapper } from "../../components/CardWrapper/CardWrapper";
import { Callout } from "../../components/Callout/Callout";
import { PageSection } from "../../components/PageSection/PageSection";
import { Stepper } from "../../components/Stepper/Stepper";
import { DashboardAttentionList } from "../../components/DashboardWidgets/DashboardAttentionList";
import { useDirectorDashboard } from "../../hooks/useDirectorDashboard";

export function DirectorDashboardPage() {
  const dashboard = useDirectorDashboard();

  return (
    <Stack gap="lg">
      <Header title={dashboard.title} subtitle={dashboard.subtitle} />
      {dashboard.error && <Callout variant="danger" message={dashboard.error} />}

      {dashboard.showOnboarding && (
        <PageSection
          variant="surface"
          title="Guía rápida de puesta en marcha"
          description="Seguí estos pasos para dejar el instituto listo para las inscripciones."
        >
          <Stepper steps={dashboard.onboardingSteps} ariaLabel="Pasos iniciales" />
        </PageSection>
      )}

      <PageSection
        title="Pendientes de atención"
        description="Tareas o alertas que requieren tu revisión hoy."
      >
        <DashboardAttentionList
          items={dashboard.attentionItems}
          isLoading={dashboard.isLoading}
        />
      </PageSection>

      <CardWrapper columns={4} title="Estado actual del instituto">
        {dashboard.stats.map((stat) => (
          <Card
            key={stat.id}
            variant="stat"
            title={stat.title}
            value={stat.value}
            description={stat.description}
            onClick={stat.onClick}
          />
        ))}
      </CardWrapper>

      <CardWrapper columns={3} title="Tareas frecuentes">
        {dashboard.taskShortcuts.map((shortcut) => (
          <Card
            key={shortcut.id}
            variant="info"
            title={shortcut.title}
            description={shortcut.description}
            onClick={shortcut.onClick}
          />
        ))}
      </CardWrapper>
    </Stack>
  );
}
