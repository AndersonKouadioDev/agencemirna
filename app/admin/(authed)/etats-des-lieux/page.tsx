import Link from "next/link";
import { ArrowRight, ClipboardList, Plus } from "lucide-react";
import { listEdl } from "@/src/actions/admin/etats-des-lieux";
import { dateLongue, libelleType } from "@/src/lib/etat-des-lieux";
import { cn } from "@/lib/utils";
import { tableAbsente } from "@/src/lib/tables-disponibles";
import { MigrationManquante } from "@/components/admin/migration-manquante";

export const metadata = { title: "États des lieux" };

export default async function EtatsDesLieuxPage() {
  const [liste, migrationManquante] = await Promise.all([
    listEdl(),
    tableAbsente("etats_des_lieux"),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">États des lieux</h1>
          <p className="text-sm text-neutral-500 mt-1 max-w-2xl">
            Saisie pièce par pièce sur tablette, signatures à l&apos;écran, PDF
            envoyé au locataire et au propriétaire. Une sortie se compare à
            l&apos;entrée du même logement.
          </p>
        </div>
        <Link
          href="/admin/etats-des-lieux/nouveau"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          Nouvel état des lieux
        </Link>
      </div>

      {migrationManquante ? (
        <MigrationManquante fonction="États des lieux" fichier="0030_etats_des_lieux.sql" />
      ) : liste.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-4">
            <ClipboardList className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-semibold mb-1">Aucun état des lieux</h2>
          <p className="text-sm text-neutral-600 max-w-md mx-auto">
            Ouvrez cette page sur la tablette, au logement, et créez l&apos;état
            des lieux d&apos;entrée du locataire.
          </p>
        </div>
      ) : (
        // Lignes entièrement cliquables, empilées sur petit écran : un tableau
        // à colonnes fixes y débordait et coupait ses dernières colonnes.
        <ul className="space-y-2">
          {liste.map((e) => (
            <li key={e.id}>
              <Link
                href={`/admin/etats-des-lieux/${e.id}`}
                className="grid gap-x-4 gap-y-1 rounded-xl border border-stone-200 bg-white p-4 transition-colors hover:border-primary md:grid-cols-[minmax(0,1.4fr)_5rem_minmax(0,1.2fr)_9rem_auto] md:items-center"
              >
                <span className="truncate font-semibold text-secondary">
                  {e.bien?.name ?? "Logement"}
                </span>
                <span className="text-sm text-neutral-600">{libelleType(e.type)}</span>
                <span className="truncate text-sm text-neutral-700">
                  {e.locataire_nom || <span className="italic text-neutral-400">Locataire à renseigner</span>}
                </span>
                <span className="text-sm text-neutral-500">{dateLongue(e.date_edl)}</span>
                <span
                  className={cn(
                    "inline-flex w-fit items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold md:justify-self-end",
                    e.statut === "signe"
                      ? "border-green-200 bg-green-50 text-green-700"
                      : "border-amber-200 bg-amber-50 text-amber-700",
                  )}
                >
                  {e.statut === "signe" ? (e.envoye_le ? "Signé · envoyé" : "Signé") : "À terminer"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
