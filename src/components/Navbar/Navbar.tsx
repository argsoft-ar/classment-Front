import { useId } from "react";
import { NavLink } from "react-router-dom";
import { GraduationCap, LogOut, Menu, UserCog, X } from "lucide-react";
import { useDrawer } from "../../hooks/useDrawer";
import type { NavbarItem } from "../../interfaces/navigation.interface";
import styles from "./Navbar.module.css";

export type { NavbarItem } from "../../interfaces/navigation.interface";

export interface NavbarProps {
  /** Brand text shown next to the logo. */
  title: string;
  /** Optional institution name displayed beneath the brand. */
  institutionName?: string;
  /** Display name of the signed-in user (e.g. full name). */
  userName: string;
  /** Initials shown in the avatar badge. */
  userInitials?: string;
  /** Human-readable role label. */
  role: string;
  items: NavbarItem[];
  /** Route to the user's own account/security page. */
  accountTo?: string;
  accountLabel?: string;
  /** Enables a fixed bottom mobile navigation bar for compact roles (Alumno / Docente). */
  compactMobileNav?: boolean;
  onLogout: () => void;
  logoutLabel?: string;
  /** Accessible name of the navigation landmark. */
  ariaLabel?: string;
}

interface NavSectionGroup {
  section: string | null;
  items: NavbarItem[];
}

function groupNavItems(items: NavbarItem[]): NavSectionGroup[] {
  const groups: NavSectionGroup[] = [];
  for (const item of items) {
    const key = item.section ?? null;
    const last = groups[groups.length - 1];
    if (last && last.section === key) {
      last.items.push(item);
    } else {
      groups.push({ section: key, items: [item] });
    }
  }
  return groups;
}

export function Navbar({
  title,
  institutionName,
  userName,
  userInitials,
  role,
  items,
  accountTo,
  accountLabel = "Mi cuenta",
  compactMobileNav = false,
  onLogout,
  logoutLabel = "Cerrar sesión",
  ariaLabel = "Navegación principal",
}: NavbarProps) {
  const sidebarId = useId();
  const { isOpen, close, toggle, drawerRef, toggleRef } = useDrawer({
    bodyLockClassName: styles.bodyLocked,
  });

  const groups = groupNavItems(items);
  const mobileBottomItems: NavbarItem[] = compactMobileNav
    ? items.length <= 1 && accountTo
      ? [
          ...items,
          { label: accountLabel, to: accountTo, icon: UserCog },
        ]
      : items
    : [];

  return (
    <>
      <div className={styles.topbar}>
        {!compactMobileNav && (
          <button
            ref={toggleRef}
            type="button"
            className={styles.menuToggle}
            aria-expanded={isOpen}
            aria-controls={sidebarId}
            aria-label={isOpen ? "Cerrar menú" : "Abrir menú"}
            onClick={toggle}
          >
            {isOpen ? <X aria-hidden="true" size={22} /> : <Menu aria-hidden="true" size={22} />}
          </button>
        )}

        <div className={styles.topbarBrand}>
          <GraduationCap aria-hidden="true" className={styles.logo} size={22} />
          <div className={styles.brandText}>
            <span className={styles.title}>{title}</span>
            {institutionName && (
              <span className={styles.institutionSubtitle} title={institutionName}>
                {institutionName}
              </span>
            )}
          </div>
        </div>

        {compactMobileNav && (
          <div className={styles.topbarQuickActions}>
            {accountTo && (
              <NavLink
                to={accountTo}
                className={({ isActive }) =>
                  `${styles.topbarIconLink} ${isActive ? styles.topbarIconLinkActive : ""}`.trim()
                }
                aria-label={accountLabel}
                title={accountLabel}
              >
                <UserCog aria-hidden="true" size={18} />
              </NavLink>
            )}
            <button
              type="button"
              className={styles.topbarLogoutBtn}
              onClick={onLogout}
              aria-label={logoutLabel}
              title={logoutLabel}
            >
              <LogOut aria-hidden="true" size={18} />
            </button>
          </div>
        )}
      </div>

      {!compactMobileNav && (
        <div
          className={`${styles.backdrop} ${isOpen ? styles.backdropVisible : ""}`.trim()}
          aria-hidden="true"
          onClick={close}
        />
      )}

      <aside
        id={sidebarId}
        ref={drawerRef}
        className={`${styles.sidebar} ${isOpen ? styles.sidebarOpen : ""}`.trim()}
      >
        <div className={styles.brand}>
          <GraduationCap aria-hidden="true" className={styles.logo} size={26} />
          <div className={styles.brandText}>
            <span className={styles.title}>{title}</span>
            {institutionName && (
              <span className={styles.institutionSubtitle} title={institutionName}>
                {institutionName}
              </span>
            )}
          </div>
        </div>

        <nav className={styles.nav} aria-label={ariaLabel}>
          <div className={styles.sections}>
            {groups.map((group, idx) => (
              <div key={group.section ?? `group-${idx}`} className={styles.sectionBlock}>
                {group.section && (
                  <p className={styles.sectionLabel}>{group.section}</p>
                )}
                <ul className={styles.links}>
                  {group.items.map(({ to, end, label, icon: Icon }) => (
                    <li key={to}>
                      <NavLink
                        to={to}
                        end={end}
                        onClick={close}
                        className={({ isActive }) =>
                          `${styles.link} ${isActive ? styles.linkActive : ""}`.trim()
                        }
                      >
                        <Icon aria-hidden="true" className={styles.linkIcon} size={18} />
                        <span className={styles.linkLabel}>{label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>

        <div className={styles.userSection}>
          <div className={styles.userRow}>
            {userInitials && (
              <span className={styles.avatar} aria-hidden="true">
                {userInitials}
              </span>
            )}
            <div className={styles.userInfo}>
              <span className={styles.userName} title={userName}>
                {userName}
              </span>
              {role && <span className={styles.userRole}>{role}</span>}
            </div>
          </div>

          {accountTo && (
            <NavLink
              to={accountTo}
              onClick={close}
              className={({ isActive }) =>
                `${styles.accountLink} ${isActive ? styles.accountLinkActive : ""}`.trim()
              }
            >
              <UserCog aria-hidden="true" size={16} />
              <span>{accountLabel}</span>
            </NavLink>
          )}
          <button className={styles.logoutBtn} onClick={onLogout} type="button">
            <LogOut aria-hidden="true" size={16} />
            <span>{logoutLabel}</span>
          </button>
        </div>
      </aside>

      {compactMobileNav && mobileBottomItems.length > 0 && (
        <nav className={styles.bottomNav} aria-label="Acceso rápido móvil">
          {mobileBottomItems.map(({ to, end, label, mobileLabel, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `${styles.bottomNavItem} ${isActive ? styles.bottomNavItemActive : ""}`.trim()
              }
            >
              <Icon aria-hidden="true" size={20} />
              <span className={styles.bottomNavLabel}>{mobileLabel ?? label}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </>
  );
}
