/**
 * Composants utilitaires pour injecter du JSON-LD schema.org dans les pages.
 * Tous sont des Server Components purs (juste un <script>) sans hydratation.
 *
 * Référence : https://developers.google.com/search/docs/appearance/structured-data
 */

import { getSiteContact } from "@/src/lib/site-contact";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.agencemirna.com";

/**
 * Organization : informations sur l'agence (logo, adresse, contact, social).
 * À injecter UNE FOIS sur la home pour aider Google à comprendre l'entité.
 */
export async function OrganizationJsonLd() {
  const contact = await getSiteContact();
  const data = {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    "@id": `${SITE_URL}/#organization`,
    name: "Agence Mirna",
    legalName: "Agence Mirna Immobilier",
    url: SITE_URL,
    logo: `${SITE_URL}/images/logo.png`,
    image: `${SITE_URL}/opengraph-image.png`,
    description:
      "Agence immobilière à Abidjan, Côte d'Ivoire. Vente, location meublée, gestion locative, décoration et programmes neufs dans tout le Grand Abidjan.",
    foundingDate: "2022",
    founder: {
      "@type": "Person",
      name: "Madame Barry Néné Yéro",
      jobTitle: "Directrice générale",
    },
    address: {
      "@type": "PostalAddress",
      streetAddress:
        "1er étage de l'immeuble Fawaz, Rue Pierre Marie et Currie",
      addressLocality: "Marcory Zone 4",
      addressRegion: "Abidjan",
      addressCountry: "CI",
    },
    // Un seul contactPoint, alimenté par `site_settings` : le second, « sales »,
    // portait un numéro codé en dur qu'aucun champ d'admin ne pilotait et que
    // Google continuait d'indexer après un changement de coordonnées.
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: contact.phone.replace(/\s+/g, "-"),
        contactType: "customer service",
        email: contact.email,
        areaServed: "CI",
        availableLanguage: ["French"],
      },
    ],
    sameAs: [
      contact.instagram,
      contact.facebook,
      contact.linkedin,
      "https://youtube.com/@agencemirna",
    ].filter(Boolean),
    areaServed: [
      {
        "@type": "City",
        name: "Abidjan",
        "@id": "https://www.wikidata.org/wiki/Q3578",
      },
    ],
    knowsAbout: [
      "Vente immobilière",
      "Location meublée",
      "Gestion locative",
      "Décoration d'intérieur",
      "Investissement immobilier",
      "Bail commercial",
    ],
  };

  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

/**
 * WebSite avec SearchAction : permet à Google d'afficher la sitelink
 * search box dans les résultats. À injecter sur la home aussi.
 */
export function WebsiteJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: "Agence Mirna",
    publisher: { "@id": `${SITE_URL}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/properties?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
    inLanguage: "fr-CI",
  };

  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

/**
 * BreadcrumbList : fil d'Ariane pour Google (affiché dans les résultats).
 * Items dans l'ordre d'arborescence, le dernier est la page courante.
 */
export type BreadcrumbItem = {
  name: string;
  url: string;
};

export function BreadcrumbJsonLd({ items }: { items: BreadcrumbItem[] }) {
  if (items.length === 0) return null;
  const data = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url.startsWith("http") ? item.url : `${SITE_URL}${item.url}`,
    })),
  };

  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

// ============================================================================
// Données structurées par type de page
// ============================================================================

/** Sérialisation sûre : un « < » dans un texte ne doit pas fermer la balise. */
function ScriptJsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

const absolue = (url: string) => (url.startsWith("http") ? url : `${SITE_URL}${url}`);

/** Questions et réponses visibles sur la page (FAQ, pages d'atterrissage). */
export function FaqJsonLd({
  questions,
}: {
  questions: { question: string; reponse: string }[];
}) {
  if (questions.length === 0) return null;
  return (
    <ScriptJsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: questions.map((q) => ({
          "@type": "Question",
          name: q.question,
          acceptedAnswer: { "@type": "Answer", text: q.reponse },
        })),
      }}
    />
  );
}

/** Article de blog : titre, dates, image et éditeur, pour Google Actualités et Discover. */
export function ArticleJsonLd({
  titre,
  description,
  url,
  image,
  publieLe,
  modifieLe,
}: {
  titre: string;
  description?: string | null;
  url: string;
  image?: string | null;
  publieLe?: string | null;
  modifieLe?: string | null;
}) {
  return (
    <ScriptJsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: titre.slice(0, 110),
        description: description ?? undefined,
        image: image ? [absolue(image)] : undefined,
        datePublished: publieLe ?? undefined,
        dateModified: modifieLe ?? publieLe ?? undefined,
        mainEntityOfPage: absolue(url),
        author: { "@type": "Organization", name: "Agence Mirna", url: SITE_URL },
        publisher: {
          "@type": "Organization",
          name: "Agence Mirna",
          logo: { "@type": "ImageObject", url: `${SITE_URL}/images/logo.png` },
        },
      }}
    />
  );
}

/** Service de l'agence (vente, gestion locative…), rattaché à l'agence et à Abidjan. */
export function ServiceJsonLd({
  nom,
  description,
  url,
}: {
  nom: string;
  description: string;
  url: string;
}) {
  return (
    <ScriptJsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Service",
        name: nom,
        description,
        url: absolue(url),
        serviceType: nom,
        areaServed: { "@type": "City", name: "Abidjan" },
        provider: { "@id": `${SITE_URL}/#organization` },
      }}
    />
  );
}

/** Liste des biens d'une page de catalogue : Google y lit les fiches à explorer. */
export function ListeBiensJsonLd({
  nom,
  biens,
}: {
  nom: string;
  biens: { id: string; name: string | null }[];
}) {
  if (biens.length === 0) return null;
  return (
    <ScriptJsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: nom,
        numberOfItems: biens.length,
        itemListElement: biens.slice(0, 50).map((b, i) => ({
          "@type": "ListItem",
          position: i + 1,
          url: `${SITE_URL}/properties/${b.id}`,
          name: b.name ?? undefined,
        })),
      }}
    />
  );
}
