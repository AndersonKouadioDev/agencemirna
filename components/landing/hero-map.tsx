"use client";

import * as React from "react";
import { MapPin, Building2, Home } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { GoogleMap, useJsApiLoader, OverlayViewF } from "@react-google-maps/api";
import { cn } from "@/lib/utils";
import type { BienPublicRow } from "@/src/actions/bien.actions";
import { prixCompact } from "@/src/lib/bien-prix";

/**
 * Carte de la recherche de l'accueil. Dans son propre fichier pour que la
 * bibliothèque Google Maps ne soit téléchargée qu'à l'ouverture de la
 * recherche, et non à chaque visite de la page d'accueil (voir
 * hero-section.tsx, import dynamique).
 *
 * Chaque bien est une pastille de prix, dans trois états :
 *   • au repos : blanche ;
 *   • mise en avant (survol de la pastille, ou de la carte du bien dans la
 *     liste) : vert foncé, au-dessus des autres ;
 *   • sélectionnée (le bien ouvert dans l'aperçu) : marqueur doré avec une
 *     maison, posé sur un point qui pulse — on le retrouve d'un coup d'œil.
 */

const containerStyle = {
  width: "100%",
  height: "100%",
};

const center = {
  lat: 5.359951,
  lng: -4.008256, // Abidjan center
};

const STYLE_CARTE: google.maps.MapTypeStyle[] = [
  {
    "featureType": "all",
    "elementType": "labels.text.fill",
    "stylers": [{"color": "#7c93a3"},{"lightness": "-10"}]
  },
  {
    "featureType": "administrative.country",
    "elementType": "geometry",
    "stylers": [{"visibility": "on"}]
  },
  {
    "featureType": "administrative.country",
    "elementType": "geometry.stroke",
    "stylers": [{"color": "#a0aab4"}]
  },
  {
    "featureType": "administrative.province",
    "elementType": "geometry.stroke",
    "stylers": [{"color": "#a0aab4"}]
  },
  {
    "featureType": "water",
    "elementType": "geometry.fill",
    "stylers": [{"color": "#e3e8eb"}]
  },
  {
    "featureType": "landscape",
    "elementType": "geometry.fill",
    "stylers": [{"color": "#f5f7f8"}]
  },
  {
    "featureType": "poi",
    "elementType": "geometry.fill",
    "stylers": [{"color": "#e9edf0"}]
  },
  {
    "featureType": "poi",
    "elementType": "labels",
    "stylers": [{"visibility": "off"}]
  },
  {
    "featureType": "road",
    "elementType": "geometry.fill",
    "stylers": [{"color": "#ffffff"}]
  },
  {
    "featureType": "road",
    "elementType": "geometry.stroke",
    "stylers": [{"color": "#e6eaf0"}]
  },
  {
    "featureType": "transit",
    "elementType": "labels",
    "stylers": [{"visibility": "off"}]
  }
];

/** Bien dont la carte est certaine qu'il porte des coordonnées exploitables. */
type BienGeolocalise = BienPublicRow & { latitude: number; longitude: number };

function estGeolocalise(bien: BienPublicRow | null): bien is BienGeolocalise {
  return (
    !!bien &&
    typeof bien.latitude === "number" &&
    typeof bien.longitude === "number" &&
    Number.isFinite(bien.latitude) &&
    Number.isFinite(bien.longitude)
  );
}

