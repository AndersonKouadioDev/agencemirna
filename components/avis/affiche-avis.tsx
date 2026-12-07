import Image from "next/image";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const ETAPES = ["Ouvrez l'appareil photo de votre téléphone", "Visez le code QR", "Laissez votre note et un commentaire"];

/** Nombre d'affiches imprimées sur une même feuille. */
export type ParFeuille = 1 | 2 | 4;

/**
 * Disposition des affiches sur la feuille. Une affiche a les proportions
 * d'une feuille A : deux côte à côte remplissent une feuille en paysage,
 * quatre (deux par deux) une feuille en portrait. `format` : taille de chaque
 * affiche quand la feuille est une A4.
 */
export const PLANCHES: Record<
  ParFeuille,
  { colonnes: number; rangees: number; paysage: boolean; format: string }
> = {
  1: { colonnes: 1, rangees: 1, paysage: false, format: "A4" },
  2: { colonnes: 2, rangees: 1, paysage: true, format: "A5" },
  4: { colonnes: 2, rangees: 2, paysage: false, format: "A6" },
};

/**
 * La feuille à imprimer : une, deux ou quatre affiches d'avis d'un logement.
 *
 * À l'écran, c'est un aperçu de la feuille. À l'impression, la planche occupe
 * toute la feuille, quel que soit le papier choisi. Elle n'impose pas de
 * format : figée en A5, l'affiche sortait en petit au milieu d'une feuille A4
 * dès que l'imprimante (ou « Microsoft Print to PDF ») n'avait pas d'A5, et le
 * navigateur remplissait le vide autour avec la date, le titre et l'adresse
 * de la page. Seul le sens de la feuille est fixé, selon la disposition.
 *
 * `svg` : QR code généré côté serveur à partir de notre propre lien.
 */
export function PlancheAffiches({
  nomBien,
  svg,
  parFeuille = 1,
}: {
  nomBien: string | null;
  svg: string;
  parFeuille?: ParFeuille;
}) {
  const { colonnes, rangees, paysage } = PLANCHES[parFeuille];

  return (
    <>
      {/* Sans marge, le navigateur n'a plus la place d'ajouter ses mentions
          (date, titre, adresse, numéro de page). */}
      <style>{`@page { size: ${paysage ? "landscape" : "portrait"}; margin: 0; }`}</style>
      <div
        className={cn(
          "mx-auto grid w-full overflow-hidden rounded-2xl bg-white shadow-surface",
          paysage ? "aspect-[297/210] max-w-2xl" : "aspect-[210/297]",
          !paysage && (parFeuille === 1 ? "max-w-md" : "max-w-lg"),
          // À l'impression, la planche est la feuille elle-même : elle se cale
          // sur la première page (aucun parent n'est positionné). Surtout pas
          // `fixed` : Chrome rogne alors le bas de la feuille d'autant de
          // pixels que la page a été défilée avant d'imprimer — les textes
          // des affiches du bas disparaissaient.
          "print:absolute print:inset-0 print:mx-0 print:aspect-auto print:max-w-none print:rounded-none print:shadow-none",
        )}
        style={{
          gridTemplateColumns: `repeat(${colonnes}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rangees}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: parFeuille }, (_, i) => (
          // Chaque case sert de repère à son affiche, qui y prend toute la
          // largeur — ou toute la hauteur si la case est plus trapue qu'une
          // feuille A (papier Letter). Pointillés entre les cases : traits de
          // coupe.
          <div
            key={i}
            className={cn(
              "flex items-center justify-center border-dashed border-stone-300 [container-type:size]",
              i % colonnes > 0 && "border-l",
              i >= colonnes && "border-t",
            )}
          >
            <Affiche nomBien={nomBien} svg={svg} copie={i > 0} />
          </div>
        ))}
      </div>
    </>
  );
}

/**
 * Une affiche. Toutes les dimensions sont en `cqw` (centièmes de sa largeur) :
 * elle garde exactement les mêmes proportions à toutes les tailles, à l'écran
 * comme sur le papier. Fond blanc et cadre en retrait du bord : elle sort bien
 * sur une imprimante de bureau, qui n'imprime pas jusqu'au bord de la feuille.
 */
function Affiche({ nomBien, svg, copie }: { nomBien: string | null; svg: string; copie: boolean }) {
  return (
    <section
      aria-label={copie ? undefined : "Affiche à imprimer"}
      // Les exemplaires suivants sont identiques : inutile de les relire.
      aria-hidden={copie || undefined}
      className="@container aspect-[148/210] w-[min(100cqw,calc(100cqh*148/210))] shrink-0 overflow-hidden bg-white [print-color-adjust:exact]"
    >
      <div className="h-full p-[4cqw]">
        <div className="flex h-full flex-col items-center rounded-[4cqw] border-[0.35cqw] border-secondary px-[6cqw] pt-[6cqw] pb-[4.5cqw] text-center">
          {/* Chargé tout de suite : un logo encore en attente manquerait sur
              la feuille imprimée. */}
          <Image
            src="/images/logo.png"
            alt="Agence Mirna"
            width={1100}
            height={344}
            loading="eager"
            className="h-auto w-[25cqw]"
          />

          <p className="mt-[5cqw] text-[2.5cqw] font-bold uppercase leading-none tracking-[0.22em] text-accent-soft-foreground">
            Une minute suffit
          </p>
          <h2 className="mt-[2cqw] font-agate text-[6.2cqw] font-bold leading-[1.12] text-balance text-secondary">
            Donnez-nous votre avis
          </h2>
          <div className="mt-[3cqw] flex gap-[1cqw]" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star key={n} strokeWidth={1.5} className="size-[4.6cqw] fill-primary text-primary" />
            ))}
          </div>

          <div className="mt-[4.5cqw] flex flex-col items-center">
            <div
              className="w-[50cqw] rounded-[3.5cqw] border-[0.35cqw] border-secondary bg-white p-[2.6cqw] [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
              role="img"
              aria-label="QR code vers le formulaire d'avis"
              // eslint-disable-next-line react/no-danger -- SVG généré par le serveur
              dangerouslySetInnerHTML={{ __html: svg }}
            />
            <p className="-mt-[2.2cqw] rounded-full bg-secondary px-[3.6cqw] py-[1.2cqw] text-[2.5cqw] font-bold leading-none text-white">
              Scannez-moi
            </p>
          </div>

          <ol className="mt-[5cqw] grid w-full grid-cols-3 gap-[2.5cqw]">
            {ETAPES.map((etape, i) => (
              <li key={etape} className="flex flex-col items-center gap-[1.4cqw]">
                <span className="flex size-[5.4cqw] items-center justify-center rounded-full bg-accent-soft text-[2.7cqw] font-bold leading-none text-accent-soft-foreground">
                  {i + 1}
                </span>
                <span className="text-[2.5cqw] leading-[1.35] text-foreground">{etape}</span>
              </li>
            ))}
          </ol>

          <div className="mt-auto flex w-full items-center justify-between gap-[3cqw] border-t-[0.25cqw] border-separator pt-[3cqw] text-[2.4cqw] leading-none">
            <span className="truncate font-bold text-secondary">{nomBien ?? "Logement Mirna"}</span>
            <span className="shrink-0 text-muted">agencemirna.com</span>
          </div>
        </div>
      </div>
    </section>
  );
}
