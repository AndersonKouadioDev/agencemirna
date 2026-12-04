"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, Home, Inbox, LayoutDashboard, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { AdminSidebarNav } from "./admin-sidebar-nav";

/**
 * Barre de navigation du bas, sur téléphone et tablette (moins de 1280 px).
 *
 * L'admin s'utilise debout, tablette en main, pour les états des lieux : les
 * quatre écrans du quotidien restent sous le pouce, et « Menu » ouvre le
 * reste. Au-delà de 1280 px, la barre latérale prend le relais.
 */
const RACCOURCIS = [
  { libelle: "Accueil", href: "/admin", icone: LayoutDashboard, exact: true },
  { libelle: "Leads", href: "/admin/leads", icone: Inbox, exact: false },
  { libelle: "Biens", href: "/admin/biens", icone: Home, exact: false },
  { libelle: "États des lieux", href: "/admin/etats-des-lieux", icone: ClipboardList, exact: false },
] as const;

export function AdminBottomNav() {
  const pathname = usePathname();
  const [menuOuvert, setMenuOuvert] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  // Hauteur de la barre publiée en variable CSS (--hauteur-nav-bas) : les
  // barres d'actions des pages s'y calent au lieu d'être recouvertes. Elle
  // vaut 0 quand la barre est masquée (grand écran).
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const racine = document.documentElement;
    const publier = () => racine.style.setProperty("--hauteur-nav-bas", `${nav.offsetHeight}px`);
    publier();
    const observateur = new ResizeObserver(publier);
    observateur.observe(nav);
    window.addEventListener("resize", publier);
    return () => {
      observateur.disconnect();
      window.removeEventListener("resize", publier);
      racine.style.removeProperty("--hauteur-nav-bas");
    };
  }, []);

  const actif = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  // « Menu » est l'onglet courant quand on est sur un écran sans raccourci.
  const horsRaccourcis = !RACCOURCIS.some((r) => actif(r.href, r.exact));

  const onglet =
    "flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-center text-[11px] font-medium leading-tight transition-colors";

  return (
    <>
      <nav
        ref={navRef}
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 backdrop-blur pb-[env(safe-area-inset-bottom)] xl:hidden print:hidden"
      >
        <ul className="mx-auto flex max-w-2xl items-stretch">
          {RACCOURCIS.map(({ libelle, href, icone: Icone, exact }) => {
            const courant = actif(href, exact);
            return (
              <li key={href} className="flex flex-1">
                <Link
                  href={href}
                  aria-current={courant ? "page" : undefined}
                  className={cn(onglet, courant ? "text-primary" : "text-neutral-500 hover:text-secondary")}
                >
                  <span
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-full transition-colors",
                      courant && "bg-primary/10",
                    )}
                  >
                    <Icone className="h-5 w-5" aria-hidden="true" />
                  </span>
                  {libelle}
                </Link>
              </li>
            );
          })}
          <li className="flex flex-1">
            <button
              type="button"
              onClick={() => setMenuOuvert(true)}
              aria-haspopup="dialog"
              aria-expanded={menuOuvert}
              className={cn(onglet, horsRaccourcis ? "text-primary" : "text-neutral-500 hover:text-secondary")}
            >
              <span
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-full transition-colors",
                  horsRaccourcis && "bg-primary/10",
                )}
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </span>
              Menu
            </button>
          </li>
        </ul>
      </nav>

      <Sheet open={menuOuvert} onOpenChange={setMenuOuvert}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetTitle className="sr-only">Menu de navigation</SheetTitle>
          <AdminSidebarNav onNavigate={() => setMenuOuvert(false)} />
        </SheetContent>
      </Sheet>
    </>
  );
}
