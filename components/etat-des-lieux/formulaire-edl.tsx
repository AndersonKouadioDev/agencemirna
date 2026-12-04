"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  CloudOff,
  FileText,
  Contact,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  Button,
  Card,
  Chip,
  Description,
  Disclosure,
  FieldError,
  Fieldset,
  Input,
  Label,
  NumberField,
  ProgressBar,
  Separator,
  TextArea,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
} from "@heroui/react";
import { cn } from "@/lib/utils";
import { PadSignature } from "./pad-signature";
import { ChampDate } from "./champ-date";
import {
  cleComparaison,
  ETATS,
  etatsALEntree,
  libelleEtat,
  MODELES_PIECES,
  nouvelId,
  nouvellePiece,
  proprietaireOuAgence,
  type DonneesSaisieEdl,
  type ElementEdl,
  type EtatDesLieux,
  type PieceEdl,
} from "@/src/lib/etat-des-lieux";
import {
  compresserPhoto,
  mettreEnAttente,
  photosEnAttente,
  retirerDeLAttente,
  type CiblePhoto,
  type PhotoEnAttente,
} from "@/src/lib/photos-edl-client";
import {
  enregistrerEdl,
  signerEdl,
  signerEnvoiPhotoEdl,
} from "@/src/actions/admin/etats-des-lieux";

type StatutSauvegarde = "a_jour" | "modifie" | "en_cours" | "hors_ligne" | "erreur";

const DELAI_SAUVEGARDE = 1500;

// Appelé depuis des gestionnaires d'événement, jamais pendant le rendu.
const horodatage = () => Date.now();

function donneesDe(edl: EtatDesLieux): DonneesSaisieEdl {
  // Brouillons créés avant le propriétaire par défaut : on y met l'agence.
  const proprietaire = proprietaireOuAgence(edl.proprietaire_nom, edl.proprietaire_email);
  return {
    date_edl: edl.date_edl,
    locataire_nom: edl.locataire_nom,
    locataire_email: edl.locataire_email,
    locataire_telephone: edl.locataire_telephone,
    proprietaire_nom: proprietaire.nom,
    proprietaire_email: proprietaire.email,
    piece_identite_recto: edl.piece_identite_recto ?? null,
    piece_identite_verso: edl.piece_identite_verso ?? null,
    agent_nom: edl.agent_nom,
    pieces: edl.pieces,
    compteurs: edl.compteurs,
    cles: edl.cles,
    observations: edl.observations,
  };
}

const cleLocale = (id: string) => `mirna-edl-${id}`;
const cleEtape = (id: string) => `mirna-edl-etape-${id}`;

type Etape = { cle: string; titre: string; aide: string; pieceId?: string };
type EtatEtape = "complet" | "partiel" | "a_faire";
type Alerte = { texte: string; etape: string; bloquant: boolean };

/** Nombre d'éléments d'une pièce dont l'état est relevé. */
const renseignes = (piece: PieceEdl) => piece.elements.filter((e) => e.etat !== "").length;


/**
 * Copie locale plus récente que la version du serveur (saisie faite hors
 * connexion, page rechargée avant l'envoi) : c'est elle qu'on reprend.
 * Ce composant n'est rendu que dans le navigateur (voir saisie-edl.tsx).
 */
function donneesInitiales(edl: EtatDesLieux): { donnees: DonneesSaisieEdl; restaurees: boolean } {
  try {
    const brut = localStorage.getItem(cleLocale(edl.id));
    if (brut) {
      const copie = JSON.parse(brut) as { donnees: DonneesSaisieEdl; modifieLe: number };
      if (copie.modifieLe > Date.parse(edl.updated_at)) {
        return { donnees: copie.donnees, restaurees: true };
      }
    }
  } catch {
    // Stockage indisponible (navigation privée) : on part de la version serveur.
  }
  return { donnees: donneesDe(edl), restaurees: false };
}

function attacherPhoto(d: DonneesSaisieEdl, cible: CiblePhoto, chemin: string): DonneesSaisieEdl {
  if (cible.type === "identite") {
    return { ...d, [cible.id === "recto" ? "piece_identite_recto" : "piece_identite_verso"]: chemin };
  }
  if (cible.type === "piece") {
    return {
      ...d,
      pieces: d.pieces.map((p) =>
        p.id === cible.id && !p.photos.includes(chemin) ? { ...p, photos: [...p.photos, chemin] } : p,
      ),
    };
  }
  return {
    ...d,
    compteurs: d.compteurs.map((c) => (c.id === cible.id ? { ...c, photo: chemin } : c)),
  };
}

