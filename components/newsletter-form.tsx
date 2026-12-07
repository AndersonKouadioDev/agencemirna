"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "./ui/button";
import { createLead } from "@/src/actions/leads";
import { suivreInscriptionNewsletter } from "@/src/lib/suivi";
import { ChampPiege, useAntiRobot } from "./anti-robot";
import { lireProvenance } from "@/src/lib/provenance";

/**
 * Formulaire d'abonnement du pied de page.
 *
 * Le bloc était un simple `<div>` : l'input n'avait ni `name` ni état et le
 * bouton n'appartenait à aucun `<form>`, si bien que l'adresse saisie n'était
 * jamais transmise. `createLead` accepte déjà la source `newsletter` (et la
 * dispense du nom), il ne manquait que le branchement.
 */
function BoutonAbonnement() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending}
      className="h-11 w-full rounded-full bg-[#1B3C35] px-6 text-sm font-semibold text-white hover:bg-[#152e29]"
    >
      {pending ? "Inscription…" : "S'abonner"}
    </Button>
  );
}

export default function NewsletterForm() {
  const [statut, setStatut] = useState<"idle" | "success" | "error">("idle");
  const [messageErreur, setMessageErreur] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const { piegeRef, controle } = useAntiRobot();

  async function handleSubmit(formData: FormData) {
    setMessageErreur(null);
    const resultat = await createLead({
      source: "newsletter",
      email: (formData.get("email") as string) || null,
      source_url:
        typeof window !== "undefined" ? window.location.pathname : null,
      anti_robot: controle(),
      provenance: lireProvenance(),
    });
    if (resultat.ok) {
      setStatut("success");
      suivreInscriptionNewsletter();
      formRef.current?.reset();
    } else {
      setStatut("error");
      setMessageErreur(resultat.error);
    }
  }

  return (
    <div>
      <form
        ref={formRef}
        action={handleSubmit}
        // Champ et bouton l'un sous l'autre : dans une colonne étroite du pied
        // de page, le bouton logé dans le champ ne laissait que quelques
        // lettres visibles de l'adresse saisie.
        className="flex flex-col gap-2.5"
      >
        <label htmlFor="newsletter-email" className="sr-only">
          Votre adresse email
        </label>
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Votre adresse e-mail"
          // 16 px sur téléphone : en dessous, iOS zoome sur le champ.
          className="h-12 w-full rounded-full border border-stone-200 bg-white px-5 text-base text-stone-700 shadow-sm outline-none transition placeholder:text-stone-400 focus:border-primary focus:ring-2 focus:ring-primary/20 sm:text-sm"
        />
        <ChampPiege ref={piegeRef} />
        <BoutonAbonnement />
      </form>

      <p aria-live="polite" className="mt-2 min-h-[1.25rem] text-xs">
        {statut === "success" && (
          <span className="text-primary font-semibold">
            Merci, votre inscription est enregistrée.
          </span>
        )}
        {statut === "error" && (
          <span className="text-destructive font-semibold">
            {messageErreur ?? "Inscription impossible pour le moment."}
          </span>
        )}
      </p>
    </div>
  );
}
