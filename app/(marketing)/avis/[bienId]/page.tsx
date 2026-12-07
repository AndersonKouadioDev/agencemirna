import type { Metadata } from "next";
import { createClient } from "@/src/supabase/server";
import { jetonAvisValide } from "@/src/actions/avis";
import { PageAvis, type BienAvis } from "@/components/avis/page-avis";

/**
 * Page ouverte par le QR code affiché dans un logement :
 * /avis/<identifiant du bien>?j=<jeton>.
 *
 * Hors des moteurs de recherche : elle n'a de sens qu'avec le jeton du QR.
 */
export const metadata: Metadata = {
  title: "Donnez votre avis",
  robots: { index: false, follow: false },
};

async function lireBien(bienId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("biens")
    .select("id, name, image")
    .eq("id", bienId)
    .eq("is_active", true)
    .maybeSingle();
  return data as BienAvis | null;
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ bienId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { bienId } = await params;
  const sp = await searchParams;
  const jeton = typeof sp.j === "string" ? sp.j : "";

  const valide = await jetonAvisValide(bienId, jeton);
  const bien = valide ? await lireBien(bienId) : null;

  return <PageAvis bien={bien} jeton={jeton} />;
}
