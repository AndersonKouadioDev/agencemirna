"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, DoorClosed, DoorOpen, Home, Loader2 } from "lucide-react";
import { Button, Card, Chip, Label, ListBox, SearchField, Select } from "@heroui/react";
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
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-5">
        {/* 1. Logement */}
        <Card className="gap-4 p-5 md:p-6">
          <TitreEtape numero={1} titre="Logement" fait={!!bien} />
          <SearchField
            aria-label="Rechercher un logement"
            value={recherche}
            onChange={setRecherche}
            variant="secondary"
            fullWidth
          >
            <SearchField.Group className="h-11">
              <SearchField.SearchIcon />
              <SearchField.Input placeholder="Rechercher par nom ou commune" />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
          <div
            role="radiogroup"
            aria-label="Logement"
            className="grid max-h-[26rem] gap-2 overflow-y-auto p-0.5 sm:grid-cols-2 xl:grid-cols-3"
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
                    "flex items-center gap-3 rounded-2xl p-2.5 text-left outline-none ring-1 transition focus-visible:ring-2 focus-visible:ring-focus",
                    actif ? "bg-accent-soft ring-2 ring-accent" : "ring-border hover:bg-default",
                  )}
                >
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-default">
                    {b.image ? (
                      <Image src={b.image} alt="" fill sizes="48px" className="object-cover" />
                    ) : (
                      <Home className="absolute inset-0 m-auto size-5 text-muted" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">{b.name ?? "Sans nom"}</span>
                    <span className="block truncate text-xs text-muted">
                      {b.ville_commune ?? "Adresse non renseignée"}
                    </span>
                  </span>
                  {actif && <Check className="size-4 shrink-0 text-accent-soft-foreground" />}
                </button>
              );
            })}
            {visibles.length === 0 && (
              <p className="col-span-full py-6 text-center text-sm text-muted">
                Aucun logement ne correspond à « {recherche} ».
              </p>
            )}
          </div>
        </Card>

        {/* 2. Type */}
        <Card className="gap-4 p-5 md:p-6">
          <TitreEtape numero={2} titre="Type d'état des lieux" fait />
          <div role="radiogroup" aria-label="Type d'état des lieux" className="grid gap-2 p-0.5 sm:grid-cols-2">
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
                  "flex items-start gap-3 rounded-2xl p-4 text-left outline-none ring-1 transition focus-visible:ring-2 focus-visible:ring-focus",
                  type === valeur ? "bg-accent-soft ring-2 ring-accent" : "ring-border hover:bg-default",
                )}
              >
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-full",
                    type === valeur ? "bg-accent text-accent-foreground" : "bg-default text-muted",
                  )}
                >
                  <Icone className="size-4" />
                </span>
                <span>
                  <span className="block font-medium text-foreground">{libelle}</span>
                  <span className="text-sm text-muted">{aide}</span>
                </span>
              </button>
            ))}
          </div>

          {type === "sortie" && bien && (
            <div className="border-t border-separator pt-4">
              {chargement ? (
                <p className="flex items-center gap-2 text-sm text-muted">
                  <Loader2 className="size-4 animate-spin" /> Recherche des entrées signées…
                </p>
              ) : entrees.length > 0 ? (
                <Select
                  value={entreeId || "aucune"}
                  onChange={(cle) => setEntreeId(cle === "aucune" || cle == null ? "" : String(cle))}
                  variant="secondary"
                  fullWidth
                >
                  <Label>Entrée à comparer</Label>
                  <Select.Trigger className="h-11">
                    <Select.Value />
                    <Select.Indicator />
                  </Select.Trigger>
                  <Select.Popover>
                    <ListBox>
                      {entrees.map((e) => (
                        <ListBox.Item
                          key={e.id}
                          id={e.id}
                          textValue={`${dateLongue(e.date_edl)} · ${e.locataire_nom}`}
                        >
                          {dateLongue(e.date_edl)} · {e.locataire_nom}
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      ))}
                      <ListBox.Item id="aucune" textValue="Aucune (sortie sans comparaison)">
                        Aucune (sortie sans comparaison)
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    </ListBox>
                  </Select.Popover>
                </Select>
              ) : (
                <p className="text-sm text-muted">
                  Aucune entrée signée pour ce logement : la sortie se fera sans comparaison.
                </p>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* Récapitulatif */}
      <Card className="gap-4 p-5 lg:sticky lg:top-20">
        <Card.Header>
          <Card.Title className="text-base font-semibold">Récapitulatif</Card.Title>
        </Card.Header>
        {bien ? (
          <>
            <div className="flex items-center gap-3">
              <span className="relative size-14 shrink-0 overflow-hidden rounded-2xl bg-default">
                {bien.image && <Image src={bien.image} alt="" fill sizes="56px" className="object-cover" />}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold text-foreground">{bien.name}</p>
                <p className="text-sm text-muted">
                  État des lieux {type === "entree" ? "d'entrée" : "de sortie"}
                </p>
              </div>
            </div>
            <div className="border-t border-separator pt-4">
              <p className="mb-2 text-sm font-medium text-foreground">
                {entreeChoisie && type === "sortie" ? "Repris de l'entrée" : "Pièces préparées"}
              </p>
              {entreeChoisie && type === "sortie" ? (
                <p className="text-sm text-muted">
                  Pièces, compteurs, clés et coordonnées de l&apos;entrée du{" "}
                  {dateLongue(entreeChoisie.date_edl)} ({entreeChoisie.locataire_nom}).
                </p>
              ) : (
                <ul className="flex flex-wrap gap-1.5">
                  {pieces.map((p) => (
                    <li key={p}>
                      <Chip size="sm" variant="secondary">
                        {p}
                      </Chip>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-3 text-xs text-muted">Vous pourrez ajouter ou retirer des pièces pendant la saisie.</p>
            </div>
          </>
        ) : (
          <p className="text-sm text-muted">Choisissez un logement pour voir ce qui sera préparé.</p>
        )}
        <Button variant="primary" size="lg" fullWidth onPress={() => void creer()} isDisabled={!bien || creation}>
          {creation && <Loader2 className="animate-spin" />}
          Commencer la saisie
        </Button>
      </Card>
    </div>
  );
}

function TitreEtape({ numero, titre, fait }: { numero: number; titre: string; fait: boolean }) {
  return (
    <h2 className="flex items-center gap-3 text-base font-semibold text-foreground">
      <span
        className={cn(
          "flex size-7 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
          fait ? "bg-foreground text-white" : "bg-default text-muted",
        )}
      >
        {numero}
      </span>
      {titre}
    </h2>
  );
}
