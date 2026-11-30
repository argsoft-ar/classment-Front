import { Printer } from "lucide-react";
import { Header } from "../../components/Header/Header";
import { Stack } from "../../components/Stack/Stack";
import { Callout } from "../../components/Callout/Callout";
import { LoadingState } from "../../components/LoadingState/LoadingState";
import { EmptyState } from "../../components/EmptyState/EmptyState";
import { FilterBar } from "../../components/FilterBar/FilterBar";
import { PageSection } from "../../components/PageSection/PageSection";
import { ProgressSummary } from "../../components/ProgressSummary/ProgressSummary";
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
                  label: "Ir a inscripciones",
                  onClick: progress.goToEnrollment,
                },
              ]}
            />
          ) : undefined
        }
      />
      {progress.error && <Callout variant="danger" message={progress.error} />}

      {progress.isLoading ? (
        <LoadingState message="Cargando tu avance..." />
      ) : !progress.hasCareer ? (
        <EmptyState
          title="No estás inscripto/a en ninguna carrera"
          description="Consultá con la Dirección del instituto."
        />
      ) : (
        <Stack gap="lg">
          <ProgressSummary items={progress.summaryItems} ariaLabel="Resumen de tu carrera" />
          <PageSection title="Mi plan de estudios" description="Estado de cada materia por año.">
            <FilterBar groups={progress.filterGroups} />
            <SubjectStatusGrid groups={progress.groups} />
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
