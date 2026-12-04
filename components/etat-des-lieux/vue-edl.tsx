import {
  cleComparaison,
  dateLongue,
  estDegrade,
  etatsALEntree,
  libelleEtat,
  type EtatDesLieux,
} from "@/src/lib/etat-des-lieux";
import { Card, Chip } from "@heroui/react";
import { cn } from "@/lib/utils";

/** Lecture d'un état des lieux signé dans l'admin (même contenu que le PDF). */

const COULEUR_ETAT: Record<string, "success" | "warning" | "danger" | "default"> = {
  tres_bon: "success",
  bon: "success",
  moyen: "warning",
  mauvais: "danger",
  absent: "default",
};

function Photo({ src }: { src?: string }) {
  if (!src) return null;
  return (
    <a href={src} target="_blank" rel="noopener noreferrer" className="block h-28 w-36 overflow-hidden rounded-2xl bg-default">
      {/* eslint-disable-next-line @next/next/no-img-element -- lien signé temporaire */}
      <img src={src} alt="" className="h-full w-full object-cover" />
    </a>
  );
}

export function VueEdl({
  edl,
  entree,
  liens,
}: {
  edl: EtatDesLieux;
  entree: EtatDesLieux | null;
  liens: Record<string, string>;
}) {
  const comparaison = edl.type === "sortie" && entree ? etatsALEntree(entree) : null;
  const ligne = (etiquette: string, valeur?: string | null) => (
    <div>
      <dt className="text-xs text-muted">{etiquette}</dt>
      <dd className="mt-0.5 text-sm font-medium text-foreground">{valeur?.trim() || "—"}</dd>
    </div>
  );

  return (
    <div className="space-y-6">
      <Card className="gap-4 p-5 md:p-6">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ligne("Date", dateLongue(edl.date_edl))}
          {ligne("Locataire", [edl.locataire_nom, edl.locataire_telephone, edl.locataire_email].filter(Boolean).join(" · "))}
          {ligne("Propriétaire", [edl.proprietaire_nom, edl.proprietaire_email].filter(Boolean).join(" · "))}
          {ligne("Agent", edl.agent_nom)}
        </dl>
        {(edl.piece_identite_recto || edl.piece_identite_verso) && (
          <div>
            <p className="text-xs text-muted">Pièce d&apos;identité du locataire (hors PDF)</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {edl.piece_identite_recto && <Photo src={liens[edl.piece_identite_recto]} />}
              {edl.piece_identite_verso && <Photo src={liens[edl.piece_identite_verso]} />}
            </div>
          </div>
        )}
        {comparaison && entree && (
          <p className="rounded-2xl bg-warning-soft px-3 py-2 text-sm text-foreground">
            Comparé à l&apos;état des lieux d&apos;entrée du {dateLongue(entree.date_edl)} : les
            éléments dégradés sont signalés en rouge.
          </p>
        )}
      </Card>

      {edl.pieces.map((piece) => (
        <Card key={piece.id} className="gap-3 p-5 md:p-6">
          <h2 className="text-base font-semibold text-foreground">{piece.nom}</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs font-medium text-muted">
                <tr>
                  <th className="py-2 pr-3">Élément</th>
                  {comparaison && <th className="py-2 pr-3">À l&apos;entrée</th>}
                  <th className="py-2 pr-3">État</th>
                  <th className="py-2">Commentaire</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-separator">
                {piece.elements.map((el) => {
                  const avant = comparaison?.get(cleComparaison(piece.nom, el.nom));
                  const degrade = estDegrade(avant?.etat, el.etat);
                  return (
                    <tr key={el.id} className={cn(degrade && "bg-danger-soft")}>
                      <td className="py-2.5 pr-3 font-medium">{el.nom}</td>
                      {comparaison && <td className="py-2.5 pr-3 text-muted">{avant ? libelleEtat(avant.etat) : "—"}</td>}
                      <td className="py-2 pr-3">
                        <Chip size="sm" variant={el.etat ? "soft" : "tertiary"} color={COULEUR_ETAT[el.etat] ?? "default"}>
                          {libelleEtat(el.etat)}
                        </Chip>
                        {degrade && <span className="ml-2 text-xs font-semibold text-danger">dégradé</span>}
                      </td>
                      <td className="py-2.5 text-muted">{el.commentaire}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {piece.commentaire && <p className="text-sm text-muted">Remarque : {piece.commentaire}</p>}
          {piece.photos.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {piece.photos.map((p) => (
                <Photo key={p} src={liens[p]} />
              ))}
            </div>
          )}
        </Card>
      ))}

      <section className="grid gap-5 lg:grid-cols-2">
        <Card className="gap-3 p-5 md:p-6">
          <h2 className="text-base font-semibold text-foreground">Compteurs</h2>
          <ul className="space-y-3 text-sm">
            {edl.compteurs.map((c) => {
              const avant = entree?.compteurs.find((x) => x.libelle === c.libelle);
              return (
                <li key={c.id} className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{c.libelle}</p>
                    <p className="text-muted">
                      N° {c.numero || "—"} · relevé {c.releve || "—"}
                      {avant ? ` (entrée : ${avant.releve || "—"})` : ""}
                    </p>
                  </div>
                  {c.photo && <Photo src={liens[c.photo]} />}
                </li>
              );
            })}
          </ul>
        </Card>
        <Card className="gap-3 p-5 md:p-6">
          <h2 className="text-base font-semibold text-foreground">Clés remises</h2>
          <ul className="divide-y divide-separator text-sm">
            {edl.cles.map((c) => {
              const avant = entree?.cles.find((x) => x.libelle === c.libelle);
              return (
                <li key={c.id} className="flex justify-between py-2.5">
                  <span>{c.libelle}</span>
                  <span className="font-semibold tabular-nums">
                    {c.nombre}
                    {avant ? <span className="ml-2 font-normal text-muted">(entrée : {avant.nombre})</span> : null}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      </section>

      {edl.observations && (
        <Card className="gap-2 p-5 md:p-6">
          <h2 className="text-base font-semibold text-foreground">Observations générales</h2>
          <p className="whitespace-pre-line text-sm text-muted">{edl.observations}</p>
        </Card>
      )}

      <Card className="gap-4 p-5 md:p-6">
        <div>
          <h2 className="text-base font-semibold text-foreground">Signatures</h2>
          {edl.signe_le && <p className="mt-0.5 text-sm text-muted">Signé le {dateLongue(edl.signe_le)}</p>}
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          {(
            [
              ["Le locataire", edl.locataire_nom, edl.signature_locataire],
              ["Pour l'Agence Mirna", edl.agent_nom, edl.signature_agent],
            ] as const
          ).map(([role, nom, chemin]) => (
            <div key={role}>
              <p className="text-xs text-muted">{role}</p>
              <p className="font-medium">{nom || "—"}</p>
              <div className="mt-2 flex h-28 items-center justify-center rounded-2xl border border-border bg-white">
                {chemin && liens[chemin] ? (
                  // eslint-disable-next-line @next/next/no-img-element -- lien signé temporaire
                  <img src={liens[chemin]} alt={`Signature : ${nom}`} className="max-h-24 object-contain" />
                ) : (
                  <span className="text-sm text-muted">Non signée</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
