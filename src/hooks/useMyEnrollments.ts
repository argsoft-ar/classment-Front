import { useCallback, useState } from "react";
import { useAsyncData } from "./useAsyncData";
import { useNotify } from "./useNotify";
import { useConfirm } from "./useConfirm";
import { enrollmentsService } from "../services/enrollments.service";
import { institutionService } from "../services/institution.service";
import { usersService } from "../services/users.service";
import { getErrorMessage } from "../utils/error.utils";
import type { IEnrollment } from "../interfaces/enrollment.interface";
import type { FilterBarGroup } from "../components/FilterBar/FilterBar";

type EnrollmentStatusFilter = "ALL" | "ACTIVA" | "CERRADA" | "BAJA";

export function useMyEnrollments() {
  const notify = useNotify();
  const confirm = useConfirm();
  const loader = useCallback(async () => {
    const [enrollments, institution, student] = await Promise.all([
      enrollmentsService.getMine(),
      institutionService.getConfig(),
      usersService.me(),
    ]);
    return { enrollments, institution, student };
  }, []);
  const { data, isLoading, error, reload } = useAsyncData(loader);
  const [statusFilter, setStatusFilter] = useState<EnrollmentStatusFilter>("ALL");
  const [receiptEnrollment, setReceiptEnrollment] = useState<IEnrollment | null>(null);

  const allEnrollments = data?.enrollments ?? [];
  const activeCount = allEnrollments.filter((e) => e.status === "ACTIVA").length;
  const closedCount = allEnrollments.filter((e) => e.status === "CERRADA").length;
  const droppedCount = allEnrollments.filter((e) => e.status === "BAJA").length;

  const filterGroups: FilterBarGroup[] =
    allEnrollments.length > 0
      ? [
          {
            id: "status",
            label: "Estado",
            value: statusFilter,
            onChange: (value: string) => setStatusFilter(value as EnrollmentStatusFilter),
            options: [
              { value: "ALL", label: "Todas", count: allEnrollments.length },
              { value: "ACTIVA", label: "Activas", count: activeCount },
              { value: "CERRADA", label: "Cerradas", count: closedCount },
              { value: "BAJA", label: "Dadas de baja", count: droppedCount },
            ],
          },
        ]
      : [];

  const enrollments =
    statusFilter === "ALL"
      ? allEnrollments
      : allEnrollments.filter((e) => e.status === statusFilter);

  const drop = (enrollment: IEnrollment) =>
    confirm.request({
      title: "Dar de baja",
      message: `¿Confirmás la baja de tu inscripción a ${enrollment.offering.subject.name}?`,
      confirmLabel: "Dar de baja",
      variant: "danger",
      onConfirm: async () => {
        try {
          await enrollmentsService.drop(enrollment.id);
          notify(`Baja registrada: ${enrollment.offering.subject.name}`, "success");
          reload();
        } catch (err) {
          notify(getErrorMessage(err, "No se pudo dar de baja."), "error", 6000);
        }
      },
    });

  return {
    enrollments,
    hasAny: allEnrollments.length > 0,
    filterGroups,
    isLoading: isLoading && !data,
    error,
    drop,
    canDrop: (enrollment: IEnrollment) => enrollment.status === "ACTIVA",
    canPrintReceipt: (enrollment: IEnrollment) => enrollment.status !== "BAJA",
    receiptEnrollment,
    institution: data?.institution,
    student: data?.student,
    openReceipt: (enrollment: IEnrollment) => setReceiptEnrollment(enrollment),
    closeReceipt: () => setReceiptEnrollment(null),
    confirmModal: confirm.modalProps,
  };
}
