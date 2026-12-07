"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Copy, Printer, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PLANCHES, type ParFeuille } from "@/components/avis/affiche-avis";
import { cn } from "@/lib/utils";
import { regenererLienAvis } from "@/src/actions/admin/avis";

const CHOIX: { valeur: ParFeuille; aide: string }[] = [
  { valeur: 1, aide: "Pleine page" },
  { valeur: 2, aide: "Feuille en paysage" },
  { valeur: 4, aide: "Deux par deux" },
];

export function ActionsAffiche({
  bienId,
  lien,
  parFeuille,
  onParFeuille,
}: {
  bienId: string;
  lien: string;
  parFeuille: ParFeuille;
  onParFeuille: (valeur: ParFeuille) => void;
}) {
  const router = useRouter();
  const [enCours, setEnCours] = React.useState(false);

  async function copier() {
    try {
      await navigator.clipboard.writeText(lien);
      toast.success("Lien copié : vous pouvez aussi l'envoyer au client par WhatsApp.");
    } catch {
      toast.error("Copie impossible : sélectionnez le lien à la main.");
    }
  }

  async function regenerer() {
    if (
      !confirm(
        "Créer un nouveau lien ? L'ancien QR code cessera de fonctionner : il faudra réimprimer l'affiche.",
      )
    ) {
      return;
    }
    setEnCours(true);
    const res = await regenererLienAvis(bienId);
    setEnCours(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Nouveau lien créé. Réimprimez l'affiche.");
    router.refresh();
  }

  return (
    <div className="mt-4 space-y-3">
      <div>
        <p id="affiches-par-feuille" className="text-sm font-medium text-foreground">
          Affiches par feuille
        </p>
        <div
          role="radiogroup"
          aria-labelledby="affiches-par-feuille"
          className="mt-2 grid max-w-2xl gap-2 p-0.5 sm:grid-cols-3"
        >
          {CHOIX.map(({ valeur, aide }) => {
            const actif = valeur === parFeuille;
            const { colonnes, rangees, paysage, format } = PLANCHES[valeur];
            return (
              <button
                key={valeur}
                type="button"
                role="radio"
                aria-checked={actif}
                onClick={() => onParFeuille(valeur)}
                className={cn(
                  "flex items-center gap-3 rounded-2xl p-3 text-left outline-none ring-1 transition focus-visible:ring-2 focus-visible:ring-focus",
                  actif ? "bg-accent-soft ring-2 ring-accent" : "bg-white ring-border hover:bg-default",
                )}
              >
                {/* Dessin de la feuille : autant de cases que d'affiches. */}
                <span className="flex w-8 shrink-0 justify-center" aria-hidden="true">
                  <span
                    className={cn(
                      "grid gap-0.5 rounded-[3px] border border-current p-0.5",
                      paysage ? "h-6 w-8" : "h-8 w-6",
                      actif ? "text-accent-soft-foreground" : "text-muted",
                    )}
                    style={{
                      gridTemplateColumns: `repeat(${colonnes}, 1fr)`,
                      gridTemplateRows: `repeat(${rangees}, 1fr)`,
                    }}
                  >
                    {Array.from({ length: valeur }, (_, i) => (
                      <span key={i} className="rounded-[1px] bg-current opacity-50" />
                    ))}
                  </span>
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-foreground">
                    {valeur} par feuille
                  </span>
                  <span className="block text-xs text-muted">
                    {aide} · {format}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted">
          Formats indiqués pour une feuille A4.
          {parFeuille > 1 && " Découpez le long des pointillés."}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          Imprimer ou enregistrer en PDF
        </Button>
        <Button variant="outline" onClick={copier}>
          <Copy className="h-4 w-4" />
          Copier le lien
        </Button>
        <Button variant="outline" onClick={regenerer} disabled={enCours}>
          <RefreshCw className={enCours ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
          Nouveau lien
        </Button>
      </div>
      <p className="break-all rounded-lg bg-stone-100 px-3 py-2 font-mono text-xs text-neutral-600">
        {lien}
      </p>
    </div>
  );
}
