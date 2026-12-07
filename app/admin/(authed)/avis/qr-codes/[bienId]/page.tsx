import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { ArrowLeft } from "lucide-react";
import { listBiensPourQr, obtenirLienAvis } from "@/src/actions/admin/avis";
import { AfficheAvis } from "@/components/avis/affiche-avis";
import { ActionsAffiche } from "./actions-affiche";

export const metadata = { title: "Affiche QR code" };

/**
 * Affiche à imprimer pour un logement : le QR code mène au formulaire d'avis.
 * À l'impression, seule l'affiche sort (le reste de l'admin est masqué).
 */
export default async function AfficheQrPage(props: {
  params: Promise<{ bienId: string }>;
}) {
  const { bienId } = await props.params;
  const bien = (await listBiensPourQr()).find((b) => b.id === bienId);
  if (!bien) notFound();

  const lien = await obtenirLienAvis(bienId);
  if (!lien.ok) {
    return (
      <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        Impossible de créer le lien : {lien.error}. La migration
        0029_avis_clients.sql est-elle appliquée dans Supabase ?
      </p>
    );
  }

  // SVG généré ici, à partir de notre propre lien : sûr à injecter.
  const svg = await QRCode.toString(lien.data, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#1b3c35", light: "#ffffff" },
  });

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <Link
          href="/admin/avis/qr-codes"
          className="inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-primary mb-3"
        >
          <ArrowLeft className="h-4 w-4" />
          QR codes des logements
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">{bien.name ?? "Logement"}</h1>
        <ActionsAffiche bienId={bienId} lien={lien.data} />
      </div>

      <AfficheAvis nomBien={bien.name} svg={svg} />
    </div>
  );
}
