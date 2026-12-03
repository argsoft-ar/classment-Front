import type { ReactNode } from "react";
import { Navbar } from "../Navbar/Navbar";
import { Footer } from "../Footer/Footer";
import { useAuth } from "../../hooks/useAuth";
import { ROUTES, getNavItems } from "../../config/navigation.config";
import { ROLE_LABELS, RoleLevel, isValidRole } from "../../types/rbac.types";
import { formatUserFullName, getUserInitials } from "../../utils/user.utils";
import styles from "./Layout.module.css";

interface LayoutProps {
  children: ReactNode;
}

/** Authenticated shell: role-driven navbar + content + footer. */
export function Layout({ children }: LayoutProps) {
  const { user, profile, institution, logout } = useAuth();
  const role = user?.role ?? "";
  const compactMobileNav =
    role === RoleLevel.ALUMNO || role === RoleLevel.DOCENTE;

  const displayName = profile
    ? formatUserFullName(profile)
    : (user?.email ?? "");
  const initials = getUserInitials(
    profile?.firstName,
    profile?.lastName,
    user?.email,
  );

  return (
    <div
      className={`${styles.layout} ${
        compactMobileNav ? styles.layoutWithBottomNav : ""
      }`.trim()}
    >
      <Navbar
        title="Classment"
        institutionName={institution?.name}
        userName={displayName}
        userInitials={initials}
        role={isValidRole(role) ? ROLE_LABELS[role] : ""}
        items={getNavItems(role)}
        accountTo={ROUTES.account}
        compactMobileNav={compactMobileNav}
        onLogout={logout}
      />
      <main className={styles.main}>{children}</main>
      <Footer appName={institution?.name ?? "Classment"} version="0.1.0" />
    </div>
  );
}
