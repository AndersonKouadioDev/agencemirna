import { Inbox } from "lucide-react";
import { redirect } from "next/navigation";
import {
  compterLeadsParStatut,
  listLeadsPage,
  type LeadSource,
  type LeadStatus,
} from "@/src/actions/admin/leads";
import { LeadsTable } from "./leads-table";
import { LeadsFilters } from "./leads-filters";
import { LeadsPagination } from "./leads-pagination";
import { FlashBanner } from "./flash-banner";

export const metadata = { title: "Leads · Admin Mirna" };

const PAR_PAGE = 50;

export default async function AdminLeadsPage(props: {
  searchParams: Promise<{ status?: string; source?: string; flash?: string; page?: string }>;
}) {
  const sp = await props.searchParams;
  const status = (sp.status as LeadStatus | "all" | undefined) ?? "all";
  const source = (sp.source as LeadSource | "all" | undefined) ?? "all";
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);

  const [{ leads }, counts] = await Promise.all([
    listLeadsPage({ status, source, page, parPage: PAR_PAGE }),
    compterLeadsParStatut(source),
  ]);

  // Total du filtre affiché : les compteurs font foi (comptés en base).
  const total = counts[status] ?? counts.all;
  const pages = Math.max(1, Math.ceil(total / PAR_PAGE));

  const adresse = (p: number) => {
    const params = new URLSearchParams();
    if (status !== "all") params.set("status", status);
    if (source !== "all") params.set("source", source);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/admin/leads?${qs}` : "/admin/leads";
  };

  // Page au-delà de la dernière (suppression groupée, lien ancien) : on
  // retombe sur la dernière page plutôt que sur une liste vide.
  if (page > pages) redirect(adresse(pages));

  return (
    <div className="space-y-6">
      {sp.flash && <FlashBanner type={sp.flash} />}

      <div>
        <h1 className="text-2xl font-bold tracking-tight">Leads</h1>
        <p className="text-sm text-neutral-500 mt-1">
          Toutes les demandes entrantes du site (contact, estimation,
          demande de visite, newsletter). {counts.all.toLocaleString("fr-FR")}{" "}
          {source === "all" ? "au total" : "pour cette source"}.
        </p>
      </div>

      <LeadsFilters
        currentStatus={status}
        currentSource={source}
        counts={counts}
      />

      {leads.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          {/* `key` : changer de page ou de filtre repart d'une sélection vide. */}
          <LeadsTable
            key={`${status}|${source}|${page}`}
            leads={leads}
            total={total}
            filtre={{ status, source }}
          />
          <LeadsPagination
            page={page}
            pages={pages}
            total={total}
            parPage={PAR_PAGE}
            adresse={adresse}
          />
        </>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
      <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-4">
        <Inbox className="h-5 w-5" />
      </div>
      <h2 className="font-agate text-xl text-secondary mb-1">
        Aucun lead pour ce filtre
      </h2>
      <p className="text-sm text-neutral-600 max-w-sm mx-auto">
        Les demandes entrantes du site apparaîtront ici dès qu&apos;un visiteur
        soumet un formulaire (contact, estimation, demande de visite,
        inscription newsletter).
      </p>
    </div>
  );
}
