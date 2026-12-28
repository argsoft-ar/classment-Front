import { Printer } from "lucide-react";
import { Header } from "../../components/Header/Header";
import { Stack } from "../../components/Stack/Stack";
import { Callout } from "../../components/Callout/Callout";
import { FilterBar } from "../../components/FilterBar/FilterBar";
import { Table, type TableColumn } from "../../components/Table/Table";
import { CellStack } from "../../components/CellStack/CellStack";
import { StatusBadge } from "../../components/StatusBadge/StatusBadge";
import { ButtonGroup } from "../../components/ButtonGroup/ButtonGroup";
import { ConfirmModal } from "../../components/ConfirmModal/ConfirmModal";
import { PrintPreviewModal } from "../../components/PrintPreviewModal/PrintPreviewModal";
import { EnrollmentReceiptDocument } from "../../components/PrintDocuments/EnrollmentReceiptDocument";
import { useMyEnrollments } from "../../hooks/useMyEnrollments";
import { formatDateTime } from "../../utils/date.utils";
import {
  MODALITY_LABELS,
  PERIOD_TYPE_LABELS,
  formatEnrollmentResultLabel,
  formatGrade,
} from "../../utils/labels.utils";
import type { IEnrollment } from "../../interfaces/enrollment.interface";

export function MyEnrollmentsPage() {
  const {
    enrollments,
    hasAny,
    filterGroups,
    isLoading,
    error,
    drop,
    canDrop,
    canPrintReceipt,
    receiptEnrollment,
    institution,
    student,
    openReceipt,
    closeReceipt,
    confirmModal,
  } = useMyEnrollments();

  const columns: TableColumn<IEnrollment>[] = [
    {
      key: "subject",
      header: "Materia y período",
      render: (e) => (
        <CellStack primary={e.offering.subject.name} secondary={e.offering.period.name} />
      ),
    },
    {
      key: "instance",
      header: "Instancia y fecha",
      nowrap: true,
      render: (e) => (
        <CellStack
          primary={
            e.offering.period.type === "FINAL"
              ? `Mesa de final · ${MODALITY_LABELS[e.modality]}`
              : PERIOD_TYPE_LABELS[e.offering.period.type]
          }
          secondary={e.offering.examDate ? `Examen: ${formatDateTime(e.offering.examDate)}` : undefined}
        />
      ),
    },
    {
      key: "status",
      header: "Estado",
      nowrap: true,
      render: (e) => <StatusBadge status={e.status} size="sm" />,
    },
    {
      key: "evaluation",
      header: "Nota / Resultado",
      render: (e) => {
        const isCursada = e.offering.period.type === "CURSADA";
        const partialParts: string[] = [];
        if (isCursada) {
          if (e.firstTermGrade !== null) {
            partialParts.push(`1°C: ${formatGrade(e.firstTermGrade)}`);
          }
          if (e.secondTermGrade !== null) {
            partialParts.push(`2°C: ${formatGrade(e.secondTermGrade)}`);
          }
          if (e.attendancePercent !== null) {
            partialParts.push(`Asist.: ${e.attendancePercent}%`);
          }
        }
        const partialSummary = partialParts.length > 0 ? partialParts.join(" · ") : undefined;

        if (e.result) {
          const resultLabel = formatEnrollmentResultLabel(e.result, e.offering.period.type);
          const badgeLabel =
            e.grade !== null ? `${resultLabel} · Nota ${formatGrade(e.grade)}` : resultLabel;
          return (
            <Stack gap="xs">
              <StatusBadge status={e.result} label={badgeLabel} size="sm" />
              {partialSummary && <CellStack secondary={partialSummary} />}
            </Stack>
          );
        }

        if (partialSummary) {
          return <CellStack primary="En curso" secondary={partialSummary} />;
        }

        return "Pendiente";
      },
    },
    {
      key: "actions",
      header: "Acciones",
      align: "right",
      nowrap: true,
      render: (e) => {
        const actions = [
          ...(canPrintReceipt(e)
            ? [
                {
                  label: "Comprobante",
                  icon: Printer,
                  size: "sm" as const,
                  variant: "secondary" as const,
                  ariaLabel: `Imprimir comprobante de ${e.offering.subject.name}`,
                  onClick: () => openReceipt(e),
                },
              ]
            : []),
          ...(canDrop(e)
            ? [
                {
                  label: "Dar de baja",
                  size: "sm" as const,
                  variant: "danger" as const,
                  ariaLabel: `Dar de baja ${e.offering.subject.name}`,
                  onClick: () => drop(e),
                },
              ]
            : []),
        ];
        return actions.length > 0 ? <ButtonGroup align="end" nowrap actions={actions} /> : "—";
      },
    },
  ];

  return (
    <Stack gap="lg">
      <Header
        title="Mis comprobantes"
        subtitle="Inscripciones activas, comprobantes para imprimir y calificaciones finales"
      />
      {error && <Callout variant="danger" message={error} />}
      {hasAny && <FilterBar groups={filterGroups} />}
      <Table
        columns={columns}
        rows={enrollments}
        rowKey={(e) => e.id}
        isLoading={isLoading}
        caption="Mis comprobantes de inscripción"
        emptyMessage={
          hasAny
            ? "No hay inscripciones con el estado seleccionado."
            : "Todavía no te anotaste a ninguna cursada o mesa."
        }
      />
      <ConfirmModal {...confirmModal} />
      <PrintPreviewModal
        isOpen={receiptEnrollment !== null}
        title="Vista previa — Comprobante de Inscripción"
        onClose={closeReceipt}
      >
        {receiptEnrollment && (
          <EnrollmentReceiptDocument
            enrollment={receiptEnrollment}
            student={student}
            institution={institution}
          />
        )}
      </PrintPreviewModal>
    </Stack>
  );
}
