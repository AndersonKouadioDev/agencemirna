"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Fait apparaître un bloc au défilement, sans jamais retarder son affichage.
 *
 * Le bloc sort visible du serveur. Une fois la page active, seuls les blocs
 * situés SOUS l'écran sont masqués, puis révélés dès qu'ils y entrent.
 *
 * `components/motion.tsx` fait l'inverse : le bloc sort masqué (opacité 0) et
 * n'apparaît qu'après le chargement du JavaScript, quand la moitié de sa
 * hauteur est à l'écran. Sur une fiche de bien, le titre, la photo et le prix
 * restaient donc invisibles à l'arrivée, et la description — plus haute qu'un
 * demi-écran de téléphone — ne se montrait qu'une fois largement dépassée.
 *
 * Ici :
 *   • ce qui est à l'écran à l'arrivée s'affiche tout de suite ;
 *   • un bloc plus haut que l'écran apparaît dès qu'il y entre ;
 *   • sans JavaScript, à l'impression, ou avec « réduire les animations »,
 *     rien n'est masqué.
 *
 * L'état vit dans un attribut `data-apparition` posé directement sur
 * l'élément : aucun rendu React supplémentaire, et React ne l'efface pas
 * puisqu'il ne le connaît pas.
 */
export function Apparition({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Déjà à l'écran (ou au-dessus) : on n'y touche pas, il ne doit ni
    // disparaître ni clignoter.
    if (element.getBoundingClientRect().top < window.innerHeight) return;

    element.dataset.apparition = "attente";
    const observateur = new IntersectionObserver(
      ([entree]) => {
        if (!entree.isIntersecting) return;
        element.dataset.apparition = "faite";
        observateur.disconnect();
      },
      // Le bloc se révèle une fois son bord entré de quelques pixels, pour
      // que le mouvement se voie.
      { rootMargin: "0px 0px -40px 0px" },
    );
    observateur.observe(element);

    return () => {
      observateur.disconnect();
      delete element.dataset.apparition;
    };
  }, []);

  return (
    <div
      ref={ref}
      className={cn(
        // La transition n'existe que dans l'état « faite » : le masquage,
        // lui, est immédiat (et hors écran).
        "data-[apparition=attente]:translate-y-5 data-[apparition=attente]:opacity-0",
        "data-[apparition=faite]:transition-[opacity,translate] data-[apparition=faite]:duration-500 data-[apparition=faite]:ease-out",
        "print:translate-none! print:opacity-100!",
        className,
      )}
    >
      {children}
    </div>
  );
}
