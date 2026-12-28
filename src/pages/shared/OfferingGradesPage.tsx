import { useNavigate, useParams } from "react-router-dom";
import { Printer } from "lucide-react";
import { Header } from "../../components/Header/Header";
import { Breadcrumbs } from "../../components/Breadcrumbs/Breadcrumbs";
import { Stack } from "../../components/Stack/Stack";
import { Callout } from "../../components/Callout/Callout";
import { LoadingState } from "../../components/LoadingState/LoadingState";
import { EmptyState } from "../../components/EmptyState/EmptyState";
import { ProgressSummary } from "../../components/ProgressSummary/ProgressSummary";
import { PageSection } from "../../components/PageSection/PageSection";
import { FilterBar } from "../../components/FilterBar/FilterBar";
import { SearchInput } from "../../components/SearchInput/SearchInput";
import { TagList } from "../../components/TagList/TagList";
import { GradeSheet } from "../../components/GradeSheet/GradeSheet";
import { ButtonGroup } from "../../components/ButtonGroup/ButtonGroup";
import { StickyActionBar } from "../../components/StickyActionBar/StickyActionBar";
import { ConfirmModal } from "../../components/ConfirmModal/ConfirmModal";
import { PrintPreviewModal } from "../../components/PrintPreviewModal/PrintPreviewModal";
import { OfferingActaDocument } from "../../components/PrintDocuments/OfferingActaDocument";
import { useOfferingGrades } from "../../hooks/useOfferingGrades";

