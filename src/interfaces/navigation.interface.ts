import type { LucideIcon } from "lucide-react";

/** One entry of the sidebar navigation. */
export interface NavbarItem {
  label: string;
  /** Short label used in compact mobile bottom navigation when space is tight. */
  mobileLabel?: string;
  to: string;
  /** Lucide icon component rendered before the label (decorative). */
  icon: LucideIcon;
  /** Active only on exact match (for index routes). */
  end?: boolean;
  /** Optional grouping header for multi-section sidebars. */
  section?: string;
}
