import { StaffDirectoryView } from "../../components/StaffDirectoryView/StaffDirectoryView";
import { useStaffManagement } from "../../hooks/useStaffManagement";
import { RoleLevel } from "../../types/rbac.types";

export function DirectorsPage() {
  const staff = useStaffManagement({
    role: RoleLevel.DIRECTIVO,
    singularLabel: "directivo",
  });

  return (
    <StaffDirectoryView
      breadcrumbLabel="Equipo directivo"
      title="Equipo directivo"
      subtitle="Cuentas con permisos de dirección y secretaría académica · Solo administrador principal"
      createLabel="Nuevo directivo"
      nameColumnHeader="Directivo"
      searchPlaceholder="Buscar por nombre, apellido, DNI o email..."
      searchAriaLabel="Buscar directivos"
      tableCaption="Listado de equipo directivo"
      emptyMessage="Todavía no hay directivos cargados."
      emptyFilteredMessage="Ningún directivo coincide con los filtros actuales."
      preventSelfDeactivate
      staff={staff}
    />
  );
}
