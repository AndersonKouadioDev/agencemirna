import { DatabaseZap } from "lucide-react";

/**
 * Encart affiché quand une fonction de l'admin attend encore son fichier SQL.
 * Il dit quoi faire, au lieu de laisser une erreur sans explication.
 */
export function MigrationManquante({
  fonction,
  fichier,
}: {
  fonction: string;
  fichier: string;
}) {
  return (
    <div
      role="alert"
      className="flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950 md:gap-4 md:p-5"
    >
      <DatabaseZap className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" aria-hidden="true" />
      <div className="min-w-0 space-y-2 text-sm leading-relaxed">
        <p className="text-base font-bold">{fonction} : une étape reste à faire dans Supabase</p>
        <p>
          La table nécessaire n&apos;existe pas encore dans la base de données. Tant
          qu&apos;elle manque, rien ne peut être enregistré ici.
        </p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Ouvrez Supabase, puis <strong>SQL Editor</strong>.</li>
          <li>
            Collez le contenu du fichier{" "}
            <code className="break-all rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
              supabase/migrations/{fichier}
            </code>{" "}
            et cliquez sur <strong>Run</strong>.
          </li>
          <li>Rechargez cette page.</li>
        </ol>
      </div>
    </div>
  );
}
