/*
 * Service worker de l'Agence Mirna.
 *
 * - Fichiers de l'application (_next/static, polices, icônes) : gardés dès le
 *   premier chargement. Leur nom change à chaque version, ils ne vieillissent pas.
 * - Pages : toujours demandées au réseau. La dernière version reçue est gardée
 *   pour s'ouvrir sans connexion (site public et états des lieux seulement :
 *   les autres pages de l'admin ne sont jamais gardées).
 * - Sans réseau et sans copie : page « Pas de connexion ».
 * - Jamais interceptés : requêtes autres que GET (enregistrements, actions
 *   serveur), autres domaines (Supabase, Google), données de navigation de
 *   Next (RSC), API et PDF générés à la demande.
 *
 * Changer VERSION vide les anciennes copies au prochain chargement.
 */
const VERSION = "v1";
const CACHE_STATIQUE = `mirna-statique-${VERSION}`;
const CACHE_PAGES = `mirna-pages-${VERSION}`;
const CACHE_IMAGES = `mirna-images-${VERSION}`;
const CACHES = [CACHE_STATIQUE, CACHE_PAGES, CACHE_IMAGES];

// Page HTML autonome (public/hors-ligne.html) : sans les fichiers JavaScript
// de Next, elle s'affiche même s'ils ne sont pas en cache.
const PAGE_HORS_LIGNE = "/hors-ligne.html";
const A_PRECHARGER = [PAGE_HORS_LIGNE, "/icons/icon-192.png", "/icons/icon-512.png", "/apple-icon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_STATIQUE)
      .then((cache) => cache.addAll(A_PRECHARGER))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((noms) => Promise.all(noms.filter((n) => n.startsWith("mirna-") && !CACHES.includes(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

/** Garde au plus `max` entrées, en retirant les plus anciennes. */
async function limiter(cache, max) {
  const cles = await cache.keys();
  for (const cle of cles.slice(0, Math.max(0, cles.length - max))) await cache.delete(cle);
}

/** Pages gardées pour l'usage hors connexion. */
function pageAGarder(url) {
  if (url.pathname === PAGE_HORS_LIGNE) return true;
  if (url.pathname.startsWith("/admin")) return url.pathname.startsWith("/admin/etats-des-lieux");
  return true;
}

async function navigation(event) {
  const requete = event.request;
  const url = new URL(requete.url);
  try {
    const reponse = await fetch(requete);
    if (reponse.ok && reponse.type === "basic" && !reponse.redirected && pageAGarder(url)) {
      const copie = reponse.clone();
      event.waitUntil(
        caches.open(CACHE_PAGES).then(async (cache) => {
          await cache.put(requete, copie);
          await limiter(cache, 40);
        }),
      );
    }
    return reponse;
  } catch {
    const gardee = await caches.match(requete, { cacheName: CACHE_PAGES });
    if (gardee) return gardee;
    const horsLigne = await caches.match(PAGE_HORS_LIGNE);
    return (
      horsLigne ??
      new Response("Pas de connexion.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } })
    );
  }
}

async function cacheDAbord(requete, nom, max) {
  const gardee = await caches.match(requete);
  if (gardee) return gardee;
  const reponse = await fetch(requete);
  if (reponse.ok) {
    const cache = await caches.open(nom);
    await cache.put(requete, reponse.clone());
    void limiter(cache, max);
  }
  return reponse;
}

/** Copie immédiate si on l'a, mise à jour en arrière-plan. */
async function copiePuisReseau(event, nom, max) {
  const cache = await caches.open(nom);
  const gardee = await cache.match(event.request);
  const reseau = fetch(event.request)
    .then(async (reponse) => {
      if (reponse.ok) {
        await cache.put(event.request, reponse.clone());
        await limiter(cache, max);
      }
      return reponse;
    })
    .catch(() => undefined);
  if (gardee) {
    event.waitUntil(reseau);
    return gardee;
  }
  return (await reseau) ?? Response.error();
}

self.addEventListener("fetch", (event) => {
  const requete = event.request;
  if (requete.method !== "GET") return;
  const url = new URL(requete.url);
  if (url.origin !== self.location.origin) return;

  // Page de connexion (après une déconnexion notamment) : on oublie les pages
  // de l'admin gardées sur l'appareil.
  if (url.pathname === "/admin/login") {
    event.waitUntil(caches.delete(CACHE_PAGES));
    return;
  }

  if (
    url.pathname === "/sw.js" ||
    url.pathname.startsWith("/api/") ||
    url.pathname.endsWith("/pdf") ||
    requete.headers.get("RSC") ||
    url.searchParams.has("_rsc")
  ) {
    return;
  }

  if (requete.mode === "navigate") {
    event.respondWith(navigation(event));
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname.startsWith("/font/")) {
    event.respondWith(cacheDAbord(requete, CACHE_STATIQUE, 400));
    return;
  }

  if (requete.destination === "image" || url.pathname.startsWith("/_next/image")) {
    event.respondWith(copiePuisReseau(event, CACHE_IMAGES, 120));
  }
});
