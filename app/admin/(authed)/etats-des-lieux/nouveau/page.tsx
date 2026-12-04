import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { listBiensEdl } from "@/src/actions/admin/etats-des-lieux";
import { CreationEdl } from "./creation-edl";
import { tableAbsente } from "@/src/lib/tables-disponibles";
import { MigrationManquante } from "@/components/admin/migration-manquante";

export const metadata = { title: "Nouvel état des lieux" };

export default async function NouvelEdlPage(props: {
  searchParams: Promise<{ bien?: string; entree?: string }>;
}) {
  const sp = await props.searchParams;
  const [biens, migrationManquante] = await Promise.all([
    listBiensEdl(),
    tableAbsente("etats_des_lieux"),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/etats-des-lieux"
          className="inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-primary mb-3"
        >
          <ArrowLeft className="h-4 w-4" />
          États des lieux
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Nouvel état des lieux</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Choisissez le logement et le type : les pièces sont préparées pour vous.
        </p>
      </div>
      {migrationManquante ? (
        <MigrationManquante fonction="États des lieux" fichier="0030_etats_des_lieux.sql" />
      ) : (
        <CreationEdl biens={biens} bienInitial={sp.bien ?? ""} entreeInitiale={sp.entree ?? ""} />
      )}
    </div>
  );
}