export function OfferingGradesPage() {
  const { offeringId = "" } = useParams();
  const navigate = useNavigate();
  const acta = useOfferingGrades(offeringId);

  const isBusy = acta.isSaving || acta.isSavingDraft;

  const saveActions = acta.canEditGrades
    ? acta.periodType === "CURSADA"
      ? [
          {
            label: "Descartar",
            variant: "secondary" as const,
            onClick: acta.discard,
            disabled: acta.changedCount === 0 || isBusy,
          },
          {
            label:
              acta.draftableCount > 0
                ? `Guardar parciales (${acta.draftableCount})`
                : "Guardar parciales",
            variant: "secondary" as const,
            onClick: acta.requestSaveDraft,
            disabled: acta.draftableCount === 0 || acta.isSaving,
            isLoading: acta.isSavingDraft,
            loadingLabel: "Guardando...",
          },
          {
            label:
              acta.changedCount > 0
                ? `Cerrar acta (${acta.changedCount})`
                : "Cerrar acta",
            variant: "primary" as const,
            onClick: acta.requestSave,
            disabled: acta.changedCount === 0 || acta.isSavingDraft,
            isLoading: acta.isSaving,
            loadingLabel: "Cerrando...",
          },
        ]
      : [
          {
            label: "Descartar",
            variant: "secondary" as const,
            onClick: acta.discard,
            disabled: acta.changedCount === 0 || isBusy,
          },
          {
            label:
              acta.changedCount > 0
                ? `Guardar calificaciones (${acta.changedCount})`
                : "Guardar calificaciones",
            onClick: acta.requestSave,
            disabled: acta.changedCount === 0,
            isLoading: acta.isSaving,
            loadingLabel: "Guardando...",
          },
        ]
    : [];

  return (
    <Stack gap="lg">
      <Breadcrumbs items={acta.breadcrumbs} />
      <Header
        title={acta.title}
        subtitle={acta.subtitle}
        actions={
          <ButtonGroup
            align="end"
            nowrap
            actions={[
              ...(acta.hasOffering
                ? [
                    {
                      label: "Imprimir acta",
                      icon: Printer,
                      variant: "secondary" as const,
                      size: "sm" as const,
                      onClick: acta.openPrint,
                    },
                  ]
                : []),
              {
                label: "Volver",
                variant: "secondary" as const,
                size: "sm" as const,
                onClick: () => navigate(acta.backPath),
              },
            ]}
          />
        }
      />

      {acta.error && <Callout variant="danger" message={acta.error} />}

      {acta.isLoading ? (
        <LoadingState message="Cargando acta y nómina de alumnos..." />
      ) : !acta.hasOffering && acta.error ? null : !acta.hasOffering ? (
        <EmptyState
          title="Mesa o cursada no encontrada"
          description="No se pudo acceder al acta solicitada."
        />
      ) : (
        <Stack gap="lg">
          {acta.rulesBanner && (
            <Callout variant="info" title="Reglas del acta" message={acta.rulesBanner}>
              {acta.ruleTags.length > 0 && (
                <TagList items={acta.ruleTags} ariaLabel="Escala de notas" />
              )}
            </Callout>
          )}

          <ProgressSummary items={acta.summaryItems} ariaLabel="Resumen del acta" />

          <PageSection
            variant="surface"
            title="Planilla de calificaciones"
            description={
              !acta.canEditGrades
                ? "Vista de solo lectura. Podés revisar los valores guardados e imprimir el acta."
                : acta.periodType === "CURSADA"
                  ? "Cargá 1° cuatrimestre, 2° cuatrimestre y asistencia %, o tocá Ausente."
                  : "Escribí la nota (1–10) o tocá Ausente; podés ajustar la condición manualmente cuando lo necesites."
            }
            actions={
              saveActions.length > 0 ? (
                <ButtonGroup align="end" nowrap actions={saveActions} />
              ) : undefined
            }
          >
            <Stack gap="md">
              {acta.hasAnyEnrollments && (
                <Stack direction="row" responsive gap="md" align="center" justify="between">
                  <SearchInput
                    value={acta.searchQuery}
                    onChange={acta.setSearchQuery}
                    placeholder="Buscar alumno por nombre o DNI..."
                    ariaLabel="Buscar alumno en la planilla"
                  />
                  <FilterBar groups={acta.filterGroups} />
                </Stack>
              )}

              <GradeSheet
                periodType={acta.periodType}
                canEditGrades={acta.canEditGrades}
                rows={acta.rows}
                resultOptions={acta.resultOptions}
                onResultChange={acta.onResultChange}
                onGradeChange={acta.onGradeChange}
                onFirstTermChange={acta.onFirstTermChange}
                onSecondTermChange={acta.onSecondTermChange}
                onAttendanceChange={acta.onAttendanceChange}
                onMarkAbsent={acta.onMarkAbsent}
                disabled={isBusy}
                emptyTitle={
                  acta.hasAnyEnrollments
                    ? "Sin alumnos en el filtro o búsqueda actual"
                    : "Sin alumnos inscriptos"
                }
                emptyDescription={
                  acta.hasAnyEnrollments
                    ? "Probá limpiando el buscador o cambiando el filtro superior."
                    : "Todavía no hay inscripciones activas ni cerradas en esta instancia."
                }
              />
            </Stack>
          </PageSection>

          {acta.canEditGrades && (
            <StickyActionBar
              visible={acta.changedCount > 0}
              message={`${acta.changedCount} ${
                acta.changedCount === 1 ? "calificación modificada" : "calificaciones modificadas"
              } sin guardar`}
              actions={saveActions}
            />
          )}
        </Stack>
      )}

      <ConfirmModal {...acta.confirmModal} />
      <PrintPreviewModal
        isOpen={acta.isPrintOpen && Boolean(acta.offering)}
        title={
          acta.offering?.period.type === "FINAL"
            ? "Vista previa — Acta de Examen Final"
            : "Vista previa — Planilla de Cursada"
        }
        notice={
          acta.changedCount > 0
            ? "Tenés cambios sin guardar en la planilla. El documento refleja las calificaciones ya guardadas."
            : null
        }
        onClose={acta.closePrint}
      >
        {acta.offering && (
          <OfferingActaDocument
            offering={acta.offering}
            enrollments={acta.persistedEnrollments}
            institution={acta.institution}
          />
        )}
      </PrintPreviewModal>
    </Stack>
  );
}
