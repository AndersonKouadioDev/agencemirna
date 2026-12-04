"use client";

import * as React from "react";
import Image from "next/image";
import { MapPin, Building2 } from "lucide-react";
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
 */

const containerStyle = {
  width: "100%",
  height: "100%",
};

const center = {
  lat: 5.359951,
  lng: -4.008256, // Abidjan center
};

/** Bien dont la carte est certaine qu'il porte des coordonnées exploitables. */
type BienGeolocalise = BienPublicRow & { latitude: number; longitude: number };

export default function HeroMap({ biens, selectedBien, onSelectBien }: { biens: BienPublicRow[], selectedBien: BienPublicRow | null, onSelectBien: (b: BienPublicRow) => void }) {
  const { isLoaded } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
  });

  const mapRef = React.useRef<google.maps.Map | null>(null);
  const [hoveredBienId, setHoveredBienId] = React.useState<string | null>(null);

  const geolocated = React.useMemo(() => {
    return biens.filter(
      (b): b is BienGeolocalise =>
        typeof b.latitude === "number" && typeof b.longitude === "number",
    );
  }, [biens]);

  // Center based on biens or fallback to Abidjan
  const mapCenter = React.useMemo(() => {
    if (geolocated.length === 0) return center;
    if (geolocated.length === 1) return { lat: geolocated[0].latitude, lng: geolocated[0].longitude };
    const lats = geolocated.map(b => b.latitude);
    const lngs = geolocated.map(b => b.longitude);
    return {
      lat: (Math.min(...lats) + Math.max(...lats)) / 2,
      lng: (Math.min(...lngs) + Math.max(...lngs)) / 2
    };
  }, [geolocated]);

  const onLoad = React.useCallback(function callback(map: google.maps.Map) {
    mapRef.current = map;
    if (geolocated.length > 1) {
      const bounds = new window.google.maps.LatLngBounds();
      geolocated.forEach((b) => {
        bounds.extend({ lat: b.latitude, lng: b.longitude });
      });
      map.fitBounds(bounds);
    }
  }, [geolocated]);

  // `onUnmount` reçoit la carte démontée ; ce callback n'en a pas besoin et
  // ne déclare donc pas le paramètre (la config n'ignore pas le préfixe « _ »).
  const onUnmount = React.useCallback(function callback() {
    mapRef.current = null;
  }, []);

  React.useEffect(() => {
    if (selectedBien && mapRef.current) {
      // `latitude` / `longitude` sont numériques en base mais nullables ;
      // parseFloat convertissait déjà son argument en chaîne, on l'explicite.
      const lat = parseFloat(String(selectedBien.latitude));
      const lng = parseFloat(String(selectedBien.longitude));
      if (!isNaN(lat) && !isNaN(lng)) {
        mapRef.current.panTo({ lat, lng });
        mapRef.current.setZoom(16);
      }
    }
  }, [selectedBien]);

  const handleMarkerClick = (b: BienPublicRow) => {
    if (mapRef.current) {
      const lat = parseFloat(String(b.latitude));
      const lng = parseFloat(String(b.longitude));
      if (!isNaN(lat) && !isNaN(lng)) {
        mapRef.current.panTo({ lat, lng });
        mapRef.current.setZoom(16);
      }
      setHoveredBienId(b.id);
    }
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
      center={mapCenter}
      zoom={12}
      onLoad={onLoad}
      onUnmount={onUnmount}
      options={{
        disableDefaultUI: true,
        zoomControl: true,
        styles: [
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
],
        tilt: 45, // enables 3D buildings if mapID is present and supported
      }}
    >
      {geolocated.map((b) => (
        <OverlayViewF
          key={b.id}
          position={{ lat: b.latitude, lng: b.longitude }}
          mapPaneName={"overlayMouseTarget"}
        >
          <div 
            className="relative -translate-x-1/2 -translate-y-full cursor-pointer z-10 group"
            onMouseEnter={() => setHoveredBienId(b.id)}
            onMouseLeave={() => setHoveredBienId(null)}
            onClick={() => handleMarkerClick(b)}
          >
            {/* Price Pill */}
            <div className={cn(
              "px-3 py-1.5 rounded-full font-bold text-sm whitespace-nowrap shadow-lg border border-white/20 transition-all duration-300 origin-bottom",
              hoveredBienId === b.id 
                ? "bg-secondary text-white scale-110 shadow-secondary/30" 
                : "bg-white text-secondary scale-100 hover:scale-105"
            )}>
              {prixCompact(b)}
              <div className={cn(
                "absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] transition-colors duration-300",
                hoveredBienId === b.id ? "border-t-secondary" : "border-t-white"
              )} />
            </div>

            {/* Hover Card */}
            <AnimatePresence>
              {hoveredBienId === b.id && (
                <motion.div 
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 w-56 bg-white rounded-xl shadow-2xl overflow-hidden pointer-events-none"
                >
                  <div className="relative h-32 w-full bg-stone-100">
                    {b.image ? (
                      <Image src={b.image} alt={b.name || "Bien"} fill className="object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-300">
                        <Building2 className="w-8 h-8" />
                      </div>
                    )}
                    <div className="absolute top-2 left-2 flex flex-col gap-1">
                      {b.services_bien?.name && (
                         <span className="px-2 py-0.5 rounded-md bg-white/90 backdrop-blur text-[10px] font-bold text-primary shadow-sm">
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
      ))}
    </GoogleMap>
  );
}
