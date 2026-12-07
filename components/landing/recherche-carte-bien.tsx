import { X } from "lucide-react";
import type { BienPublicRow } from "@/src/actions/bien.actions";
import { prixPrincipal } from "@/src/lib/bien-prix";
import { nomBien, resumeBien, titreBien } from "@/src/lib/bien-resume";
import { formatNumber } from "@/utils/formatNumber";

/**
 * Carte d'un bien dans la liste de la fenêtre de recherche : même présentation
 * que sur l'accueil (photo, type et lieu, nom, pièces, prix). Un clic ouvre
 * l'aperçu du bien ; le survol met son prix en avant sur la carte.
 *
 * C'est un bouton : son contenu n'emploie donc que des `span`.
 */
export function RechercheCarteBien({
  bien,
  onOuvrir,
  onSurvol,
}: {
  bien: BienPublicRow;
  onOuvrir: () => void;
  onSurvol: (actif: boolean) => void;
}) {
  const prix = prixPrincipal(bien);
  const titre = titreBien(bien);
  const nom = nomBien(bien, titre);
  const pieces = resumeBien(bien);

  return (
    <button
      type="button"
      onClick={onOuvrir}
      onMouseEnter={() => onSurvol(true)}
      onMouseLeave={() => onSurvol(false)}
      onFocus={() => onSurvol(true)}
      onBlur={() => onSurvol(false)}
      className="group block w-full rounded-2xl text-left outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-white"
    >
      <span className="relative block aspect-[4/3] overflow-hidden rounded-2xl bg-stone-200 sm:aspect-square">
        {bien.image ? (
          // `bien.image` est saisi librement depuis l'admin : l'hôte n'est pas
          // garanti figurer dans next.config.mjs, et next/image échouerait.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={bien.image}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <span className="absolute inset-0 bg-gradient-to-br from-primary/20 to-secondary/20" />
        )}
        {bien.services_bien?.name && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-secondary shadow-sm">
            {bien.services_bien.name}
          </span>
        )}
      </span>

      <span className="mt-3 block text-sm leading-snug">
        <span className="block truncate text-[15px] font-semibold text-secondary">{titre}</span>
        {nom && <span className="mt-0.5 block truncate text-stone-600">{nom}</span>}
        {pieces && <span className="mt-0.5 block truncate text-stone-600">{pieces}</span>}
        <span className="mt-1.5 block whitespace-nowrap text-stone-600">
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
        </span>
      </span>
    </button>
  );
}

/**
 * Téléphone et tablette, vue carte : le bien dont on vient de toucher le
 * marqueur, résumé en bas de la carte. Un toucher ouvre son aperçu.
 */
export function RechercheBienSurCarte({
  bien,
  onOuvrir,
  onFermer,
}: {
  bien: BienPublicRow;
  onOuvrir: () => void;
  onFermer: () => void;
}) {
  const prix = prixPrincipal(bien);
  const titre = titreBien(bien);
  const nom = nomBien(bien, titre);

  return (
    <div className="relative mx-auto flex max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
      <button type="button" onClick={onOuvrir} className="flex min-w-0 flex-1 items-stretch text-left">
        <span className="relative block w-28 shrink-0 bg-stone-200">
          {bien.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={bien.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
          )}
        </span>
        <span className="block min-w-0 flex-1 py-3 pl-3 pr-11 text-sm leading-snug">
          <span className="block truncate font-semibold text-secondary">{titre}</span>
          {nom && <span className="mt-0.5 block truncate text-stone-600">{nom}</span>}
          <span className="mt-1.5 block whitespace-nowrap text-stone-600">
            {prix.surDemande ? (
              <span className="font-semibold text-secondary">Prix sur demande</span>
            ) : (
              <>
                <span className="font-semibold text-secondary">{formatNumber(prix.montant)} FCFA</span>
                {prix.suffixe && <> {prix.suffixe}</>}
              </>
            )}
          </span>
          <span className="mt-1 block text-xs font-semibold text-secondary underline underline-offset-2">
            Voir ce bien
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={onFermer}
        aria-label="Fermer"
        className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-stone-100 text-stone-600 transition-colors hover:bg-stone-200"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
