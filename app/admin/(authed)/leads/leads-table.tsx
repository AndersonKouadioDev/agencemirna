"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Trash2,
  Mail,
  Phone,
  Home,
  Calculator,
  Megaphone,
  CalendarDays,
  ArrowRight,
  Loader2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  deleteLead,
  deleteLeads,
  deleteLeadsDuFiltre,
  updateLeadsStatus,
  updateLeadsStatusDuFiltre,
  type LeadFilters,
  type LeadRow,
  type LeadStatus,
} from "@/src/actions/admin/leads";

const SOURCE_META: Record<
  string,
  { icon: typeof Home; label: string; color: string }
> = {
  contact: { icon: Mail, label: "Contact", color: "bg-blue-100 text-blue-700" },
  estimation: {
    icon: Calculator,
    label: "Estimation",
    color: "bg-amber-100 text-amber-700",
  },
  visit_request: {
    icon: Home,
    label: "Visite",
    color: "bg-purple-100 text-purple-700",
  },
  newsletter: {
    icon: Megaphone,
    label: "Newsletter",
    color: "bg-pink-100 text-pink-700",
  },
  other: { icon: Mail, label: "Autre", color: "bg-neutral-100 text-neutral-700" },
};

const STATUS_META: Record<string, { label: string; color: string }> = {
  new: { label: "Nouveau", color: "bg-amber-50 text-amber-700 border-amber-200" },
  in_progress: {
    label: "En cours",
    color: "bg-blue-50 text-blue-700 border-blue-200",
  },
  qualified: {
    label: "Qualifié",
    color: "bg-purple-50 text-purple-700 border-purple-200",
  },
  converted: {
    label: "Converti",
    color: "bg-green-50 text-green-700 border-green-200",
  },
  rejected: {
    label: "Rejeté",
    color: "bg-red-50 text-red-700 border-red-200",
  },
  archived: {
    label: "Archivé",
    color: "bg-neutral-100 text-neutral-600 border-neutral-200",
  },
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function pluriel(n: number, mot: string): string {
  return `${n} ${mot}${n > 1 ? "s" : ""}`;
}

/** Le clic sur une case à cocher arrive par un événement souris : on y lit Maj. */
function avecMaj(e: React.ChangeEvent<HTMLInputElement>): boolean {
  const natif = e.nativeEvent as Partial<MouseEvent>;
  return natif.shiftKey === true;
}

export function LeadsTable({
  leads,
  total,
  filtre,
}: {
  /** Leads de la page affichée. */
  leads: LeadRow[];
  /** Nombre de leads du filtre, toutes pages confondues. */
  total: number;
  filtre: LeadFilters;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<string | null>(null);
  const [selection, setSelection] = React.useState<ReadonlySet<string>>(
    () => new Set(),
  );
  // Sélection étendue à tous les leads du filtre, au-delà de la page affichée.
  const [toutLeFiltre, setToutLeFiltre] = React.useState(false);
  const [actionGroupee, setActionGroupee] = React.useState(false);
  // Dernière case cochée : Maj + clic coche toute la plage jusqu'à elle.
  const ancre = React.useRef<number | null>(null);

  // La sélection peut garder des identifiants qui ne sont plus affichés
  // (changement de filtre, suppression) : seuls les leads visibles comptent.
  const selectionnes = React.useMemo(
    () => leads.filter((l) => selection.has(l.id)).map((l) => l.id),
    [leads, selection],
  );
  const nb = selectionnes.length;
  const tousCoches = leads.length > 0 && nb === leads.length;
  const partiel = nb > 0 && !tousCoches;
  // Agir sur tout un filtre n'est proposé que si un statut ou une source est
  // choisi : sans filtre, cela viserait tous les leads de l'agence.
  const filtreActif =
    (!!filtre.status && filtre.status !== "all") ||
    (!!filtre.source && filtre.source !== "all");
  const etendre = tousCoches && filtreActif && total > leads.length;
  const surToutLeFiltre = toutLeFiltre && etendre;
  const nbVise = surToutLeFiltre ? total : nb;

  const basculer = React.useCallback(
    (index: number, plage: boolean) => {
      const depart = ancre.current;
      ancre.current = index;
      // Toucher à une case ramène la sélection à la page affichée.
      setToutLeFiltre(false);
      setSelection((avant) => {
        const apres = new Set(avant);
        const cible = leads[index];
        if (!cible) return avant;
        const cocher = !avant.has(cible.id);
        const [debut, fin] =
          plage && depart !== null
            ? [Math.min(depart, index), Math.max(depart, index)]
            : [index, index];
        for (let i = debut; i <= fin; i++) {
          const id = leads[i]?.id;
          if (!id) continue;
          if (cocher) apres.add(id);
          else apres.delete(id);
        }
        return apres;
      });
    },
    [leads],
  );

  function basculerTout() {
    ancre.current = null;
    setToutLeFiltre(false);
    setSelection(tousCoches ? new Set() : new Set(leads.map((l) => l.id)));
  }

  function viderSelection() {
    ancre.current = null;
    setToutLeFiltre(false);
    setSelection(new Set());
  }

  const onDelete = React.useCallback(
    async (id: string) => {
      if (!confirm("Supprimer ce lead ? Action irréversible.")) return;
      setBusy(id);
      // Le résultat était ignoré : sur session expirée ou refus RLS, la ligne
      // réapparaissait après le refresh sans le moindre message, ce qui se lit
      // comme un bug d'affichage plutôt que comme un échec de suppression.
      const res = await deleteLead(id);
      setBusy(null);
      if (!res.ok) {
        alert(res.error);
        return;
      }
      router.refresh();
    },
    [router],
  );

  async function supprimerSelection() {
    if (nb === 0) return;
    if (
      !confirm(
        surToutLeFiltre
          ? `Supprimer définitivement les ${total.toLocaleString("fr-FR")} leads de ce filtre, toutes pages confondues ? Action irréversible.`
          : `Supprimer définitivement ${pluriel(nb, "lead")} ? Action irréversible.`,
      )
    ) {
      return;
    }
    setActionGroupee(true);
    const res = surToutLeFiltre
      ? await deleteLeadsDuFiltre(filtre)
      : await deleteLeads(selectionnes);
    setActionGroupee(false);
    if (!res.ok) {
      alert(res.error);
    } else {
      viderSelection();
    }
    router.refresh();
  }

  async function changerStatutSelection(statut: LeadStatus) {
    if (nb === 0) return;
    if (
      surToutLeFiltre &&
      !confirm(
        `Passer les ${total.toLocaleString("fr-FR")} leads de ce filtre au statut « ${STATUS_META[statut]?.label ?? statut} » ?`,
      )
    ) {
      return;
    }
    setActionGroupee(true);
    const res = surToutLeFiltre
      ? await updateLeadsStatusDuFiltre(filtre, statut)
      : await updateLeadsStatus(selectionnes, statut);
    setActionGroupee(false);
    if (!res.ok) {
      alert(res.error);
    } else {
      viderSelection();
    }
    router.refresh();
  }

  return (
    // Marge basse tant que la barre flottante est affichée : sans elle, la
    // barre masquerait la dernière ligne du tableau.
    <div className={cn(nb > 0 && "pb-24")}>
      {/* Téléphone et tablette : une carte par lead, entièrement cliquable.
          Le tableau, plus large que l'écran, y coupait la colonne « Détail » :
          on ne pouvait plus ouvrir un lead. */}
      <div className="lg:hidden">
        <label className="mb-3 flex items-center gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm font-medium text-neutral-700">
          <input
            type="checkbox"
            checked={tousCoches}
            ref={(el) => {
              if (el) el.indeterminate = partiel;
            }}
            onChange={basculerTout}
            className="h-5 w-5 accent-primary"
          />
          Tout sélectionner sur cette page
        </label>
        <ul className="space-y-3">
          {leads.map((lead, index) => (
            <CarteLead
              key={lead.id}
              lead={lead}
              index={index}
              coche={selection.has(lead.id)}
              occupe={busy === lead.id}
              onBasculer={basculer}
              onDelete={onDelete}
            />
          ))}
        </ul>
      </div>

      <div className="hidden rounded-xl border border-stone-200 bg-white overflow-hidden lg:block">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-xs uppercase tracking-wider text-neutral-500">
            <tr>
              <th className="w-10 pl-4 pr-1 py-3">
                <input
                  type="checkbox"
                  aria-label="Tout sélectionner"
                  title="Tout sélectionner"
                  checked={tousCoches}
                  ref={(el) => {
                    if (el) el.indeterminate = partiel;
                  }}
                  onChange={basculerTout}
                  className="h-4 w-4 cursor-pointer accent-primary align-middle"
                />
              </th>
              <th className="text-left px-4 py-3 font-semibold">Source</th>
              <th className="text-left px-4 py-3 font-semibold">Demandeur</th>
              <th className="text-left px-4 py-3 font-semibold">Contact</th>
              <th className="text-left px-4 py-3 font-semibold">Sujet / Bien</th>
              <th className="text-left px-4 py-3 font-semibold">Date</th>
              <th className="text-left px-4 py-3 font-semibold">Statut</th>
              <th className="text-right px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {leads.map((lead, index) => (
              <LigneLead
                key={lead.id}
                lead={lead}
                index={index}
                coche={selection.has(lead.id)}
                occupe={busy === lead.id}
                onBasculer={basculer}
                onDelete={onDelete}
              />
            ))}
          </tbody>
        </table>
      </div>

      {nb > 0 && (
        <div
          role="toolbar"
          aria-label="Actions sur la sélection"
          className="fixed bottom-[calc(var(--hauteur-nav-bas,0px)+1rem)] left-1/2 z-40 flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm shadow-2xl"
        >
          <span className="font-semibold text-secondary">
            {surToutLeFiltre
              ? `Les ${nbVise.toLocaleString("fr-FR")} leads du filtre`
              : pluriel(nb, "sélectionné")}
          </span>
          {/* Toute la page est cochée et le filtre compte d'autres pages. */}
          {etendre &&
            (surToutLeFiltre ? (
              <button
                type="button"
                onClick={() => setToutLeFiltre(false)}
                disabled={actionGroupee}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Revenir à cette page ({nb})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setToutLeFiltre(true)}
                disabled={actionGroupee}
                className="rounded-lg bg-primary/10 px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary/15"
              >
                Sélectionner les {total.toLocaleString("fr-FR")} du filtre
              </button>
            ))}

          <select
            value=""
            disabled={actionGroupee}
            onChange={(e) => {
              const statut = e.target.value as LeadStatus;
              if (statut) void changerStatutSelection(statut);
            }}
            aria-label="Changer le statut de la sélection"
            className="h-9 rounded-lg border border-stone-200 bg-white px-2 text-xs font-medium text-neutral-700 disabled:opacity-50"
          >
            <option value="" disabled>
              Changer le statut…
            </option>
            {Object.entries(STATUS_META).map(([valeur, meta]) => (
              <option key={valeur} value={valeur}>
                {meta.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={supprimerSelection}
            disabled={actionGroupee}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {actionGroupee ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" />
            )}
            Supprimer
          </button>

          <button
            type="button"
            onClick={viderSelection}
            disabled={actionGroupee}
            aria-label="Désélectionner"
            title="Désélectionner"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-neutral-600 hover:bg-stone-50 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

type ProprietesLigne = {
  lead: LeadRow;
  index: number;
  coche: boolean;
  occupe: boolean;
  onBasculer: (index: number, plage: boolean) => void;
  onDelete: (id: string) => void;
};

/**
 * Carte d'un lead sur petit écran. Tout le corps de la carte ouvre le
 * détail ; la case à cocher et la corbeille restent des cibles séparées,
 * assez grandes pour le doigt.
 */
const CarteLead = React.memo(function CarteLead({
  lead,
  index,
  coche,
  occupe,
  onBasculer,
  onDelete,
}: ProprietesLigne) {
  const sourceMeta = SOURCE_META[lead.source] ?? SOURCE_META.other;
  const SourceIcon = sourceMeta.icon;
  const statusMeta = STATUS_META[lead.status] ?? STATUS_META.new;
  const nom = lead.full_name || lead.email || lead.phone || "Anonyme";

  return (
    <li
      className={cn(
        "flex items-stretch overflow-hidden rounded-xl border bg-white",
        coche ? "border-primary bg-amber-50/60" : "border-stone-200",
      )}
    >
      <label className="flex w-12 shrink-0 cursor-pointer items-start justify-center pt-4">
        <input
          type="checkbox"
          aria-label={`Sélectionner ${nom}`}
          checked={coche}
          onChange={(e) => onBasculer(index, avecMaj(e))}
          className="h-5 w-5 accent-primary"
        />
      </label>

      <Link
        href={`/admin/leads/${lead.id}`}
        className="min-w-0 flex-1 py-3 pr-2 active:bg-stone-50"
        aria-label={`Ouvrir le lead de ${nom}`}
      >
        <span className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold",
              sourceMeta.color,
            )}
          >
            <SourceIcon className="h-3 w-3" />
            {sourceMeta.label}
          </span>
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold",
              statusMeta.color,
            )}
          >
            {statusMeta.label}
          </span>
          <span className="ml-auto text-xs text-neutral-500">{formatDate(lead.created_at)}</span>
        </span>
        <span className="mt-2 block truncate font-semibold text-secondary">{nom}</span>
        <span className="mt-0.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-neutral-600">
          {lead.full_name && lead.email && <span className="truncate">{lead.email}</span>}
          {lead.phone && (lead.full_name || lead.email) && <span>{lead.phone}</span>}
        </span>
        {lead.bien?.name && (
          <span className="mt-1.5 inline-flex items-center gap-1 text-xs text-neutral-500">
            <Home className="h-3 w-3" />
            {lead.bien.name}
          </span>
        )}
        {lead.message && (
          <span className="mt-1 line-clamp-2 block text-sm text-neutral-700">{lead.message}</span>
        )}
      </Link>

      <div className="flex shrink-0 flex-col items-center justify-between py-2 pr-2">
        <Link
          href={`/admin/leads/${lead.id}`}
          tabIndex={-1}
          aria-hidden="true"
          className="flex h-11 w-11 items-center justify-center rounded-lg text-primary"
        >
          <ArrowRight className="h-5 w-5" />
        </Link>
        <button
          type="button"
          onClick={() => onDelete(lead.id)}
          disabled={occupe}
          className="flex h-11 w-11 items-center justify-center rounded-lg text-neutral-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
          aria-label={`Supprimer le lead de ${nom}`}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </li>
  );
});

/**
 * Une ligne, mémoïsée : cocher une case ne redessine que la ligne concernée,
 * même avec un millier de leads affichés.
 */
const LigneLead = React.memo(function LigneLead({
  lead,
  index,
  coche,
  occupe,
  onBasculer,
  onDelete,
}: {
  lead: LeadRow;
  index: number;
  coche: boolean;
  occupe: boolean;
  onBasculer: (index: number, plage: boolean) => void;
  onDelete: (id: string) => void;
}) {
  const sourceMeta = SOURCE_META[lead.source] ?? SOURCE_META.other;
  const SourceIcon = sourceMeta.icon;
  const statusMeta = STATUS_META[lead.status] ?? STATUS_META.new;

  return (
    <tr
      className={cn(
        "transition-colors",
        coche ? "bg-amber-50/60 hover:bg-amber-50" : "hover:bg-stone-50",
      )}
    >
      <td className="w-10 pl-4 pr-1 py-3 align-top">
        <input
          type="checkbox"
          aria-label={`Sélectionner ${lead.full_name || lead.email || "ce lead"}`}
          checked={coche}
          onChange={(e) => onBasculer(index, avecMaj(e))}
          className="mt-1 h-4 w-4 cursor-pointer accent-primary"
        />
      </td>
      <td className="px-4 py-3 align-top">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold",
            sourceMeta.color,
          )}
        >
          <SourceIcon className="h-3 w-3" />
          {sourceMeta.label}
        </span>
      </td>
      <td className="px-4 py-3 align-top">
        <div className="font-medium text-secondary">
          {lead.full_name || (
            <span className="text-neutral-400 italic">Anonyme</span>
          )}
        </div>
        {lead.source_url && (
          <div className="text-[10px] text-neutral-400 mt-0.5 truncate max-w-[180px]">
            {lead.source_url}
          </div>
        )}
      </td>
      <td className="px-4 py-3 align-top">
        <div className="space-y-0.5">
          {lead.email && (
            <a
              href={`mailto:${lead.email}`}
              className="inline-flex items-center gap-1.5 text-xs text-neutral-700 hover:text-primary transition-colors"
            >
              <Mail className="h-3 w-3 shrink-0" />
              <span className="truncate max-w-[180px]">{lead.email}</span>
            </a>
          )}
          {lead.phone && (
            <a
              href={`tel:${lead.phone}`}
              className="inline-flex items-center gap-1.5 text-xs text-neutral-700 hover:text-primary transition-colors"
            >
              <Phone className="h-3 w-3 shrink-0" />
              {lead.phone}
            </a>
          )}
        </div>
      </td>
      <td className="px-4 py-3 align-top max-w-xs">
        {lead.bien?.name && (
          <div className="text-xs text-neutral-500 mb-1 inline-flex items-center gap-1">
            <Home className="h-3 w-3" />
            {lead.bien.name}
          </div>
        )}
        {lead.message && (
          <div className="text-xs text-neutral-700 line-clamp-2">
            {lead.message}
          </div>
        )}
        {!lead.message && !lead.bien?.name && (
          <span className="text-xs text-neutral-400 italic">—</span>
        )}
      </td>
      <td className="px-4 py-3 align-top text-xs text-neutral-600 whitespace-nowrap">
        <div className="inline-flex items-center gap-1">
          <CalendarDays className="h-3 w-3 text-neutral-400" />
          {formatDate(lead.created_at)}
        </div>
      </td>
      <td className="px-4 py-3 align-top">
        <span
          className={cn(
            "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold",
            statusMeta.color,
          )}
        >
          {statusMeta.label}
        </span>
      </td>
      <td className="px-4 py-3 align-top text-right">
        <div className="inline-flex items-center gap-1">
          <Link
            href={`/admin/leads/${lead.id}`}
            className="inline-flex items-center gap-1 rounded-md border border-stone-200 hover:bg-stone-50 text-neutral-700 px-2.5 py-1 text-xs font-medium"
          >
            Détail
            <ArrowRight className="h-3 w-3" />
          </Link>
          <button
            type="button"
            onClick={() => onDelete(lead.id)}
            disabled={occupe}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-stone-200 hover:bg-red-50 hover:text-red-600 text-neutral-600 disabled:opacity-40"
            aria-label="Supprimer"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </td>
    </tr>
  );
});
