"use client";

import * as React from "react";
import { PlancheAffiches, type ParFeuille } from "@/components/avis/affiche-avis";
import { ActionsAffiche } from "./actions-affiche";

const CLE = "mirna:affiches-par-feuille";

// Le choix vaut pour tous les logements et se retrouve à la visite suivante.
// `memoire` prend le relais quand le navigateur refuse le stockage local.
let memoire: ParFeuille | null = null;

function lire(): ParFeuille {
  if (memoire) return memoire;
  try {
    const valeur = Number(window.localStorage.getItem(CLE));
    return valeur === 2 || valeur === 4 ? valeur : 1;
  } catch {
    return 1;
  }
}

function abonner(rappel: () => void) {
  window.addEventListener("storage", rappel);
  window.addEventListener(CLE, rappel);
  return () => {
    window.removeEventListener("storage", rappel);
    window.removeEventListener(CLE, rappel);
  };
}

function choisir(valeur: ParFeuille) {
  memoire = valeur;
  try {
    window.localStorage.setItem(CLE, String(valeur));
  } catch {
    // Stockage refusé : le choix tient quand même jusqu'au rechargement.
  }
  window.dispatchEvent(new Event(CLE));
}

/** Les réglages de l'affiche (hors impression) et la feuille à imprimer. */
export function AfficheImprimable({
  bienId,
  lien,
  nomBien,
  svg,
}: {
  bienId: string;
  lien: string;
  nomBien: string | null;
  svg: string;
}) {
  const parFeuille = React.useSyncExternalStore<ParFeuille>(abonner, lire, () => 1);

  return (
    <>
      <div className="print:hidden">
        <ActionsAffiche bienId={bienId} lien={lien} parFeuille={parFeuille} onParFeuille={choisir} />
      </div>
      {/* Pas de marge à l'impression : elle décalerait la page et ferait
          sortir une seconde feuille, vide. */}
      <div className="mt-6 print:mt-0">
        <PlancheAffiches nomBien={nomBien} svg={svg} parFeuille={parFeuille} />
      </div>
    </>
  );
}
