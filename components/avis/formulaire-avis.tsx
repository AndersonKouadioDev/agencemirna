"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Star } from "lucide-react";
import {
  Button,
  Card,
  Checkbox,
  Description,
  FieldError,
  Input,
  Label,
  ListBox,
  Select,
  TextArea,
  TextField,
} from "@heroui/react";
import { ChampPiege, useAntiRobot } from "@/components/anti-robot";
import { deposerAvis } from "@/src/actions/avis";
import { cn } from "@/lib/utils";

const LIBELLES_NOTE = ["Touchez une étoile", "Décevant", "Moyen", "Bien", "Très bien", "Excellent"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COMMENTAIRE_MIN = 10;
const COMMENTAIRE_MAX = 2000;

/** Les 12 derniers mois, du plus récent au plus ancien (« 2026-12 », « décembre 2026 »). */
function derniersMois(): { id: string; libelle: string }[] {
  const aujourdhui = new Date();
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth() - i, 1);
    const libelle = d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
    return {
      id: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      libelle: libelle.charAt(0).toUpperCase() + libelle.slice(1),
    };
  });
}

export function FormulaireAvis({ bienId, jeton }: { bienId: string; jeton: string }) {
  const [mois] = React.useState(derniersMois);
  const [note, setNote] = React.useState(0);
  const [survol, setSurvol] = React.useState(0);
  const [commentaire, setCommentaire] = React.useState("");
  const [nom, setNom] = React.useState("");
  const [moisSejour, setMoisSejour] = React.useState(() => mois[0].id);
  const [email, setEmail] = React.useState("");
  const [consentement, setConsentement] = React.useState(false);

  // Erreurs montrées après une première tentative d'envoi, pas à l'ouverture.
  const [afficherErreurs, setAfficherErreurs] = React.useState(false);
  const [envoi, setEnvoi] = React.useState(false);
  const [envoye, setEnvoye] = React.useState(false);
  const [erreur, setErreur] = React.useState<string | null>(null);
  const formulaire = React.useRef<HTMLFormElement>(null);
  const { piegeRef, controle } = useAntiRobot();

  const invalide = {
    note: note === 0,
    commentaire: commentaire.trim().length < COMMENTAIRE_MIN,
    nom: nom.trim().length < 2,
    email: !EMAIL.test(email.trim()),
    consentement: !consentement,
  };
  const erreurVisible = (cle: keyof typeof invalide) => afficherErreurs && invalide[cle];

  async function envoyer() {
    setErreur(null);
    if (Object.values(invalide).some(Boolean)) {
      setAfficherErreurs(true);
      // Après le rendu des messages : on amène le client au premier champ à corriger.
      setTimeout(() => {
        const champ = formulaire.current?.querySelector<HTMLElement>(
          '[data-invalid="true"] input, [data-invalid="true"] textarea',
        );
        champ?.scrollIntoView({ behavior: "smooth", block: "center" });
        champ?.focus({ preventScroll: true });
      }, 50);
      return;
    }
    setEnvoi(true);
    const resultat = await deposerAvis({
      bien_id: bienId,
      jeton,
      nom,
      email,
      note,
      commentaire,
      mois_sejour: moisSejour || null,
      consentement,
      anti_robot: controle(),
    });
    setEnvoi(false);
    if (resultat.ok) setEnvoye(true);
    else setErreur(resultat.error);
  }

  if (envoye) {
    return (
      <Card className="items-center gap-0 p-8 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-success-soft">
          <CheckCircle2 className="size-7 text-success" />
        </span>
        <h2 className="mt-5 font-agate text-3xl font-bold text-secondary">Merci pour votre avis</h2>
        <p className="mt-2 max-w-sm text-muted">
          Il sera publié après relecture par l&apos;équipe. Si nous vous répondons, vous recevrez notre
          réponse par e-mail.
        </p>
        <Link href="/" className="button button--secondary button--md mt-6">
          Retour au site
        </Link>
      </Card>
    );
  }

  const affichee = survol || note;

  return (
    // `onSubmit` plutôt que `action` : React vide un formulaire `action` après
    // chaque envoi, même refusé, et le client perdrait son commentaire.
    <form
      ref={formulaire}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void envoyer();
      }}
    >
      <Card className="gap-6 p-5 sm:p-7">
        <ChampPiege ref={piegeRef} />

        {/* Note : pas de composant « étoiles » dans HeroUI, des boutons radio
            masqués derrière les icônes. */}
        <fieldset data-invalid={erreurVisible("note") || undefined}>
          <legend className="mb-2 text-sm font-medium text-foreground">
            Votre note <span className="text-danger">*</span>
          </legend>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <div className="-ml-1.5 flex" onMouseLeave={() => setSurvol(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <label
                  key={n}
                  className="cursor-pointer rounded-xl p-1.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-focus"
                  onMouseEnter={() => setSurvol(n)}
                >
                  <input
                    type="radio"
                    name="note"
                    value={n}
                    checked={note === n}
                    onChange={() => setNote(n)}
                    className="sr-only"
                    aria-label={`${n} étoile${n > 1 ? "s" : ""} : ${LIBELLES_NOTE[n]}`}
                  />
                  <Star
                    strokeWidth={1.5}
                    className={cn(
                      "size-10 transition-colors sm:size-11",
                      n <= affichee ? "fill-accent text-accent" : "fill-default text-stone-300",
                    )}
                  />
                </label>
              ))}
            </div>
            <span
              className={cn("text-sm font-medium", affichee ? "text-foreground" : "text-muted")}
              aria-hidden="true"
            >
              {LIBELLES_NOTE[affichee]}
            </span>
          </div>
          {erreurVisible("note") && (
            <p className="mt-1 text-sm text-danger">Choisissez une note de 1 à 5 étoiles.</p>
          )}
        </fieldset>

        <TextField
          value={commentaire}
          onChange={setCommentaire}
          isRequired
          isInvalid={erreurVisible("commentaire")}
          variant="secondary"
          fullWidth
        >
          <Label>Votre commentaire</Label>
          <TextArea
            rows={5}
            maxLength={COMMENTAIRE_MAX}
            placeholder="Le logement, l'accueil, le quartier : ce qui vous a plu et ce que nous pourrions améliorer."
          />
          <Description>
            {commentaire.trim().length < COMMENTAIRE_MIN
              ? `Au moins ${COMMENTAIRE_MIN} caractères.`
              : `${commentaire.length} / ${COMMENTAIRE_MAX}`}
          </Description>
          <FieldError>Écrivez au moins {COMMENTAIRE_MIN} caractères.</FieldError>
        </TextField>

        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            value={nom}
            onChange={setNom}
            isRequired
            isInvalid={erreurVisible("nom")}
            autoComplete="name"
            variant="secondary"
            fullWidth
          >
            <Label>Votre nom</Label>
            <Input className="h-11" maxLength={80} />
            <FieldError>Indiquez votre nom.</FieldError>
          </TextField>

          <Select
            value={moisSejour}
            onChange={(cle) => setMoisSejour(cle == null ? "" : String(cle))}
            variant="secondary"
            fullWidth
          >
            <Label>Mois du séjour</Label>
            <Select.Trigger className="h-11">
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {mois.map((m) => (
                  <ListBox.Item key={m.id} id={m.id} textValue={m.libelle}>
                    {m.libelle}
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
        </div>

        <TextField
          value={email}
          onChange={setEmail}
          type="email"
          isRequired
          isInvalid={erreurVisible("email")}
          autoComplete="email"
          variant="secondary"
          fullWidth
        >
          <Label>Votre e-mail</Label>
          <Input className="h-11" inputMode="email" />
          <Description>Jamais publié : il sert seulement à vous envoyer notre réponse.</Description>
          <FieldError>Indiquez une adresse e-mail valide.</FieldError>
        </TextField>

        <div>
          <Checkbox
            isSelected={consentement}
            onChange={setConsentement}
            isInvalid={erreurVisible("consentement")}
            variant="secondary"
            className="items-start!"
          >
            <Checkbox.Control className="mt-0.5 size-5">
              <Checkbox.Indicator />
            </Checkbox.Control>
            <Checkbox.Content className="text-sm text-foreground">
              J&apos;accepte que mon avis soit publié sur le site de l&apos;Agence Mirna avec mon prénom et
              l&apos;initiale de mon nom.
            </Checkbox.Content>
          </Checkbox>
          {erreurVisible("consentement") && (
            <p className="mt-1.5 pl-8 text-sm text-danger">
              Cochez cette case pour que votre avis puisse être publié.
            </p>
          )}
        </div>

        {erreur && (
          <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
            {erreur}
          </p>
        )}

        <Button type="submit" variant="primary" size="lg" fullWidth isPending={envoi}>
          {envoi ? "Envoi en cours…" : "Envoyer mon avis"}
        </Button>
      </Card>
    </form>
  );
}
