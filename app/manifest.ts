import type { MetadataRoute } from "next";

/**
 * Manifeste de l'application (PWA) : le site s'installe sur l'écran
 * d'accueil d'un téléphone ou d'une tablette et s'ouvre en plein écran.
 * L'espace d'administration a le sien (public/manifeste-admin.webmanifest),
 * qui s'ouvre directement sur l'admin.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Agence Mirna",
    short_name: "Mirna",
    description: "Vente, location et gestion de biens immobiliers à Abidjan.",
    lang: "fr",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#FAF5EE",
    theme_color: "#FAF5EE",
    categories: ["business", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
