"use client";

import * as React from "react";
import Link from "next/link";
import {
  Sparkles,
  Search,
  X,
  MapPin,
  Building2,
  Briefcase,
  List,
  Map as IconeCarte,
} from "lucide-react";
import { buttonVariants } from "../ui/button";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import HeroSearchBar from "./hero-search-bar";
import dynamic from "next/dynamic";
import { getAllBiens } from "@/src/actions/bien.actions";
import type { BienPublicRow } from "@/src/actions/bien.actions";
import type {
  CatalogueFacettes,
  PublicCommune,
  PublicQuartier,
  TaxonomieEntree,
} from "@/src/actions/public";
import { RechercheApercuBien } from "./recherche-apercu-bien";
import { RechercheBienSurCarte, RechercheCarteBien } from "./recherche-carte-bien";

// La carte et la bibliothèque Google Maps ne se chargent qu'à l'ouverture de
// la recherche : elles pesaient sur chaque visite de l'accueil pour rien.
const HeroMap = dynamic(() => import("./hero-map"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-stone-200" />,
});

/** La carte n'est affichée à côté de la liste qu'à partir de cette largeur. */
const GRAND_ECRAN = "(min-width: 1024px)";

function abonnerGrandEcran(notifier: () => void) {
  const requete = window.matchMedia(GRAND_ECRAN);
  requete.addEventListener("change", notifier);
  return () => requete.removeEventListener("change", notifier);
}

/** Grille de la liste : la colonne de gauche est étroite quand la carte est là. */
const GRILLE_BIENS =
  "grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 2xl:grid-cols-3";

/** Les critères en une pastille : un toucher rouvre la barre de recherche. */
function ResumeCriteres({
  lieu,
  detail,
  action,
  onClick,
}: {
  lieu: string;
  detail: string;
  action: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full max-w-2xl items-center justify-between rounded-full border border-stone-200 bg-white p-2 shadow-md transition-shadow hover:shadow-lg md:p-2.5"
    >
      <span className="flex items-center gap-3 overflow-hidden pl-1 md:gap-4 md:pl-2">
        <span className="shrink-0 rounded-full bg-primary/10 p-2.5 text-primary">
          <Search className="h-4 w-4" />
        </span>
        <span className="flex flex-col items-start truncate">
          <span className="truncate text-[14px] font-bold text-stone-700">{lieu}</span>
          <span className="truncate text-xs font-medium text-stone-500">{detail}</span>
        </span>
      </span>
      <span className="shrink-0 pr-4 text-xs font-bold text-secondary">{action}</span>
    </button>
  );
}

const HERO_SLIDES = [
  {
    id: "slide-1",
    badge: "AGENCE IMMOBILIÈRE PREMIUM",
    title1: "Des biens d'exception.",
    title2: "Rien que pour vous.",
    desc: "Studios meublés, villas, appartements et gestion locative. Découvrez l'immobilier premium à Abidjan avec un accompagnement sur mesure.",
    image: "/images/photos/terrasse-panoramique.webp",
  },
  {
    id: "slide-2",
    badge: "NOUVEAUX DÉVELOPPEMENTS",
    title1: "Votre nouveau cadre",
    title2: "de vie prestigieux.",
    desc: "Des appartements de très haut standing offrant des vues panoramiques sur la lagune et des prestations inégalées pour un confort absolu.",
    image: "/images/photos/salon-meuble.webp",
  },
  {
    id: "slide-3",
    badge: "EXPERTISE & SÉRÉNITÉ",
    title1: "L'excellence dans",
    title2: "la gestion locative.",
    desc: "Rentabilisez votre patrimoine en toute sérénité. Nos experts s'occupent de tout, de la recherche de locataires jusqu'à l'entretien complet.",
    image: "/images/photos/salon-canape-angle.webp",
  }
];

