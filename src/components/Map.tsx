"use client";

import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useState, useRef, useCallback, useMemo, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import { 
  RouteResult, 
  KNOWN_STOPS, 
  KnownStop, 
  MAP_PROVIDERS, 
  OverpassTransitStop, 
  fetchOverpassBusStops,
  CrowdJamSignal
} from "@/lib/routing";
import { ACTIVE_CAMPUS } from "@/lib/campusConfig";
import {
  fuseFleetTelemetry,
  type FusedBusTelemetry,
  type RawBusLocationRow,
  type RiderPingRecord,
  type CrowdSeatRecord,
} from "@/lib/transitEngine";
import { 
  Layers, 
  Plus, 
  Minus, 
  Compass, 
  Crosshair, 
  Radio, 
  Sparkles, 
  Check, 
  Zap,
  Route as RouteIcon,
  Bus,
  MapPin,
  X,
  Globe,
  Satellite,
  Mountain,
  Map as MapIcon
} from "lucide-react";
import MapLibreView from "@/components/MapLibreView";

export interface BusData {
  bus_no?: string;
  route_name?: string;
  driver_number?: string;
  status?: string;
}

export interface BusLocationItem {
  latitude: number;
  longitude: number;
  speed: number;
  buses?: BusData | null;
}

export interface RouteGeometryItem {
  points: string | [number, number][];
  routes?: {
    route_color?: string;
  } | null;
}

export interface MapProps {
  navigationRoute?: RouteResult | null;
  userCoords?: [number, number] | null;
  selectedBusNo?: string | null;
  theme?: "dark" | "light";
  isFullscreen?: boolean;
  onMapClick?: (coords: [number, number]) => void;
  onSelectBus?: (bus: BusLocationItem) => void;
  onSelectStop?: (stop: KnownStop) => void;
  onFleetUpdate?: (fleet: FusedBusTelemetry[]) => void;
}

// Subcomponent to capture map instance and auto-invalidate size on container resize
function MapController({ onMapReady }: { onMapReady: (map: L.Map) => void }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    onMapReady(map);
    const container = map.getContainer();
    const timer = setTimeout(() => map.invalidateSize(), 150);
    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(container);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [map, onMapReady]);
  return null;
}

// Subcomponent to fit map bounds to active navigation route
function RouteFitter({ coordinates }: { coordinates?: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (map && coordinates && coordinates.length > 1) {
      map.fitBounds(L.latLngBounds(coordinates), { padding: [60, 60], maxZoom: 16 });
    }
  }, [map, coordinates]);
  return null;
}

// Subcomponent to capture explicit right-click pin drop without interfering with map panning/tapping
function MapClickHandler({ onClick }: { onClick?: (coords: [number, number]) => void }) {
  useMapEvents({
    contextmenu(e) {
      if (onClick) {
        onClick([e.latlng.lat, e.latlng.lng]);
      }
    },
  });
  return null;
}

const parsePolylinePoints = (points: unknown): [number, number][] => {
  if (Array.isArray(points)) {
    return points as [number, number][];
  }
  if (typeof points === "string") {
    try {
      const parsed = JSON.parse(points);
      if (Array.isArray(parsed)) return parsed as [number, number][];
    } catch {
      return [];
    }
  }
  return [];
};

