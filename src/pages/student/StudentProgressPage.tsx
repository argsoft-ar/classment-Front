import { ClipboardList, Printer } from "lucide-react";
import { Header } from "../../components/Header/Header";
import { Stack } from "../../components/Stack/Stack";
import { Callout } from "../../components/Callout/Callout";
import { LoadingState } from "../../components/LoadingState/LoadingState";
import { EmptyState } from "../../components/EmptyState/EmptyState";
import { FilterBar } from "../../components/FilterBar/FilterBar";
import { PageSection } from "../../components/PageSection/PageSection";
import { ProgressBar } from "../../components/ProgressBar/ProgressBar";
import { ProgressSummary } from "../../components/ProgressSummary/ProgressSummary";
import { StatusLegend } from "../../components/StatusLegend/StatusLegend";
import { SubjectStatusGrid } from "../../components/SubjectStatusGrid/SubjectStatusGrid";
import { ButtonGroup } from "../../components/ButtonGroup/ButtonGroup";
import { PrintPreviewModal } from "../../components/PrintPreviewModal/PrintPreviewModal";
import { AcademicStatusDocument } from "../../components/PrintDocuments/AcademicStatusDocument";
import { useMyProgress } from "../../hooks/useMyProgress";

export function StudentProgressPage() {
  const progress = useMyProgress();

  return (
    <Stack gap="lg">
      <Header
        title={progress.title}
        subtitle={progress.subtitle}
        actions={
          progress.hasCareer ? (
            <ButtonGroup
              align="end"
              nowrap
              actions={[
                {
                  label: "Imprimir constancia",
                  icon: Printer,
                  variant: "secondary",
                  onClick: progress.openPrint,
                },
                {
                  label: "Anotarme",
                  icon: ClipboardList,
                  onClick: progress.goToEnrollment,
                },
              ]}
            />
          ) : undefined
        }
      />
      {progress.error && <Callout variant="danger" message={progress.error} />}

      {progress.isLoading ? (
        <LoadingState message="Cargando tu carrera..." />
      ) : !progress.hasCareer ? (
        <EmptyState
          title="Todavía no estás inscripto/a en ninguna carrera"
          description="Consultá con la Dirección del instituto para que te asignen tu plan de estudios."
        />
      ) : (
        <Stack gap="lg">
          {progress.openBanner && (
            <Callout
              variant="success"
              title={progress.openBanner.title}
              message={progress.openBanner.message}
            >
              <ButtonGroup
                actions={[
                  {
                    label: progress.openBanner.ctaLabel,
                    icon: ClipboardList,
                    size: "sm",
                    onClick: progress.goToEnrollment,
                  },
                ]}
              />
            </Callout>
          )}

          <PageSection variant="surface" title="Resumen de tu avance">
            <Stack gap="md">
              <ProgressBar
                value={progress.approvedSubjects}
                max={progress.totalSubjects}
                label={`${progress.completionPct}% de la carrera completada`}
                sublabel={`${progress.approvedSubjects} de ${progress.totalSubjects} materias aprobadas`}
                tone="success"
                size="lg"
              />
              <ProgressSummary items={progress.summaryItems} ariaLabel="Resumen de tu carrera" />
            </Stack>
          </PageSection>

          <PageSection
            title="Mi plan de estudios"
            description="Estado actual de cada materia organizado por año."
          >
            <Stack gap="md">
              <StatusLegend />
              <FilterBar groups={progress.filterGroups} />
              <SubjectStatusGrid groups={progress.groups} />
            </Stack>
          </PageSection>
        </Stack>
      )}

      <PrintPreviewModal
        isOpen={progress.isPrintOpen && Boolean(progress.progress)}
        title="Vista previa — Constancia de Estado Académico"
        onClose={progress.closePrint}
      >
        {progress.progress && (
          <AcademicStatusDocument
            progress={progress.progress}
            institution={progress.institution}
          />
        )}
      </PrintPreviewModal>
    </Stack>
  );
}
