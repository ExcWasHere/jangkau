import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";

import { useSignOut } from "~/features/auth/session";
import { useT, type DictKey } from "~/i18n";
import { Megamendung } from "~/shared/ui/megamendung";
import { Wordmark } from "~/shared/ui/wordmark";

export type DashboardRole = "resident" | "distributor" | "admin";

type NavItem = {
  href: string;
  labelKey: DictKey;
  icon: string;
  /** Cocokkan tepat, bukan prefiks — `/dashboard` juga prefiks `/dashboard/penyalur`. */
  end?: boolean;
  badge?: number;
};

type NavGroup = { titleKey: DictKey; items: NavItem[] };

const ICON = {
  home: "M4 11l8-7 8 7v9a1 1 0 01-1 1h-5v-6H10v6H5a1 1 0 01-1-1v-9z",
  upload: "M12 5v14M5 12h14",
  search: "M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3",
  check: "M5 12l4 4 10-10",
  bell: "M6 9a6 6 0 1112 0c0 4 1.5 5.5 2 6H4c.5-.5 2-2 2-6zM10 20a2 2 0 004 0",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-6 8-6s8 2 8 6",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  wallet: "M3 7h18v12H3zM3 11h18M16 15h2",
  sliders: "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0",
} as const;

const STORAGE_KEY = "jangkau.sidebar.collapsed";

/**
 * Kerangka dasbor: sidebar yang bisa dilipat, tanpa navbar dan tanpa footer.
 *
 * Halaman dasbor adalah ruang kerja, bukan halaman pemasaran. Navbar kaca di
 * atasnya hanya memakan 80 px untuk enam tautan yang tidak relevan setelah
 * pengguna masuk, dan footer menambahkan tautan yang sama untuk kedua kalinya.
 * Yang dibutuhkan di sini adalah navigasi tetap di samping dan ruang penuh untuk
 * data.
 *
 * Status lipat disimpan di `localStorage` supaya pilihan pengguna bertahan antar
 * kunjungan; di ponsel sidebar selalu berupa laci, karena 260 px tidak muat di
 * layar 390 px.
 */
