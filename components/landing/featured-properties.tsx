import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { prixPrincipal } from "@/src/lib/bien-prix";
import { formatNumber } from "@/utils/formatNumber";

export type FeaturedBien = {
  id: string;
  name: string | null;
  image: string | null;
  prix: number | null;
  prix_month: number | null;
  prix_sur_demande?: boolean | null;
  ville_commune: string | null;
  chambre: number | null;
  salle_bains: number | null;
  capacity: number | null;
  area?: number | null;
  types_bien?: { name: string | null } | null;
  // `est_vente` / `est_meuble` décident quel montant la vignette met en avant.
  services_bien?: {
    name: string | null;
    est_vente?: boolean | null;
    est_meuble?: boolean | null;
  } | null;
  categories_bien?: { name: string | null; est_meuble?: boolean | null } | null;
  communes?: { nom: string | null } | null;
};

/** Moyenne et nombre des avis publiés d'un bien. */
export type NoteBien = { moyenne: number; nombre: number };

/**
 * Biens mis en avant sur l'accueil, présentés comme une liste de logements :
 * une photo carrée, puis le type et le lieu, le nom, les pièces et le prix.
 *
 * Sur téléphone, les cartes défilent à l'horizontale (la suivante dépasse
 * pour montrer qu'on peut glisser) ; à partir de 640 px, c'est une grille.
 * Aucun JavaScript : le défilement est celui du navigateur.
 */
export default function FeaturedProperties({
  biens,
  notes,
}: {
  biens: FeaturedBien[];
  /** Par identifiant de bien. Un bien sans avis publié n'y figure pas. */
  notes: Record<string, NoteBien>;
}) {
  if (biens.length === 0) return null;

  return (
    <section className="bg-[#FAF5EE] py-14 sm:py-24">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-6 sm:mb-10">
          <h2 className="font-agate text-3xl font-bold leading-tight text-secondary md:text-5xl">
            Biens d&apos;exception
          </h2>
          <Link
            href="/properties"
            className="hidden shrink-0 items-center gap-1.5 text-sm font-bold text-stone-600 transition-colors hover:text-primary sm:flex"
          >
            Voir tous les biens
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <ul className="-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-5 sm:gap-y-10 sm:overflow-visible sm:px-0 sm:pb-0 md:grid-cols-3 xl:grid-cols-4 [&::-webkit-scrollbar]:hidden">
          {biens.map((bien, i) => (
            <li
              key={bien.id}
              className={cn(
                "w-[68%] shrink-0 snap-start sm:w-auto",
                // Neuf biens : trois rangées pleines sur trois colonnes. Sur
                // deux ou quatre colonnes, le neuvième laisserait une rangée
                // entamée : on s'arrête à huit.
                i === 8 && "sm:hidden md:block xl:hidden",
              )}
            >
              <CarteBien bien={bien} note={notes[bien.id]} />
            </li>
          ))}
        </ul>

        <div className="mt-8 flex justify-center sm:hidden">
          <Button asChild className="rounded-full">
            <Link href="/properties">
              Voir tous les biens
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

/** « 2 chambres · 2 sdb · 4 pers. », ou la surface pour un terrain. */
function resume(bien: FeaturedBien): string {
  const morceaux: string[] = [];
  if (bien.chambre) morceaux.push(`${bien.chambre} chambre${bien.chambre > 1 ? "s" : ""}`);
  if (bien.salle_bains) morceaux.push(`${bien.salle_bains} sdb`);
  if (bien.capacity) morceaux.push(`${bien.capacity} pers.`);
  if (morceaux.length === 0 && bien.area) morceaux.push(`${formatNumber(bien.area)} m²`);
  return morceaux.join(" · ");
}

function CarteBien({ bien, note }: { bien: FeaturedBien; note?: NoteBien }) {
  const prix = prixPrincipal(bien);
  const lieu = bien.communes?.nom?.trim() || bien.ville_commune?.trim() || null;
  const titre =
    [bien.types_bien?.name?.trim(), lieu].filter(Boolean).join(" · ") ||
    bien.name?.trim() ||
    "Bien immobilier";
  // Le nom ne se répète pas quand il sert déjà de titre.
  const nom = bien.name?.trim() && bien.name.trim() !== titre ? bien.name.trim() : null;
  const pieces = resume(bien);

  return (
    <Link
      href={`/properties/${bien.id}`}
      className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF5EE]"
    >
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-stone-200">
        {bien.image ? (
          <Image
            src={bien.image}
            alt=""
            fill
            sizes="(max-width: 639px) 68vw, (max-width: 767px) 50vw, (max-width: 1279px) 33vw, 300px"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-secondary/20" />
        )}
        {bien.services_bien?.name && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-secondary shadow-sm">
            {bien.services_bien.name}
          </span>
        )}
      </div>

      <div className="mt-3 text-sm leading-snug">
        <h3 className="truncate text-[15px] font-semibold text-secondary">{titre}</h3>
        {nom && <p className="mt-0.5 truncate text-stone-600">{nom}</p>}
        {pieces && <p className="mt-0.5 truncate text-stone-600">{pieces}</p>}
        {/* Le prix ne se coupe jamais : faute de place, c'est la note qui
            passe à la ligne. */}
        <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <p className="whitespace-nowrap text-stone-600">
            {prix.surDemande ? (
              <span className="font-semibold text-secondary">Prix sur demande</span>
            ) : (
              <>
                <span className="text-[15px] font-semibold text-secondary">
                  {formatNumber(prix.montant)} FCFA
                </span>
                {prix.suffixe && <> {prix.suffixe}</>}
              </>
            )}
          </p>
          {/* Uniquement la vraie moyenne des avis publiés du bien : pas de
              note tant qu'il n'en a pas. Sur la ligne du prix, pour laisser
              toute la largeur au titre. */}
          {note && (
            <span
              className="flex shrink-0 items-center gap-1 text-secondary"
              aria-label={`Note ${note.moyenne.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} sur 5, ${note.nombre} avis`}
            >
              <Star className="size-3.5 fill-current" aria-hidden="true" />
              <span aria-hidden="true">
                {note.moyenne.toLocaleString("fr-FR", {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}
                <span className="text-stone-500"> ({note.nombre})</span>
              </span>
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