export default function Map({
  navigationRoute,
  userCoords,
  selectedBusNo,
  theme = "dark",
  isFullscreen = false,
  onMapClick,
  onSelectBus,
  onSelectStop,
  onFleetUpdate,
}: MapProps) {
  // 1. Map Frontend Engine: Leaflet 2D (reliable default) vs MapLibre GL 3D Vector
  const [mapEngine, setMapEngine] = useState<"leaflet" | "maplibre">("leaflet");

  // 2. Routing Engine: OSRM Road Geometry vs Valhalla Map-Matching
  const [routingEngine, setRoutingEngine] = useState<"osrm" | "valhalla">("osrm");

  // 3. Tile & Vector Data Provider (Google Streets default in all modes)
  const [selectedProviderId, setSelectedProviderId] = useState<string>("google");

  const [fusedFleet, setFusedFleet] = useState<FusedBusTelemetry[]>(() => fuseFleetTelemetry([]));
  const [crowdJams, setCrowdJams] = useState<(CrowdJamSignal & { id?: string; note?: string })[]>([]);
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [geometries, setGeometries] = useState<RouteGeometryItem[]>([]); 
  const [showLayerStudio, setShowLayerStudio] = useState(false);
  const [animatedBusCoord, setAnimatedBusCoord] = useState<[number, number] | null>(null);
  const [animatedSpeed, setAnimatedSpeed] = useState<number>(34);
  const [showTrafficLayer, setShowTrafficLayer] = useState<boolean>(true);
  const [gpsStatusNotice, setGpsStatusNotice] = useState<string | null>(null);

  // Overpass API dynamic stops state
  const [overpassStops, setOverpassStops] = useState<OverpassTransitStop[]>([]);
  const [isLoadingOverpass, setIsLoadingOverpass] = useState(false);
  const [enableOverpassOverlay, setEnableOverpassOverlay] = useState(false);

  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerStudioRef = useRef<HTMLDivElement | null>(null);
  const onFleetUpdateRef = useRef(onFleetUpdate);

  useEffect(() => {
    onFleetUpdateRef.current = onFleetUpdate;
  }, [onFleetUpdate]);

  useEffect(() => {
    if (!showLayerStudio) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (layerStudioRef.current && !layerStudioRef.current.contains(e.target as Node)) {
        setShowLayerStudio(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [showLayerStudio]);

  const handleZoomIn = useCallback(() => {
    if (mapInstanceRef.current) mapInstanceRef.current.zoomIn();
  }, []);

  const handleZoomOut = useCallback(() => {
    if (mapInstanceRef.current) mapInstanceRef.current.zoomOut();
  }, []);

  const handleResetNorth = useCallback(() => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo(ACTIVE_CAMPUS.corridorCenter, 14, { animate: true, duration: 1.0 });
    }
  }, []);

  const handleFocusCampus = useCallback(() => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo(ACTIVE_CAMPUS.campusGateCoords, 15.5, { animate: true, duration: 1.0 });
    }
  }, []);

  const handleFitAllBuses = useCallback(() => {
    if (!mapInstanceRef.current || fusedFleet.length === 0) return;
    const bounds = L.latLngBounds(fusedFleet.map((b) => [b.latitude, b.longitude] as [number, number]));
    mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 15, animate: true });
  }, [fusedFleet]);

  // Persist map engine choice
  const handleEngineSwitch = (engine: "leaflet" | "maplibre") => {
    setMapEngine(engine);
    if (typeof window !== "undefined") {
      localStorage.setItem("ubus_map_engine", engine);
      window.dispatchEvent(new CustomEvent("ubus-engine-changed", { detail: engine }));
    }
  };

  useEffect(() => {
    const onSwitchEngine = (e: Event) => {
      const custom = e as CustomEvent<"leaflet" | "maplibre">;
      if (custom.detail) {
        setMapEngine(custom.detail);
      } else {
        setMapEngine((prev) => (prev === "leaflet" ? "maplibre" : "leaflet"));
      }
    };
    const onFocusStop = (e: Event) => {
      const custom = e as CustomEvent<[number, number] | { coords?: [number, number] }>;
      const detail = custom.detail;
      const coords = Array.isArray(detail) ? detail : detail?.coords;
      if (coords && mapInstanceRef.current) {
        mapInstanceRef.current.flyTo(coords, 16, { animate: true, duration: 0.9 });
      }
    };
    window.addEventListener("switch-map-engine", onSwitchEngine);
    window.addEventListener("ubus-focus-stop", onFocusStop);
    return () => {
      window.removeEventListener("switch-map-engine", onSwitchEngine);
      window.removeEventListener("ubus-focus-stop", onFocusStop);
    };
  }, []);

  // Smooth real-time animation of Bus 12 along turn-by-turn navigation coordinates
  useEffect(() => {
    if (!navigationRoute?.coordinates || navigationRoute.coordinates.length < 2) {
      return;
    }

    const coords = navigationRoute.coordinates;
    let idx = 0;
    const initialTimer = setTimeout(() => {
      setAnimatedBusCoord(coords[0]);
    }, 0);

    const timer = setInterval(() => {
      idx = (idx + 1) % coords.length;
      setAnimatedBusCoord(coords[idx]);

      const segSpeed = navigationRoute.segments && navigationRoute.segments.length > 0
        ? navigationRoute.segments[Math.min(idx % navigationRoute.segments.length, navigationRoute.segments.length - 1)].speedKmh
        : 32 + (idx % 3) * 4;
      setAnimatedSpeed(segSpeed);
    }, 1400);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(timer);
    };
  }, [navigationRoute]);
  
  const handleMapReady = useCallback((map: L.Map) => {
    mapInstanceRef.current = map;
  }, []);

  const activeProvider = useMemo(() => {
    return MAP_PROVIDERS.find(p => p.id === selectedProviderId) || MAP_PROVIDERS[0];
  }, [selectedProviderId]);

  // Enhanced "Track Near Me" with high accuracy & graceful campus fallback
  const trackMe = useCallback(() => {
    setGpsStatusNotice("Locating your device...");

    if (!navigator.geolocation) {
      // Fallback to IUBAT Campus Gateway
      if (mapInstanceRef.current) {
        mapInstanceRef.current.flyTo([23.8759, 90.3795], 16, { animate: true, duration: 1.2 });
      }
      window.dispatchEvent(new CustomEvent('user-location', { 
        detail: { latitude: 23.8759, longitude: 90.3795, isFallback: true } 
      }));
      setGpsStatusNotice("📍 Centered on Campus Gateway (GPS not supported)");
      setTimeout(() => setGpsStatusNotice(null), 4000);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;

        if (mapInstanceRef.current && typeof mapInstanceRef.current.flyTo === 'function') {
          mapInstanceRef.current.flyTo([latitude, longitude], 16, {
            animate: true,
            duration: 1.4,
          });
        }

        window.dispatchEvent(new CustomEvent('user-location', { detail: { latitude, longitude } }));
        setGpsStatusNotice(`📍 GPS Locked (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);
        setTimeout(() => setGpsStatusNotice(null), 4500);
      },
      (error) => {
        console.warn('Geolocation failed or denied, using nearest campus gateway coordinate:', error);
        const fallbackLat = 23.8759;
        const fallbackLng = 90.3795;

        if (mapInstanceRef.current && typeof mapInstanceRef.current.flyTo === 'function') {
          mapInstanceRef.current.flyTo([fallbackLat, fallbackLng], 16, {
            animate: true,
            duration: 1.4,
          });
        }

        window.dispatchEvent(new CustomEvent('user-location', { 
          detail: { latitude: fallbackLat, longitude: fallbackLng, isFallback: true } 
        }));
        setGpsStatusNotice("📍 Showing IUBAT Campus Transit Hub");
        setTimeout(() => setGpsStatusNotice(null), 4500);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 10000 }
    );
  }, []);

  // Rounded Theme-Yellow Bus DivIcon with confidence status dot
  const createBusIcon = useCallback(
    (busNo: string, confidence: "live" | "recent" | "estimated" = "estimated", source: "driver" | "rider" | "estimated" = "estimated", isSelected: boolean = false) => {
      const compact = busNo.includes("-S") ? busNo.split("-")[1] : busNo.replace(/\D+/g, "").slice(-2) || busNo.slice(0, 2);
      const badgeRing =
        confidence === "live"
          ? source === "rider"
            ? "#0ea5e9"
            : "#22c55e"
          : confidence === "recent"
          ? "#f59e0b"
          : "#64748b";

      return L.divIcon({
        className: "custom-bus-marker-dot",
        html: `
        <div style="position: relative; display: flex; align-items: center; justify-content: center; cursor: pointer; transform: scale(${isSelected ? "1.18" : "1"});">
          ${confidence === "live" ? `<span style="position: absolute; width: 32px; height: 32px; border-radius: 9999px; background-color: ${badgeRing}; opacity: 0.38; animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></span>` : ""}
          <div style="width: 28px; height: 28px; border-radius: 9999px; background-color: #facc15; border: 2.5px solid #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 3px 8px rgba(0,0,0,0.38); color: #000000; font-weight: 900; font-size: 10px;">
            ${compact || "•"}
          </div>
          <span style="position: absolute; top: -2px; right: -2px; width: 9px; height: 9px; border-radius: 9999px; background-color: ${badgeRing}; border: 1.5px solid #ffffff;"></span>
        </div>
      `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });
    },
    []
  );

  const createJamIcon = useCallback((level: "smooth" | "moderate" | "congested") => {
    const bg = level === "congested" ? "#ef4444" : level === "moderate" ? "#eab308" : "#22c55e";
    return L.divIcon({
      className: "crowd-jam-marker",
      html: `<div style="width: 22px; height: 22px; border-radius: 9999px; background: ${bg}; border: 2px solid #ffffff; color: #ffffff; font-weight: 900; font-size: 11px; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(0,0,0,0.35);">!</div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });
  }, []);

  // Live User Location DivIcon (pulsing blue ring)
  const createUserIcon = useCallback(() => {
    return L.divIcon({
      className: "user-location-marker",
      html: `
        <div style="position: relative; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;">
          <span style="position: absolute; width: 100%; height: 100%; border-radius: 9999px; background-color: #3b82f6; opacity: 0.5; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></span>
          <span style="position: relative; width: 14px; height: 14px; border-radius: 9999px; background-color: #2563eb; border: 2.5px solid #ffffff; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.3);"></span>
        </div>
      `,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });
  }, []);

  // Clean Bus-Stand Icon Only (no text clutter on map; name shows in Popup on click)
  const createStationIcon = useCallback((name: string, isOverpass: boolean = false) => {
    const borderCol = isOverpass ? "#0284c7" : "#0f172a";
    const fillCol = isOverpass ? "#0284c7" : "#1e293b";
    return L.divIcon({
      className: isOverpass ? "osm-overpass-marker" : "station-marker",
      html: `
        <div title="${name}" style="width: 22px; height: 22px; border-radius: 9999px; background: rgba(255,255,255,0.96); border: 2px solid ${borderCol}; box-shadow: 0 2px 6px rgba(0,0,0,0.28); display: flex; align-items: center; justify-content: center; cursor: pointer;">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="${fillCol}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/>
            <path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/>
            <circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>
          </svg>
        </div>
      `,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });
  }, []);

  // Destination Flag DivIcon
  const createDestIcon = useCallback(() => {
    return L.divIcon({
      className: "dest-marker",
      html: `
        <div style="background-color: #ef4444; color: white; width: 28px; height: 28px; border-radius: 9999px; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 11px; border: 2.5px solid white; box-shadow: 0 4px 8px rgba(0,0,0,0.3);">
          🏁
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 28],
    });
  }, []);

  const fetchLocations = useCallback(async () => {
    try {
      const [{ data: locs }, crowdRes, { data: geom }] = await Promise.all([
        supabase
          .from("bus_locations")
          .select("id, bus_id, latitude, longitude, speed, updated_at, buses (bus_no, route_name, driver_number, status)")
          .order("updated_at", { ascending: false }),
        fetch("/api/crowd")
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        supabase.from("route_geometry").select("points, routes(route_color)"),
      ]);

      const riderPings: RiderPingRecord[] = Array.isArray(crowdRes?.riderPings) ? crowdRes.riderPings : [];
      const seatReports: CrowdSeatRecord[] = Array.isArray(crowdRes?.seatReports) ? crowdRes.seatReports : [];
      const jams: (CrowdJamSignal & { id?: string; note?: string })[] = Array.isArray(crowdRes?.jamReports)
        ? crowdRes.jamReports
        : [];

      const fused = fuseFleetTelemetry((locs || []) as unknown as RawBusLocationRow[], riderPings, seatReports);
      setFusedFleet(fused);
      setCrowdJams(jams);
      onFleetUpdateRef.current?.(fused);

      if (geom) setGeometries(geom as unknown as RouteGeometryItem[]);
    } catch (err) {
      console.error("Error fetching bus data:", err);
    }
  }, []);

  // Fetch real transit stops via Overpass API on request
  const handleToggleOverpass = async () => {
    if (enableOverpassOverlay) {
      setEnableOverpassOverlay(false);
      return;
    }

    setIsLoadingOverpass(true);
    setEnableOverpassOverlay(true);
    const stops = await fetchOverpassBusStops(ACTIVE_CAMPUS.overpassBbox);
    setOverpassStops(stops);
    setIsLoadingOverpass(false);
  };

  // Bind track-user, layer toggles, crowd updates, and realtime bus updates
  useEffect(() => {
    if (!isClient) return;

    const initialFetchTimer = setTimeout(() => {
      void fetchLocations();
    }, 0);

    const handleTrackUserEvent = () => trackMe();
    window.addEventListener("track-user", handleTrackUserEvent);

    const handleCrowdUpdated = () => {
      void fetchLocations();
    };
    window.addEventListener("ubus-crowd-updated", handleCrowdUpdated);

    const toggleLayerHandler = () => {
      setSelectedProviderId((prev) => {
        if (prev === "google") return "osm";
        if (prev === "osm") return "google_satellite";
        if (prev === "google_satellite") return "google_terrain";
        return "google";
      });
    };
    window.addEventListener("toggle-map-layer", toggleLayerHandler);

    const setThemeHandler = () => {
      setSelectedProviderId((prev) => prev || "google");
    };
    window.addEventListener("set-map-theme", setThemeHandler);

    const channel = supabase
      .channel("realtime_bus_map")
      .on("postgres_changes", { event: "*", schema: "public", table: "bus_locations" }, () => {
        void fetchLocations();
      })
      .subscribe();

    const pollTimer = setInterval(() => {
      void fetchLocations();
    }, 15000);

    return () => {
      clearTimeout(initialFetchTimer);
      clearInterval(pollTimer);
      supabase.removeChannel(channel);
      window.removeEventListener("track-user", handleTrackUserEvent);
      window.removeEventListener("ubus-crowd-updated", handleCrowdUpdated);
      window.removeEventListener("toggle-map-layer", toggleLayerHandler);
      window.removeEventListener("set-map-theme", setThemeHandler);
    };
  }, [isClient, trackMe, fetchLocations]);

  // Center map smoothly when selectedBusNo changes
  useEffect(() => {
    if (!selectedBusNo || !mapInstanceRef.current) return;
    const match = fusedFleet.find((b) => b.busNo === selectedBusNo);
    if (match) {
      mapInstanceRef.current.panTo([match.latitude, match.longitude], { animate: true });
    }
  }, [selectedBusNo, fusedFleet]);

  const activeAnimatedCoord =
    navigationRoute?.coordinates && navigationRoute.coordinates.length >= 2 ? animatedBusCoord : null;

  // Memoized markers for fused fleet with source & freshness confidence
  const markers = useMemo(
    () =>
      fusedFleet.map((bus) => {
        const isBus12 = bus.busNo === "12";
        const isSelected = Boolean(selectedBusNo && bus.busNo === selectedBusNo);

        const markerPosition: [number, number] =
          isBus12 && activeAnimatedCoord ? activeAnimatedCoord : [bus.latitude, bus.longitude];
        const displaySpeed = isBus12 && activeAnimatedCoord ? animatedSpeed : bus.speed;

        const busItemForCallback: BusLocationItem = {
          latitude: markerPosition[0],
          longitude: markerPosition[1],
          speed: displaySpeed,
          buses: {
            bus_no: bus.busNo,
            route_name: bus.routeName,
            driver_number: bus.occupancy,
            status: bus.confidence,
          },
        };

        return (
          <Marker
            key={`bus-${bus.busNo}`}
            position={markerPosition}
            icon={createBusIcon(bus.busNo, bus.confidence, bus.source, isSelected)}
            eventHandlers={{
              click: () => onSelectBus?.(busItemForCallback),
            }}
          >
            <Popup className="bus-popup">
              <div className="p-1 min-w-[155px] space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-slate-900 font-black text-sm uppercase m-0">Bus {bus.busNo}</p>
                  <span
                    className="text-[9px] font-black px-1.5 py-0.5 rounded text-white"
                    style={{
                      backgroundColor:
                        bus.confidence === "live"
                          ? bus.source === "rider"
                            ? "#0284c7"
                            : "#16a34a"
                          : "#64748b",
                    }}
                  >
                    {bus.freshnessLabel}
                  </span>
                </div>
                <p className="text-slate-600 text-xs font-semibold m-0">{bus.routeName}</p>
                <p className="text-slate-500 text-[11px] m-0">
                  Near {bus.nearestStopName} • {displaySpeed} km/h
                </p>

                <div className="pt-0.5">
                  <span
                    className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider ${
                      bus.occupancy === "seats_available"
                        ? "bg-green-100 text-green-700 border border-green-200"
                        : bus.occupancy === "standing_only"
                        ? "bg-yellow-100 text-yellow-800 border border-yellow-200"
                        : "bg-red-100 text-red-700 border border-red-200"
                    }`}
                  >
                    {bus.occupancy === "seats_available"
                      ? "Seats Open"
                      : bus.occupancy === "standing_only"
                      ? "Standing Room"
                      : "Bus Full"}
                  </span>
                </div>
              </div>
            </Popup>
          </Marker>
        );
      }),
    [fusedFleet, activeAnimatedCoord, animatedSpeed, selectedBusNo, createBusIcon, onSelectBus]
  );

  if (!isClient) return null;

  const mapTypeVisuals: Record<string, { shortLabel: string; previewClass: string; icon: typeof MapIcon }> = {
    google: {
      shortLabel: "Default",
      previewClass: "from-emerald-100 via-amber-50 to-sky-100 text-slate-800",
      icon: MapIcon,
    },
    google_satellite: {
      shortLabel: "Satellite",
      previewClass: "from-slate-800 via-emerald-950 to-slate-900 text-emerald-300",
      icon: Satellite,
    },
    google_terrain: {
      shortLabel: "Terrain",
      previewClass: "from-emerald-200 via-lime-100 to-amber-100 text-emerald-900",
      icon: Mountain,
    },
    osm: {
      shortLabel: "OSM",
      previewClass: "from-sky-100 via-slate-100 to-indigo-100 text-sky-800",
      icon: Globe,
    },
  };

  const activeMapTypes = MAP_PROVIDERS.filter((p) => !p.disabled);

  const renderLayerControl = () => (
    <div ref={layerStudioRef} className="relative">
      <button
        type="button"
        onClick={() => setShowLayerStudio((prev) => !prev)}
        title={`Map Layers: ${mapEngine === "maplibre" ? "3D Vector" : activeProvider.name}`}
        className={`w-9 h-9 rounded-lg flex items-center justify-center shadow-xl border backdrop-blur-md active:scale-95 transition-all ${
          showLayerStudio
            ? "bg-[#facc15] text-black border-yellow-400"
            : theme === "light"
            ? "bg-white/95 border-slate-300 text-slate-800 hover:bg-slate-100"
            : "bg-[#161916]/90 border-[#262a25] text-[#facc15] hover:bg-[#1f241d]"
        }`}
      >
        <Layers className="w-4 h-4" />
      </button>

      {showLayerStudio && (
        <div
          className={`absolute bottom-0 right-11 z-[500] w-[268px] sm:w-80 max-h-[calc(100vh-140px)] overflow-y-auto custom-scrollbar rounded-2xl p-3 shadow-2xl border backdrop-blur-xl space-y-2.5 animate-in fade-in slide-in-from-right-2 ${
            theme === "light"
              ? "bg-white/95 border-slate-200 text-slate-800 shadow-slate-900/15"
              : "bg-[#161916]/95 border-[#262a25] text-white shadow-black/60"
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              Map Type &amp; Layers
            </span>
            <button
              type="button"
              onClick={() => setShowLayerStudio(false)}
              className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${
                theme === "light" ? "hover:bg-slate-100 text-slate-500" : "hover:bg-white/10 text-slate-400"
              }`}
              title="Close Layers"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Google-Maps-style Map Type Thumbnail Grid */}
          <div className="grid grid-cols-4 gap-1.5">
            {activeMapTypes.map((provider) => {
              const visual = mapTypeVisuals[provider.id] || mapTypeVisuals.google;
              const IconComp = visual.icon;
              const isSelected = mapEngine === "leaflet" && selectedProviderId === provider.id;

              return (
                <button
                  key={provider.id}
                  type="button"
                  onClick={() => {
                    setSelectedProviderId(provider.id);
                    if (mapEngine !== "leaflet") handleEngineSwitch("leaflet");
                  }}
                  title={provider.name}
                  className="flex flex-col items-center gap-1 group text-center"
                >
                  <div
                    className={`relative w-full h-11 rounded-xl bg-gradient-to-br ${visual.previewClass} flex items-center justify-center border-2 transition-all ${
                      isSelected
                        ? "border-[#facc15] ring-2 ring-[#facc15]/35 scale-[1.02]"
                        : theme === "light"
                        ? "border-slate-200 group-hover:border-slate-400"
                        : "border-[#2c3327] group-hover:border-slate-500"
                    }`}
                  >
                    <IconComp className="w-5 h-5" />
                    {isSelected && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#facc15] text-black flex items-center justify-center shadow">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-bold leading-tight truncate w-full ${
                      isSelected
                        ? theme === "light" ? "text-slate-950 font-black" : "text-[#facc15] font-black"
                        : theme === "light" ? "text-slate-600" : "text-slate-400"
                    }`}
                  >
                    {visual.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Map View Engine (2D / 3D) */}
          <div className={`pt-2 border-t ${theme === "light" ? "border-slate-200" : "border-[#242823]"} space-y-1.5`}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Map View
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleEngineSwitch("leaflet")}
                className={`py-1.5 px-2 rounded-xl text-[11px] font-black border transition-all text-center ${
                  mapEngine === "leaflet"
                    ? "bg-[#facc15] text-black border-yellow-400 shadow-sm"
                    : theme === "light"
                    ? "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                    : "bg-[#1a1d18] border-[#2c3327] text-slate-300 hover:text-white"
                }`}
              >
                Leaflet 2D
              </button>
              <button
                type="button"
                onClick={() => handleEngineSwitch("maplibre")}
                className={`py-1.5 px-2 rounded-xl text-[11px] font-black border transition-all flex items-center justify-center gap-1 ${
                  (mapEngine as string) === "maplibre"
                    ? "bg-[#facc15] text-black border-yellow-400 shadow-sm"
                    : theme === "light"
                    ? "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                    : "bg-[#1a1d18] border-[#2c3327] text-slate-300 hover:text-white"
                }`}
              >
                <Sparkles className="w-3 h-3 text-amber-500" />
                <span>MapLibre 3D</span>
              </button>
            </div>
          </div>

          {/* Map Details & Routing (Overpass Stops, Routing Engine, Traffic) */}
          <div className={`pt-2 border-t ${theme === "light" ? "border-slate-200" : "border-[#242823]"} space-y-1.5`}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Map Details &amp; Routing
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={handleToggleOverpass}
                disabled={isLoadingOverpass}
                title="Fetch Real-Time OpenStreetMap Bus Stations"
                className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                  enableOverpassOverlay
                    ? "bg-sky-600 text-white border-sky-500"
                    : theme === "light"
                    ? "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                    : "bg-[#1a1d18] border-[#2c3327] text-slate-300 hover:text-white"
                }`}
              >
                <Radio className={`w-3.5 h-3.5 shrink-0 ${isLoadingOverpass ? "animate-spin text-amber-400" : enableOverpassOverlay ? "text-white" : "text-sky-500"}`} />
                <span className="truncate">{isLoadingOverpass ? "Querying..." : enableOverpassOverlay ? "OSM Active" : "OSM Stops"}</span>
              </button>

              <button
                type="button"
                onClick={() => setRoutingEngine((prev) => (prev === "osrm" ? "valhalla" : "osrm"))}
                title="Switch Routing Model: OSRM vs Valhalla Map-Matching"
                className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                  theme === "light"
                    ? "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                    : "bg-[#1a1d18] border-[#2c3327] text-slate-300 hover:text-white"
                }`}
              >
                <RouteIcon className="w-3.5 h-3.5 shrink-0 text-[#facc15]" />
                <span className="truncate">{routingEngine === "osrm" ? "OSRM" : "Valhalla"}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowTrafficLayer((prev) => !prev)}
                title="Toggle Route Traffic Segments"
                className={`col-span-2 flex items-center justify-between px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                  showTrafficLayer
                    ? theme === "light"
                      ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                      : "bg-emerald-950/50 border-emerald-700/60 text-emerald-300"
                    : theme === "light"
                    ? "bg-slate-100 border-slate-200 text-slate-600"
                    : "bg-[#1a1d18] border-[#2c3327] text-slate-400"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-[#facc15]" />
                  <span>Live Traffic Flow</span>
                </span>
                <span className="text-[10px] font-black uppercase">
                  {showTrafficLayer ? "On" : "Off"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // Render MapLibre GL 3D Vector Engine
  if (mapEngine === "maplibre") {
    return (
      <div className="relative w-full h-full">
        <MapLibreView
          navigationRoute={navigationRoute}
          userCoords={userCoords}
          selectedBusNo={selectedBusNo}
          fleet={fusedFleet}
          theme={theme}
          isFullscreen={isFullscreen}
          layerControl={renderLayerControl()}
          styleUrl={
            theme === "dark"
              ? "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
              : "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json"
          }
          onMapClick={onMapClick}
          onSelectBus={onSelectBus}
          onSelectStop={onSelectStop}
        />
      </div>
    );
  }

  // Render Leaflet Engine (Default)
  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      <MapContainer
        center={[23.8820, 90.3850]}
        zoom={14}
        scrollWheelZoom={true}
        zoomControl={false}
        className="w-full h-full z-0"
      >
        <MapController onMapReady={handleMapReady} />
        <MapClickHandler onClick={onMapClick} />

        {navigationRoute?.coordinates && (
          <RouteFitter coordinates={navigationRoute.coordinates} />
        )}

        {/* Base Map Tile Provider (OpenFreeMap / CartoDB / Google / OSM) */}
        <TileLayer
          key={selectedProviderId}
          attribution={activeProvider.attribution}
          url={activeProvider.url}
          maxZoom={20}
        />

        {/* Database Stored Master Route Geometries (Polylines) */}
        {geometries.map((geom, idx) => {
          const positions = parsePolylinePoints(geom.points);
          if (positions.length < 2) return null;
          return (
            <Polyline
              key={idx}
              positions={positions}
              pathOptions={{
                color: geom.routes?.route_color || '#3b82f6',
                weight: 4,
                opacity: 0.6,
                dashArray: '6, 6',
              }}
            />
          );
        })}

        {/* Active Turn-by-Turn Dynamic Navigation Polyline with Micro-Segments */}
        {navigationRoute && (
          <>
            <Polyline
              positions={navigationRoute.coordinates}
              pathOptions={{
                color: '#facc15',
                weight: 8,
                opacity: 0.35,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />

            {showTrafficLayer && navigationRoute.segments && navigationRoute.segments.length > 0 ? (
              navigationRoute.segments.map((seg) => (
                <Polyline
                  key={seg.id}
                  positions={seg.coords}
                  pathOptions={{
                    color: seg.color,
                    weight: 5,
                    opacity: 0.95,
                    lineCap: 'round',
                    lineJoin: 'round',
                  }}
                >
                  <Popup>
                    <div className="p-1 text-xs">
                      <p className="font-black" style={{ color: seg.color }}>{seg.label}</p>
                      <p className="text-slate-500 m-0">Speed: {seg.speedKmh} km/h</p>
                      {seg.vehicleCount !== undefined && (
                        <p className="text-slate-400 text-[10px] m-0">Front Density: {seg.vehicleCount} vehicles</p>
                      )}
                    </div>
                  </Popup>
                </Polyline>
              ))
            ) : (
              <Polyline
                positions={navigationRoute.coordinates}
                pathOptions={{
                  color: navigationRoute.trafficColor || '#eab308',
                  weight: 5,
                  opacity: 0.95,
                  lineCap: 'round',
                  lineJoin: 'round',
                }}
              />
            )}
          </>
        )}

        {/* Destination Flag Marker */}
        {navigationRoute?.coordinates && navigationRoute.coordinates.length > 0 && (
          <Marker
            position={navigationRoute.coordinates[navigationRoute.coordinates.length - 1]}
            icon={createDestIcon()}
          >
            <Popup>
              <div className="p-1 text-xs font-black">
                🏁 Destination: Kamarpara (IUBAT Campus)
              </div>
            </Popup>
          </Marker>
        )}

        {/* User GPS Location Marker */}
        {userCoords && (
          <Marker position={userCoords} icon={createUserIcon()}>
            <Popup>
              <div className="p-1 text-xs font-black">
                📍 Your Location ({userCoords[0].toFixed(4)}, {userCoords[1].toFixed(4)})
              </div>
            </Popup>
          </Marker>
        )}

        {/* Verified Transit Hubs along Dhaka-Gazipur Corridor */}
        {KNOWN_STOPS.map((stop) => (
          <Marker
            key={stop.id}
            position={stop.coords}
            icon={createStationIcon(stop.name.split('(')[0].trim())}
            eventHandlers={{
              click: () => onSelectStop?.(stop),
            }}
          >
            <Popup>
              <div className="p-1">
                <p className="text-xs font-black text-slate-800 m-0">{stop.name}</p>
                {onSelectStop && (
                  <button
                    onClick={() => onSelectStop(stop)}
                    className="w-full mt-2 bg-slate-900 text-white text-[9px] font-black uppercase py-1 px-2 rounded hover:bg-blue-600 transition-colors"
                  >
                    Set as Destination
                  </button>
                )}
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Dynamic OpenStreetMap Transit Nodes via Overpass API */}
        {enableOverpassOverlay && overpassStops.map((ostop) => (
          <Marker
            key={`osm-${ostop.id}`}
            position={ostop.coords}
            icon={createStationIcon(ostop.name, true)}
          >
            <Popup>
              <div className="p-1">
                <p className="text-xs font-black text-sky-800 m-0">🚍 {ostop.name}</p>
                <p className="text-[10px] text-slate-500 m-0 mt-0.5">OpenStreetMap ID #{ostop.id} ({ostop.type})</p>
                {onSelectStop && (
                  <button
                    onClick={() => onSelectStop({ id: String(ostop.id), name: ostop.name, coords: ostop.coords })}
                    className="w-full mt-2 bg-sky-600 text-white text-[9px] font-black uppercase py-1 px-2 rounded hover:bg-sky-700 transition-colors"
                  >
                    Set as Destination
                  </button>
                )}
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Live Active Buses */}
        {markers}

        {/* Crowd Traffic Jam Reports */}
        {crowdJams.map((jam, idx) => (
          <Marker
            key={jam.id || `jam-${idx}`}
            position={[jam.latitude, jam.longitude]}
            icon={createJamIcon(jam.level)}
          >
            <Popup>
              <div className="p-1 text-xs space-y-0.5">
                <p className="font-black text-red-600 m-0">
                  {jam.level === "congested" ? "Heavy Jam Report" : jam.level === "moderate" ? "Slow Traffic Report" : "Clear Corridor"}
                </p>
                <p className="font-semibold text-slate-700 m-0">{jam.stopName || "Corridor"}</p>
                {jam.note && <p className="text-slate-500 m-0">{jam.note}</p>}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* --- GPS STATUS TOAST NOTICE --- */}
      {gpsStatusNotice && (
        <div className={`absolute ${isFullscreen ? "top-[104px] md:top-4" : "top-3"} left-1/2 -translate-x-1/2 z-[500] px-3.5 py-1.5 rounded-xl bg-black/90 border border-yellow-500/50 text-[#facc15] font-black text-xs shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-top-2 flex items-center gap-1.5`}>
          <Zap className="w-3.5 h-3.5" />
          <span>{gpsStatusNotice}</span>
        </div>
      )}

      {/* --- RIGHT FLOATING MAP CONTROLS (Google Maps style with Layers at bottom of stack) --- */}
      <div className={`absolute ${isFullscreen ? "top-[146px] md:top-1/2 md:-translate-y-1/2 right-2.5 md:right-4" : "top-3 md:top-1/2 md:-translate-y-1/2 right-3"} ${showLayerStudio ? "z-[460]" : "z-[400]"} flex flex-col gap-2 items-end pointer-events-auto`}>
        {/* Reset North / Route Corridor */}
        <button
          onClick={handleResetNorth}
          title="Reset View to Route Corridor"
          className={`w-9 h-9 rounded-lg flex items-center justify-center shadow-xl border backdrop-blur-md active:scale-95 transition-all ${
            theme === "light"
              ? "bg-white/95 border-slate-300 text-slate-800 hover:bg-slate-100"
              : "bg-[#161916]/90 border-[#262a25] text-slate-200 hover:text-[#facc15]"
          }`}
        >
          <Compass className="w-4 h-4 text-rose-500" />
        </button>

        {/* Center on IUBAT Campus */}
        <button
          onClick={handleFocusCampus}
          title="Center on IUBAT Campus"
          className={`w-9 h-9 rounded-lg flex items-center justify-center shadow-xl border backdrop-blur-md active:scale-95 transition-all ${
            theme === "light"
              ? "bg-white/95 border-slate-300 text-slate-800 hover:bg-slate-100"
              : "bg-[#161916]/90 border-[#262a25] text-slate-200 hover:text-[#facc15]"
          }`}
        >
          <MapPin className="w-4 h-4 text-amber-500" />
        </button>

        {/* Fit All Active Buses */}
        <button
          onClick={handleFitAllBuses}
          title="Fit All Active Buses in View"
          className={`w-9 h-9 rounded-lg flex items-center justify-center shadow-xl border backdrop-blur-md active:scale-95 transition-all ${
            theme === "light"
              ? "bg-white/95 border-slate-300 text-slate-800 hover:bg-slate-100"
              : "bg-[#161916]/90 border-[#262a25] text-slate-200 hover:text-[#facc15]"
          }`}
        >
          <Bus className="w-4 h-4 text-emerald-500" />
        </button>

        {/* GPS Locate Me Button */}
        <button
          onClick={trackMe}
          title="Center on My GPS Location"
          className={`w-9 h-9 rounded-lg flex items-center justify-center shadow-xl border backdrop-blur-md active:scale-95 transition-all ${
            theme === "light"
              ? "bg-white/95 border-slate-300 text-slate-800 hover:bg-slate-100"
              : "bg-[#161916]/90 border-[#262a25] text-slate-200 hover:text-[#facc15]"
          }`}
        >
          <Crosshair className="w-4 h-4 text-blue-500" />
        </button>

        {/* Zoom In & Zoom Out Stack */}
        <div className={`flex flex-col rounded-lg overflow-hidden shadow-xl border backdrop-blur-md ${
          theme === "light"
            ? "bg-white/95 border-slate-300 text-slate-800 divide-y divide-slate-200"
            : "bg-[#161916]/90 border-[#262a25] text-slate-200 divide-y divide-[#262a25]"
        }`}>
          <button
            onClick={handleZoomIn}
            title="Zoom In"
            className="w-9 h-9 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            onClick={handleZoomOut}
            title="Zoom Out"
            className="w-9 h-9 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-all"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>

        {/* Google-Maps-Style Layers Button + Popover */}
        {renderLayerControl()}
      </div>
    </div>
  );
}