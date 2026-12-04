import { dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Génération des PDF d'états des lieux : la bibliothèque s'exécute telle
  // quelle côté serveur plutôt que d'être réempaquetée par le bundler.
  serverExternalPackages: ["@react-pdf/renderer"],
  turbopack: {
    // Force le workspace root pour éviter le warning sur les multiples lockfiles
    // (un pnpm-lock.yaml dans le repo parent crée une ambiguïté)
    root: __dirname,
  },
  async headers() {
    return [
      {
        // Service worker : toujours relu, sinon une ancienne version resterait
        // installée sur les appareils.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // Les articles sont sous /actualites/<titre>, mais leur liste est /blog :
      // l'adresse /actualites seule répondait 404.
      { source: "/actualites", destination: "/blog", permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(
          "https://",
          ""
        ),
        port: "",
        pathname: "/storage/**",
      },
      // Miniatures auto YouTube (utilisées par VideoSection / videos-table
      // quand l'admin n'a pas uploadé de poster custom)
      {
        protocol: "https",
        hostname: "i.ytimg.com",
        port: "",
        pathname: "/vi/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        port: "",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
