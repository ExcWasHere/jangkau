import { NavLink } from "react-router";

import { useT } from "~/i18n";

/**
 * Navigasi bawah untuk pengguna login di ponsel (design.md §4.2).
 *
 * Empat tujuan saja: Beranda, Cari, Unggah, Profil. Unggah ditonjolkan karena
 * itu aksi utama produk ini, dan di ponsel navbar atas menyisakan ruang untuk
 * wordmark dan lonceng saja.
 */
const ITEMS = [
  {
    to: "/",
    end: true,
    key: "shell.navHome",
    icon: "M4 11l8-7 8 7v9a1 1 0 01-1 1h-5v-6H10v6H5a1 1 0 01-1-1v-9z",
  },
  {
    to: "/cari",
    end: false,
    key: "shell.navSearch",
    icon: "M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3",
  },
  {
    to: "/dashboard/unggah",
    end: false,
    key: "nav.upload",
    icon: "M12 5v14M5 12h14",
  },
  {
    to: "/dashboard/profil",
    end: false,
    key: "shell.navProfile",
    icon: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-6 8-6s8 2 8 6",
  },
] as const;

export function BottomBar() {
  const { t } = useT();

  return (
    <nav
      aria-label={t("shell.navHome")}
      /*
       * Latar pekat, bukan `bg-canvas/95`: sisa 5% transparansi cukup untuk
       * membuat tombol di belakangnya terbaca menembus bar dan tampak seperti
       * label yang bertumpuk. Bar ini menutupi konten, jadi ia tidak butuh
       * transparansi apa pun.
       */
      className="fixed inset-x-0 bottom-0 z-[var(--z-header)] border-t border-line bg-canvas pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto flex h-14 max-w-[var(--w-content)] items-stretch">
        {ITEMS.map((item) => (
          <li key={item.to} className="flex-1">
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                  isActive ? "text-brand-text" : "text-muted"
                }`
              }
            >
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={item.icon} />
              </svg>
              {t(item.key)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
