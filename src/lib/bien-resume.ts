/**
 * Les lignes de texte d'une carte de bien « façon liste de logements » :
 * titre, nom, pièces. Partagées par l'accueil et la fenêtre de recherche pour
 * qu'un même bien se présente partout de la même manière.
 */

import { formatNumber } from "@/utils/formatNumber";

export type BienResume = {
  name?: string | null;
  ville_commune?: string | null;
  chambre?: number | null;
  salle_bains?: number | null;
  capacity?: number | null;
  area?: number | null;
  types_bien?: { name: string | null } | null;
  communes?: { nom: string | null } | null;
};

/** « Appartement · Marcory ». À défaut de type et de lieu : le nom du bien. */
export function titreBien(bien: BienResume): string {
  const lieu = bien.communes?.nom?.trim() || bien.ville_commune?.trim() || null;
  return (
    [bien.types_bien?.name?.trim(), lieu].filter(Boolean).join(" · ") ||
    bien.name?.trim() ||
    "Bien immobilier"
  );
}

/** Le nom du bien, sauf s'il sert déjà de titre. */
export function nomBien(bien: BienResume, titre: string): string | null {
  const nom = bien.name?.trim();
  return nom && nom !== titre ? nom : null;
}

/** « 2 chambres · 2 sdb · 4 pers. », ou la surface pour un terrain. */
export function resumeBien(bien: BienResume): string {
  const morceaux: string[] = [];
  if (bien.chambre) morceaux.push(`${bien.chambre} chambre${bien.chambre > 1 ? "s" : ""}`);
  if (bien.salle_bains) morceaux.push(`${bien.salle_bains} sdb`);
  if (bien.capacity) morceaux.push(`${bien.capacity} pers.`);
  if (morceaux.length === 0 && bien.area) morceaux.push(`${formatNumber(bien.area)} m²`);
  return morceaux.join(" · ");
}