export default function HeroSection({ communes = [], quartiers = [], types = [], services = [], facettes }: { communes?: PublicCommune[], quartiers?: PublicQuartier[], types?: TaxonomieEntree[], services?: TaxonomieEntree[], facettes?: CatalogueFacettes }) {
  const [currentSlide, setCurrentSlide] = React.useState(0);
  const [isSearchModalOpen, setIsSearchModalOpen] = React.useState(false);
  const [biens, setBiens] = React.useState<BienPublicRow[]>([]);
  const [filteredBiens, setFilteredBiens] = React.useState<BienPublicRow[]>([]);
  const [isLoadingBiens, setIsLoadingBiens] = React.useState(false);
  const [selectedBien, setSelectedBien] = React.useState<BienPublicRow | null>(null);
  const [hasSearched, setHasSearched] = React.useState(false);
  const [lastSearchParams, setLastSearchParams] = React.useState<{loc: string | null, type: string | null, service: string | null}>({ loc: null, type: null, service: null });
  // Bien survolé dans la liste : sa pastille est mise en avant sur la carte.
  const [bienSurvoleId, setBienSurvoleId] = React.useState<string | null>(null);
  // Sous 1024 px, liste et carte ne tiennent pas côte à côte : on bascule.
  const [vue, setVue] = React.useState<"liste" | "carte">("liste");
  // Sur téléphone, la barre de recherche (trois champs empilés) reste repliée
  // en une pastille tant qu'on ne la demande pas : la liste garde la place.
  const [barreOuverte, setBarreOuverte] = React.useState(false);
  const grandEcran = React.useSyncExternalStore(
    abonnerGrandEcran,
    () => window.matchMedia(GRAND_ECRAN).matches,
    () => false,
  );
  // La carte (et Google Maps) n'est montée que là où elle se voit.
  const carteVisible = grandEcran || vue === "carte";

  /** Retire les critères : la liste montre de nouveau tout le catalogue. */
  const toutAfficher = () => {
    setFilteredBiens(biens);
    setHasSearched(false);
  };

  const fermerRecherche = () => {
    setIsSearchModalOpen(false);
    toutAfficher();
    setSelectedBien(null);
    setBienSurvoleId(null);
    setVue("liste");
    setBarreOuverte(false);
  };

  const ouvrirBien = (bien: BienPublicRow) => {
    setBienSurvoleId(null);
    setSelectedBien(bien);
  };

  const lancerRecherche = (params: URLSearchParams) => {
    // La barre n'émet plus ?location= mais ?commune=<slug> /
    // ?quartier=<id> : relire « location » revenait à ignorer
    // purement et simplement le lieu choisi, et la valeur
    // préfixée que l'ancien parcours guidé y déposait ne
    // correspondait à aucune entrée d'ABIDJAN_LOCATIONS.
    const communeSlug = params.get("commune");
    const quartierId = params.get("quartier");
    const typeVal = params.get("type");
    const serviceVal = params.get("service");

    // Normalize string helper
    const normalize = (str: string | undefined | null) =>
      (str || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

    const communeChoisie = communeSlug
      ? communes.find((c) => c.slug === communeSlug)
      : null;
    const quartierChoisi = quartierId
      ? quartiers.find((q) => String(q.id) === quartierId)
      : null;

    setLastSearchParams({
      loc: quartierChoisi?.name ?? communeChoisie?.nom ?? null,
      type: typeVal,
      service: serviceVal,
    });
    setHasSearched(true);
    setBarreOuverte(false);

    const typeStr = normalize(typeVal);
    const serviceStr = normalize(serviceVal).replace(/_/g, " ");

    const filtered = biens.filter(b => {
      let match = true;

      // Localisation : on s'appuie sur les clés étrangères du
      // bien, avec repli sur l'adresse texte pour ceux qui ne
      // les portent pas encore. Le test inverse d'origine
      // (`searchLoc.includes(ville)`) laissait passer tout
      // bien dont `ville_commune` était vide.
      if (quartierId) {
        // Un quartier que la liste ne connaît pas ne doit
        // pas faire disparaître le critère : sans ce test,
        // la branche `else if` ne s'appliquait pas non plus
        // et la modale rendait tout le catalogue.
        if (!quartierChoisi) {
          match = false;
        } else if (b.quartier_id) {
          match = match && String(b.quartier_id) === String(quartierChoisi.id);
        } else {
          const label = normalize(quartierChoisi.name);
          const hay = normalize([b.address, b.ville_commune].filter(Boolean).join(" "));
          match = match && !!label && hay.includes(label);
        }
      } else if (communeSlug) {
        if (!communeChoisie) {
          match = false;
        } else if (b.commune_id) {
          match = match && String(b.commune_id) === String(communeChoisie.id);
        } else {
          const label = normalize(communeChoisie.nom);
          const hay = normalize([b.address, b.ville_commune].filter(Boolean).join(" "));
          match = match && !!label && hay.includes(label);
        }
      }

      // Égalité stricte sur le libellé normalisé, comme
      // list-properties-section.tsx : les deux côtés
      // viennent de types_bien / services_bien, et la
      // comparaison par sous-chaîne faisait remonter un
      // bien « Location meublée » sous le filtre
      // « Location » — deux écrans, deux résultats.
      if (typeStr) {
        const dbType = normalize(b.types_bien?.name);
        match = match && !!dbType && dbType === typeStr;
      }

      if (serviceStr) {
        const dbService = normalize(b.services_bien?.name);
        match = match && !!dbService && dbService === serviceStr;
      }

      return match;
    });

    setFilteredBiens(filtered);
    setSelectedBien(null);
  };

  React.useEffect(() => {
    if (isSearchModalOpen && biens.length === 0) {
      // Le chargement du catalogue est déclenché par l'ouverture de la modale ;
      // l'indicateur doit être posé avant l'appel réseau.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsLoadingBiens(true);
      getAllBiens().then(data => {
        setBiens(data);
        setFilteredBiens(data);
        setIsLoadingBiens(false);
      });
    }
  }, [isSearchModalOpen, biens.length]);

  // Auto-play du carousel
  React.useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  // Prevent scroll when modal is open
  React.useEffect(() => {
    if (isSearchModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isSearchModalOpen]);

  const slide = HERO_SLIDES[currentSlide];

  return (
    <>
      <section
        id="hero"
        className="relative min-h-[90vh] flex flex-col justify-between bg-stone-900 overflow-hidden"
      >
        {/* Background Image Carousel */}
        <div className="absolute inset-0 z-0">
          {/* `initial={false}` : la première diapositive s'affiche sans
              animation d'entrée. Sinon image et texte restaient invisibles
              (opacité 0) jusqu'au chargement du JavaScript, soit près de 3 s
              de retard d'affichage sur mobile (mesure PageSpeed). */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={slide.id}
              initial={{ opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.2, ease: "easeOut" }}
              className="absolute inset-0"
            >
              <Image
                src={slide.image}
                alt="Propriété"
                fill
                sizes="100vw"
                className="object-cover"
                preload
                fetchPriority="high"
              />
              {/* Overlays : Assombrir l'image pour lire le texte blanc */}
              <div className="absolute inset-0 bg-black/40" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Content */}
        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-6 lg:px-12 xl:px-16 pt-48 lg:pt-56 pb-32 flex-1 flex flex-col justify-center">
          <div className="max-w-4xl xl:max-w-5xl">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={slide.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -30 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              >
                {/* Badge style Pomaii */}
                <div className="inline-flex items-center gap-2 mb-6">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <span className="text-xs font-bold uppercase tracking-[0.2em] text-white/90">
                    {slide.badge}
                  </span>
                </div>

                {/* Grand Titre */}
                <h1 className="font-agate text-4xl sm:text-6xl md:text-7xl lg:text-[5.5rem] font-bold leading-[1.05] tracking-tight text-white mb-6 w-full max-w-full">
                  <span className="block">{slide.title1}</span>
                  <span className="block text-primary">{slide.title2}</span>
                </h1>
                
                {/* Description */}
                <p className="max-w-xl text-lg sm:text-xl leading-relaxed text-white/80 font-medium mb-10">
                  {slide.desc}
                </p>

                {/* CTA */}
                <Link
                  href="/properties"
                  className={cn(
                    buttonVariants(),
                    "h-14 px-8 text-lg rounded-full font-bold shadow-xl shadow-primary/20",
                  )}
                >
                  Explorer les biens
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Carousel Controls (Modern Dots) */}
        <div className="absolute left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:right-8 bottom-[100px] md:bottom-[150px] lg:right-16 lg:bottom-40 z-20 flex gap-2.5 items-center bg-black/20 backdrop-blur-md px-4 py-3 rounded-full shadow-lg">
          {HERO_SLIDES.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setCurrentSlide(idx)}
              className="group flex h-6 min-w-6 items-center justify-center"
              aria-label={`Aller à la diapositive ${idx + 1}`}
              aria-current={currentSlide === idx}
            >
              <span
                className={cn(
                  "block rounded-full transition-all duration-500 ease-out",
                  currentSlide === idx
                    ? "bg-primary w-10 h-2.5"
                    : "bg-white/50 group-hover:bg-white/90 w-2.5 h-2.5"
                )}
              />
            </button>
          ))}
        </div>

        {/* Bottom Curve (SVG Wave) */}
        <div className="relative z-10 w-full leading-[0] transform translate-y-[1px]">
          <svg
            viewBox="0 0 1440 120"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="none"
            className="w-full h-[60px] md:h-[120px]"
          >
            <path
              d="M0 120H1440V0C1440 0 1080 120 720 120C360 120 0 0 0 0V120Z"
              fill="white"
            />
          </svg>
        </div>

        {/* Floating Search Pill Trigger */}
        <div className="absolute bottom-6 md:bottom-12 left-1/2 -translate-x-1/2 z-20 w-[90%] max-w-4xl">
          
          {/* Mobile view: Compact pill */}
          <button
            onClick={() => setIsSearchModalOpen(true)}
            className="md:hidden w-full bg-white rounded-full p-3 flex items-center gap-4 shadow-[0_15px_30px_rgba(0,0,0,0.1)] border border-stone-100 active:scale-[0.98] transition-transform"
          >
            <div className="bg-primary/10 text-primary p-2.5 rounded-full shrink-0">
              <Search className="h-5 w-5" />
            </div>
            <div className="flex flex-col items-start">
              <span className="font-bold text-secondary text-[15px]">Où cherchez-vous ?</span>
              <span className="text-xs text-stone-400 font-medium">Localisation • Type • Projet</span>
            </div>
          </button>

          {/* Desktop view: Detailed bar */}
          <button
            onClick={() => setIsSearchModalOpen(true)}
            className="hidden md:flex w-full bg-white rounded-full p-3 items-center justify-between shadow-[0_20px_40px_rgba(0,0,0,0.1)] border border-stone-100 hover:shadow-[0_20px_40px_rgba(0,0,0,0.15)] transition-all group"
          >
            <div className="flex-1 grid grid-cols-3 gap-0 w-full px-6 py-0 divide-x divide-stone-100">
              <div className="flex flex-col items-start justify-center pr-6">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">Localisation</span>
                <div className="flex items-center gap-2 text-stone-500 group-hover:text-secondary transition-colors">
                  <MapPin className="h-4 w-4" />
                  <span className="font-medium text-sm">Toute la ville</span>
                </div>
              </div>

              <div className="flex flex-col items-start justify-center px-6">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">Type</span>
                <div className="flex items-center gap-2 text-stone-500 group-hover:text-secondary transition-colors">
                  <Building2 className="h-4 w-4" />
                  <span className="font-medium text-sm">Tous les types</span>
                </div>
              </div>

              <div className="flex flex-col items-start justify-center pl-6">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">Service</span>
                <div className="flex items-center gap-2 text-stone-500 group-hover:text-secondary transition-colors">
                  <Briefcase className="h-4 w-4" />
                  <span className="font-medium text-sm">Tous les services</span>
                </div>
              </div>
            </div>

            <div className="bg-primary text-secondary px-8 py-4 rounded-full font-bold flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors shrink-0">
              <Search className="h-5 w-5" />
              Rechercher
            </div>
          </button>
        </div>
      </section>

      {/* Fenêtre de recherche plein écran : les biens à gauche, la carte à droite. */}
      <AnimatePresence>
        {isSearchModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 lg:p-6"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="bg-white w-full h-full max-w-[1800px] rounded-[2rem] sm:rounded-[3rem] shadow-2xl overflow-hidden relative flex flex-col"
            >
              {/* En-tête et critères */}
              <div className="border-b border-stone-100 bg-white relative z-20">
                <div className="flex items-center justify-between gap-4 px-5 pb-3 pt-4 md:px-10 md:py-6">
                  <div>
                    <h2 className="text-xl font-bold font-agate text-secondary md:text-2xl">
                      Trouvez votre bien idéal
                    </h2>
                    <p className="mt-1 hidden text-sm text-stone-500 sm:block">
                      Affinez votre recherche et découvrez nos pépites.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={fermerRecherche}
                    aria-label="Fermer la recherche"
                    className="size-10 rounded-full bg-stone-50 flex items-center justify-center text-stone-500 hover:bg-stone-200 transition-colors shrink-0 md:size-12"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Les critères s'effacent pendant l'aperçu d'un bien. */}
                {!selectedBien && (
                  <div className="px-5 pb-4 md:px-10 md:pb-6">
                    {hasSearched ? (
                      <div className="flex justify-center animate-in fade-in slide-in-from-top-4 duration-300">
                        <ResumeCriteres
                          lieu={lastSearchParams.loc && lastSearchParams.loc !== "toute la ville" ? lastSearchParams.loc : "Toute la ville"}
                          detail={`${lastSearchParams.type || "Tous les types"} • ${lastSearchParams.service ? lastSearchParams.service.replace("_", " ") : "Tous les projets"}`}
                          action="Modifier"
                          onClick={() => {
                            // La barre repart vide : la liste aussi repart
                            // de tout le catalogue.
                            toutAfficher();
                            setBarreOuverte(true);
                          }}
                        />
                      </div>
                    ) : (
                      <>
                        {!barreOuverte && (
                          <div className="flex justify-center md:hidden">
                            <ResumeCriteres
                              lieu="Toute la ville"
                              detail="Tous les types • Tous les projets"
                              action="Filtrer"
                              onClick={() => setBarreOuverte(true)}
                            />
                          </div>
                        )}
                        <div className={cn(!barreOuverte && "hidden md:block")}>
                          <HeroSearchBar communes={communes} quartiers={quartiers} types={types} services={services} facettes={facettes} onSearch={lancerRecherche} />
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Corps : liste (ou aperçu du bien choisi) à gauche, carte à droite. */}
              <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
                <div className={cn("min-h-0 flex-1 flex-col bg-white", vue === "carte" ? "hidden lg:flex" : "flex")}>
                  {selectedBien ? (
                    <RechercheApercuBien
                      key={selectedBien.id}
                      bien={selectedBien}
                      onRetour={() => setSelectedBien(null)}
                      onVoirCarte={() => setVue("carte")}
                    />
                  ) : (
                    <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-24 pt-5 [scrollbar-width:thin] sm:px-8 lg:pb-10">
                      {/* Les biens sont là dès l'ouverture : la recherche ne
                          fait que resserrer la liste. */}
                      <div className="mb-5 flex items-baseline justify-between gap-3">
                        <h3 className="font-agate text-xl font-bold text-secondary sm:text-2xl">
                          {hasSearched ? "Biens correspondants" : "Tous nos biens"}
                        </h3>
                        {!isLoadingBiens && filteredBiens.length > 0 && (
                          <p className="shrink-0 text-sm font-medium text-stone-500">
                            {filteredBiens.length} bien{filteredBiens.length > 1 ? "s" : ""}
                          </p>
                        )}
                      </div>

                      {isLoadingBiens ? (
                        <ul className={GRILLE_BIENS} aria-busy="true" aria-label="Chargement des biens">
                          {Array.from({ length: 6 }, (_, i) => (
                            <li key={i} className="animate-pulse">
                              <div className="aspect-[4/3] rounded-2xl bg-stone-200 sm:aspect-square" />
                              <div className="mt-3 h-4 w-3/4 rounded bg-stone-200" />
                              <div className="mt-2 h-3.5 w-1/2 rounded bg-stone-200" />
                              <div className="mt-2 h-4 w-2/5 rounded bg-stone-200" />
                            </li>
                          ))}
                        </ul>
                      ) : filteredBiens.length === 0 ? (
                        <div className="flex flex-col items-center px-4 py-16 text-center">
                          <Search className="size-10 text-stone-300" aria-hidden="true" />
                          {biens.length === 0 ? (
                            <p className="mt-4 text-base font-semibold text-secondary">
                              Aucun bien n&apos;est disponible pour le moment.
                            </p>
                          ) : (
                            <>
                              <p className="mt-4 text-base font-semibold text-secondary">
                                Aucun bien ne correspond à ces critères
                              </p>
                              <p className="mt-1 text-sm text-stone-500">
                                Élargissez la recherche ou parcourez tout le catalogue.
                              </p>
                              <button
                                type="button"
                                onClick={toutAfficher}
                                className="mt-5 rounded-full bg-secondary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-secondary/90"
                              >
                                Voir tous les biens
                              </button>
                            </>
                          )}
                        </div>
                      ) : (
                        <ul className={GRILLE_BIENS}>
                          {filteredBiens.map((bien) => (
                            <li key={bien.id}>
                              <RechercheCarteBien
                                bien={bien}
                                onOuvrir={() => ouvrirBien(bien)}
                                onSurvol={(actif) => setBienSurvoleId(actif ? bien.id : null)}
                              />
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>

                {/* Carte */}
                <div
                  className={cn(
                    "relative min-h-0 bg-stone-100 lg:block lg:w-[40%] lg:flex-none xl:w-[45%]",
                    vue === "carte" ? "flex-1" : "hidden",
                  )}
                >
                  {carteVisible && (
                    <div className="absolute inset-0">
                      <HeroMap
                        biens={filteredBiens}
                        selectedBien={selectedBien}
                        onSelectBien={ouvrirBien}
                        bienMisEnAvantId={bienSurvoleId}
                        compacte={!grandEcran}
                      />
                    </div>
                  )}

                  {/* Téléphone et tablette : le bien du marqueur touché, en
                      bas de la carte. Sur grand écran, l'aperçu est à gauche. */}
                  {selectedBien && vue === "carte" && (
                    <div className="absolute inset-x-3 bottom-8 z-10 lg:hidden">
                      <RechercheBienSurCarte
                        bien={selectedBien}
                        onOuvrir={() => setVue("liste")}
                        onFermer={() => setSelectedBien(null)}
                      />
                    </div>
                  )}
                </div>

                {/* Bascule liste / carte, là où les deux ne tiennent pas côte à côte. */}
                {(vue === "carte" || (!selectedBien && !isLoadingBiens && filteredBiens.length > 0)) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (vue === "carte") {
                        setVue("liste");
                        setSelectedBien(null);
                      } else {
                        setVue("carte");
                      }
                    }}
                    className={cn(
                      "absolute left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full bg-secondary px-5 py-3 text-sm font-semibold text-white shadow-xl transition-colors hover:bg-secondary/90 lg:hidden",
                      vue === "carte" ? "top-4" : "bottom-5",
                    )}
                  >
                    {vue === "carte" ? (
                      <>
                        <List className="size-4" aria-hidden="true" />
                        Liste
                      </>
                    ) : (
                      <>
                        <IconeCarte className="size-4" aria-hidden="true" />
                        Carte
                      </>
                    )}
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
