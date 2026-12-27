import { useNavigate } from "react-router-dom";
import { ClipboardList, Pencil, Trash2 } from "lucide-react";
import { Header } from "../../components/Header/Header";
import { Breadcrumbs } from "../../components/Breadcrumbs/Breadcrumbs";
import { Stack } from "../../components/Stack/Stack";
import { Tabs } from "../../components/Tabs/Tabs";
import { Table, type TableColumn } from "../../components/Table/Table";
import { CellStack } from "../../components/CellStack/CellStack";
import { Button } from "../../components/Button/Button";
import { ActionMenu } from "../../components/ActionMenu/ActionMenu";
import { Callout } from "../../components/Callout/Callout";
import { FilterBar } from "../../components/FilterBar/FilterBar";
import { Select } from "../../components/Select/Select";
import { StatusBadge } from "../../components/StatusBadge/StatusBadge";
import { PageSection } from "../../components/PageSection/PageSection";
import { PeriodCards } from "../../components/PeriodCards/PeriodCards";
import { InlineDateInput } from "../../components/InlineDateInput/InlineDateInput";
import { StickyActionBar } from "../../components/StickyActionBar/StickyActionBar";
import { FormModal } from "../../components/FormModal/FormModal";
import { ConfirmModal } from "../../components/ConfirmModal/ConfirmModal";
import { useAuth } from "../../hooks/useAuth";
import { usePeriodsPage } from "../../hooks/usePeriodsPage";
import { periodOptionLabel } from "../../hooks/useOfferingsManagement";
import { ROUTES } from "../../config/navigation.config";
import { RoleLevel } from "../../types/rbac.types";
import {
  formatOfferingEnrollmentCount,
  formatPeriodTitle,
  yearLabel,
} from "../../utils/labels.utils";
import type { IOffering } from "../../interfaces/offering.interface";