export function DashboardShell({
  role,
  displayName,
  children,
}: {
  role: DashboardRole;
  displayName: string;
  children: React.ReactNode;
}) {
  const { t } = useT();
  const { signOut, busy: signingOut } = useSignOut();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      // Penyimpanan diblokir: sidebar tetap bisa dipakai, hanya tidak diingat.
    }
  }, []);

  // Laci ponsel harus tertutup setelah berpindah halaman.
  useEffect(() => setDrawerOpen(false), [location.pathname]);

  function toggleCollapsed() {
    setCollapsed((current) => {
      const next = !current;
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        // diabaikan
      }
      return next;
    });
  }

  const groups: NavGroup[] = [
    {
      titleKey: "dash.groupMain",
      items: [
        { href: "/dashboard", labelKey: "dash.title", icon: ICON.home, end: true },
        { href: "/dashboard/unggah", labelKey: "nav.upload", icon: ICON.upload },
        { href: "/cari", labelKey: "landing.allTitle", icon: ICON.search },
      ],
    },
    {
      titleKey: "dash.groupActivity",
      items: [
        { href: "/dashboard/konfirmasi", labelKey: "funds.taskTitle", icon: ICON.check },
        { href: "/dashboard/notifikasi", labelKey: "notifications.title", icon: ICON.bell },
        { href: "/dashboard/profil", labelKey: "shell.navProfile", icon: ICON.user },
      ],
    },
  ];

  if (role === "distributor") {
    groups.push({
      titleKey: "dash.groupDistributor",
      items: [
        { href: "/dashboard/penyalur", labelKey: "dash.verifyTitle", icon: ICON.shield },
        { href: "/dashboard/pencairan", labelKey: "funds.title", icon: ICON.wallet },
      ],
    });
  }

  if (role === "admin") {
    groups.push({
      titleKey: "dash.groupAdmin",
      items: [{ href: "/dashboard/admin", labelKey: "dash.adminQueue", icon: ICON.sliders }],
    });
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className={`flex h-16 shrink-0 items-center gap-2 px-4 ${collapsed ? "justify-center px-2" : ""}`}>
        {collapsed ? (
          <Link to="/dashboard" aria-label="Jangkau" className="text-[20px] font-extrabold tracking-[-0.03em]">
            J<span className="text-brand">.</span>
          </Link>
        ) : (
          <Wordmark />
        )}
      </div>

      <nav aria-label={t("dash.title")} className="no-scrollbar flex-1 overflow-y-auto px-2 pb-4">
        {groups.map((group) => (
          <div key={group.titleKey} className="mb-4">
            {!collapsed && (
              <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-subtle">
                {t(group.titleKey)}
              </p>
            )}
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <NavLink
                    to={item.href}
                    end={item.end}
                    title={collapsed ? t(item.labelKey) : undefined}
                    className={({ isActive }) =>
                      `group relative flex h-10 items-center gap-3 rounded-[var(--radius-md)] px-3 text-[13.5px] transition-colors ${
                        isActive
                          ? "bg-brand-soft font-semibold text-brand-text"
                          : "text-muted hover:bg-surface-2 hover:text-ink"
                      } ${collapsed ? "justify-center px-0" : ""}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && !collapsed && (
                          <span
                            aria-hidden
                            className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-brand"
                          />
                        )}
                        <svg
                          aria-hidden
                          viewBox="0 0 24 24"
                          className="h-[18px] w-[18px] shrink-0"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d={item.icon} />
                        </svg>
                        {!collapsed && <span className="truncate">{t(item.labelKey)}</span>}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-line p-2">
        <div className={`flex items-center gap-2 rounded-[var(--radius-md)] p-2 ${collapsed ? "justify-center" : ""}`}>
          <span
            aria-hidden
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[13px] font-bold text-ink"
          >
            {displayName.slice(0, 1)}
          </span>
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold text-ink">{displayName}</span>
              <span className="block truncate text-[11px] text-subtle">{t(`dash.role${ROLE_SUFFIX[role]}`)}</span>
            </span>
          )}
        </div>

        <div className={`mt-1 flex gap-1 ${collapsed ? "flex-col items-center" : ""}`}>
          <button
            type="button"
            onClick={() => void signOut()}
            disabled={signingOut}
            aria-label={t("nav.signOut")}
            title={t("nav.signOut")}
            className={`flex h-9 items-center gap-2 rounded-[var(--radius-md)] px-3 text-[12.5px] font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-danger disabled:opacity-45 ${
              collapsed ? "w-9 justify-center px-0" : "flex-1"
            }`}
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 17l5-5-5-5M20 12H9M12 3H6a2 2 0 00-2 2v14a2 2 0 002 2h6" />
            </svg>
            {!collapsed && t("nav.signOut")}
          </button>

          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? t("dash.expandSidebar") : t("dash.collapseSidebar")}
            title={collapsed ? t("dash.expandSidebar") : t("dash.collapseSidebar")}
            className="hidden h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-muted transition-colors hover:bg-surface-2 hover:text-ink lg:flex"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              {collapsed ? <path d="M9 6l6 6-6 6" /> : <path d="M15 6l-6 6 6 6" />}
            </svg>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-canvas">
      {/* ------------------------------------------------------- sidebar tetap */}
      <aside
        className={`fixed inset-y-0 left-0 z-[var(--z-header)] hidden border-r border-line bg-surface transition-[width] duration-200 lg:block ${
          collapsed ? "w-[76px]" : "w-[248px]"
        }`}
      >
        {sidebar}
      </aside>

      {/* --------------------------------------------------------- laci ponsel */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[var(--z-sheet)] lg:hidden">
          <button
            type="button"
            aria-label={t("nav.closeMenu")}
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-[var(--color-overlay)]"
          />
          <div className="absolute inset-y-0 left-0 w-[268px] border-r border-line bg-surface">
            {sidebar}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- konten */}
      <div className={`transition-[padding] duration-200 ${collapsed ? "lg:pl-[76px]" : "lg:pl-[248px]"}`}>
        {/* Bar tipis ponsel: hanya menu dan judul, bukan navbar pemasaran. */}
        <div className="sticky top-0 z-[var(--z-chips)] flex h-14 items-center gap-2 border-b border-line bg-canvas/95 px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label={t("nav.openMenu")}
            className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <Wordmark />
        </div>

        <main className="relative mx-auto w-full max-w-[1100px] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          <Megamendung opacity={0.03} size={320} className="pointer-events-none absolute inset-0 -z-10" />
          {children}
        </main>
      </div>
    </div>
  );
}

const ROLE_SUFFIX = {
  resident: "Resident",
  distributor: "Distributor",
  admin: "Admin",
} as const;
