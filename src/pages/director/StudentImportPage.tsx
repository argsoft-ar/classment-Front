import { Download, Upload } from "lucide-react";
import { Header } from "../../components/Header/Header";
import { Breadcrumbs } from "../../components/Breadcrumbs/Breadcrumbs";
import { Stack } from "../../components/Stack/Stack";
import { Callout } from "../../components/Callout/Callout";
import { LoadingState } from "../../components/LoadingState/LoadingState";
import { PageSection } from "../../components/PageSection/PageSection";
import { ProgressSummary } from "../../components/ProgressSummary/ProgressSummary";
import { FilterBar } from "../../components/FilterBar/FilterBar";
import { Table, type TableColumn } from "../../components/Table/Table";
import { StatusBadge } from "../../components/StatusBadge/StatusBadge";
import { ButtonGroup } from "../../components/ButtonGroup/ButtonGroup";
import { ConfirmModal } from "../../components/ConfirmModal/ConfirmModal";
import { CsvDropzone } from "../../components/CsvDropzone/CsvDropzone";
import {
  ImportCredentialBox,
  StudentImportConfig,
} from "../../components/StudentImportConfig/StudentImportConfig";
import { useStudentImport } from "../../hooks/useStudentImport";
import { ROUTES } from "../../config/navigation.config";
import type {
  IStudentImportRowResult,
  StudentImportRowStatus,
} from "../../interfaces/user.interface";
import type { BadgeStatus } from "../../components/StatusBadge/status";

const IMPORT_ROW_BADGE: Record<StudentImportRowStatus, { status: BadgeStatus; label: string }> = {
  VALID: { status: "APROBADA", label: "Válida" },
  DUPLICATE_IN_DB: { status: "REGULARIZADA", label: "Ya existe" },
  DUPLICATE_IN_FILE: { status: "REGULARIZADA", label: "Repetida en CSV" },
  INVALID: { status: "DESAPROBADA", label: "Error" },
};

