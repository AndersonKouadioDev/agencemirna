import Image from "next/image";
import Link from "next/link";
import { Card } from "@heroui/react";
import { QrCode } from "lucide-react";
import { FormulaireAvis } from "./formulaire-avis";

export type BienAvis = { id: string; name: string | null; image: string | null };

/**
 * Contenu de la page d'avis ouverte par le QR code d'un logement. `bien` vaut
 * null quand le lien n'est pas valable (jeton absent, changé ou logement retiré).
 */
export function PageAvis({ bien, jeton }: { bien: BienAvis | null; jeton: string }) {
  return (
    <main className="min-h-screen bg-background px-4 pt-36 pb-20 sm:pt-44">
      <div className="mx-auto max-w-xl">
        {bien ? (
          <>
            <div className="flex items-center gap-3">
              {bien.image && (
                <div className="relative size-14 shrink-0 overflow-hidden rounded-2xl bg-default">
                  <Image src={bien.image} alt="" fill sizes="56px" className="object-cover" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm text-muted">Agence Mirna</p>
                <p className="truncate font-semibold text-foreground">{bien.name ?? "Logement Mirna"}</p>
              </div>
            </div>
            <h1 className="mt-6 font-agate text-3xl font-bold leading-tight text-balance text-secondary sm:text-4xl">
              Donnez-nous votre avis
            </h1>
            <p className="mt-2 text-muted">
              Une minute suffit. Il est relu par l&apos;équipe avant d&apos;être publié sur le site.
            </p>
            <div className="mt-8">
              <FormulaireAvis bienId={bien.id} jeton={jeton} />
            </div>
          </>
        ) : (
          <Card className="items-center gap-0 p-8 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-accent-soft">
              <QrCode className="size-7 text-accent-soft-foreground" />
            </span>
            <h1 className="mt-5 font-agate text-3xl font-bold text-secondary">Ce lien n&apos;est pas valable</h1>
            <p className="mt-2 max-w-sm text-muted">
              Pour laisser un avis, scannez le QR code affiché dans votre logement. Si le problème persiste,
              écrivez-nous : nous vous enverrons le bon lien.
            </p>
            <Link href="/contact_us" className="button button--primary button--md mt-6">
              Nous contacter
            </Link>
          </Card>
        )}
      </div>
    </main>
  );
}
