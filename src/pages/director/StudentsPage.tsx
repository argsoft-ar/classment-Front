import { useNavigate } from "react-router-dom";
import { Upload } from "lucide-react";
import { Header } from "../../components/Header/Header";
import { Breadcrumbs } from "../../components/Breadcrumbs/Breadcrumbs";
import { Stack } from "../../components/Stack/Stack";
import { Table, type TableColumn } from "../../components/Table/Table";
import { CellStack } from "../../components/CellStack/CellStack";
import { ButtonGroup } from "../../components/ButtonGroup/ButtonGroup";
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
      header: "Carrera",
      render: (s) =>
        s.careers[0] ? (
          <CellStack
            primary={s.careers[0].careerName}
            secondary={`Cohorte ${s.careers[0].cohortYear}`}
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
      render: (s) => (
        <ButtonGroup
          align="end"
          nowrap
          actions={[
            {
              label: "Historial",
              size: "sm",
              ariaLabel: `Historial (Día Cero) de ${s.firstName} ${s.lastName}`,
              onClick: () => goToHistory(s),
            },
            {
              label: "Editar",
              size: "sm",
              variant: "secondary",
              ariaLabel: `Editar a ${s.firstName} ${s.lastName}`,
              onClick: () => openEdit(s),
            },
            {
              label: s.status === "INVITED" ? "Activar" : "Clave",
              size: "sm",
              variant: "secondary",
              ariaLabel: `Restablecer contraseña de ${s.firstName} ${s.lastName}`,
              onClick: () => openPasswordReset(s),
            },
            ...(s.status !== "INVITED"
              ? [
                  {
                    label: s.status === "ACTIVE" ? "Desactivar" : "Reactivar",
                    size: "sm" as const,
                    variant: s.status === "ACTIVE" ? ("danger" as const) : ("secondary" as const),
                    ariaLabel: `${s.status === "ACTIVE" ? "Desactivar" : "Reactivar"} a ${s.firstName} ${s.lastName}`,
                    onClick: () => toggleStatus(s),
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
        items={[{ label: "Inicio", href: ROUTES.director.dashboard }, { label: "Alumnos" }]}
      />
      <Header
        title="Alumnos"
        subtitle="Legajos de alumnos, gestión de credenciales y carga de historial previo"
        actions={
          <ButtonGroup
            align="end"
            nowrap
            actions={[
              {
                label: "Importar CSV",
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
