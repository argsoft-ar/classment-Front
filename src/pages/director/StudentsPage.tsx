import { useNavigate } from "react-router-dom";
import { Ban, BookOpen, CheckCircle2, KeyRound, Pencil, Upload } from "lucide-react";
import { Header } from "../../components/Header/Header";
import { Breadcrumbs } from "../../components/Breadcrumbs/Breadcrumbs";
import { Stack } from "../../components/Stack/Stack";
import { Table, type TableColumn } from "../../components/Table/Table";
import { CellStack } from "../../components/CellStack/CellStack";
import { Button } from "../../components/Button/Button";
import { ButtonGroup } from "../../components/ButtonGroup/ButtonGroup";
import { ActionMenu, type ActionMenuItem } from "../../components/ActionMenu/ActionMenu";
import { Callout } from "../../components/Callout/Callout";
import { FilterBar } from "../../components/FilterBar/FilterBar";
import { SearchInput } from "../../components/SearchInput/SearchInput";
import { StatusBadge } from "../../components/StatusBadge/StatusBadge";
import { FormModal } from "../../components/FormModal/FormModal";
import { ConfirmModal } from "../../components/ConfirmModal/ConfirmModal";
import { PasswordResetModal } from "../../components/PasswordResetModal/PasswordResetModal";
import { useStudentsManagement } from "../../hooks/useStudentsManagement";
import { ROUTES } from "../../config/navigation.config";
import { USER_STATUS_LABELS } from "../../utils/labels.utils";
import { USER_STATUS_BADGE } from "../../utils/status.utils";
import type { IUserPublic } from "../../interfaces/user.interface";

export function StudentsPage() {
  const navigate = useNavigate();
  const {
    students,
    totalCount,
    isLoading,
    error,
    search,
    setSearch,
    filterGroups,
    openCreate,
    openEdit,
    openPasswordReset,
    toggleStatus,
    goToHistory,
    formModal,
    passwordResetModal,
    confirmModal,
  } = useStudentsManagement();

  const columns: TableColumn<IUserPublic>[] = [
    {
      key: "name",
      header: "Alumno",
      render: (s) => (
        <CellStack
          primary={`${s.lastName}, ${s.firstName}`}
          secondary={`DNI ${s.dni} · ${s.email}`}
        />
      ),
    },
    {
      key: "career",
      header: "Carrera e ingreso",
      render: (s) =>
        s.careers[0] ? (
          <CellStack
            primary={s.careers[0].careerName}
            secondary={`Año de ingreso ${s.careers[0].cohortYear}`}
          />
        ) : (
          "—"
        ),
    },
    {
      key: "status",
      header: "Estado",
      nowrap: true,
      render: (s) => (
        <StatusBadge
          status={USER_STATUS_BADGE[s.status]}
          label={USER_STATUS_LABELS[s.status]}
          size="sm"
        />
      ),
    },
    {
      key: "actions",
      header: "Acciones",
      align: "right",
      nowrap: true,
      render: (s) => {
        const isInvited = s.status === "INVITED";
        const menuItems: ActionMenuItem[] = [
          ...(isInvited
            ? [
                {
                  id: "history",
                  label: "Historial académico",
                  icon: BookOpen,
                  onClick: () => goToHistory(s),
                },
              ]
            : []),
          {
            id: "edit",
            label: "Editar datos",
            icon: Pencil,
            onClick: () => openEdit(s),
          },
          ...(!isInvited
            ? [
                {
                  id: "password",
                  label: "Cambiar clave",
                  icon: KeyRound,
                  onClick: () => openPasswordReset(s),
                },
                {
                  id: "toggle-status",
                  label: s.status === "ACTIVE" ? "Desactivar cuenta" : "Reactivar cuenta",
                  icon: s.status === "ACTIVE" ? Ban : CheckCircle2,
                  variant: s.status === "ACTIVE" ? ("danger" as const) : ("default" as const),
                  dividerBefore: true,
                  onClick: () => toggleStatus(s),
                },
              ]
            : []),
        ];

        return (
          <Stack direction="row" gap="xs" align="center" justify="end">
            {isInvited ? (
              <Button
                label="Crear clave"
                icon={KeyRound}
                size="sm"
                variant="primary"
                ariaLabel={`Crear clave para ${s.firstName} ${s.lastName}`}
                onClick={() => openPasswordReset(s)}
              />
            ) : (
              <Button
                label="Historial"
                icon={BookOpen}
                size="sm"
                variant="secondary"
                ariaLabel={`Historial académico de ${s.firstName} ${s.lastName}`}
                onClick={() => goToHistory(s)}
              />
            )}
            <ActionMenu
              ariaLabel={`Más acciones para ${s.firstName} ${s.lastName}`}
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
        items={[{ label: "Inicio", href: ROUTES.director.dashboard }, { label: "Alumnos" }]}
      />
      <Header
        title="Alumnos"
        subtitle="Legajos, creación de claves e historial académico de materias previas"
        actions={
          <ButtonGroup
            align="end"
            nowrap
            actions={[
              {
                label: "Importar desde Excel (CSV)",
                icon: Upload,
                variant: "secondary",
                onClick: () => navigate(ROUTES.director.studentImport),
              },
              {
                label: "Nuevo alumno",
                onClick: openCreate,
              },
            ]}
          />
        }
      />
      {error && <Callout variant="danger" message={error} />}
      <Stack direction="row" gap="md" align="center" justify="between" wrap>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar por nombre, apellido, DNI o email..."
          ariaLabel="Buscar alumnos"
        />
        <FilterBar groups={filterGroups} />
      </Stack>
      <Table
        columns={columns}
        rows={students}
        rowKey={(s) => s.id}
        isLoading={isLoading}
        caption="Listado de alumnos"
        emptyMessage={
          totalCount === 0
            ? "Todavía no hay alumnos cargados."
            : "Ningún alumno coincide con los filtros actuales."
        }
      />
      <FormModal {...formModal} />
      <PasswordResetModal {...passwordResetModal} />
      <ConfirmModal {...confirmModal} />
    </Stack>
  );
}