export function StudentImportPage() {
  const imp = useStudentImport();

  const columns: TableColumn<IStudentImportRowResult>[] = [
    { key: "rowNumber", header: "Fila", align: "center", nowrap: true },
    { key: "dni", header: "DNI", nowrap: true },
    { key: "name", header: "Alumno", render: (r) => `${r.lastName}, ${r.firstName}` },
    { key: "email", header: "Email" },
    { key: "cohortYear", header: "Cohorte", align: "center", nowrap: true },
    {
      key: "status",
      header: "Estado",
      nowrap: true,
      render: (r) => (
        <StatusBadge
          status={IMPORT_ROW_BADGE[r.status].status}
          label={
            imp.finalResult && r.status === "VALID"
              ? "Importado"
              : IMPORT_ROW_BADGE[r.status].label
          }
          size="sm"
        />
      ),
    },
    {
      key: "errors",
      header: "Observación",
      render: (r) =>
        r.errors.length > 0
          ? r.errors.join(" · ")
          : imp.finalResult
            ? "Cuenta creada correctamente"
            : "Lista para importar",
    },
  ];

  return (
    <Stack gap="lg">
      <Breadcrumbs
        items={[
          { label: "Inicio", href: ROUTES.director.dashboard },
          { label: "Alumnos", href: ROUTES.director.students },
          { label: "Importar CSV" },
        ]}
      />
      <Header
        title="Importar alumnos desde CSV"
        subtitle="Carga masiva con validación previa de DNI, email y asignación automática a carrera y cohorte"
        actions={
          <ButtonGroup
            align="end"
            nowrap
            actions={[
              {
                label: "Descargar plantilla",
                icon: Download,
                variant: "secondary",
                size: "sm",
                onClick: imp.downloadTemplate,
              },
              {
                label: "Volver a Alumnos",
                variant: "secondary",
                size: "sm",
                onClick: imp.goToStudents,
              },
            ]}
          />
        }
      />

      {imp.careersError && <Callout variant="danger" message={imp.careersError} />}

      {imp.isLoadingCareers ? (
        <LoadingState message="Cargando carreras..." />
      ) : (
        <Stack gap="lg">
          {imp.finalResult && (
            <PageSection variant="surface" title="Resultado de la importación">
              <Callout
                variant="success"
                title={`Se importaron ${imp.finalResult.createdCount} ${
                  imp.finalResult.createdCount === 1 ? "alumno" : "alumnos"
                }`}
                message={
                  imp.finalResult.skippedCount > 0
                    ? `${imp.finalResult.skippedCount} ${
                        imp.finalResult.skippedCount === 1 ? "fila fue omitida" : "filas fueron omitidas"
                      } por duplicado o error de formato.`
                    : "Todas las filas del archivo fueron importadas sin inconvenientes."
                }
              />
              {imp.usedCommonPassword && (
                <ImportCredentialBox
                  password={imp.usedCommonPassword}
                  onCopied={imp.notifyCopied}
                />
              )}
              <ButtonGroup
                actions={[
                  { label: "Ver listado de alumnos", onClick: imp.goToStudents },
                  {
                    label: "Importar otro archivo",
                    variant: "secondary",
                    onClick: imp.clearFile,
                  },
                ]}
              />
            </PageSection>
          )}

          {!imp.finalResult && (
            <PageSection
              variant="surface"
              title="1. Configuración y archivo CSV"
              description="Elegí la carrera destino, la cohorte por defecto y el modo de acceso inicial antes de subir la planilla."
            >
              <StudentImportConfig
                careerId={imp.careerId}
                careerOptions={imp.careerOptions}
                defaultCohortYear={imp.defaultCohortYear}
                passwordMode={imp.passwordMode}
                initialPassword={imp.initialPassword}
                passwordError={imp.passwordError}
                disabled={imp.isImporting}
                onCareerChange={imp.setCareerId}
                onCohortChange={imp.setDefaultCohortYear}
                onPasswordModeChange={imp.setPasswordMode}
                onInitialPasswordChange={imp.setInitialPassword}
                onCopied={imp.notifyCopied}
              />

              <CsvDropzone
                fileName={imp.fileName}
                rowCount={imp.rowCount}
                disabled={imp.isImporting}
                onFileSelected={imp.handleFileSelected}
                onClear={imp.clearFile}
                onDownloadTemplate={imp.downloadTemplate}
              />

              {imp.parseError && <Callout variant="danger" message={imp.parseError} />}
            </PageSection>
          )}

          {imp.isValidating && <LoadingState message="Validando filas contra la base de datos..." />}

          {(imp.preview || imp.finalResult) && !imp.isValidating && (
            <Stack gap="lg">
              <ProgressSummary items={imp.summaryItems} ariaLabel="Resumen de validación CSV" />

              <PageSection
                variant="surface"
                title={imp.finalResult ? "Detalle procesado" : "2. Vista previa y validación"}
                description={
                  imp.finalResult
                    ? "Resumen fila por fila del lote procesado."
                    : "Revisá las filas detectadas. Al confirmar se importarán únicamente las filas válidas."
                }
                actions={
                  !imp.finalResult ? (
                    <ButtonGroup
                      align="end"
                      nowrap
                      actions={[
                        {
                          label:
                            imp.validCount > 0
                              ? `Importar ${imp.validCount} ${imp.validCount === 1 ? "alumno" : "alumnos"}`
                              : "Sin filas válidas",
                          icon: Upload,
                          onClick: imp.requestImport,
                          disabled: imp.validCount === 0 || imp.isImporting,
                          isLoading: imp.isImporting,
                          loadingLabel: "Importando...",
                        },
                      ]}
                    />
                  ) : undefined
                }
              >
                <FilterBar groups={imp.filterGroups} />
                <Table
                  columns={columns}
                  rows={imp.visibleRows}
                  rowKey={(r) => `${r.rowNumber}-${r.dni}-${r.email}`}
                  caption="Previsualización de importación de alumnos"
                  emptyMessage="No hay filas en el filtro seleccionado."
                />
              </PageSection>
            </Stack>
          )}
        </Stack>
      )}

      <ConfirmModal {...imp.confirmModal} />
    </Stack>
  );
}
