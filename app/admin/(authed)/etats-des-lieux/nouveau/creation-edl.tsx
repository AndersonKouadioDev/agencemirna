"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, DoorClosed, DoorOpen, Home, Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  creerEdl,
  listEntreesSignees,
  type BienEdl,
  type ResumeEdl,
} from "@/src/actions/admin/etats-des-lieux";
import { dateLongue, piecesParDefaut, type TypeEdl } from "@/src/lib/etat-des-lieux";

const sansAccent = (v: string) =>
  v.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Création en deux gestes : choisir le logement, choisir le type. La colonne
 * de droite montre ce qui va être préparé avant de lancer la saisie.
 */
export function CreationEdl({
  biens,
  bienInitial,
  entreeInitiale,
}: {
  biens: BienEdl[];
  bienInitial: string;
  entreeInitiale: string;
}) {
  const router = useRouter();
  const [bienId, setBienId] = React.useState(bienInitial);
  const [type, setType] = React.useState<TypeEdl>(entreeInitiale ? "sortie" : "entree");
  const [recherche, setRecherche] = React.useState("");
  const [entrees, setEntrees] = React.useState<ResumeEdl[]>([]);
  const [entreeId, setEntreeId] = React.useState(entreeInitiale);
  const [chargement, setChargement] = React.useState(false);
  const [creation, setCreation] = React.useState(false);

  const bien = biens.find((b) => b.id === bienId) ?? null;
  const visibles = React.useMemo(() => {
    const q = sansAccent(recherche.trim());
    return q
      ? biens.filter((b) => sansAccent(`${b.name ?? ""} ${b.ville_commune ?? ""}`).includes(q))
      : biens;
  }, [biens, recherche]);

  // Une sortie se rattache à l'entrée signée du même logement.
  React.useEffect(() => {
    if (type !== "sortie" || !bienId) return;
    let actif = true;
    void (async () => {
      setChargement(true);
      const liste = await listEntreesSignees(bienId);
      if (!actif) return;
      setEntrees(liste);
      setEntreeId((id) => (liste.some((e) => e.id === id) ? id : (liste[0]?.id ?? "")));
      setChargement(false);
    })();
    return () => {
      actif = false;
    };
  }, [type, bienId]);

  async function creer() {
    setCreation(true);
    const res = await creerEdl({
      bien_id: bienId,
      type,
      entree_id: type === "sortie" ? entreeId || null : null,
    });
    if (!res.ok) {
      setCreation(false);
      toast.error(res.error, { duration: 12000 });
      return;
    }
    router.push(`/admin/etats-des-lieux/${res.data}`);
  }

  const entreeChoisie = entrees.find((e) => e.id === entreeId) ?? null;
  const pieces = bien ? piecesParDefaut(bien.chambre).map((p) => p.nom) : [];

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-6">
        {/* 1. Logement */}
        <Etape numero={1} titre="Quel logement ?" fait={!!bien}>
          <div className="relative mb-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <Input
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Rechercher un logement"
              aria-label="Rechercher un logement"
              className="h-11 pl-9"
            />
          </div>
          <div
            role="radiogroup"
            aria-label="Logement"
            className="grid max-h-[26rem] gap-2 overflow-y-auto pr-1 sm:grid-cols-2 xl:grid-cols-3"
          >
            {visibles.map((b) => {
              const actif = b.id === bienId;
              return (
                <button
                  key={b.id}
                  type="button"
                  role="radio"
                  aria-checked={actif}
                  onClick={() => setBienId(b.id)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border-2 p-2.5 text-left transition-colors",
                    actif
                      ? "border-primary bg-primary/5"
                      : "border-stone-200 bg-white hover:border-stone-300",
                  )}
                >
                  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                    {b.image ? (
                      <Image src={b.image} alt="" fill sizes="48px" className="object-cover" />
                    ) : (
                      <Home className="absolute inset-0 m-auto h-5 w-5 text-stone-400" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-secondary">
                      {b.name ?? "Sans nom"}
                    </span>
                    <span className="block truncate text-xs text-neutral-500">
                      {b.ville_commune ?? "Adresse non renseignée"}
                    </span>
                  </span>
                  {actif && <Check className="h-4 w-4 shrink-0 text-primary" />}
                </button>
              );
            })}
            {visibles.length === 0 && (
              <p className="col-span-full py-6 text-center text-sm text-neutral-500">
                Aucun logement ne correspond à « {recherche} ».
              </p>
            )}
          </div>
        </Etape>

        {/* 2. Type */}
        <Etape numero={2} titre="Entrée ou sortie ?" fait>
          <div role="radiogroup" aria-label="Type d'état des lieux" className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["entree", "Entrée", "Le locataire arrive : on relève l'état de départ.", DoorOpen],
                ["sortie", "Sortie", "Le locataire part : on compare avec l'entrée.", DoorClosed],
              ] as const
            ).map(([valeur, libelle, aide, Icone]) => (
              <button
                key={valeur}
                type="button"
                role="radio"
                aria-checked={type === valeur}
                onClick={() => setType(valeur)}
                className={cn(
                  "flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-colors",
                  type === valeur
                    ? "border-primary bg-primary/5"
                    : "border-stone-200 bg-white hover:border-stone-300",
                )}
              >
                <Icone className={cn("mt-0.5 h-5 w-5 shrink-0", type === valeur ? "text-primary" : "text-neutral-400")} />
                <span>
                  <span className="block font-semibold text-secondary">{libelle}</span>
                  <span className="text-sm text-neutral-500">{aide}</span>
                </span>
              </button>
            ))}
          </div>

          {type === "sortie" && bien && (
            <div className="mt-4 rounded-xl bg-stone-50 p-4">
              <p className="mb-2 text-sm font-semibold text-secondary">Entrée à comparer</p>
              {chargement ? (
                <p className="flex items-center gap-2 text-sm text-neutral-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Recherche des entrées signées…
                </p>
              ) : entrees.length > 0 ? (
                <select
                  value={entreeId}
                  onChange={(e) => setEntreeId(e.target.value)}
                  aria-label="État des lieux d'entrée à comparer"
                  className="h-11 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm"
                >
                  {entrees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {dateLongue(e.date_edl)} — {e.locataire_nom}
                    </option>
                  ))}
                  <option value="">Aucune (sortie sans comparaison)</option>
                </select>
              ) : (
                <p className="text-sm text-amber-900">
                  Aucune entrée signée pour ce logement : la sortie se fera sans comparaison.
                </p>
              )}
            </div>
          )}
        </Etape>
      </div>

      {/* Récapitulatif */}
      <aside className="rounded-2xl border border-stone-200 bg-white p-5 lg:sticky lg:top-6">
        <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">Récapitulatif</p>
        {bien ? (
          <>
            <div className="mt-3 flex items-center gap-3">
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                {bien.image && <Image src={bien.image} alt="" fill sizes="56px" className="object-cover" />}
              </span>
              <div className="min-w-0">
                <p className="truncate text-lg font-bold text-secondary">{bien.name}</p>
                <p className="text-sm text-neutral-500">
                  État des lieux {type === "entree" ? "d'entrée" : "de sortie"}
                </p>
              </div>
            </div>
            <div className="mt-4 border-t border-stone-100 pt-4">
              <p className="mb-2 text-sm font-semibold text-secondary">
                {entreeChoisie && type === "sortie" ? "Repris de l'entrée" : "Pièces préparées"}
              </p>
              {entreeChoisie && type === "sortie" ? (
                <p className="text-sm text-neutral-600">
                  Pièces, compteurs, clés et coordonnées de l&apos;entrée du{" "}
                  {dateLongue(entreeChoisie.date_edl)} ({entreeChoisie.locataire_nom}).
                </p>
              ) : (
                <ul className="flex flex-wrap gap-1.5">
                  {pieces.map((p) => (
                    <li key={p} className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-neutral-700">
                      {p}
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-3 text-xs text-neutral-500">
                Vous pourrez ajouter ou retirer des pièces pendant la saisie.
              </p>
            </div>
          </>
        ) : (
          <p className="mt-3 text-sm text-neutral-500">
            Choisissez un logement pour voir ce qui sera préparé.
          </p>
        )}
        <Button onClick={creer} disabled={!bien || creation} className="mt-5 h-12 w-full text-base font-bold">
          {creation && <Loader2 className="h-4 w-4 animate-spin" />}
          Commencer la saisie
        </Button>
      </aside>
    </div>
  );
}

function Etape({
  numero,
  titre,
  fait,
  children,
}: {
  numero: number;
  titre: string;
  fait: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5">
      <h2 className="mb-4 flex items-center gap-3 text-lg font-bold text-secondary">
        <span
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold",
            fait ? "bg-primary text-white" : "bg-stone-100 text-neutral-500",
          )}
        >
          {numero}
        </span>
        {titre}
      </h2>
      {children}
    </section>
  );
}
