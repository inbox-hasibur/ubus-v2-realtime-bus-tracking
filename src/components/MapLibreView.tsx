"use client";

import { useEffect, useRef, useState, useCallback, type ReactNode } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { RouteResult, KNOWN_STOPS, KnownStop } from "@/lib/routing";
import { BusLocationItem } from "@/components/Map";
import type { FusedBusTelemetry } from "@/lib/transitEngine";
import { Compass, Plus, Minus, Box, Crosshair } from "lucide-react";

interface MapLibreViewProps {
  navigationRoute?: RouteResult | null;
  userCoords?: [number, number] | null;
  selectedBusNo?: string | null;
  fleet?: FusedBusTelemetry[];
  theme?: "dark" | "light";
  styleUrl?: string;
  isFullscreen?: boolean;
  layerControl?: ReactNode;
  onMapClick?: (coords: [number, number]) => void;
  onSelectBus?: (bus: BusLocationItem) => void;
  onSelectStop?: (stop: KnownStop) => void;
}

export default function MapLibreView({
  navigationRoute,
  userCoords,
  selectedBusNo = "12",
  fleet = [],
  theme = "dark",
  styleUrl = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
  isFullscreen = false,
  layerControl,
  onMapClick,
  onSelectBus,
  onSelectStop,
}: MapLibreViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const busMarkersRef = useRef<maplibregl.Marker[]>([]);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const stopMarkersRef = useRef<maplibregl.Marker[]>([]);
  const [is3D, setIs3D] = useState(true);

  // Initialize MapLibre GL
  useEffect(() => {
    if (!containerRef.current) return;

    const initialCenter: [number, number] = [90.3850, 23.8820]; // Uttara / Kamarpara Corridor

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: styleUrl,
      center: initialCenter,
      zoom: 14.5,
      pitch: 50, // 3D perspective by default
      bearing: -15,
      attributionControl: { compact: true },
    });

    mapRef.current = map;

    map.on("load", () => {
      // 3D Building Extrusion layer
      try {
        const layers = map.getStyle().layers;
        let labelLayerId: string | undefined;
        if (layers) {
          for (const layer of layers) {
            if (layer.type === "symbol" && layer.layout && (layer.layout as Record<string, unknown>)["text-field"]) {
              labelLayerId = layer.id;
              break;
            }
          }
        }

        if (!map.getLayer("3d-buildings") && map.getSource("openmaptiles")) {
          map.addLayer(
            {
              id: "3d-buildings",
              source: "openmaptiles",
              "source-layer": "building",
              type: "fill-extrusion",
              minzoom: 14,
              paint: {
                "fill-extrusion-color": theme === "dark" ? "#222722" : "#d8dfd5",
                "fill-extrusion-height": ["coalesce", ["get", "render_height"], ["get", "height"], 12],
                "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], ["get", "min_height"], 0],
                "fill-extrusion-opacity": 0.85,
              },
            },
            labelLayerId
          );
        }
      } catch (e) {
        console.warn("3D building extrusion not supported on this style:", e);
      }

      // Add navigation polyline layer
      if (!map.getSource("navigation-route")) {
        map.addSource("navigation-route", {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: {
              type: "LineString",
              coordinates: [],
            },
          },
        });

        map.addLayer({
          id: "route-glow",
          type: "line",
          source: "navigation-route",
          layout: {
            "line-join": "round",
            "line-cap": "round",
          },
          paint: {
            "line-color": "#facc15",
            "line-width": 9,
            "line-opacity": 0.4,
          },
        });

        map.addLayer({
          id: "route-core",
          type: "line",
          source: "navigation-route",
          layout: {
            "line-join": "round",
            "line-cap": "round",
          },
          paint: {
            "line-color": "#eab308",
            "line-width": 5,
            "line-opacity": 0.95,
          },
        });
      }
    });

    map.on("contextmenu", (e) => {
      onMapClick?.([e.lngLat.lat, e.lngLat.lng]);
    });

    const onFocusStop = (e: Event) => {
      const custom = e as CustomEvent<[number, number] | { coords?: [number, number] }>;
      const detail = custom.detail;
      const coords = Array.isArray(detail) ? detail : detail?.coords;
      if (coords) {
        map.flyTo({ center: [coords[1], coords[0]], zoom: 16, essential: true });
      }
    };
    window.addEventListener("ubus-focus-stop", onFocusStop);

    return () => {
      window.removeEventListener("ubus-focus-stop", onFocusStop);
      map.remove();
      mapRef.current = null;
    };
  }, [styleUrl, theme, onMapClick]);

  // Update navigation route polyline
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;

    const source = map.getSource("navigation-route") as maplibregl.GeoJSONSource | undefined;
    if (!source) return;

    if (navigationRoute?.coordinates && navigationRoute.coordinates.length > 1) {
      // GeoJSON expects [lng, lat]
      const geoCoords = navigationRoute.coordinates.map((c) => [c[1], c[0]]);
      source.setData({
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: geoCoords,
        },
      });

      // Fit bounds
      const bounds = new maplibregl.LngLatBounds();
      geoCoords.forEach((c) => bounds.extend(c as [number, number]));
      map.fitBounds(bounds, { padding: 60, maxZoom: 16, duration: 1200 });
    } else {
      source.setData({
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: [],
        },
      });
    }
  }, [navigationRoute]);

  // Render authentic Transit Stops
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    stopMarkersRef.current.forEach((m) => m.remove());
    stopMarkersRef.current = [];

    KNOWN_STOPS.forEach((stop) => {
      const el = document.createElement("div");
      el.className = "maplibre-stop-marker";
      el.title = stop.name;
      el.innerHTML = `
        <div style="width:22px; height:22px; border-radius:9999px; background:rgba(255,255,255,0.96); border:2px solid #0f172a; box-shadow:0 2px 6px rgba(0,0,0,0.3); display:flex; align-items:center; justify-content:center; cursor:pointer;">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#0f172a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/>
            <path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/>
            <circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>
          </svg>
        </div>
      `;

      el.addEventListener("click", () => onSelectStop?.(stop));

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([stop.coords[1], stop.coords[0]])
        .addTo(map);

      stopMarkersRef.current.push(marker);
    });
  }, [onSelectStop]);

  // Render Active Buses from fused telemetry
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    busMarkersRef.current.forEach((m) => m.remove());
    busMarkersRef.current = [];

    const sourceList: FusedBusTelemetry[] =
      fleet.length > 0
        ? fleet
        : [
            {
              busNo: "19",
              routeName: "Abdullahpur - IUBAT Campus",
              latitude: 23.8920,
              longitude: 90.4020,
              speed: 34,
              occupancy: "seats_available",
              source: "estimated",
              confidence: "estimated",
              riderCount: 0,
              updatedAt: new Date().toISOString(),
              freshnessLabel: "Schedule Est.",
              nearestStopName: "Abdullahpur",
            },
          ];

    sourceList.forEach((bus) => {
      const busNo = bus.busNo;
      const compact = busNo.includes("-S") ? busNo.split("-")[1] : busNo.replace(/\D+/g, "").slice(-2) || busNo.slice(0, 2);
      const isSelected = Boolean(selectedBusNo && busNo === selectedBusNo);
      const ring =
        bus.confidence === "live"
          ? bus.source === "rider"
            ? "#0ea5e9"
            : "#22c55e"
          : bus.confidence === "recent"
          ? "#f59e0b"
          : "#64748b";

      const el = document.createElement("div");
      el.className = "maplibre-bus-marker";
      el.title = `Bus ${busNo} • ${bus.freshnessLabel} • ${bus.nearestStopName}`;
      el.innerHTML = `
        <div style="position:relative; display:flex; align-items:center; justify-content:center; cursor:pointer; transform:scale(${isSelected ? "1.18" : "1"});">
          <div style="background-color:#facc15; color:#000000; font-weight:900; font-size:10px; width:28px; height:28px; border-radius:9999px; display:flex; align-items:center; justify-content:center; border:2.5px solid #ffffff; box-shadow:0 3px 8px rgba(0,0,0,0.38);">
            ${compact}
          </div>
          <span style="position:absolute; top:-2px; right:-2px; width:9px; height:9px; border-radius:9999px; background-color:${ring}; border:1.5px solid #ffffff;"></span>
        </div>
      `;

      el.addEventListener("click", () =>
        onSelectBus?.({
          latitude: bus.latitude,
          longitude: bus.longitude,
          speed: bus.speed,
          buses: {
            bus_no: bus.busNo,
            route_name: bus.routeName,
            driver_number: bus.occupancy,
            status: bus.confidence,
          },
        })
      );

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([bus.longitude, bus.latitude])
        .addTo(map);

      busMarkersRef.current.push(marker);
    });
  }, [fleet, selectedBusNo, onSelectBus]);

  // User location marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (userCoords) {
      if (!userMarkerRef.current) {
        const el = document.createElement("div");
        el.innerHTML = `
          <div style="position:relative; width:22px; height:22px; display:flex; align-items:center; justify-content:center;">
            <span style="position:absolute; width:100%; height:100%; border-radius:9999px; background-color:#3b82f6; opacity:0.6; animation:ping 1.5s infinite;"></span>
            <span style="position:relative; width:12px; height:12px; border-radius:9999px; background-color:#2563eb; border:2px solid white; box-shadow:0 2px 4px rgba(0,0,0,0.4);"></span>
          </div>
        `;
        userMarkerRef.current = new maplibregl.Marker({ element: el })
          .setLngLat([userCoords[1], userCoords[0]])
          .addTo(map);
      } else {
        userMarkerRef.current.setLngLat([userCoords[1], userCoords[0]]);
      }
    } else if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }
  }, [userCoords]);

  // Track near me handler for MapLibre
  const handleTrackMe = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          map.flyTo({ center: [longitude, latitude], zoom: 16, pitch: 50, duration: 1500 });
          window.dispatchEvent(new CustomEvent("user-location", { detail: { latitude, longitude } }));
        },
        () => {
          // Fallback to campus coordinates
          map.flyTo({ center: [90.3795, 23.8759], zoom: 16, pitch: 50, duration: 1500 });
          window.dispatchEvent(new CustomEvent("user-location", { detail: { latitude: 23.8759, longitude: 90.3795, isFallback: true } }));
        },
        { timeout: 8000, enableHighAccuracy: true }
      );
    } else {
      map.flyTo({ center: [90.3795, 23.8759], zoom: 16, pitch: 50, duration: 1500 });
    }
  }, []);

  // Toggle 3D Tilt perspective
  const toggle3D = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const nextPitch = is3D ? 0 : 55;
    map.easeTo({ pitch: nextPitch, duration: 800 });
    setIs3D(!is3D);
  }, [is3D]);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();
  const handleResetNorth = () => mapRef.current?.easeTo({ bearing: 0, pitch: is3D ? 50 : 0, duration: 800 });

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      <div ref={containerRef} className="w-full h-full" />

      {/* Floating 3D Vector Controls */}
      <div className={`absolute ${isFullscreen ? "top-[146px] md:top-1/2 md:-translate-y-1/2 right-2.5 md:right-4" : "top-3 md:top-1/2 md:-translate-y-1/2 right-3"} z-[400] flex flex-col gap-2 items-end pointer-events-auto`}>
        {/* 3D / 2D Perspective Toggle */}
        <button
          onClick={toggle3D}
          title={is3D ? "Switch to 2D Top-Down View" : "Switch to 3D Isometric View"}
          className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-xl border backdrop-blur-md active:scale-95 transition-all ${
            is3D 
              ? "bg-[#facc15] text-black border-yellow-400 font-black"
              : theme === "light"
              ? "bg-white/95 border-slate-300 text-slate-800"
              : "bg-[#161916]/90 border-[#262a25] text-slate-200"
          }`}
        >
          <Box className="w-4 h-4" />
        </button>

        {/* Compass Reset */}
        <button
          onClick={handleResetNorth}
          title="Reset North"
          className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-xl border backdrop-blur-md active:scale-95 transition-all ${
            theme === "light"
              ? "bg-white/95 border-slate-300 text-slate-800 hover:bg-slate-100"
              : "bg-[#161916]/90 border-[#262a25] text-slate-200 hover:text-[#facc15]"
          }`}
        >
          <Compass className="w-4 h-4 text-rose-500" />
        </button>

        {/* GPS Locate Me */}
        <button
          onClick={handleTrackMe}
          title="Track Near Me (GPS)"
          className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-xl border backdrop-blur-md active:scale-95 transition-all ${
            theme === "light"
              ? "bg-white/95 border-slate-300 text-slate-800 hover:bg-slate-100"
              : "bg-[#161916]/90 border-[#262a25] text-slate-200 hover:text-[#facc15]"
          }`}
        >
          <Crosshair className="w-4 h-4 text-blue-500" />
        </button>

        {/* Zoom Controls */}
        <div className={`flex flex-col rounded-xl overflow-hidden shadow-xl border backdrop-blur-md ${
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

        {layerControl}
      </div>
    </div>
  );
}
