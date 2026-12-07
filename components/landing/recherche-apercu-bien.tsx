"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bath,
  Bed,
  ChevronLeft,
  ChevronRight,
  Map as IconeCarte,
  Maximize2,
  Sofa,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getBienWithImages, type BienPublicRow } from "@/src/actions/bien.actions";
import { prixPrincipal } from "@/src/lib/bien-prix";
import { titreBien } from "@/src/lib/bien-resume";
import { texteBrut } from "@/src/lib/texte-brut";
import { formatNumber } from "@/utils/formatNumber";

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;

/**
 * Aperçu d'un bien choisi dans la fenêtre de recherche (depuis la liste ou la
 * carte), présenté comme une annonce de logement : photos, titre, ce que le
 * bien propose, description, puis une barre fixe « prix + voir le bien ».
 *
 * Rend deux blocs frères — le contenu qui défile et la barre du bas — que le
 * parent empile dans une colonne flex : la barre reste collée en bas du
 * panneau au lieu de flotter par-dessus le contenu.
 *
 * À monter avec `key={bien.id}` : la galerie repart alors de la première photo
 * à chaque bien, sans effet de remise à zéro.
 */
export function RechercheApercuBien({
  bien,
  onRetour,
  onVoirCarte,
}: {
  bien: BienPublicRow;
  onRetour: () => void;
  /** Téléphone et tablette : bascule vers la carte, centrée sur ce bien. */
  onVoirCarte: () => void;
}) {
  // La photo de couverture, déjà connue, s'affiche tout de suite ; la galerie
  // complète la remplace dès que le serveur a répondu.
  const [images, setImages] = React.useState<string[]>(bien.image ? [bien.image] : []);
  const [galerieChargee, setGalerieChargee] = React.useState(false);
  const [index, setIndex] = React.useState(0);

  React.useEffect(() => {
    let annule = false;
    getBienWithImages(bien.id)
      .then((complet) => {
        if (!annule && complet?.images?.length) setImages(complet.images);
      })
      .catch(() => {
        // La couverture reste affichée : l'aperçu n'a pas besoin de plus.
      })
      .finally(() => {
        if (!annule) setGalerieChargee(true);
      });
    return () => {
      annule = true;
    };
  }, [bien.id]);

  const total = images.length;
  const courante = images[index] ?? null;
  // Mosaïque (une grande photo, deux petites) dès trois photos. Tant que la
  // galerie charge, on réserve déjà la place des deux petites.
  const mosaique = !galerieChargee || total >= 3;
  const suivantes = total >= 3 ? [(index + 1) % total, (index + 2) % total] : [];
  const aller = (pas: number) => setIndex((i) => (i + pas + total) % total);

  const titre = titreBien(bien);
  const nom = bien.name?.trim() || titre;
  const prix = prixPrincipal(bien);
  const surCarte = typeof bien.latitude === "number" && typeof bien.longitude === "number";
  const description = bien.short_description?.trim() || texteBrut(bien.description);

  const atouts = [
    bien.chambre ? { icone: Bed, texte: pluriel(bien.chambre, "chambre") } : null,
    bien.salon ? { icone: Sofa, texte: pluriel(bien.salon, "salon") } : null,
    bien.salle_bains
      ? { icone: Bath, texte: `${pluriel(bien.salle_bains, "salle")} de bain` }
      : null,
    bien.capacity ? { icone: Users, texte: `Jusqu'à ${pluriel(bien.capacity, "personne")}` } : null,
    bien.area ? { icone: Maximize2, texte: `${formatNumber(bien.area)} m²` } : null,
  ].filter((atout) => atout !== null);

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-8 pt-4 [scrollbar-width:thin] sm:px-8 animate-in fade-in duration-300">
        <div className="mx-auto max-w-3xl">
          <button
            type="button"
            onClick={onRetour}
            className="-ml-2.5 mb-3 inline-flex items-center gap-1 rounded-full py-1.5 pl-1.5 pr-3 text-sm font-semibold text-secondary transition-colors hover:bg-stone-100"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            Retour à la liste
          </button>

          {/* Photos */}
          <div className={cn("grid gap-2 overflow-hidden rounded-2xl", mosaique && "sm:grid-cols-3")}>
            <div
              className={cn(
                "group relative aspect-[4/3] bg-stone-200",
                mosaique ? "sm:col-span-2 sm:aspect-auto" : "sm:aspect-[16/10]",
              )}
            >
              {courante ? (
                // `bien.image` et la galerie sont saisis librement depuis
                // l'admin : l'hôte n'est pas garanti figurer dans
                // next.config.mjs, et next/image échouerait au rendu.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={courante}
                  src={courante}
                  alt={nom}
                  className="absolute inset-0 h-full w-full object-cover animate-in fade-in duration-300"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-secondary/20" />
              )}

              {bien.services_bien?.name && (
                <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-secondary shadow-sm">
                  {bien.services_bien.name}
                </span>
              )}

              {total > 1 && (
                <>
                  {/* Visibles en permanence au doigt, au survol à la souris. */}
                  <button
                    type="button"
                    onClick={() => aller(-1)}
                    aria-label="Photo précédente"
                    className="absolute left-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-secondary shadow-md transition hover:scale-105 hover:bg-white focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                  >
                    <ChevronLeft className="size-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => aller(1)}
                    aria-label="Photo suivante"
                    className="absolute right-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-secondary shadow-md transition hover:scale-105 hover:bg-white focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                  >
                    <ChevronRight className="size-5" aria-hidden="true" />
                  </button>
                  <span className="absolute bottom-3 right-3 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium text-white">
                    {index + 1} / {total}
                  </span>
                </>
              )}
            </div>

            {mosaique && (
              <div className="hidden grid-rows-2 gap-2 sm:grid">
                {[0, 1].map((rang) => {
                  const i = suivantes[rang];
                  return i === undefined ? (
                    <div key={rang} className="aspect-[4/3] animate-pulse bg-stone-200" />
                  ) : (
                    <button
                      key={rang}
                      type="button"
                      onClick={() => setIndex(i)}
                      aria-label={`Afficher la photo ${i + 1}`}
                      className="relative aspect-[4/3] overflow-hidden bg-stone-200 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={images[i]}
                        alt=""
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover transition duration-300 hover:brightness-90"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Titre */}
          <div className="mt-6">
            <h2 className="font-agate text-2xl font-bold leading-tight text-balance text-secondary sm:text-[1.75rem]">
              {nom}
            </h2>
            {nom !== titre && <p className="mt-1.5 text-[15px] font-medium text-stone-700">{titre}</p>}
            {surCarte && (
              <button
                type="button"
                onClick={onVoirCarte}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-secondary underline underline-offset-4 lg:hidden"
              >
                <IconeCarte className="size-4" aria-hidden="true" />
                Voir sur la carte
              </button>
            )}
          </div>

          {atouts.length > 0 && (
            <section className="mt-6 border-t border-stone-200 pt-6">
              <h3 className="text-lg font-semibold text-secondary">Ce que propose ce bien</h3>
              <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4">
                {atouts.map(({ icone: Icone, texte }) => (
                  <li key={texte} className="flex items-center gap-3 text-[15px] text-stone-700">
                    <Icone className="size-6 shrink-0 text-secondary" strokeWidth={1.5} aria-hidden="true" />
                    {texte}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {description && (
            <section className="mt-6 border-t border-stone-200 pt-6">
              <h3 className="text-lg font-semibold text-secondary">À propos de ce bien</h3>
              {/* La description longue se saisit en markdown : `texteBrut` la
                  met à plat, sans quoi un « ## » de titre s'afficherait tel
                  quel. */}
              <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-stone-700">
                {description}
              </p>
            </section>
          )}
        </div>
      </div>

      {/* Barre fixe : le prix à gauche, l'accès à la fiche à droite. */}
      <div className="border-t border-stone-200 bg-white px-5 py-3.5 sm:px-8">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
          <p className="min-w-0 text-sm leading-snug text-stone-600">
            {prix.surDemande ? (
              <span className="text-base font-semibold text-secondary">Prix sur demande</span>
            ) : (
              <>
                <span className="whitespace-nowrap text-lg font-bold text-secondary">
                  {formatNumber(prix.montant)} FCFA
                </span>
                {prix.suffixe && <> {prix.suffixe}</>}
              </>
            )}
          </p>
          <Link
            href={`/properties/${bien.id}`}
            className="group inline-flex shrink-0 items-center gap-2 rounded-xl bg-secondary px-5 py-3 text-[15px] font-semibold text-white outline-none transition-colors hover:bg-secondary/90 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Voir ce bien
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </>
  );
}
