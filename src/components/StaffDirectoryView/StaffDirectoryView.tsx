import { Ban, CheckCircle2, KeyRound, Pencil } from "lucide-react";
import { Header } from "../Header/Header";
import { Breadcrumbs } from "../Breadcrumbs/Breadcrumbs";
import { Stack } from "../Stack/Stack";
import { Table, type TableColumn } from "../Table/Table";
import { CellStack } from "../CellStack/CellStack";
import { Button } from "../Button/Button";
import { ActionMenu, type ActionMenuItem } from "../ActionMenu/ActionMenu";
import { Callout } from "../Callout/Callout";
import { FilterBar } from "../FilterBar/FilterBar";
import { SearchInput } from "../SearchInput/SearchInput";
import { StatusBadge } from "../StatusBadge/StatusBadge";
import { FormModal } from "../FormModal/FormModal";
import { ConfirmModal } from "../ConfirmModal/ConfirmModal";
import { PasswordResetModal } from "../PasswordResetModal/PasswordResetModal";
import { useStaffManagement } from "../../hooks/useStaffManagement";
import { ROUTES } from "../../config/navigation.config";
import { USER_STATUS_LABELS } from "../../utils/labels.utils";
import { USER_STATUS_BADGE } from "../../utils/status.utils";
import type { IUserPublic } from "../../interfaces/user.interface";

export interface StaffDirectoryViewProps {
  breadcrumbLabel: string;
  title: string;
  subtitle: string;
  createLabel: string;
  nameColumnHeader: string;
  searchPlaceholder: string;
  searchAriaLabel: string;
  tableCaption: string;
  emptyMessage: string;
  emptyFilteredMessage: string;
  showOfferingsColumn?: boolean;
  preventSelfDeactivate?: boolean;
  staff: ReturnType<typeof useStaffManagement>;
}

export function StaffDirectoryView({
  breadcrumbLabel,
  title,
  subtitle,
  createLabel,
  nameColumnHeader,
  searchPlaceholder,
  searchAriaLabel,
  tableCaption,
  emptyMessage,
  emptyFilteredMessage,
  showOfferingsColumn = false,
  preventSelfDeactivate = false,
  staff,
}: StaffDirectoryViewProps) {
  const columns: TableColumn<IUserPublic>[] = [
    {
      key: "name",
      header: nameColumnHeader,
      render: (u) => (
        <CellStack
          primary={`${u.lastName}, ${u.firstName}`}
          secondary={`DNI ${u.dni} · ${u.email}`}
        />
      ),
    },
    ...(showOfferingsColumn
      ? [
          {
            key: "taughtOfferingsCount",
            header: "Materias / mesas",
            align: "center" as const,
            nowrap: true,
            render: (u: IUserPublic) => u.taughtOfferingsCount,
          },
        ]
      : []),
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
        const canToggle = !isInvited && (!preventSelfDeactivate || u.id !== staff.currentUserId);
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
        items={[{ label: "Inicio", href: ROUTES.director.dashboard }, { label: breadcrumbLabel }]}
      />
      <Header
        title={title}
        subtitle={subtitle}
        actions={<Button label={createLabel} onClick={staff.openCreate} />}
      />
      {staff.error && <Callout variant="danger" message={staff.error} />}
      <Stack direction="row" gap="md" align="center" justify="between" wrap>
        <SearchInput
          value={staff.search}
          onChange={staff.setSearch}
          placeholder={searchPlaceholder}
          ariaLabel={searchAriaLabel}
        />
        <FilterBar groups={staff.filterGroups} />
      </Stack>
      <Table
        columns={columns}
        rows={staff.users}
        rowKey={(u) => u.id}
        isLoading={staff.isLoading}
        caption={tableCaption}
        emptyMessage={staff.totalCount === 0 ? emptyMessage : emptyFilteredMessage}
      />
      <FormModal {...staff.formModal} />
      <PasswordResetModal {...staff.passwordResetModal} />
      <ConfirmModal {...staff.confirmModal} />
    </Stack>
  );
}
