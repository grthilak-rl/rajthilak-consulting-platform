import { useEffect, useRef } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { getRole } from "../api/client";
import type { UserRole } from "../types";
import useTheme from "../hooks/useTheme";
import Logo from "./Logo";
import LogoutButton from "./LogoutButton";
import ThemeToggle from "./ThemeToggle";
import "./AdminLayout.css";

interface AdminTab {
  label: string;
  to: string;
  /** Paths that belong to this tab, including its detail and edit pages. */
  paths: string[];
  /** Keep in step with the allowedRoles of the matching routes in App.tsx. */
  roles: UserRole[];
  icon: string;
}

const TABS: AdminTab[] = [
  {
    label: "Dashboard",
    to: "/admin/dashboard",
    paths: ["/admin/dashboard", "/admin/requirements"],
    roles: ["admin"],
    icon: "M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z",
  },
  {
    label: "Manage Portfolio",
    to: "/admin/portfolio",
    paths: ["/admin/portfolio"],
    roles: ["admin", "editor"],
    icon: "M2 4h12M2 8h12M2 12h12",
  },
  {
    label: "Manage Site",
    to: "/admin/site",
    paths: ["/admin/site"],
    roles: ["admin", "editor"],
    icon: "M12.7 3.3a1 1 0 011.4 1.4l-8 8a1 1 0 01-.5.3l-2.5.6.6-2.5a1 1 0 01.3-.5l8-8z",
  },
  {
    label: "Manage Testimonials",
    to: "/admin/testimonials",
    paths: ["/admin/testimonials"],
    roles: ["admin"],
    icon: "M2 3h12v8H7l-3 3v-3H2z",
  },
  {
    label: "Manage Users",
    to: "/admin/users",
    paths: ["/admin/users"],
    roles: ["admin"],
    icon: "M8 7a3 3 0 100-6 3 3 0 000 6zM2 14a6 6 0 0112 0",
  },
];

export default function AdminLayout() {
  const { pathname } = useLocation();
  const role = getRole();
  const { theme, toggleTheme } = useTheme();
  const tabsRef = useRef<HTMLElement>(null);

  // On phones the tab bar scrolls sideways; keep the active tab centred in it.
  // Runs again once fonts load, since they change the tab widths.
  useEffect(() => {
    let cancelled = false;
    const showActiveTab = () => {
      const bar = tabsRef.current;
      const tab = bar?.querySelector(".admin-tab.active");
      if (cancelled || !bar || !tab) return;
      const barBox = bar.getBoundingClientRect();
      const tabBox = tab.getBoundingClientRect();
      bar.scrollLeft += tabBox.left + tabBox.width / 2 - (barBox.left + barBox.width / 2);
    };
    showActiveTab();
    document.fonts?.ready.then(showActiveTab);
    return () => {
      cancelled = true;
    };
  }, [pathname]);
  const tabs = TABS.filter((tab) => !role || tab.roles.includes(role));

  return (
    <div className="admin-layout">
      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <div className="admin-topbar-row">
            <Link to="/" className="admin-logo">
              <Logo variant="horizontal" className="admin-logo-full" />
              <Logo variant="mark" className="admin-logo-compact" />
            </Link>
            <div className="admin-topbar-actions">
              <LogoutButton />
              <ThemeToggle theme={theme} onToggle={toggleTheme} />
            </div>
          </div>
          <nav className="admin-tabs" ref={tabsRef} aria-label="Admin sections">
            {tabs.map((tab) => {
              const active = tab.paths.some((p) => pathname === p || pathname.startsWith(`${p}/`));
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  className={`admin-tab${active ? " active" : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d={tab.icon} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <Outlet />
    </div>
  );
}