export function FormulaireEdl({
  edl,
  entree,
  liens,
}: {
  edl: EtatDesLieux;
  entree: EtatDesLieux | null;
  liens: Record<string, string>;
}) {
  const router = useRouter();
  const [{ donnees: depart, restaurees }] = React.useState(() => donneesInitiales(edl));
  const [donnees, setDonnees] = React.useState(depart);
  const courant = React.useRef(depart);
  const version = React.useRef(0);
  const minuteur = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const [statut, setStatut] = React.useState<StatutSauvegarde>(restaurees ? "modifie" : "a_jour");
  const [erreurSauvegarde, setErreurSauvegarde] = React.useState<string | null>(null);
  const [enregistreA, setEnregistreA] = React.useState<Date | null>(null);
  const [enLigne, setEnLigne] = React.useState(() => navigator.onLine);

  const [apercus, setApercus] = React.useState<Record<string, string>>(liens);
  const [attente, setAttente] = React.useState<PhotoEnAttente[]>([]);
  const [erreurPhoto, setErreurPhoto] = React.useState<string | null>(null);
  const traitementEnCours = React.useRef(false);

  const [signatures, setSignatures] = React.useState<{ locataire: string | null; agent: string | null }>({
    locataire: null,
    agent: null,
  });
  const [signatureEnCours, setSignatureEnCours] = React.useState(false);

  // Étape affichée, retenue sur la tablette : on reprend là où on s'était
  // arrêté après un rechargement.
  const [etapeCle, setEtapeCle] = React.useState<string>(() => {
    try {
      return localStorage.getItem(cleEtape(edl.id)) ?? "infos";
    } catch {
      return "infos";
    }
  });
  const etapeRef = React.useRef(etapeCle);
  // L'aperçu doit avoir été relu, dans sa dernière version, avant de signer.
  const [apercuVu, setApercuVu] = React.useState(false);
  // Erreurs des champs obligatoires : montrées après une tentative de passer
  // à la suite, pas dès l'ouverture d'une saisie vierge.
  const [afficherErreurs, setAfficherErreurs] = React.useState(false);

  const comparaison = React.useMemo(
    () => (edl.type === "sortie" && entree ? etatsALEntree(entree) : null),
    [edl.type, entree],
  );

  // ── Enregistrement ──────────────────────────────────────────────────────
  const sauvegarder = React.useCallback(
    async (d: DonneesSaisieEdl, versionEnvoyee: number) => {
      if (!navigator.onLine) {
        setStatut("hors_ligne");
        return;
      }
      setStatut("en_cours");
      const res = await enregistrerEdl(edl.id, d);
      if (!res.ok) {
        setStatut("erreur");
        setErreurSauvegarde(res.error);
        return;
      }
      setErreurSauvegarde(null);
      setEnregistreA(new Date());
      // Plus rien en suspens depuis cet envoi : la copie locale ne sert plus.
      if (version.current === versionEnvoyee) {
        setStatut("a_jour");
        try {
          localStorage.removeItem(cleLocale(edl.id));
        } catch {
          // Stockage indisponible : sans conséquence.
        }
      }
    },
    [edl.id],
  );

  const modifier = React.useCallback(
    (f: (d: DonneesSaisieEdl) => DonneesSaisieEdl) => {
      const suivant = f(courant.current);
      courant.current = suivant;
      setDonnees(suivant);
      const v = ++version.current;
      try {
        localStorage.setItem(cleLocale(edl.id), JSON.stringify({ donnees: suivant, modifieLe: Date.now() }));
      } catch {
        // Copie locale impossible : l'enregistrement serveur reste actif.
      }
      setStatut("modifie");
      // Toute modification faite hors de l'aperçu demande de le relire.
      if (etapeRef.current !== "apercu" && etapeRef.current !== "signatures") setApercuVu(false);
      if (minuteur.current) clearTimeout(minuteur.current);
      minuteur.current = setTimeout(() => void sauvegarder(suivant, v), DELAI_SAUVEGARDE);
    },
    [edl.id, sauvegarder],
  );

  // ── Photos : file d'attente ────────────────────────────────────────────
  const traiterFile = React.useCallback(async () => {
    if (traitementEnCours.current || !navigator.onLine) return;
    traitementEnCours.current = true;
    try {
      const file = await photosEnAttente(edl.id);
      for (const photo of file) {
        const signature = await signerEnvoiPhotoEdl({
          edlId: edl.id,
          contentType: "image/jpeg",
          size: photo.blob.size,
        });
        if (!signature.ok) {
          setErreurPhoto(signature.error);
          break;
        }
        const reponse = await fetch(signature.signedUrl, {
          method: "PUT",
          headers: { "Content-Type": "image/jpeg" },
          body: photo.blob,
        }).catch(() => null);
        if (!reponse?.ok) {
          setErreurPhoto("Envoi d'une photo interrompu : nouvel essai au retour de la connexion.");
          break;
        }
        setErreurPhoto(null);
        modifier((d) => attacherPhoto(d, photo.cible, signature.path));
        setApercus((a) => ({ ...a, [signature.path]: a[photo.id] ?? URL.createObjectURL(photo.blob) }));
        await retirerDeLAttente(photo.id);
        setAttente((l) => l.filter((p) => p.id !== photo.id));
      }
    } catch (e) {
      console.error("traiterFile", e);
      setErreurPhoto("Photos non envoyées : nouvel essai au retour de la connexion.");
    } finally {
      traitementEnCours.current = false;
    }
  }, [edl.id, modifier]);

  // Photos restées en attente (page rechargée, connexion coupée).
  React.useEffect(() => {
    let actif = true;
    photosEnAttente(edl.id)
      .then((file) => {
        if (!actif || file.length === 0) return;
        setAttente(file);
        setApercus((a) => {
          const suite = { ...a };
          for (const p of file) suite[p.id] ??= URL.createObjectURL(p.blob);
          return suite;
        });
        void traiterFile();
      })
      .catch((e) => console.error("photosEnAttente", e));
    return () => {
      actif = false;
    };
  }, [edl.id, traiterFile]);

  // Retour de la connexion : on envoie ce qui attend.
  React.useEffect(() => {
    const enLigneDeNouveau = () => {
      setEnLigne(true);
      void sauvegarder(courant.current, version.current);
      void traiterFile();
    };
    const horsLigne = () => setEnLigne(false);
    window.addEventListener("online", enLigneDeNouveau);
    window.addEventListener("offline", horsLigne);
    return () => {
      window.removeEventListener("online", enLigneDeNouveau);
      window.removeEventListener("offline", horsLigne);
    };
  }, [sauvegarder, traiterFile]);

  // Copie locale reprise au chargement : on la renvoie au serveur.
  React.useEffect(() => {
    if (restaurees) {
      toast.info("Saisie non envoyée retrouvée sur la tablette : elle a été reprise.");
      minuteur.current = setTimeout(() => void sauvegarder(courant.current, version.current), 500);
    }
    return () => {
      if (minuteur.current) clearTimeout(minuteur.current);
    };
  }, [restaurees, sauvegarder]);

  async function ajouterPhotos(cible: CiblePhoto, fichiers: FileList | null) {
    if (!fichiers?.length) return;
    for (const fichier of Array.from(fichiers)) {
      try {
        const blob = await compresserPhoto(fichier);
        const photo: PhotoEnAttente = { id: nouvelId(), edlId: edl.id, cible, blob, creeLe: horodatage() };
        await mettreEnAttente(photo);
        setApercus((a) => ({ ...a, [photo.id]: URL.createObjectURL(blob) }));
        setAttente((l) => [...l, photo]);
      } catch (e) {
        console.error("ajouterPhotos", e);
        toast.error(`Photo « ${fichier.name} » illisible.`);
      }
    }
    void traiterFile();
  }

  // ── Modifications ───────────────────────────────────────────────────────
  const champ = <K extends keyof DonneesSaisieEdl>(cle: K, valeur: DonneesSaisieEdl[K]) =>
    modifier((d) => ({ ...d, [cle]: valeur }));

  const majPiece = (id: string, f: (p: PieceEdl) => PieceEdl) =>
    modifier((d) => ({ ...d, pieces: d.pieces.map((p) => (p.id === id ? f(p) : p)) }));

  const majElement = (pieceId: string, elementId: string, f: (e: ElementEdl) => ElementEdl) =>
    majPiece(pieceId, (p) => ({ ...p, elements: p.elements.map((e) => (e.id === elementId ? f(e) : e)) }));

  function ajouterPiece(modele: string) {
    const memes = courant.current.pieces.filter((p) => p.nom.startsWith(modele)).length;
    const nom = memes > 0 ? `${modele} ${memes + 1}` : modele;
    modifier((d) => ({ ...d, pieces: [...d.pieces, nouvellePiece(nom, modele)] }));
    toast.success(`${nom} ajoutée.`);
  }

  function deplacerPiece(index: number, sens: -1 | 1) {
    modifier((d) => {
      const cible = index + sens;
      if (cible < 0 || cible >= d.pieces.length) return d;
      const pieces = [...d.pieces];
      [pieces[index], pieces[cible]] = [pieces[cible], pieces[index]];
      return { ...d, pieces };
    });
  }

  // ── Étapes de l'assistant ───────────────────────────────────────────────
  const etapes: Etape[] = [
    { cle: "infos", titre: "Parties", aide: "Date de l'état des lieux, locataire et propriétaire." },
    { cle: "pieces", titre: "Pièces", aide: "Les pièces à visiter, dans l'ordre du parcours." },
    ...donnees.pieces.map((p) => ({
      cle: `piece:${p.id}`,
      titre: p.nom || "Pièce sans nom",
      aide: "Un état par élément. Photographiez ce qui mérite d'être prouvé.",
      pieceId: p.id,
    })),
    { cle: "compteurs", titre: "Compteurs", aide: "Relevés de l'électricité et de l'eau, avec une photo." },
    { cle: "cles", titre: "Clés et remarques", aide: "Clés remises et observations générales." },
    { cle: "apercu", titre: "Aperçu", aide: "Relisez tout avec le locataire avant de signer." },
    { cle: "signatures", titre: "Signatures", aide: "Le locataire et l'agent signent à l'écran." },
  ];
  // Parties est obligatoire : date, locataire et agent figurent sur le
  // document signé. Tant qu'elle n'est pas remplie, on y reste.
  const partiesCompletes = Boolean(
    donnees.date_edl && donnees.locataire_nom.trim() && donnees.agent_nom?.trim(),
  );
  const etapeAffichee = partiesCompletes ? etapeCle : "infos";
  const indexCourant = Math.max(0, etapes.findIndex((e) => e.cle === etapeAffichee));
  const etape = etapes[indexCourant];

  function etatDe(e: Etape): { etat: EtatEtape; detail?: string } {
    if (e.pieceId) {
      const piece = donnees.pieces.find((x) => x.id === e.pieceId);
      const total = piece?.elements.length ?? 0;
      const faits = piece ? renseignes(piece) : 0;
      return {
        etat: total > 0 && faits === total ? "complet" : faits > 0 ? "partiel" : "a_faire",
        detail: `${faits}/${total}`,
      };
    }
    switch (e.cle) {
      case "infos":
        return { etat: partiesCompletes ? "complet" : "a_faire" };
      case "pieces":
        return { etat: donnees.pieces.length > 0 ? "complet" : "a_faire" };
      case "compteurs": {
        const total = donnees.compteurs.length;
        const faits = donnees.compteurs.filter((c) => c.releve.trim()).length;
        return {
          etat: faits === total ? "complet" : faits > 0 ? "partiel" : "a_faire",
          detail: total ? `${faits}/${total}` : undefined,
        };
      }
      case "cles":
        return { etat: donnees.cles.some((c) => c.nombre > 0) ? "complet" : "a_faire" };
      case "apercu":
        return { etat: apercuVu ? "complet" : "a_faire" };
      default:
        return { etat: signatures.locataire && signatures.agent ? "complet" : "a_faire" };
    }
  }

  /** Montre les champs obligatoires vides et place le curseur sur le premier. */
  function signalerChampsManquants() {
    setAfficherErreurs(true);
    window.setTimeout(() => {
      const champ = document.querySelector<HTMLElement>(
        '[data-invalid="true"] input, [data-invalid="true"] [role="spinbutton"]',
      );
      champ?.scrollIntoView({ block: "center", behavior: "smooth" });
      champ?.focus({ preventScroll: true });
    }, 50);
  }

  function allerA(cle: string) {
    if (!partiesCompletes && cle !== "infos") {
      signalerChampsManquants();
      return;
    }
    // Quitter les signatures les efface : une signature vaut pour ce qui a
    // été relu, et la saisie peut encore changer.
    if (etapeRef.current === "signatures" && cle !== "signatures") {
      setSignatures({ locataire: null, agent: null });
    }
    if (cle === "apercu") setApercuVu(true);
    etapeRef.current = cle;
    setEtapeCle(cle);
    try {
      localStorage.setItem(cleEtape(edl.id), cle);
    } catch {
      // Sans conséquence : on repartira de la première étape.
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const suivante = etapes[indexCourant + 1];
  const precedente = etapes[indexCourant - 1];

  // L'étape courante reste visible dans la barre d'étapes, même au bout.
  React.useEffect(() => {
    document
      .getElementById(`etape-${etapeAffichee}`)
      ?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [etapeAffichee]);

  // ── Aperçu : ce qui reste à compléter ──────────────────────────────────
  const alertes: Alerte[] = [
    ...(!donnees.locataire_nom.trim()
      ? [{ texte: "Le nom du locataire manque.", etape: "infos", bloquant: true }]
      : []),
    ...(donnees.pieces.length === 0
      ? [{ texte: "Aucune pièce n'est ajoutée.", etape: "pieces", bloquant: true }]
      : []),
    ...donnees.pieces
      .filter((p) => renseignes(p) < p.elements.length)
      .map((p) => {
        const manque = p.elements.length - renseignes(p);
        return {
          texte: `${p.nom || "Pièce sans nom"} : ${manque} élément${manque > 1 ? "s" : ""} sans état.`,
          etape: `piece:${p.id}`,
          bloquant: false,
        };
      }),
    ...donnees.compteurs
      .filter((c) => !c.releve.trim())
      .map((c) => ({
        texte: `Compteur ${c.libelle || "sans nom"} : relevé manquant.`,
        etape: "compteurs",
        bloquant: false,
      })),
    ...(attente.length > 0
      ? [
          {
            texte: `${attente.length} photo${attente.length > 1 ? "s" : ""} pas encore envoyée${attente.length > 1 ? "s" : ""} : il faut du réseau.`,
            etape: etapeCle,
            bloquant: true,
          },
        ]
      : []),
    ...(!donnees.locataire_email?.trim() && !donnees.proprietaire_email?.trim()
      ? [
          {
            texte: "Aucune adresse e-mail : le PDF signé ne pourra pas être envoyé.",
            etape: "infos",
            bloquant: false,
          },
        ]
      : []),
  ];

  // ── Signature ───────────────────────────────────────────────────────────
  const manques = [
    !donnees.locataire_nom.trim() && "le nom du locataire",
    donnees.pieces.length === 0 && "au moins une pièce",
    !apercuVu && "la relecture de l'aperçu",
    attente.length > 0 && `l'envoi de ${attente.length} photo${attente.length > 1 ? "s" : ""}`,
    !signatures.locataire && "la signature du locataire",
    !signatures.agent && "la signature de l'agent",
    !enLigne && "le retour de la connexion",
  ].filter((m): m is string => Boolean(m));

  async function signer() {
    if (manques.length > 0 || !signatures.locataire || !signatures.agent) return;
    if (!confirm("Signer et clôturer cet état des lieux ? Il ne pourra plus être modifié.")) return;
    if (minuteur.current) clearTimeout(minuteur.current);
    setSignatureEnCours(true);
    const res = await signerEdl(edl.id, courant.current, {
      locataire: signatures.locataire,
      agent: signatures.agent,
    });
    setSignatureEnCours(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    try {
      localStorage.removeItem(cleLocale(edl.id));
      localStorage.removeItem(cleEtape(edl.id));
    } catch {
      // Sans conséquence.
    }
    toast.success("État des lieux signé.");
    router.refresh();
  }

  /** PDF de la saisie en cours, après un enregistrement immédiat. */
  async function voirPdf() {
    // Fenêtre ouverte tout de suite : ouverte après l'enregistrement, elle
    // serait bloquée par le navigateur comme une fenêtre surgissante.
    const fenetre = window.open("", "_blank");
    if (minuteur.current) clearTimeout(minuteur.current);
    await sauvegarder(courant.current, version.current);
    const adresse = `/admin/etats-des-lieux/${edl.id}/pdf`;
    if (fenetre) fenetre.location.href = adresse;
    else window.location.href = adresse;
  }

  // ── Rendu ───────────────────────────────────────────────────────────────
  const photosAttenteDe = (cible: CiblePhoto) =>
    attente.filter((p) => p.cible.type === cible.type && p.cible.id === cible.id);
  const pieceCourante = etape.pieceId
    ? donnees.pieces.find((p) => p.id === etape.pieceId) ?? null
    : null;

  const retirerElement = (piece: PieceEdl, el: ElementEdl) =>
    majPiece(piece.id, (p) => ({ ...p, elements: p.elements.filter((x) => x.id !== el.id) }));

  function ligneElement(piece: PieceEdl, el: ElementEdl) {
    const avant = comparaison?.get(cleComparaison(piece.nom, el.nom));
    return (
      <li
        key={el.id}
        className="grid gap-2 px-3 py-3 md:px-4 @min-[42rem]:grid-cols-[minmax(7.5rem,1fr)_20rem_minmax(8rem,1fr)_2.25rem] @min-[42rem]:items-center @min-[42rem]:gap-3"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1">
            <input
              value={el.nom}
              onChange={(e) => majElement(piece.id, el.id, (x) => ({ ...x, nom: e.target.value }))}
              aria-label="Élément"
              placeholder="Nom de l'élément"
              className="h-9 w-full min-w-0 rounded-lg bg-transparent px-2 text-sm font-medium text-foreground outline-none transition-colors placeholder:text-field-placeholder hover:bg-default focus:bg-default"
            />
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label={`Retirer ${el.nom}`}
              onPress={() => retirerElement(piece, el)}
              className="shrink-0 text-muted @min-[42rem]:hidden"
            >
              <X />
            </Button>
          </div>
          {comparaison && (
            <p className="px-2 text-xs text-muted">
              À l&apos;entrée :{" "}
              <span className="font-medium text-foreground">{avant ? libelleEtat(avant.etat) : "non relevé"}</span>
              {avant?.commentaire ? ` · ${avant.commentaire}` : ""}
            </p>
          )}
        </div>
        <ToggleButtonGroup
          aria-label={`État : ${el.nom}`}
          selectionMode="single"
          selectedKeys={el.etat ? [el.etat] : []}
          onSelectionChange={(cles) => {
            const choix = [...cles][0];
            majElement(piece.id, el.id, (x) => ({ ...x, etat: (choix ?? "") as ElementEdl["etat"] }));
          }}
          fullWidth
          className="w-full"
        >
          {ETATS.map((etat, i) => (
            <ToggleButton
              key={etat.valeur}
              id={etat.valeur}
              className="h-10 flex-1 px-1.5 text-[13px] md:h-10"
              style={
                {
                  "--toggle-button-bg-selected": etat.pdf,
                  "--toggle-button-bg-selected-hover": etat.pdf,
                  "--toggle-button-bg-selected-pressed": etat.pdf,
                  "--toggle-button-fg-selected": "#fff",
                } as React.CSSProperties
              }
            >
              {i > 0 && <ToggleButtonGroup.Separator />}
              {etat.libelle}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <Input
          variant="secondary"
          value={el.commentaire}
          onChange={(e) => majElement(piece.id, el.id, (x) => ({ ...x, commentaire: e.target.value }))}
          placeholder="Rayure, tache, manquant…"
          aria-label={`Commentaire : ${el.nom}`}
          className="h-10 w-full"
        />
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={`Retirer ${el.nom}`}
          onPress={() => retirerElement(piece, el)}
          className="hidden text-muted @min-[42rem]:inline-flex"
        >
          <X />
        </Button>
      </li>
    );
  }

  const etatSuivant = etatDe(etape).etat;
  const libelleSuivant =
    suivante?.cle === "apercu"
      ? "Voir l'aperçu"
      : etatSuivant === "complet" || etape.cle === "infos"
        ? "Suivant"
        : "Passer";
  const suivantPrincipal = etatSuivant === "complet" || suivante?.cle === "apercu" || etape.cle === "infos";
  const erreur = (vide: boolean) => afficherErreurs && vide;

  return (
    <div className="space-y-5">
      {/* En-tête : où l'on en est, et l'accès direct à chaque étape */}
      <div className="sticky top-14 z-20 -mx-4 border-b border-separator bg-stone-50/90 px-4 pb-2 pt-3 backdrop-blur md:-mx-6 md:px-6 xl:-mx-8 xl:px-8">
        <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <IndicateurSauvegarde statut={statut} enregistreA={enregistreA} erreur={erreurSauvegarde} />
          {!enLigne && (
            <Chip size="sm" color="warning" variant="soft">
              <CloudOff className="size-3.5" />
              Hors connexion : la saisie reste sur la tablette
            </Chip>
          )}
          {attente.length > 0 && (
            <Chip size="sm" variant="soft">
              <Clock className="size-3.5" />
              {`${attente.length} photo${attente.length > 1 ? "s" : ""} en attente d'envoi`}
            </Chip>
          )}
        </div>
        <ol
          aria-label="Étapes de l'état des lieux"
          className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {etapes.map((e, i) => {
            const { etat, detail } = etatDe(e);
            const actif = e.cle === etape.cle;
            const verrouillee = !partiesCompletes && e.cle !== "infos";
            return (
              <li key={e.cle} className="shrink-0">
                <button
                  id={`etape-${e.cle}`}
                  type="button"
                  onClick={() => allerA(e.cle)}
                  disabled={verrouillee}
                  aria-current={actif ? "step" : undefined}
                  title={verrouillee ? "Remplissez d'abord l'étape Parties" : undefined}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                    actif
                      ? "bg-foreground text-white"
                      : "text-muted hover:bg-default hover:text-foreground",
                  )}
                >
                  {etat === "complet" && !actif ? (
                    <Check className="size-3.5 text-success" />
                  ) : (
                    <span className={cn("text-xs tabular-nums", actif ? "text-white/60" : "opacity-60")}>{i + 1}</span>
                  )}
                  {e.titre}
                  {detail && etat === "partiel" && (
                    <span className={cn("text-xs tabular-nums", actif ? "text-white/60" : "opacity-70")}>{detail}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
        <ProgressBar
          aria-label="Avancement"
          value={indexCourant + 1}
          maxValue={etapes.length}
          size="sm"
          className="mt-1"
        >
          <ProgressBar.Track className="h-1">
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
      </div>

      {erreurPhoto && (
        <Card className="flex-row items-center gap-3 p-4 text-sm">
          <AlertTriangle className="size-4 shrink-0 text-warning" />
          {erreurPhoto}
        </Card>
      )}

      {/* Titre de l'étape */}
      <header>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">{etape.titre}</h2>
        <p className="mt-1 text-sm text-muted">{etape.aide}</p>
      </header>

      {/* ── 1. Parties ─────────────────────────────────────────────────── */}
      {etape.cle === "infos" && (
        <Card className="gap-0 p-5 md:p-6">
          <Fieldset className="gap-4">
            <Fieldset.Legend className="mb-4 font-semibold">Rendez-vous</Fieldset.Legend>
            <div className="grid gap-4 md:grid-cols-2">
              <ChampDate
                libelle="Date de l'état des lieux"
                valeur={donnees.date_edl}
                onChange={(v) => champ("date_edl", v)}
                requis
                invalide={erreur(!donnees.date_edl)}
              />
              <Champ
                libelle="Agent de l'agence"
                valeur={donnees.agent_nom ?? ""}
                onChange={(v) => champ("agent_nom", v)}
                requis
                invalide={erreur(!donnees.agent_nom?.trim())}
                message="Indiquez l'agent qui fait la visite."
              />
            </div>
          </Fieldset>
          <Separator className="my-6" />
          <Fieldset className="gap-4">
            <Fieldset.Legend className="mb-4 font-semibold">Locataire</Fieldset.Legend>
            <div className="grid gap-4 md:grid-cols-3">
              <Champ
                libelle="Nom complet"
                valeur={donnees.locataire_nom}
                onChange={(v) => champ("locataire_nom", v)}
                requis
                invalide={erreur(!donnees.locataire_nom.trim())}
                message="Indiquez le nom du locataire."
              />
              <Champ libelle="Téléphone" type="tel" valeur={donnees.locataire_telephone ?? ""} onChange={(v) => champ("locataire_telephone", v)} />
              <Champ libelle="E-mail" type="email" valeur={donnees.locataire_email ?? ""} onChange={(v) => champ("locataire_email", v)} />
            </div>
            <div className="mt-2">
              <p className="text-sm font-medium text-foreground">
                Pièce d&apos;identité <span className="font-normal text-muted">· facultatif</span>
              </p>
              <p className="mt-0.5 text-sm text-muted">
                Recto et verso. Consultable dans l&apos;admin uniquement : elle ne figure pas dans le PDF envoyé.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
                {(["recto", "verso"] as const).map((face) => {
                  const cle = face === "recto" ? "piece_identite_recto" : "piece_identite_verso";
                  return (
                    <PhotoPieceIdentite
                      key={face}
                      face={face}
                      chemin={donnees[cle]}
                      attente={photosAttenteDe({ type: "identite", id: face })}
                      apercus={apercus}
                      onRetirer={() => champ(cle, null)}
                      onAjouter={(fichiers) => void ajouterPhotos({ type: "identite", id: face }, fichiers)}
                    />
                  );
                })}
              </div>
            </div>
          </Fieldset>
          <Separator className="my-6" />
          <Fieldset className="gap-4">
            <Fieldset.Legend className="mb-4 font-semibold">Propriétaire</Fieldset.Legend>
            <div className="grid gap-4 md:grid-cols-2">
              <Champ libelle="Nom" valeur={donnees.proprietaire_nom ?? ""} onChange={(v) => champ("proprietaire_nom", v)} />
              <Champ libelle="E-mail" type="email" valeur={donnees.proprietaire_email ?? ""} onChange={(v) => champ("proprietaire_email", v)} />
            </div>
          </Fieldset>
          <p className="mt-6 text-sm text-muted">Le PDF signé sera envoyé aux adresses e-mail indiquées.</p>
        </Card>
      )}

      {/* ── 2. Pièces ──────────────────────────────────────────────────── */}
      {etape.cle === "pieces" && (
        <Card className="gap-0 p-0">
          {donnees.pieces.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted">Aucune pièce pour l&apos;instant : ajoutez-en ci-dessous.</p>
          ) : (
            <ul className="divide-y divide-separator">
              {donnees.pieces.map((p, i) => {
                const { etat, detail } = etatDe({ cle: `piece:${p.id}`, titre: p.nom, aide: "", pieceId: p.id });
                return (
                  <li key={p.id} className="flex items-center gap-2 px-3 py-2.5 md:px-4">
                    <div className="flex flex-col">
                      <Button isIconOnly size="sm" variant="ghost" aria-label={`Monter ${p.nom}`} isDisabled={i === 0} onPress={() => deplacerPiece(i, -1)} className="h-6 w-8 text-muted md:h-6 md:w-8">
                        <ArrowUp />
                      </Button>
                      <Button isIconOnly size="sm" variant="ghost" aria-label={`Descendre ${p.nom}`} isDisabled={i === donnees.pieces.length - 1} onPress={() => deplacerPiece(i, 1)} className="h-6 w-8 text-muted md:h-6 md:w-8">
                        <ArrowDown />
                      </Button>
                    </div>
                    <Input
                      variant="secondary"
                      value={p.nom}
                      onChange={(e) => majPiece(p.id, (x) => ({ ...x, nom: e.target.value }))}
                      aria-label="Nom de la pièce"
                      className="h-10 min-w-0 flex-1 font-medium"
                    />
                    <span className="hidden w-16 items-center justify-end gap-1 text-sm tabular-nums text-muted sm:inline-flex">
                      {etat === "complet" && <Check className="size-3.5 text-success" />}
                      {detail}
                    </span>
                    <Button variant="secondary" size="sm" onPress={() => allerA(`piece:${p.id}`)}>
                      <Pencil />
                      <span className="hidden sm:inline">Saisir</span>
                    </Button>
                    <Button
                      isIconOnly
                      size="sm"
                      variant="ghost"
                      aria-label={`Retirer la pièce ${p.nom}`}
                      className="text-muted"
                      onPress={() => {
                        if (confirm(`Retirer la pièce « ${p.nom} » et sa saisie ?`)) {
                          modifier((d) => ({ ...d, pieces: d.pieces.filter((x) => x.id !== p.id) }));
                        }
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="border-t border-separator p-4 md:p-5">
            <p className="mb-3 text-sm font-medium">Ajouter une pièce</p>
            <div className="flex flex-wrap gap-2">
              {Object.keys(MODELES_PIECES).map((m) => (
                <Button key={m} variant="tertiary" size="sm" onPress={() => ajouterPiece(m)}>
                  <Plus />
                  {m}
                </Button>
              ))}
            </div>
          </div>
        </Card>
      )}

      {/* ── 3. Une page par pièce ──────────────────────────────────────── */}
      {pieceCourante && (
        <>
          <Card className="gap-0 p-0">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 md:px-5">
              <ProgressBar
                aria-label="Éléments relevés"
                value={renseignes(pieceCourante)}
                maxValue={Math.max(1, pieceCourante.elements.length)}
                size="sm"
                color={etatDe(etape).etat === "complet" ? "success" : "accent"}
                className="min-w-[12rem] flex-1 gap-1.5"
              >
                <span className="text-sm font-medium">
                  {renseignes(pieceCourante)} sur {pieceCourante.elements.length} éléments relevés
                </span>
                <ProgressBar.Track>
                  <ProgressBar.Fill />
                </ProgressBar.Track>
              </ProgressBar>
              {renseignes(pieceCourante) < pieceCourante.elements.length && (
                <Button
                  variant="secondary"
                  onPress={() =>
                    majPiece(pieceCourante.id, (p) => ({
                      ...p,
                      elements: p.elements.map((e) => (e.etat === "" ? { ...e, etat: "bon" } : e)),
                    }))
                  }
                >
                  <Check />
                  Le reste en bon état
                </Button>
              )}
            </div>
            <div className="@container border-t border-separator">
              <div className="hidden px-4 py-2 text-xs font-medium text-muted @min-[42rem]:grid @min-[42rem]:grid-cols-[minmax(7.5rem,1fr)_20rem_minmax(8rem,1fr)_2.25rem] @min-[42rem]:gap-3">
                <span className="px-2">Élément</span>
                <span>État</span>
                <span>Commentaire</span>
                <span />
              </div>
              <ul className="divide-y divide-separator">
                {pieceCourante.elements.map((el) => ligneElement(pieceCourante, el))}
              </ul>
              <div className="border-t border-separator px-2 py-2 md:px-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onPress={() =>
                    majPiece(pieceCourante.id, (p) => ({
                      ...p,
                      elements: [...p.elements, { id: nouvelId(), nom: "", etat: "", commentaire: "" }],
                    }))
                  }
                >
                  <Plus />
                  Ajouter un élément
                </Button>
              </div>
            </div>
          </Card>
          <Card className="gap-6 p-5 md:p-6">
            <Fieldset className="gap-3">
              <Fieldset.Legend className="mb-4 font-semibold">Photos de la pièce</Fieldset.Legend>
              <GaleriePhotos
                chemins={pieceCourante.photos}
                attente={photosAttenteDe({ type: "piece", id: pieceCourante.id })}
                apercus={apercus}
                onRetirer={(chemin) => majPiece(pieceCourante.id, (p) => ({ ...p, photos: p.photos.filter((x) => x !== chemin) }))}
                onAjouter={(fichiers) => void ajouterPhotos({ type: "piece", id: pieceCourante.id }, fichiers)}
              />
            </Fieldset>
            <TextField
              variant="secondary"
              fullWidth
              value={pieceCourante.commentaire}
              onChange={(v) => majPiece(pieceCourante.id, (p) => ({ ...p, commentaire: v }))}
            >
              <Label>Remarque sur la pièce</Label>
              <TextArea rows={2} placeholder="Facultatif" />
            </TextField>
          </Card>
        </>
      )}

      {/* ── 4. Compteurs ───────────────────────────────────────────────── */}
      {etape.cle === "compteurs" && (
        <Card className="gap-0 p-0">
          {donnees.compteurs.length === 0 && (
            <p className="p-6 text-center text-sm text-muted">Aucun compteur : ajoutez-en un ci-dessous.</p>
          )}
          <ul className="divide-y divide-separator">
            {donnees.compteurs.map((c) => {
              const releveEntree = entree?.compteurs.find((x) => x.libelle === c.libelle)?.releve;
              const majCompteur = (f: (x: typeof c) => typeof c) =>
                modifier((d) => ({ ...d, compteurs: d.compteurs.map((x) => (x.id === c.id ? f(x) : x)) }));
              return (
                <li key={c.id} className="grid gap-4 p-4 md:p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <Champ libelle="Compteur" valeur={c.libelle} onChange={(v) => majCompteur((x) => ({ ...x, libelle: v }))} />
                    <Champ libelle="N° de compteur" valeur={c.numero} onChange={(v) => majCompteur((x) => ({ ...x, numero: v }))} />
                    <Champ
                      libelle="Relevé ou crédit restant"
                      valeur={c.releve}
                      inputMode="decimal"
                      description={releveEntree ? `À l'entrée : ${releveEntree}` : undefined}
                      onChange={(v) => majCompteur((x) => ({ ...x, releve: v }))}
                    />
                  </div>
                  <div className="flex items-end justify-between gap-2">
                    <GaleriePhotos
                      chemins={c.photo ? [c.photo] : []}
                      attente={photosAttenteDe({ type: "compteur", id: c.id })}
                      apercus={apercus}
                      unique
                      onRetirer={() => majCompteur((x) => ({ ...x, photo: null }))}
                      onAjouter={(fichiers) => void ajouterPhotos({ type: "compteur", id: c.id }, fichiers)}
                    />
                    <Button
                      isIconOnly
                      size="sm"
                      variant="ghost"
                      aria-label={`Retirer le compteur ${c.libelle}`}
                      className="text-muted"
                      onPress={() => modifier((d) => ({ ...d, compteurs: d.compteurs.filter((x) => x.id !== c.id) }))}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="border-t border-separator px-2 py-2 md:px-3">
            <Button
              variant="ghost"
              size="sm"
              onPress={() =>
                modifier((d) => ({
                  ...d,
                  compteurs: [...d.compteurs, { id: nouvelId(), libelle: "", numero: "", releve: "", photo: null }],
                }))
              }
            >
              <Plus />
              Ajouter un compteur
            </Button>
          </div>
        </Card>
      )}

      {/* ── 5. Clés et remarques ───────────────────────────────────────── */}
      {etape.cle === "cles" && (
        <>
          <Card className="gap-0 p-0">
            <ul className="divide-y divide-separator">
              {donnees.cles.map((c) => {
                const nombreEntree = entree?.cles.find((x) => x.libelle === c.libelle)?.nombre;
                return (
                  <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3 md:px-5">
                    <Input
                      variant="secondary"
                      value={c.libelle}
                      onChange={(e) => modifier((d) => ({ ...d, cles: d.cles.map((x) => (x.id === c.id ? { ...x, libelle: e.target.value } : x)) }))}
                      aria-label="Type de clé"
                      placeholder="Type de clé"
                      className="h-10 min-w-[11rem] flex-1"
                    />
                    {nombreEntree != null && <span className="text-xs text-muted">Entrée : {nombreEntree}</span>}
                    <NumberField
                      aria-label={`Nombre : ${c.libelle || "clés"}`}
                      value={c.nombre}
                      minValue={0}
                      variant="secondary"
                      onChange={(n) =>
                        modifier((d) => ({
                          ...d,
                          cles: d.cles.map((x) => (x.id === c.id ? { ...x, nombre: Number.isFinite(n) ? Math.max(0, n) : 0 } : x)),
                        }))
                      }
                      className="w-36"
                    >
                      <NumberField.Group className="h-10">
                        <NumberField.DecrementButton />
                        <NumberField.Input className="text-center font-semibold" />
                        <NumberField.IncrementButton />
                      </NumberField.Group>
                    </NumberField>
                    <Button
                      isIconOnly
                      size="sm"
                      variant="ghost"
                      aria-label={`Retirer ${c.libelle}`}
                      className="text-muted"
                      onPress={() => modifier((d) => ({ ...d, cles: d.cles.filter((x) => x.id !== c.id) }))}
                    >
                      <Trash2 />
                    </Button>
                  </li>
                );
              })}
            </ul>
            <div className="border-t border-separator px-2 py-2 md:px-3">
              <Button
                variant="ghost"
                size="sm"
                onPress={() => modifier((d) => ({ ...d, cles: [...d.cles, { id: nouvelId(), libelle: "", nombre: 1 }] }))}
              >
                <Plus />
                Ajouter un type de clé
              </Button>
            </div>
          </Card>
          <Card className="p-5 md:p-6">
            <TextField
              variant="secondary"
              fullWidth
              value={donnees.observations ?? ""}
              onChange={(v) => champ("observations", v)}
            >
              <Label>Observations générales</Label>
              <TextArea rows={4} placeholder="Propreté générale, réserves du locataire, travaux prévus…" />
            </TextField>
          </Card>
        </>
      )}

      {/* ── 6. Aperçu ──────────────────────────────────────────────────── */}
      {etape.cle === "apercu" && (
        <div className="space-y-4">
          {alertes.length > 0 ? (
            <Card className="gap-0 p-0">
              {/* Repliable : ouvert d'office seulement si un point empêche de signer. */}
              <Disclosure defaultExpanded={alertes.some((a) => a.bloquant)}>
                <Disclosure.Heading>
                  <Disclosure.Trigger className="flex w-full items-center gap-3 p-4 text-left md:px-5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-warning-soft text-warning">
                      <AlertTriangle className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-foreground">
                        {`${alertes.length} point${alertes.length > 1 ? "s" : ""} à vérifier`}
                      </span>
                      <span className="block text-sm text-muted">
                        {alertes.some((a) => a.bloquant)
                          ? `${alertes.filter((a) => a.bloquant).length} empêche${alertes.filter((a) => a.bloquant).length > 1 ? "nt" : ""} de signer`
                          : "Rien n'empêche de signer : ces points figureront tels quels."}
                      </span>
                    </span>
                    <Disclosure.Indicator className="text-muted" />
                  </Disclosure.Trigger>
                </Disclosure.Heading>
                <Disclosure.Content>
                  <Disclosure.Body className="p-0">
                    <ul className="divide-y divide-separator border-t border-separator">
                      {alertes.map((a) => (
                        <li key={a.texte} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm md:px-5">
                          <span className="flex min-w-0 items-center gap-2">
                            {a.bloquant && (
                              <Chip size="sm" color="danger" variant="soft">
                                Bloquant
                              </Chip>
                            )}
                            <span className={a.bloquant ? "text-foreground" : "text-muted"}>{a.texte}</span>
                          </span>
                          {a.etape !== etape.cle && (
                            <Button size="sm" variant="ghost" onPress={() => allerA(a.etape)}>
                              Compléter
                            </Button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </Disclosure.Body>
                </Disclosure.Content>
              </Disclosure>
            </Card>
          ) : (
            <Card className="flex-row items-center gap-3 p-4 md:px-5">
              <CheckCircle2 className="size-5 text-success" />
              <span className="font-medium">Tout est renseigné.</span>
            </Card>
          )}

          <Card className="flex-row flex-wrap items-center gap-3 p-4 md:px-5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-default">
              <FileText className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">Document PDF</p>
              <p className="text-sm text-muted">Tel qu&apos;il sera envoyé, marqué « aperçu ». Les signatures s&apos;ajoutent ensuite.</p>
            </div>
            <Button variant="secondary" onPress={() => void voirPdf()} isDisabled={!enLigne}>
              Voir le PDF
            </Button>
          </Card>

          <SectionApercu titre="Parties" onModifier={() => allerA("infos")}>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Donnee libelle="Date" valeur={donnees.date_edl ? new Date(donnees.date_edl).toLocaleDateString("fr-FR", { timeZone: "UTC" }) : ""} />
              <Donnee libelle="Agent" valeur={donnees.agent_nom} />
              <Donnee libelle="Locataire" valeur={[donnees.locataire_nom, donnees.locataire_telephone, donnees.locataire_email].filter(Boolean).join(" · ")} />
              <Donnee libelle="Propriétaire" valeur={[donnees.proprietaire_nom, donnees.proprietaire_email].filter(Boolean).join(" · ")} />
              <Donnee
                libelle="Pièce d'identité"
                valeur={
                  donnees.piece_identite_recto && donnees.piece_identite_verso
                    ? "Recto et verso"
                    : donnees.piece_identite_recto
                      ? "Recto seulement"
                      : donnees.piece_identite_verso
                        ? "Verso seulement"
                        : "Non fournie (facultatif)"
                }
              />
            </dl>
          </SectionApercu>

          {donnees.pieces.map((p) => (
            <SectionApercu
              key={p.id}
              titre={p.nom || "Pièce sans nom"}
              detail={`${renseignes(p)} / ${p.elements.length}`}
              onModifier={() => allerA(`piece:${p.id}`)}
            >
              <ul className="divide-y divide-separator text-sm">
                {p.elements.map((el) => {
                  const avant = comparaison?.get(cleComparaison(p.nom, el.nom));
                  return (
                    <li
                      key={el.id}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 py-2.5 sm:grid-cols-[minmax(0,1fr)_7rem_minmax(0,1.2fr)]"
                    >
                      <span className="font-medium text-foreground">
                        {el.nom || "Élément sans nom"}
                        {comparaison && (
                          <span className="block text-xs font-normal text-muted">
                            Entrée : {avant ? libelleEtat(avant.etat) : "non relevé"}
                          </span>
                        )}
                      </span>
                      <span className="justify-self-end sm:justify-self-start">
                        <PastilleEtat etat={el.etat} />
                      </span>
                      <span className="col-span-2 text-muted sm:col-span-1">{el.commentaire}</span>
                    </li>
                  );
                })}
              </ul>
              {p.commentaire && <p className="text-sm text-muted">Remarque : {p.commentaire}</p>}
              {p.photos.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {p.photos.map((chemin) =>
                    apercus[chemin] ? (
                      // eslint-disable-next-line @next/next/no-img-element -- lien signé temporaire ou aperçu local
                      <img key={chemin} src={apercus[chemin]} alt="" className="h-16 w-20 rounded-xl object-cover" />
                    ) : null,
                  )}
                </div>
              )}
            </SectionApercu>
          ))}

          <SectionApercu titre="Compteurs" onModifier={() => allerA("compteurs")}>
            <ul className="divide-y divide-separator text-sm">
              {donnees.compteurs.map((c) => (
                <li key={c.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                  <span className="font-medium text-foreground">{c.libelle || "Compteur sans nom"}</span>
                  <span className="text-muted">
                    N° {c.numero || "—"} · relevé{" "}
                    {c.releve ? <span className="text-foreground">{c.releve}</span> : "non renseigné"}
                  </span>
                </li>
              ))}
            </ul>
          </SectionApercu>

          <SectionApercu titre="Clés et remarques" onModifier={() => allerA("cles")}>
            <ul className="divide-y divide-separator text-sm">
              {donnees.cles.map((c) => (
                <li key={c.id} className="flex justify-between gap-2 py-2.5">
                  <span className="text-foreground">{c.libelle || "Clé sans nom"}</span>
                  <span className="font-semibold tabular-nums">{c.nombre}</span>
                </li>
              ))}
            </ul>
            {donnees.observations && (
              <p className="whitespace-pre-line text-sm text-muted">{donnees.observations}</p>
            )}
          </SectionApercu>
        </div>
      )}

      {/* ── 7. Signatures ──────────────────────────────────────────────── */}
      {etape.cle === "signatures" && (
        <Card className="gap-6 p-5 md:p-6">
          {apercuVu ? (
            <p className="flex items-center gap-2 text-sm text-muted">
              <CheckCircle2 className="size-4 text-success" />
              Aperçu relu. En signant, le locataire et l&apos;agent valident ce document.
            </p>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-warning-soft p-3 text-sm text-foreground">
              La saisie a changé depuis le dernier aperçu : relisez-le avant de signer.
              <Button size="sm" variant="secondary" onPress={() => allerA("apercu")}>
                Revoir l&apos;aperçu
              </Button>
            </div>
          )}
          <div className="grid gap-6 md:grid-cols-2">
            <PadSignature
              libelle={`Le locataire${donnees.locataire_nom ? ` : ${donnees.locataire_nom}` : ""}`}
              onChange={(png) => setSignatures((s) => ({ ...s, locataire: png }))}
            />
            <PadSignature
              libelle={`L'agent${donnees.agent_nom ? ` : ${donnees.agent_nom}` : ""}`}
              onChange={(png) => setSignatures((s) => ({ ...s, agent: png }))}
            />
          </div>
          {manques.length > 0 && (
            <p className="text-sm text-muted">Pour signer, il manque : {manques.join(", ")}.</p>
          )}
        </Card>
      )}

      {/* Barre d'actions, au-dessus de la navigation du bas */}
      <div className="sticky bottom-[calc(var(--hauteur-nav-bas,0px)+0.75rem)] z-20 flex items-center gap-2 rounded-full bg-surface/95 p-1.5 shadow-overlay backdrop-blur">
        <Button
          variant="tertiary"
          size="lg"
          onPress={() => precedente && allerA(precedente.cle)}
          isDisabled={!precedente}
          aria-label="Étape précédente"
        >
          <ArrowLeft />
          <span className="hidden sm:inline">Précédent</span>
        </Button>
        <p className="min-w-0 flex-1 truncate text-center text-sm tabular-nums text-muted">
          Étape {indexCourant + 1} sur {etapes.length}
        </p>
        {etape.cle === "signatures" ? (
          <Button
            variant="primary"
            size="lg"
            onPress={() => void signer()}
            isDisabled={manques.length > 0 || signatureEnCours}
          >
            {signatureEnCours ? <Loader2 className="animate-spin" /> : <Check />}
            Signer et clôturer
          </Button>
        ) : etape.cle === "apercu" ? (
          <Button variant="primary" size="lg" onPress={() => allerA("signatures")}>
            Passer aux signatures
            <ArrowRight />
          </Button>
        ) : (
          <Button
            variant={suivantPrincipal ? "primary" : "secondary"}
            size="lg"
            onPress={() => {
              if (etape.cle === "infos" && !partiesCompletes) signalerChampsManquants();
              else if (suivante) allerA(suivante.cle);
            }}
          >
            {libelleSuivant}
            <ArrowRight />
          </Button>
        )}
      </div>
    </div>
  );
}

const COULEUR_ETAT: Record<string, "success" | "warning" | "danger" | "default"> = {
  tres_bon: "success",
  bon: "success",
  moyen: "warning",
  mauvais: "danger",
  absent: "default",
};

function PastilleEtat({ etat }: { etat: ElementEdl["etat"] }) {
  if (!etat) {
    return (
      <Chip size="sm" variant="tertiary">
        Non renseigné
      </Chip>
    );
  }
  return (
    <Chip size="sm" variant="soft" color={COULEUR_ETAT[etat] ?? "default"}>
      {libelleEtat(etat)}
    </Chip>
  );
}

function SectionApercu({
  titre,
  detail,
  onModifier,
  children,
}: {
  titre: string;
  detail?: string;
  onModifier: () => void;
  children: React.ReactNode;
}) {
  return (
    <Card className="gap-3 p-4 md:p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-baseline gap-2 text-base font-semibold text-foreground">
          {titre}
          {detail && <span className="text-sm font-normal tabular-nums text-muted">{detail}</span>}
        </h3>
        <Button size="sm" variant="ghost" onPress={onModifier}>
          <Pencil />
          Modifier
        </Button>
      </div>
      {children}
    </Card>
  );
}

function Donnee({ libelle, valeur }: { libelle: string; valeur?: string | null }) {
  return (
    <div>
      <dt className="text-xs text-muted">{libelle}</dt>
      <dd className={cn("mt-0.5 text-sm", valeur?.trim() ? "font-medium text-foreground" : "text-muted")}>
        {valeur?.trim() || "Non renseigné"}
      </dd>
    </div>
  );
}

function IndicateurSauvegarde({
  statut,
  enregistreA,
  erreur,
}: {
  statut: StatutSauvegarde;
  enregistreA: Date | null;
  erreur: string | null;
}) {
  const heure = enregistreA?.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const contenu: Record<StatutSauvegarde, [string, string]> = {
    a_jour: ["bg-success", heure ? `Enregistré à ${heure}` : "Enregistré"],
    modifie: ["bg-muted", "Modifications en cours…"],
    en_cours: ["bg-muted", "Enregistrement…"],
    hors_ligne: ["bg-warning", "Enregistré sur la tablette, envoi au retour du réseau"],
    erreur: ["bg-danger", `Non enregistré : ${erreur ?? "erreur"}`],
  };
  const [pastille, texte] = contenu[statut];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs", statut === "erreur" ? "text-danger" : "text-muted")}>
      <span className={cn("size-1.5 rounded-full", pastille)} />
      {texte}
    </span>
  );
}

function Champ({
  libelle,
  valeur,
  onChange,
  type = "text",
  inputMode,
  requis = false,
  invalide = false,
  message = "Champ obligatoire.",
  description,
}: {
  libelle: string;
  valeur: string;
  onChange: (v: string) => void;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  requis?: boolean;
  invalide?: boolean;
  message?: string;
  description?: string;
}) {
  return (
    <TextField
      value={valeur}
      onChange={onChange}
      type={type}
      isRequired={requis}
      isInvalid={invalide}
      variant="secondary"
      fullWidth
    >
      <Label>{libelle}</Label>
      <Input inputMode={inputMode} className="h-11" />
      {description && <Description>{description}</Description>}
      <FieldError>{message}</FieldError>
    </TextField>
  );
}

/** Une face de la pièce d'identité : vignette au format carte, une seule photo. */
function PhotoPieceIdentite({
  face,
  chemin,
  attente,
  apercus,
  onRetirer,
  onAjouter,
}: {
  face: "recto" | "verso";
  chemin: string | null;
  attente: PhotoEnAttente[];
  apercus: Record<string, string>;
  onRetirer: () => void;
  onAjouter: (fichiers: FileList | null) => void;
}) {
  const inputId = React.useId();
  const libelle = face === "recto" ? "Recto" : "Verso";
  const enAttente = attente[0];
  const cadre = "relative aspect-[1.586] w-full overflow-hidden rounded-2xl bg-default sm:w-44";
  const etiquette = (
    <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
      {libelle}
    </span>
  );

  if (chemin) {
    return (
      <div className={cadre}>
        {apercus[chemin] && (
          // eslint-disable-next-line @next/next/no-img-element -- lien signé temporaire ou aperçu local
          <img src={apercus[chemin]} alt={`Pièce d'identité, ${face}`} className="h-full w-full object-cover" />
        )}
        {etiquette}
        <button
          type="button"
          onClick={onRetirer}
          className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur"
          aria-label={`Retirer la photo du ${face}`}
        >
          <X className="size-3.5" />
        </button>
      </div>
    );
  }

  if (enAttente) {
    return (
      <div className={cadre}>
        {apercus[enAttente.id] && (
          // eslint-disable-next-line @next/next/no-img-element -- aperçu local avant envoi
          <img src={apercus[enAttente.id]} alt="" className="h-full w-full object-cover opacity-60" />
        )}
        <span className="absolute inset-0 flex items-center justify-center">
          <Clock className="size-5 text-white drop-shadow" />
        </span>
        {etiquette}
      </div>
    );
  }

  return (
    <label
      htmlFor={inputId}
      className={cn(
        cadre,
        "flex cursor-pointer flex-col items-center justify-center gap-1.5 border border-dashed border-border text-xs font-medium text-muted transition-colors hover:bg-default-hover hover:text-foreground",
      )}
    >
      <Contact className="size-6" />
      <span>{libelle}</span>
      <span className="font-normal">Prendre une photo</span>
      <input
        id={inputId}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          onAjouter(e.target.files);
          e.target.value = "";
        }}
      />
    </label>
  );
}

function GaleriePhotos({
  chemins,
  attente,
  apercus,
  unique = false,
  onRetirer,
  onAjouter,
}: {
  chemins: string[];
  attente: PhotoEnAttente[];
  apercus: Record<string, string>;
  unique?: boolean;
  onRetirer: (chemin: string) => void;
  onAjouter: (fichiers: FileList | null) => void;
}) {
  const inputId = React.useId();
  const plein = unique && chemins.length + attente.length >= 1;
  return (
    <div className="flex flex-wrap gap-2">
      {chemins.map((chemin) => (
        <div key={chemin} className="relative size-24 overflow-hidden rounded-2xl bg-default">
          {apercus[chemin] && (
            // eslint-disable-next-line @next/next/no-img-element -- lien signé temporaire ou aperçu local
            <img src={apercus[chemin]} alt="" className="h-full w-full object-cover" />
          )}
          <button
            type="button"
            onClick={() => onRetirer(chemin)}
            className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur"
            aria-label="Retirer la photo"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ))}
      {attente.map((p) => (
        <div key={p.id} className="relative size-24 overflow-hidden rounded-2xl bg-default">
          {apercus[p.id] && (
            // eslint-disable-next-line @next/next/no-img-element -- aperçu local avant envoi
            <img src={apercus[p.id]} alt="" className="h-full w-full object-cover opacity-60" />
          )}
          <span className="absolute inset-0 flex items-center justify-center">
            <Clock className="size-5 text-white drop-shadow" />
          </span>
        </div>
      ))}
      {!plein && (
        <label
          htmlFor={inputId}
          className="flex size-24 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl bg-default text-xs font-medium text-muted transition-colors hover:bg-default-hover hover:text-foreground"
        >
          <Camera className="size-5" />
          Ajouter
          <input
            id={inputId}
            type="file"
            accept="image/*"
            multiple={!unique}
            className="sr-only"
            onChange={(e) => {
              onAjouter(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      )}
    </div>
  );
}
