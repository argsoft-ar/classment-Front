import { Ban, CheckCircle2, KeyRound, Pencil } from "lucide-react";
import { Header } from "../../components/Header/Header";
import { Breadcrumbs } from "../../components/Breadcrumbs/Breadcrumbs";
import { Stack } from "../../components/Stack/Stack";
import { Table, type TableColumn } from "../../components/Table/Table";
import { CellStack } from "../../components/CellStack/CellStack";
import { Button } from "../../components/Button/Button";
import { ActionMenu, type ActionMenuItem } from "../../components/ActionMenu/ActionMenu";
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

export function DirectorsPage() {
  const staff = useStaffManagement({
    role: RoleLevel.DIRECTIVO,
    singularLabel: "directivo",
  });

  const columns: TableColumn<IUserPublic>[] = [
    {
      key: "name",
      header: "Directivo",
      render: (u) => (
        <CellStack
          primary={`${u.lastName}, ${u.firstName}`}
          secondary={`DNI ${u.dni} · ${u.email}`}
        />
      ),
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
      render: (u) => {
        const isInvited = u.status === "INVITED";
        const canToggle = !isInvited && u.id !== staff.currentUserId;
        const menuItems: ActionMenuItem[] = [
          ...(isInvited
            ? [
                {
                  id: "edit",
                  label: "Editar datos",
                  icon: Pencil,
                  onClick: () => staff.openEdit(u),
                },
              ]
            : [
                {
                  id: "password",
                  label: "Cambiar clave",
                  icon: KeyRound,
                  onClick: () => staff.openPasswordReset(u),
                },
                ...(canToggle
                  ? [
                      {
                        id: "toggle-status",
                        label: u.status === "ACTIVE" ? "Desactivar cuenta" : "Reactivar cuenta",
                        icon: u.status === "ACTIVE" ? Ban : CheckCircle2,
                        variant: u.status === "ACTIVE" ? ("danger" as const) : ("default" as const),
                        dividerBefore: true,
                        onClick: () => staff.toggleStatus(u),
                      },
                    ]
                  : []),
              ]),
        ];

        return (
          <Stack direction="row" gap="xs" align="center" justify="end">
            {isInvited ? (
              <Button
                label="Crear clave"
                icon={KeyRound}
                size="sm"
                variant="primary"
                ariaLabel={`Crear clave para ${u.firstName} ${u.lastName}`}
                onClick={() => staff.openPasswordReset(u)}
              />
            ) : (
              <Button
                label="Editar"
                icon={Pencil}
                size="sm"
                variant="secondary"
                ariaLabel={`Editar a ${u.firstName} ${u.lastName}`}
                onClick={() => staff.openEdit(u)}
              />
            )}
            <ActionMenu
              ariaLabel={`Más acciones para ${u.firstName} ${u.lastName}`}
              items={menuItems}
            />
          </Stack>
        );
      },
    },
  ];

  return (
    <Stack gap="lg">
      <Breadcrumbs
        items={[
          { label: "Inicio", href: ROUTES.director.dashboard },
          { label: "Equipo directivo" },
        ]}
      />
      <Header
        title="Equipo directivo"
        subtitle="Cuentas con permisos de dirección y secretaría académica · Solo administrador principal"
        actions={<Button label="Nuevo directivo" onClick={staff.openCreate} />}
      />
      {staff.error && <Callout variant="danger" message={staff.error} />}
      <Stack direction="row" gap="md" align="center" justify="between" wrap>
        <SearchInput
          value={staff.search}
          onChange={staff.setSearch}
          placeholder="Buscar por nombre, apellido, DNI o email..."
          ariaLabel="Buscar directivos"
        />
        <FilterBar groups={staff.filterGroups} />
      </Stack>
      <Table
        columns={columns}
        rows={staff.users}
        rowKey={(u) => u.id}
        isLoading={staff.isLoading}
        caption="Listado de equipo directivo"
        emptyMessage={
          staff.totalCount === 0
            ? "Todavía no hay directivos cargados."
            : "Ningún directivo coincide con los filtros actuales."
        }
      />
      <FormModal {...staff.formModal} />
      <PasswordResetModal {...staff.passwordResetModal} />
      <ConfirmModal {...staff.confirmModal} />
    </Stack>
  );
}
