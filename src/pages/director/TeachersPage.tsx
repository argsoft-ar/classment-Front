import { StaffDirectoryView } from "../../components/StaffDirectoryView/StaffDirectoryView";
import { useStaffManagement } from "../../hooks/useStaffManagement";
import { RoleLevel } from "../../types/rbac.types";

export function TeachersPage() {
  const staff = useStaffManagement({
    role: RoleLevel.DOCENTE,
    singularLabel: "docente",
  });

  return (
    <StaffDirectoryView
      breadcrumbLabel="Docentes"
      title="Docentes"
      subtitle="Alta, edición, creación de claves y estado del cuerpo docente"
      createLabel="Nuevo docente"
      nameColumnHeader="Docente"
      searchPlaceholder="Buscar por nombre, apellido, DNI o email..."
      searchAriaLabel="Buscar docentes"
      tableCaption="Listado de docentes"
      emptyMessage="Todavía no hay docentes cargados."
      emptyFilteredMessage="Ningún docente coincide con los filtros actuales."
      showOfferingsColumn
      staff={staff}
    />
  );
}
