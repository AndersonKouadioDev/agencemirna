import type { Metadata } from "next";

/**
 * Installée depuis l'admin, l'application s'ouvre sur l'admin (manifeste
 * propre, hors du préfixe /admin protégé par la connexion : le navigateur le
 * télécharge sans les cookies de session).
 */
export const metadata: Metadata = {
  manifest: "/manifeste-admin.webmanifest",
  appleWebApp: { capable: true, title: "Mirna Admin", statusBarStyle: "default" },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
