import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Pages à proposer : la première, la dernière, et les voisines de la page
 * courante. `null` marque une coupure (« … »).
 */
function pagesAProposer(page: number, pages: number): (number | null)[] {
  const retenues = new Set<number>([1, pages, page - 1, page, page + 1]);
  const triees = [...retenues].filter((p) => p >= 1 && p <= pages).sort((a, b) => a - b);
  const sortie: (number | null)[] = [];
  triees.forEach((p, i) => {
    if (i > 0 && p - triees[i - 1] > 1) sortie.push(null);
    sortie.push(p);
  });
  return sortie;
}

const nombre = (n: number) => n.toLocaleString("fr-FR");

export function LeadsPagination({
  page,
  pages,
  total,
  parPage,
  adresse,
}: {
  page: number;
  pages: number;
  total: number;
  parPage: number;
  /** Adresse de la page `p`, filtres en cours conservés. */
  adresse: (p: number) => string;
}) {
  const debut = (page - 1) * parPage + 1;
  const fin = Math.min(page * parPage, total);

  const bouton =
    "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-lg border px-3 text-sm font-medium transition-colors";
  const inactif = "border-stone-200 bg-white text-neutral-700 hover:bg-stone-50";

  return (
    <nav
      aria-label="Pages de leads"
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-sm text-neutral-500">
        Leads {nombre(debut)} à {nombre(fin)} sur {nombre(total)}
      </p>

      {pages > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {page > 1 ? (
            <Link href={adresse(page - 1)} className={cn(bouton, inactif)} rel="prev">
              <ChevronLeft className="h-4 w-4" />
              Précédent
            </Link>
          ) : (
            <span className={cn(bouton, "border-stone-100 text-neutral-300")} aria-disabled="true">
              <ChevronLeft className="h-4 w-4" />
              Précédent
            </span>
          )}

          {pagesAProposer(page, pages).map((p, i) =>
            p === null ? (
              <span key={`coupure-${i}`} className="px-1 text-neutral-400" aria-hidden="true">
                …
              </span>
            ) : p === page ? (
              <span
                key={p}
                aria-current="page"
                className={cn(bouton, "border-primary bg-primary text-white")}
              >
                {p}
              </span>
            ) : (
              <Link key={p} href={adresse(p)} className={cn(bouton, inactif)} aria-label={`Page ${p}`}>
                {p}
              </Link>
            ),
          )}

          {page < pages ? (
            <Link href={adresse(page + 1)} className={cn(bouton, inactif)} rel="next">
              Suivant
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : (
            <span className={cn(bouton, "border-stone-100 text-neutral-300")} aria-disabled="true">
              Suivant
              <ChevronRight className="h-4 w-4" />
            </span>
          )}
        </div>
      )}
    </nav>
  );
}
