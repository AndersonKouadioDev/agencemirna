import type { Metadata } from "next";

/**
 * Outils SEO communs.
 *
 * `openGraph` et `twitter` ne se fusionnent pas entre le layout et les pages :
 * une page qui ne les redéfinit pas hérite de ceux du layout racine, donc du
 * titre, de la description et de l'adresse de la page d'ACCUEIL. Partagée sur
 * WhatsApp ou Facebook, la page « Vente » s'annonçait alors comme l'accueil.
 * `avecPartage` déduit ces balises du titre, de la description et de
 * l'adresse canonique de chaque page.
 */

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.agencemirna.com";

export const NOM_SITE = "Agence Mirna";

const IMAGE_PARTAGE = {
  url: "/og-image.png",
  width: 630,
  height: 630,
  alt: "Agence Mirna, agence immobilière à Abidjan",
};

function texteDuTitre(titre: Metadata["title"]): string | undefined {
  if (!titre) return undefined;
  if (typeof titre === "string") return titre;
  if ("absolute" in titre && titre.absolute) return titre.absolute;
  if ("default" in titre && titre.default) return titre.default;
  return undefined;
}

type OptionsPartage = {
  /** Image de partage propre à la page (sinon l'image de l'agence). */
  image?: { url: string; alt?: string } | null;
  /** « article » pour un article de blog. */
  type?: "website" | "article";
  /** Date de publication d'un article (ISO). */
  publieLe?: string | null;
};

export function avecPartage(meta: Metadata, options: OptionsPartage = {}): Metadata {
  const titre = texteDuTitre(meta.title);
  // Le modèle « %s | Agence Mirna » ne s'applique qu'à <title> : on le
  // reproduit pour le titre de partage, sauf s'il porte déjà la marque.
  const titrePartage =
    titre && !/mirna/i.test(titre) ? `${titre} | ${NOM_SITE}` : titre;
  const description = meta.description ?? undefined;
  const canonique = meta.alternates?.canonical;
  const url = typeof canonique === "string" ? canonique : undefined;
  const image = options.image?.url
    ? { url: options.image.url, alt: options.image.alt ?? titre ?? NOM_SITE }
    : IMAGE_PARTAGE;

  return {
    ...meta,
    openGraph: {
      type: options.type ?? "website",
      locale: "fr_CI",
      siteName: "AGENCE MIRNA",
      url,
      title: titrePartage,
      description,
      images: [image],
      ...(options.type === "article" && options.publieLe
        ? { publishedTime: options.publieLe }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: titrePartage,
      description,
      images: [image.url],
    },
  };
}

/** Coupe une description à la longueur affichée par Google, sans couper un mot. */
export function descriptionCourte(texte: string, max = 158): string {
  const propre = texte.replace(/\s+/g, " ").trim();
  if (propre.length <= max) return propre;
  const coupe = propre.slice(0, max - 1);
  return `${coupe.slice(0, coupe.lastIndexOf(" ")).replace(/[,;:.\s]+$/, "")}…`;
}
