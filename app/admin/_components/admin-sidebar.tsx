import { AdminSidebarNav } from "./admin-sidebar-nav";

/**
 * Barre latérale fixe, à partir de 1280 px. En dessous (téléphone, tablette
 * en portrait comme en paysage), la navigation passe par la barre du bas :
 * voir <AdminBottomNav />.
 */
export function AdminSidebar() {
  return (
    <aside className="hidden xl:fixed xl:inset-y-0 xl:left-0 xl:z-40 xl:w-64 xl:flex xl:flex-col bg-white border-r border-border">
      <AdminSidebarNav />
    </aside>
  );
}