export function PeriodsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isPreceptor = user?.role === RoleLevel.PRECEPTOR;
  const page = usePeriodsPage();
  const { periods, offerings } = page;

  const offeringColumns: TableColumn<IOffering>[] = [
    {
      key: "subject",
      header: "Materia",
      render: (o) => {
        const careerName = o.subject.studyPlan?.career.name;
        const secondary = careerName
          ? `${careerName} · ${yearLabel(o.subject.yearLevel)}`
          : yearLabel(o.subject.yearLevel);
        return <CellStack primary={o.subject.name} secondary={secondary} />;
      },
    },
    {
      key: "period",
      header: "Período y fecha",
      render: (o) => (
        <Stack gap="xs">
          <CellStack primary={periodOptionLabel(o.period)} />
          {o.period.type === "FINAL" && (
            <InlineDateInput
              value={offerings.getDraftExamDate(o)}
              onChange={(val) => offerings.onExamDateChange(o, val)}
              ariaLabel={`Fecha y hora de mesa para ${o.subject.name}`}
              disabled={offerings.isSavingDates}
              isDirty={offerings.isDateDirty(o.id)}
            />
          )}
        </Stack>
      ),
    },
    {
      key: "teacher",
      header: "Docente",
      render: (o) =>
        o.teacher ? (
          `${o.teacher.lastName}, ${o.teacher.firstName}`
        ) : (
          <StatusBadge status="REGULARIZADA" label="Sin docente asignado" size="sm" />
        ),
    },
    {
      key: "enrolled",
      header: "Inscriptos",
      align: "center",
      nowrap: true,
      render: (o) => {
        const count = formatOfferingEnrollmentCount(o);
        return o.maxCapacity ? `${count} / ${o.maxCapacity}` : count;
      },
    },
    {
      key: "actions",
      header: "Acciones",
      align: "right",
      nowrap: true,
      render: (o) => (
        <Stack direction="row" gap="xs" align="center" justify="end">
          <Button
            label={isPreceptor ? "Ver acta" : "Cargar notas"}
            icon={ClipboardList}
            size="sm"
            variant="secondary"
            ariaLabel={
              isPreceptor
                ? `Ver acta de ${o.subject.name}`
                : `Cargar notas y ver acta de ${o.subject.name}`
            }
            onClick={() => navigate(ROUTES.director.offeringGrades(o.id))}
          />
          <ActionMenu
            ariaLabel={`Más acciones para ${o.subject.name}`}
            items={[
              {
                id: "edit",
                label: "Editar materia / mesa",
                icon: Pencil,
                onClick: () => offerings.openEdit(o),
              },
              {
                id: "delete",
                label: "Eliminar",
                icon: Trash2,
                variant: "danger",
                onClick: () => offerings.remove(o),
              },
            ]}
          />
        </Stack>
      ),
    },
  ];

  const selectedPeriodTitle = offerings.selectedFilterPeriod
    ? `Materias y mesas · ${formatPeriodTitle(offerings.selectedFilterPeriod)}`
    : "Materias y mesas";

  return (
    <Stack gap="lg">
      <Breadcrumbs
        items={[
          { label: "Inicio", href: ROUTES.director.dashboard },
          { label: "Inscripciones y mesas" },
        ]}
      />
      <Header
        title="Inscripciones y mesas"
        subtitle="Ventanas de inscripción a cursadas, turnos de examen final y actas de notas"
      />

      <Tabs
        tabs={page.tabs}
        activeId={page.activeTab}
        onChange={page.onTabChange}
        ariaLabel="Inscripciones y mesas"
      >
        {page.activeTab === "periods" ? (
          <PageSection
            title="Períodos de inscripción"
            description="Abrí o programá fechas de inscripción para cursadas y mesas de examen."
            actions={<Button label="Nuevo período" onClick={periods.openCreate} />}
          >
            <Stack gap="md">
              {periods.error && <Callout variant="danger" message={periods.error} />}
              <PeriodCards
                periods={periods.periods}
                isLoading={periods.isLoading}
                onViewOfferings={page.viewOfferings}
                onToggleActive={periods.toggleActive}
              />
            </Stack>
          </PageSection>
        ) : (
          <PageSection
            title={selectedPeriodTitle}
            description="Materias y mesas de examen ofrecidas, docente a cargo y planilla de calificaciones."
            actions={
              <Stack direction="row" gap="sm" align="end" wrap>
                <Select {...offerings.filter} />
                <Button label="Agregar materia / mesa" onClick={offerings.openCreate} />
              </Stack>
            }
          >
            <Stack gap="md">
              {offerings.error && <Callout variant="danger" message={offerings.error} />}
              <FilterBar groups={offerings.yearFilterGroups} />
              <Table
                columns={offeringColumns}
                rows={offerings.offerings}
                rowKey={(o) => o.id}
                isLoading={offerings.isLoading}
                caption="Materias y mesas por período"
                emptyMessage="No hay materias o mesas para los filtros seleccionados."
              />
            </Stack>
          </PageSection>
        )}
      </Tabs>

      <StickyActionBar
        visible={page.activeTab === "offerings" && offerings.dirtyDateCount > 0}
        message={`${offerings.dirtyDateCount} ${
          offerings.dirtyDateCount === 1
            ? "fecha de examen modificada"
            : "fechas de examen modificadas"
        } sin guardar`}
        actions={[
          {
            label: "Descartar",
            variant: "secondary",
            onClick: offerings.discardExamDates,
            disabled: offerings.isSavingDates,
          },
          {
            label: `Guardar fechas (${offerings.dirtyDateCount})`,
            onClick: () => void offerings.saveExamDates(),
            isLoading: offerings.isSavingDates,
            loadingLabel: "Guardando...",
          },
        ]}
      />

      <FormModal {...periods.formModal} />
      <FormModal {...offerings.formModal} />
      <ConfirmModal {...page.confirmModal} />
    </Stack>
  );
}
