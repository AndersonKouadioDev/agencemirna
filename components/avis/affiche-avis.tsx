import Image from "next/image";
import { Star } from "lucide-react";

const ETAPES = ["Ouvrez l'appareil photo de votre téléphone", "Visez le code QR", "Laissez votre note et un commentaire"];

/**
 * Affiche d'avis d'un logement, au format A5 portrait (148 × 210 mm).
 *
 * Toutes les dimensions sont en `cqw` (centièmes de la largeur de l'affiche) :
 * l'aperçu à l'écran et la feuille imprimée ont exactement les mêmes
 * proportions. Fond blanc et cadre en retrait du bord : elle sort bien sur
 * une imprimante de bureau, qui n'imprime pas jusqu'au bord de la feuille.
 *
 * `svg` : QR code généré côté serveur à partir de notre propre lien.
 */
export function AfficheAvis({ nomBien, svg }: { nomBien: string | null; svg: string }) {
  return (
    <>
      {/* À l'impression ou à l'export PDF : une page A5, sans marge du navigateur. */}
      <style>{"@page { size: 148mm 210mm; margin: 0; }"}</style>
      <section
        aria-label="Affiche à imprimer"
        className="@container mx-auto aspect-[148/210] w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-surface [print-color-adjust:exact] print:h-[210mm] print:w-[148mm] print:max-w-none print:rounded-none print:shadow-none"
      >
        <div className="h-full p-[4cqw]">
          <div className="flex h-full flex-col items-center rounded-[4cqw] border-[0.35cqw] border-secondary px-[6cqw] pt-[6cqw] pb-[4.5cqw] text-center">
            <Image
              src="/images/logo.png"
              alt="Agence Mirna"
              width={1100}
              height={344}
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
    </>
  );
}
