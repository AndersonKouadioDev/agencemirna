"use client";

import { useEffect } from "react";

/**
 * Installe le service worker (public/sw.js) : ouverture hors connexion des
 * pages déjà consultées et installation du site comme application.
 * Pas en développement, où il garderait d'anciennes versions des fichiers.
 */
export function EnregistrementPwa() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const enregistrer = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((e) => {
        console.error("service worker", e);
      });
    };
    if (document.readyState === "complete") enregistrer();
    else window.addEventListener("load", enregistrer, { once: true });
  }, []);
  return null;
}
