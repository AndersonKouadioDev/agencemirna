import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, HardHat, Home, BedDouble, Building2 } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Même arbitrage que services-showcase : Construction et Gestion locative
 * n'ont aucun bien au catalogue, leurs tuiles renvoient donc à leur page de
 * service et non à un filtre `?service=` qui donnerait une liste vide.
 *
 * `className` place la tuile dans la grille. Sur téléphone (2 colonnes) :
 * une tuile large, deux demi-tuiles côte à côte, une tuile large — les quatre
 * services tiennent sur un écran et demi au lieu de quatre grandes images
 * empilées. À partir de 768 px : la mosaïque (une large, une haute, deux
 * petites).
 */
const BENTO_ITEMS = [
  {
    id: "vente",
    title: "Vente de biens d'exception",
    desc: "Trouvez la maison de vos rêves parmi notre sélection exclusive et rigoureusement vérifiée.",
    icon: Home,
    href: "/services/vente",
    image: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&q=80&w=1200",
    className: "col-span-2",
    demi: false,
  },
  {
    id: "construction",
    title: "Construction & Rénovation",
    desc: "Des projets bâtis de A à Z par nos experts en architecture et ingénierie.",
    icon: HardHat,
    href: "/services/construction",
    image: "/images/photos/chantier-immeuble.webp",
    className: "md:row-span-2",
    demi: true,
  },
  {
    id: "meubles",
    title: "Appartements Meublés",
    desc: "Le confort absolu pour vos séjours.",
    icon: BedDouble,
    href: "/services/location-meublee",
    image: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&q=80&w=800",
    className: "",
    demi: true,
  },
  {
    id: "gestion",
    title: "Gestion Locative",
    desc: "Rentabilisez votre patrimoine en toute sérénité.",
    icon: Building2,
    href: "/services/gestion-immobiliere",
    image: "/images/photos/gestion-locative.webp",
    className: "col-span-2 md:col-span-1",
    demi: false,
  },
];

export default function ServicesBento() {
  return (
    <section className="bg-white py-16 md:py-32">
      <div className="mx-auto max-w-[1400px] px-4 md:px-8">
        <div className="mb-8 flex flex-col items-center text-center md:mb-12">
          <span className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#F5B324]">
            Nos Services <span>✦</span>
          </span>
          <h2 className="max-w-2xl font-agate text-3xl font-bold leading-tight text-balance text-secondary sm:text-4xl md:text-5xl">
            Une expertise complète pour votre patrimoine
          </h2>
        </div>

        {/* Hauteur des rangées fixée par `auto-rows` : la tuile haute en
            occupe deux. Les tailles de texte suivent la largeur réelle d'une
            colonne, pour qu'aucun titre ne déborde de sa tuile. */}
        <div className="grid auto-rows-[190px] grid-cols-2 gap-3 sm:auto-rows-[240px] sm:gap-4 md:auto-rows-[300px] md:grid-cols-3 md:gap-6 lg:auto-rows-[340px] lg:gap-8 xl:auto-rows-[400px]">
          {BENTO_ITEMS.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className={cn(
                "group relative flex flex-col justify-end overflow-hidden rounded-3xl shadow-sm outline-none transition-shadow duration-300 hover:shadow-xl focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 md:rounded-[2rem]",
                item.demi ? "p-4" : "p-5",
                "sm:p-6 lg:p-8 xl:p-12",
                item.className,
              )}
            >
              <div className="absolute inset-0 bg-stone-200">
                <Image
                  src={item.image}
                  alt=""
                  fill
                  sizes="(max-width: 767px) 100vw, (max-width: 1399px) 66vw, 900px"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
              </div>
              {/* Dégradé sombre : le texte reste lisible sur toutes les photos. */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#1B3C35]/95 via-[#1B3C35]/45 to-transparent opacity-90 transition-opacity group-hover:opacity-100" />

              <div className="relative z-10 flex flex-col items-start text-left">
                <div className="mb-3 rounded-xl bg-white/20 p-2.5 backdrop-blur-md transition-colors group-hover:bg-[#F5B324] sm:rounded-2xl sm:p-3 lg:mb-6 lg:p-4">
                  <item.icon className="size-5 text-white sm:size-6 lg:size-8" strokeWidth={1.5} aria-hidden="true" />
                </div>
                <h3
                  className={cn(
                    "font-bold leading-tight text-white",
                    item.demi ? "text-base" : "text-xl",
                    "sm:text-2xl md:text-xl lg:text-2xl xl:text-3xl 2xl:text-4xl",
                  )}
                >
                  {item.title}
                </h3>
                <p
                  className={cn(
                    "mt-1.5 max-w-[95%] text-sm font-medium text-white/90 lg:mt-3 lg:text-base xl:text-lg",
                    // Dans une demi-tuile de téléphone, la description ne
                    // tiendrait qu'en cinq lignes : le titre suffit.
                    item.demi ? "hidden sm:block" : "line-clamp-2 sm:line-clamp-none",
                  )}
                >
                  {item.desc}
                </p>
              </div>

              <div className="absolute bottom-6 right-6 hidden translate-x-4 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 lg:block xl:bottom-12 xl:right-12">
                <div className="rounded-full bg-[#F5B324] p-3 text-secondary shadow-lg">
                  <ArrowRight className="h-6 w-6" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