export default function HeroMap({
  biens,
  selectedBien,
  onSelectBien,
  bienMisEnAvantId = null,
  compacte = false,
}: {
  biens: BienPublicRow[];
  selectedBien: BienPublicRow | null;
  onSelectBien: (b: BienPublicRow) => void;
  /** Bien survolé dans la liste : sa pastille passe au premier plan. */
  bienMisEnAvantId?: string | null;
  /** Téléphone et tablette : pas de boutons de zoom (on pince), ils
   *  passeraient sous la vignette du bien sélectionné. */
  compacte?: boolean;
}) {
  const { isLoaded } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
  });

  const mapRef = React.useRef<google.maps.Map | null>(null);
  const [hoveredBienId, setHoveredBienId] = React.useState<string | null>(null);
  // La bulle de survol s'ouvre au-dessus de la pastille, sauf dans la moitié
  // haute de la carte où elle serait rognée par le bord.
  const [bulleEnBas, setBulleEnBas] = React.useState(false);

  const geolocated = React.useMemo(() => biens.filter(estGeolocalise), [biens]);

  // Un bien sélectionné : on s'en approche. Sinon : tous les biens affichés
  // tiennent dans la carte — y compris après un filtrage ou un retour à la
  // liste, où la carte restait auparavant sur son dernier cadrage.
  const cadrer = React.useCallback(
    (map: google.maps.Map) => {
      if (estGeolocalise(selectedBien)) {
        map.panTo({ lat: selectedBien.latitude, lng: selectedBien.longitude });
        map.setZoom(16);
        return;
      }
      if (geolocated.length === 0) {
        map.setCenter(center);
        map.setZoom(12);
        return;
      }
      if (geolocated.length === 1) {
        map.setCenter({ lat: geolocated[0].latitude, lng: geolocated[0].longitude });
        map.setZoom(15);
        return;
      }
      const bounds = new window.google.maps.LatLngBounds();
      geolocated.forEach((b) => {
        bounds.extend({ lat: b.latitude, lng: b.longitude });
      });
      // Marge : les pastilles du bord ne sont pas rognées.
      map.fitBounds(bounds, 64);
    },
    [geolocated, selectedBien],
  );

  const onLoad = React.useCallback(
    function callback(map: google.maps.Map) {
      mapRef.current = map;
      cadrer(map);
    },
    [cadrer],
  );

  // `onUnmount` reçoit la carte démontée ; ce callback n'en a pas besoin et
  // ne déclare donc pas le paramètre (la config n'ignore pas le préfixe « _ »).
  const onUnmount = React.useCallback(function callback() {
    mapRef.current = null;
  }, []);

  React.useEffect(() => {
    if (mapRef.current) cadrer(mapRef.current);
  }, [cadrer]);

  const handleMarkerClick = (b: BienPublicRow) => {
    // Le bien devient « sélectionné » : sa bulle de survol n'a plus lieu
    // d'être (au doigt, elle serait restée affichée après le toucher).
    setHoveredBienId(null);
    onSelectBien(b);
  };

  if (!isLoaded) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-stone-200 animate-pulse">
        <MapPin className="h-10 w-10 text-stone-300" />
      </div>
    );
  }

  return (
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={center}
      zoom={12}
      onLoad={onLoad}
      onUnmount={onUnmount}
      options={{
        disableDefaultUI: true,
        zoomControl: !compacte,
        // Deux biens voisins ne font pas zoomer jusqu'au pas de porte.
        maxZoom: 18,
        // Dans la fenêtre de recherche, un seul doigt suffit à déplacer la carte.
        gestureHandling: "greedy",
        styles: STYLE_CARTE,
        tilt: 45, // enables 3D buildings if mapID is present and supported
      }}
    >
      {geolocated.map((b) => {
        const selectionne = selectedBien?.id === b.id;
        const survole = hoveredBienId === b.id;
        const enAvant = survole || bienMisEnAvantId === b.id;

        return (
          <OverlayViewF
            key={b.id}
            position={{ lat: b.latitude, lng: b.longitude }}
            mapPaneName={"overlayMouseTarget"}
            // L'ordre d'empilement se règle sur le conteneur de la pastille :
            // la bulle de survol passait sous les pastilles voisines.
            zIndex={selectionne ? 30 : enAvant ? 20 : 1}
          >
            {/* Le bas de ce bloc (pointe comprise) tombe sur la position du bien. */}
            <div
              className="relative -translate-x-1/2 -translate-y-full cursor-pointer pb-1.5"
              onMouseEnter={() => {
                const milieu = mapRef.current?.getCenter()?.lat();
                setBulleEnBas(milieu !== undefined && b.latitude > milieu);
                setHoveredBienId(b.id);
              }}
              onMouseLeave={() => setHoveredBienId(null)}
              onClick={() => handleMarkerClick(b)}
            >
              {selectionne && (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 left-1/2 size-12 -translate-x-1/2 translate-y-1/2 rounded-full bg-primary/25"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 left-1/2 size-12 -translate-x-1/2 translate-y-1/2 animate-ping rounded-full bg-primary/40 [animation-duration:1.8s] motion-reduce:animate-none"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 left-1/2 size-3.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-primary ring-2 ring-white"
                  />
                </>
              )}

              {/* Pastille de prix */}
              <div
                className={cn(
                  "relative flex origin-bottom items-center gap-1.5 whitespace-nowrap rounded-full font-bold transition-all duration-200",
                  selectionne
                    ? "scale-110 bg-primary px-3.5 py-2 text-[15px] text-secondary shadow-xl ring-[3px] ring-white"
                    : enAvant
                      ? "scale-110 bg-secondary px-3 py-1.5 text-sm text-white shadow-lg"
                      : "border border-stone-200/80 bg-white px-3 py-1.5 text-sm text-secondary shadow-md",
                )}
              >
                {selectionne && <Home className="size-4" aria-hidden="true" />}
                {prixCompact(b)}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute left-1/2 top-full h-0 w-0 -translate-x-1/2 border-x-[6px] border-t-[6px] border-x-transparent transition-colors duration-200",
                    selectionne ? "border-t-primary" : enAvant ? "border-t-secondary" : "border-t-white",
                  )}
                />
              </div>

              {/* Bulle de survol — inutile sur le bien sélectionné, déjà
                  ouvert dans l'aperçu. */}
              <AnimatePresence>
                {survole && !selectionne && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className={cn(
                      "absolute left-1/2 -translate-x-1/2 w-56 bg-white rounded-xl shadow-2xl overflow-hidden pointer-events-none",
                      bulleEnBas ? "top-full mt-1.5" : "bottom-full mb-3",
                    )}
                  >
                    <div className="relative h-32 w-full bg-stone-100">
                      {b.image ? (
                        // `bien.image` est saisi librement depuis l'admin :
                        // l'hôte n'est pas garanti figurer dans
                        // next.config.mjs, et next/image échouerait au rendu.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={b.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-stone-300">
                          <Building2 className="w-8 h-8" />
                        </div>
                      )}
                      <div className="absolute top-2 left-2 flex flex-col gap-1">
                        {b.services_bien?.name && (
                          <span className="px-2 py-0.5 rounded-md bg-white/90 backdrop-blur text-[10px] font-bold text-secondary shadow-sm">
                            {b.services_bien.name}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="p-3">
                      <h3 className="font-bold text-sm text-secondary truncate">{b.name}</h3>
                      <div className="flex items-center text-xs text-neutral-500 mt-1 truncate">
                        <MapPin className="w-3 h-3 mr-1" />
                        {b.ville_commune}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </OverlayViewF>
        );
      })}
    </GoogleMap>
  );
}
