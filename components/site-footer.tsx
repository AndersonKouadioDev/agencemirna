import {
  FacebookIcon,
  InstagramIcon,
  Linkedin,
  Music2,
  Twitter,
  Youtube,
  Home,
  Users,
  Star,
  Clock,
  MapPin,
  Phone,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import NewsletterForm from "./newsletter-form";
import { getSiteContact } from "@/src/lib/site-contact";
import {
  getCatalogueFacettes,
  type CatalogueFacettes,
} from "@/src/actions/public";
import { LISTE_PAGES_SEO } from "@/src/data/pages-seo";
import { cn } from "@/lib/utils";

const STATS = [
  { icon: Home, value: "100+", label: "Biens" },
  { icon: Users, value: "50K+", label: "Clients satisfaits" },
  { icon: Star, value: "4.8", label: "Avis moyen" },
  { icon: Clock, value: "24/7", label: "Support" },
];

/** Bouton rond d'un réseau social : 40 px, assez grand pour le doigt. */
const CLASSE_RESEAU =
  "flex size-10 items-center justify-center rounded-full bg-accent-soft text-accent-soft-foreground transition-colors hover:bg-secondary hover:text-white";

/** Commune telle que reçue du layout marketing (sous-ensemble de PublicCommune). */
type FooterCommune = {
  id: string;
  nom: string;
  slug: string;
};

export async function SiteFooter({
  communes = [],
  facettes,
}: {
  communes?: FooterCommune[];
  /** Le layout marketing charge déjà ce comptage pour le méga-menu : sans
   *  cette prop, le pied de page relance la même requête sur chaque page
   *  vitrine. On retombe sur un chargement local pour les appelants qui ne
   *  la transmettent pas encore. */
  facettes?: CatalogueFacettes;
} = {}) {
  const [settings, comptage] = await Promise.all([
    getSiteContact(),
    facettes ?? getCatalogueFacettes(),
  ]);
  // « Top Lieux » émettait `?loc=`, un paramètre que /properties ne lit plus :
  // ces liens renvoyaient la liste complète, sans filtre. On repart des
  // communes en base et du paramètre du contrat d'URL, `?commune=<slug>`.
  //
  // La liste reçue contient toutes les communes actives, dont la majorité ne
  // porte aucun bien : le lien menait alors à un catalogue vide que le
  // visiteur ne pouvait pas expliquer, le sélecteur de localisation masquant
  // justement ces communes. On applique donc la même garde par facettes que
  // le méga-menu. Comptage indisponible : on n'écarte rien.
  const communesAvecBiens = comptage.disponible
    ? communes.filter((c) => (comptage.communes[c.id] ?? 0) > 0)
    : communes;
  const topLieux = communesAvecBiens.slice(0, 4);

  const reseaux = (
    [
      { nom: "Facebook", href: settings.facebook, Icone: FacebookIcon },
      { nom: "Instagram", href: settings.instagram, Icone: InstagramIcon },
      { nom: "TikTok", href: settings.tiktok, Icone: Music2 },
      { nom: "YouTube", href: settings.youtube, Icone: Youtube },
      { nom: "LinkedIn", href: settings.linkedin, Icone: Linkedin },
      { nom: "X", href: settings.twitter, Icone: Twitter },
    ] as const
  ).filter((r): r is typeof r & { href: string } => !!r.href);

  // « 24/7 » était écrit en dur : une agence qui saisit ses horaires les voit
  // remplacer la promesse d'un support permanent qu'elle n'a jamais faite.
  const stats = STATS.map((stat) =>
    stat.label === "Support" && settings.horaires
      ? { ...stat, value: settings.horaires, label: "Horaires" }
      : stat,
  );
  return (
    <section className="bg-white pt-20 pb-10 border-t border-stone-100">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-8">
        
        {/* Chiffres clés et réseaux sociaux. Les réseaux étaient posés en
            `absolute` par-dessus la dernière statistique : ils recouvraient
            les horaires, et n'apparaissaient pas du tout sous 1024 px. Ils
            ont maintenant leur place : à droite sur grand écran, sur leur
            propre ligne en dessous sinon. */}
        <div className="mb-16 flex flex-col gap-8 border-b border-stone-100 pb-12 xl:flex-row xl:items-center xl:gap-10">
          <dl className="grid grid-cols-2 gap-x-5 gap-y-7 sm:gap-x-8 lg:grid-cols-4 xl:flex-1">
            {stats.map((stat) => {
              const Icon = stat.icon;
              // Des horaires (« Lun - Ven 8H-17H ») ne tiennent pas à la
              // taille d'un chiffre (« 100+ ») : on les écrit plus petit.
              const valeurLongue = stat.value.length > 6;
              return (
                <div key={stat.label} className="flex items-center gap-3 sm:gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-soft-foreground sm:size-12">
                    <Icon className="size-5 sm:size-6" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  {/* `flex-col-reverse` : le libellé (dt) précède la valeur
                      (dd) dans le code, la valeur s'affiche au-dessus. */}
                  <div className="flex min-w-0 flex-col-reverse gap-0.5">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                      {stat.label}
                    </dt>
                    <dd
                      className={cn(
                        "font-bold leading-tight text-balance text-secondary",
                        valeurLongue ? "text-base sm:text-lg" : "text-2xl",
                      )}
                    >
                      {stat.value}
                    </dd>
                  </div>
                </div>
              );
            })}
          </dl>

          {(reseaux.length > 0 || settings.whatsapp) && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 xl:shrink-0 xl:flex-col xl:items-start xl:gap-y-2 xl:border-l xl:border-stone-100 xl:pl-10">
              <span className="text-sm font-semibold text-stone-600">Suivez-nous</span>
              {/* Les six réseaux suivent /admin/parametres : un champ vidé
                  retire l'icône, sans repli. Le SVG WhatsApp reste inline —
                  lucide n'en propose pas. Au-delà de quatre icônes, la
                  colonne de droite passe sur deux rangées. */}
              <div className="flex flex-wrap gap-2 xl:max-w-[11.5rem]">
                {reseaux.map(({ nom, href, Icone }) => (
                  <a
                    key={nom}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={nom}
                    title={nom}
                    className={CLASSE_RESEAU}
                  >
                    <Icone className="size-[18px]" aria-hidden="true" />
                  </a>
                ))}
                {settings.whatsapp && (
                  <a
                    href={settings.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp"
                    title="WhatsApp"
                    className={CLASSE_RESEAU}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"></path>
                      <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"></path>
                    </svg>
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Main Columns */}
        {/* Colonnes : la marque et la newsletter sont plus larges que les
            colonnes de liens, pour que le champ e-mail ait de la place. */}
        <div
          className={cn(
            "grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-8 mb-16",
            topLieux.length > 0
              ? "lg:grid-cols-[1.3fr_1fr_1fr_1fr_1.6fr]"
              : "lg:grid-cols-[1.3fr_1fr_1fr_1.6fr]",
          )}
        >
          {/* Logo & Intro */}
          <div className="lg:col-span-1 flex flex-col items-start">
            <Link href="/" className="flex items-center gap-3 mb-6">
              <Image src="/images/logo.png" alt="Agence Mirna Logo" width={140} height={40} className="h-auto w-32" />
              
            </Link>
            <p className="text-sm text-stone-500 leading-relaxed">
              Nous vous rapprochons des plus belles propriétés avec des expériences inoubliables.
            </p>
            {/* Le pied de page n'affichait ni adresse ni numéro : les deux
                viennent de /admin/parametres, et n'apparaissent que saisis. */}
            <address className="mt-6 flex flex-col gap-2.5 text-sm not-italic text-stone-500">
              {settings.adresse && (
                <span className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F5B324]" />
                  <span className="whitespace-pre-line">{settings.adresse}</span>
                </span>
              )}
              {settings.phones.map((tel) => (
                <a
                  key={tel}
                  href={`tel:${tel.replace(/[^\d+]/g, "")}`}
                  className="flex items-center gap-2 hover:text-primary transition-colors"
                >
                  <Phone className="h-4 w-4 shrink-0 text-[#F5B324]" />
                  {tel}
                </a>
              ))}
            </address>
          </div>

          {/* Company */}
          <div className="flex flex-col">
            <h4 className="font-bold text-secondary mb-6">L&apos;Agence</h4>
            <div className="flex flex-col gap-4 text-sm text-stone-500">
              <Link href="/about" className="hover:text-primary transition-colors">À propos</Link>
              <Link href="/agents" className="hover:text-primary transition-colors">Notre équipe</Link>
              <Link href="/blog" className="hover:text-primary transition-colors">Presse</Link>
              <Link href="/contact_us" className="hover:text-primary transition-colors">Contact</Link>
            </div>
          </div>

          {/* Support */}
          <div className="flex flex-col">
            <h4 className="font-bold text-secondary mb-6">Support</h4>
            <div className="flex flex-col gap-4 text-sm text-stone-500">
              <Link href="/contact_us" className="hover:text-primary transition-colors">Centre d&apos;aide</Link>
              <Link href="/faq" className="hover:text-primary transition-colors">FAQ</Link>
              <Link href="/conditions-generales" className="hover:text-primary transition-colors">Conditions générales</Link>
              <Link href="/confidentialite" className="hover:text-primary transition-colors">Confidentialité</Link>
            </div>
          </div>

          {/* Top Destinations — masqué tant qu'aucune commune n'est disponible */}
          {topLieux.length > 0 && (
            <div className="flex flex-col">
              <h4 className="font-bold text-secondary mb-6">Top Lieux</h4>
              <div className="flex flex-col gap-4 text-sm text-stone-500">
                {topLieux.map((commune) => (
                  <Link
                    key={commune.id}
                    href={`/properties?commune=${encodeURIComponent(commune.slug)}`}
                    className="hover:text-primary transition-colors"
                  >
                    {commune.nom}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Newsletter */}
          <div className="lg:col-span-1 flex flex-col">
            <h4 className="font-bold text-secondary mb-6">Newsletter</h4>
            <p className="text-sm text-stone-500 mb-4">
              Abonnez-vous pour recevoir des offres exclusives et de l&apos;inspiration.
            </p>
            <NewsletterForm />
          </div>
        </div>

        {/* Recherches fréquentes : liens vers les pages d'atterrissage SEO,
            présents sur toutes les pages pour que Google les découvre et les
            juge importantes. */}
        <nav aria-label="Recherches fréquentes" className="mb-10">
          <h4 className="font-bold text-secondary mb-4">Recherches fréquentes</h4>
          <ul className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-stone-500">
            {LISTE_PAGES_SEO.map((page) => (
              <li key={page.slug}>
                <Link href={`/${page.slug}`} className="hover:text-primary transition-colors">
                  {page.lienCourt}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Bottom */}
        <div className="flex flex-col md:flex-row items-center justify-between pt-8 border-t border-stone-100 text-xs text-stone-400">
          <p>© 2026 Agence Mirna. Tous droits réservés.</p>
          <p className="mt-2 md:mt-0">
            Développé par <a href="https://lunion-lab.com" target="_blank" className="hover:text-primary">LUNION-LAB</a>
          </p>
        </div>
      </div>
    </section>
  );
}