import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { MoreVertical, type LucideIcon } from "lucide-react";
import styles from "./ActionMenu.module.css";

export interface ActionMenuItem {
  id: string;
  label: string;
  icon?: LucideIcon;
  onClick: () => void;
  variant?: "default" | "danger";
  disabled?: boolean;
  dividerBefore?: boolean;
}

export interface ActionMenuProps {
  items: ActionMenuItem[];
  label?: string;
  ariaLabel: string;
  size?: "sm" | "md";
  disabled?: boolean;
}

interface MenuCoords {
  top: number;
  left: number;
  openUp: boolean;
}

export function ActionMenu({
  items,
  label = "Más",
  ariaLabel,
  size = "sm",
  disabled = false,
}: ActionMenuProps) {
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords>({ top: 0, left: 0, openUp: false });

  useLayoutEffect(() => {
    if (!isOpen || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const estimatedHeight = items.length * 42 + 16;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
    const minMenuWidth = 196;
    const rawLeft = rect.right - minMenuWidth;
    const clampedLeft = Math.max(8, Math.min(rawLeft, window.innerWidth - minMenuWidth - 8));

    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: clampedLeft,
      openUp,
    });
  }, [isOpen, items.length]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (
        target &&
        (triggerRef.current?.contains(target) || menuRef.current?.contains(target))
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleViewportChange = () => setIsOpen(false);

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const firstEnabled = itemRefs.current.find((el) => el && !el.disabled);
    firstEnabled?.focus();
  }, [isOpen]);

  const handleMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const enabled = itemRefs.current.filter(
      (el): el is HTMLButtonElement => el !== null && !el.disabled,
    );
    if (enabled.length === 0) return;

    const currentIdx = enabled.findIndex((el) => el === document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      enabled[(currentIdx + 1) % enabled.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      enabled[(currentIdx - 1 + enabled.length) % enabled.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      enabled[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      enabled[enabled.length - 1]?.focus();
    } else if (event.key === "Tab") {
      setIsOpen(false);
    }
  };

  if (items.length === 0) return null;

  return (
    <div className={styles.root}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        aria-label={ariaLabel}
        className={`${styles.trigger} ${styles[`trigger--${size}`]}`}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <MoreVertical className={styles.triggerIcon} aria-hidden="true" />
        <span className={styles.triggerLabel}>{label}</span>
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={ariaLabel}
            className={`${styles.menu} ${coords.openUp ? styles.menuUp : ""}`.trim()}
            style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
            onKeyDown={handleMenuKeyDown}
          >
            {items.map((item, index) => {
              const Icon = item.icon;
              const showDivider =
                index > 0 && (item.dividerBefore || item.variant === "danger");
              return (
                <div key={item.id}>
                  {showDivider && <div className={styles.divider} role="separator" />}
                  <button
                    ref={(el) => {
                      itemRefs.current[index] = el;
                    }}
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    className={`${styles.item} ${
                      item.variant === "danger" ? styles.itemDanger : ""
                    }`.trim()}
                    onClick={() => {
                      setIsOpen(false);
                      item.onClick();
                    }}
                  >
                    {Icon && <Icon className={styles.itemIcon} aria-hidden="true" />}
                    <span>{item.label}</span>
                  </button>
                </div>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
}
