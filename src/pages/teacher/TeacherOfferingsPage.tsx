import { useNavigate } from "react-router-dom";
import { Header } from "../../components/Header/Header";
import { Stack } from "../../components/Stack/Stack";
import { Callout } from "../../components/Callout/Callout";
import { LoadingState } from "../../components/LoadingState/LoadingState";
import { ProgressSummary } from "../../components/ProgressSummary/ProgressSummary";
import { FilterBar } from "../../components/FilterBar/FilterBar";
import { TeacherOfferingCards } from "../../components/TeacherOfferingCards/TeacherOfferingCards";
import { useTeacherOfferings } from "../../hooks/useTeacherOfferings";
import { ROUTES } from "../../config/navigation.config";

export function TeacherOfferingsPage() {
  const navigate = useNavigate();
  const {
    title,
    subtitle,
    summaryItems,
    offerings,
    hasAny,
    filterGroups,
    isLoading,
    error,
  } = useTeacherOfferings();

  return (
    <Stack gap="lg">
      <Header title={title} subtitle={subtitle} />
      {error && <Callout variant="danger" message={error} />}

      {isLoading ? (
        <LoadingState message="Cargando tus cursadas y mesas..." />
      ) : (
        <Stack gap="lg">
          {summaryItems.length > 0 && (
            <ProgressSummary items={summaryItems} ariaLabel="Resumen de tus actas" />
          )}
          {hasAny && <FilterBar groups={filterGroups} />}
          <TeacherOfferingCards
            offerings={offerings}
            onOpenActa={(offeringId) => navigate(ROUTES.teacher.offeringGrades(offeringId))}
            emptyTitle={
              hasAny
                ? "No tenés materias para el filtro elegido"
                : "No tenés materias ni mesas asignadas"
            }
            emptyDescription={
              hasAny
                ? "Probá seleccionando Todas en el filtro superior."
                : "Cuando Dirección te asigne cursadas o mesas vas a verlas acá."
            }
          />
        </Stack>
      )}
    </Stack>
  );
}
