import { Header } from "../../components/Header/Header";
import { Breadcrumbs } from "../../components/Breadcrumbs/Breadcrumbs";
import { Stack } from "../../components/Stack/Stack";
import { Table, type TableColumn } from "../../components/Table/Table";
import { Button } from "../../components/Button/Button";
import { ButtonGroup } from "../../components/ButtonGroup/ButtonGroup";
import { Callout } from "../../components/Callout/Callout";
import { FilterBar } from "../../components/FilterBar/FilterBar";
import { SearchInput } from "../../components/SearchInput/SearchInput";
import { StatusBadge } from "../../components/StatusBadge/StatusBadge";
import { FormModal } from "../../components/FormModal/FormModal";
import { ConfirmModal } from "../../components/ConfirmModal/ConfirmModal";
import { PasswordResetModal } from "../../components/PasswordResetModal/PasswordResetModal";
import { useStaffManagement } from "../../hooks/useStaffManagement";
import { ROUTES } from "../../config/navigation.config";
import { RoleLevel } from "../../types/rbac.types";
import { USER_STATUS_LABELS } from "../../utils/labels.utils";
import { USER_STATUS_BADGE } from "../../utils/status.utils";
import type { IUserPublic } from "../../interfaces/user.interface";

export function TeachersPage() {
  const staff = useStaffManagement({
    role: RoleLevel.DOCENTE,
    singularLabel: "docente",
  });

  const columns: TableColumn<IUserPublic>[] = [
    { key: "name", header: "Docente", render: (u) => `${u.lastName}, ${u.firstName}` },
    { key: "dni", header: "DNI", nowrap: true },
    { key: "email", header: "Email" },
    {
      key: "taughtOfferingsCount",
      header: "Ofertas",
      align: "center",
      nowrap: true,
      render: (u) => u.taughtOfferingsCount,
    },
    {
      key: "status",
      header: "Estado",
      nowrap: true,
      render: (u) => (
        <StatusBadge
          status={USER_STATUS_BADGE[u.status]}
          label={USER_STATUS_LABELS[u.status]}
          size="sm"
        />
      ),
    },
    {
      key: "actions",
      header: "Acciones",
      align: "right",
      nowrap: true,
      render: (u) => (
        <ButtonGroup
          align="end"
          nowrap
          actions={[
            {
              label: "Editar",
              size: "sm",
              variant: "secondary",
              ariaLabel: `Editar a ${u.firstName} ${u.lastName}`,
              onClick: () => staff.openEdit(u),
            },
            {
              label: u.status === "INVITED" ? "Activar" : "Clave",
              size: "sm",
              variant: u.status === "INVITED" ? "primary" : "secondary",
              ariaLabel: `Restablecer contraseña de ${u.firstName} ${u.lastName}`,
              onClick: () => staff.openPasswordReset(u),
            },
            ...(u.status !== "INVITED"
              ? [
                  {
                    label: u.status === "ACTIVE" ? "Desactivar" : "Reactivar",
                    size: "sm" as const,
                    variant: u.status === "ACTIVE" ? ("danger" as const) : ("secondary" as const),
                    ariaLabel: `${u.status === "ACTIVE" ? "Desactivar" : "Reactivar"} a ${u.firstName} ${u.lastName}`,
                    onClick: () => staff.toggleStatus(u),
                  },
                ]
              : []),
          ]}
        />
      ),
    },
  ];

  return (
    <Stack gap="lg">
      <Breadcrumbs
        items={[{ label: "Inicio", href: ROUTES.director.dashboard }, { label: "Docentes" }]}
      />
      <Header
        title="Docentes"
        subtitle="Alta, edición, credenciales y estado del cuerpo docente"
        actions={<Button label="Nuevo docente" onClick={staff.openCreate} />}
      />
      {staff.error && <Callout variant="danger" message={staff.error} />}
      <Stack direction="row" gap="md" align="center" justify="between" wrap>
        <SearchInput
          value={staff.search}
          onChange={staff.setSearch}
          placeholder="Buscar por nombre, apellido, DNI o email..."
          ariaLabel="Buscar docentes"
        />
        <FilterBar groups={staff.filterGroups} />
      </Stack>
      <Table
        columns={columns}
        rows={staff.users}
        rowKey={(u) => u.id}
        isLoading={staff.isLoading}
        caption="Listado de docentes"
        emptyMessage={
          staff.totalCount === 0
            ? "Todavía no hay docentes cargados."
            : "Ningún docente coincide con los filtros actuales."
        }
      />
      <FormModal {...staff.formModal} />
      <PasswordResetModal {...staff.passwordResetModal} />
      <ConfirmModal {...staff.confirmModal} />
    </Stack>
  );
}
