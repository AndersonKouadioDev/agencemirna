import Link from "next/link";
import { ChevronRight, ClipboardList, Plus } from "lucide-react";
import { Card, Chip } from "@heroui/react";
import { listEdl } from "@/src/actions/admin/etats-des-lieux";
import { dateLongue, libelleType } from "@/src/lib/etat-des-lieux";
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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">États des lieux</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Saisie pièce par pièce sur tablette, signatures à l&apos;écran, PDF envoyé au locataire et au
            propriétaire.
          </p>
        </div>
        {/* Lien habillé en bouton HeroUI (classes BEM du thème). */}
        <Link href="/admin/etats-des-lieux/nouveau" className="button button--primary button--lg">
          <Plus />
          Nouvel état des lieux
        </Link>
      </div>

      {migrationManquante ? (
        <MigrationManquante fonction="États des lieux" fichier="0030_etats_des_lieux.sql" />
      ) : liste.length === 0 ? (
        <Card className="items-center p-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-default text-muted">
            <ClipboardList className="size-5" />
          </span>
          <h2 className="text-lg font-semibold">Aucun état des lieux</h2>
          <p className="max-w-md text-sm text-muted">
            Ouvrez cette page sur la tablette, au logement, et créez l&apos;état des lieux d&apos;entrée du
            locataire.
          </p>
        </Card>
      ) : (
        // Lignes entièrement cliquables, empilées sur petit écran : un tableau
        // à colonnes fixes y débordait et coupait ses dernières colonnes.
        <Card className="gap-0 p-0">
          <div className="hidden px-5 py-3 text-xs font-medium text-muted md:grid md:grid-cols-[minmax(0,1.4fr)_5rem_minmax(0,1.2fr)_9rem_8rem_1rem] md:gap-4">
            <span>Logement</span>
            <span>Type</span>
            <span>Locataire</span>
            <span>Date</span>
            <span>Statut</span>
            <span />
          </div>
          <ul className="divide-y divide-separator md:border-t md:border-separator">
            {liste.map((e) => (
              <li key={e.id}>
                <Link
                  href={`/admin/etats-des-lieux/${e.id}`}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-4 outline-none transition-colors hover:bg-default/60 focus-visible:bg-default md:grid-cols-[minmax(0,1.4fr)_5rem_minmax(0,1.2fr)_9rem_8rem_1rem]"
                >
                  <span className="truncate font-medium text-foreground">{e.bien?.name ?? "Logement"}</span>
                  <ChevronRight className="size-4 text-muted md:order-last" />
                  <span className="col-start-1 text-sm text-muted md:col-start-auto">{libelleType(e.type)}</span>
                  <span className="col-start-1 truncate text-sm text-foreground md:col-start-auto">
                    {e.locataire_nom || <span className="text-muted">Locataire à renseigner</span>}
                  </span>
                  <span className="col-start-1 text-sm tabular-nums text-muted md:col-start-auto">{dateLongue(e.date_edl)}</span>
                  <span className="col-start-1 mt-1 md:col-start-auto md:mt-0">
                    <Chip size="sm" variant="soft" color={e.statut === "signe" ? "success" : "warning"}>
                      {e.statut === "signe" ? (e.envoye_le ? "Signé · envoyé" : "Signé") : "À terminer"}
                    </Chip>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
