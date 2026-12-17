"use client";

import dynamic from "next/dynamic";
import { useState, useEffect, useCallback, useRef } from "react";
import TopNavbar from "@/components/TopNavbar";
import MobileBottomNav from "@/components/MobileBottomNav";
import LandingPage from "@/components/LandingPage";
import DesktopDashboard from "@/components/DesktopDashboard";
import LocationSearchBar from "@/components/LocationSearchBar";
import BottomBusCard, { BottomBusCardData } from "@/components/BottomBusCard";
import BusSchedule from "@/components/BusSchedule";
import ClassSchedule from "@/components/ClassSchedule";
import RightPanel, { JourneyInfo } from "@/components/RightPanel";
import Settings from "@/components/Settings";
import DriverCockpit from "@/components/DriverCockpit";
import AuthModal from "@/components/AuthModal";
import NoticeBoardModal from "@/components/NoticeBoardModal";
import UBusChatbot from "@/components/UBusChatbot";
import QuickRideModal from "@/components/QuickRideModal";
import { useShakeDetector } from "@/hooks/useShakeDetector";
import { 
  fetchOSRMRoute, 
  geocodeLocation, 
  KNOWN_STOPS,
  RouteResult, 
  KnownStop,
  CrowdJamSignal
} from "@/lib/routing";
import {
  computeRealJourneyMetrics,
  findNearestKnownStop,
  formatMinutesAsClock,
  fuseFleetTelemetry,
  type FusedBusTelemetry,
} from "@/lib/transitEngine";
import { ACTIVE_CAMPUS } from "@/lib/campusConfig";
import { BusLocationItem } from "@/components/Map";
import { SlidersHorizontal, Bus, Bell, Clock, Calendar, Radio } from "lucide-react";

const MapView = dynamic(() => import("@/components/Map"), { 
  ssr: false,
  loading: () => (
    <div className="h-full w-full bg-[#121411] flex items-center justify-center text-slate-500 font-bold text-xs uppercase tracking-widest animate-pulse">
      Loading Real-Time Map...
    </div>
  )
});

export default function App() {
  // Live Map is now the default landing view!
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [authModal, setAuthModal] = useState<{ isOpen: boolean; mode: "login" | "signup" }>({
    isOpen: false,
    mode: "login",
  });
  const [isNoticeBoardOpen, setIsNoticeBoardOpen] = useState(false);
  
  // UI States
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(false);
  const [isDesktopFullscreen, setIsDesktopFullscreen] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);

  // Navigation States
  const [startPoint, setStartPoint] = useState(ACTIVE_CAMPUS.defaultStartStop);
  const [destination, setDestination] = useState(ACTIVE_CAMPUS.defaultDestination);
  const [navigationRoute, setNavigationRoute] = useState<RouteResult | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);
  const [selectedBusNo, setSelectedBusNo] = useState<string | null>("19");

  // Crowdsourced Rider, Jam Layer & Shake-to-Report States
  const [fleet, setFleet] = useState<FusedBusTelemetry[]>(() => fuseFleetTelemetry([]));
  const [crowdJams, setCrowdJams] = useState<CrowdJamSignal[]>([]);
  const [isQuickRideOpen, setIsQuickRideOpen] = useState(false);
  const [shakeEnabled, setShakeEnabled] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("ubus_shake_enabled") !== "false";
    }
    return true;
  });
  const [isSharingRide, setIsSharingRide] = useState(false);
  const [sharingBusNo, setSharingBusNo] = useState("19");
  const [riderPingCount, setRiderPingCount] = useState(0);
  const riderWatchRef = useRef<number | null>(null);
  const riderSessionRef = useRef<string>(`rider-${Math.random().toString(36).slice(2, 10)}`);

  useShakeDetector({
    enabled: shakeEnabled,
    onShake: () => setIsQuickRideOpen(true),
  });

  const refreshCrowdSignals = useCallback(async () => {
    try {
      const res = await fetch("/api/crowd");
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.jamReports)) {
        setCrowdJams(data.jamReports);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshCrowdSignals();
    window.addEventListener("ubus-crowd-updated", refreshCrowdSignals);
    return () => window.removeEventListener("ubus-crowd-updated", refreshCrowdSignals);
  }, [refreshCrowdSignals]);

  // Bottom Floating Card Data (derived from fused fleet telemetry)
  const [bottomBusData, setBottomBusData] = useState<BottomBusCardData>({
    busNo: "19",
    currentLocationName: "Abdullahpur Bus Stand",
    nextStopName: ACTIVE_CAMPUS.defaultStartStop,
    etaToNext: "06 MIN",
    destinationName: ACTIVE_CAMPUS.defaultDestination,
    totalEta: "14 MIN",
    speedKmh: 28,
    occupancy: "seats_available",
    trafficLevel: "smooth",
    freshnessLabel: "Schedule Est.",
    source: "estimated",
  });

  const [journeyInfo, setJourneyInfo] = useState<JourneyInfo>({
    currentLocation: ACTIVE_CAMPUS.defaultStartStop,
    nextStop: ACTIVE_CAMPUS.defaultStartStop,
    finalDestination: ACTIVE_CAMPUS.defaultDestination,
    eta: "14 MIN",
    distanceKm: 5.4,
    trafficLevel: "smooth",
    trafficLabel: "Clear Corridor",
    trafficColor: "#22c55e",
    nearestBus: "Bus 19 (Schedule Est.)",
  });

  // Update real ETA & telemetry whenever fleet or selected bus changes
  const syncLiveMetricsFromFleet = useCallback(
    (latestFleet: FusedBusTelemetry[], targetBusNo?: string | null) => {
      const matchedStart = KNOWN_STOPS.find(
        (s) =>
          s.name.toLowerCase().includes((startPoint || "").toLowerCase()) ||
          (startPoint || "").toLowerCase().includes(s.id)
      );
      const matchedDest = KNOWN_STOPS.find(
        (s) =>
          s.name.toLowerCase().includes((destination || "").toLowerCase()) ||
          (destination || "").toLowerCase().includes(s.id)
      );
      const startCoord: [number, number] = userCoords || matchedStart?.coords || [23.9005, 90.4005];
      const destCoord: [number, number] = matchedDest?.coords || ACTIVE_CAMPUS.campusGateCoords;
      const metrics = computeRealJourneyMetrics(
        startCoord,
        destCoord,
        latestFleet,
        crowdJams,
        targetBusNo ?? selectedBusNo
      );
      if (!metrics.activeBus) return;
      const b = metrics.activeBus;
      const hasJam = crowdJams.some((j) => j.level === "congested");
      const hasSlow = crowdJams.some((j) => j.level === "moderate");

      setBottomBusData((prev) => ({
        ...prev,
        busNo: b.busNo,
        currentLocationName: `${b.nearestStopName} (${b.speed} km/h)`,
        nextStopName: metrics.nearestToStart,
        etaToNext: formatMinutesAsClock(metrics.etaToPickupMin),
        destinationName: destination || ACTIVE_CAMPUS.defaultDestination,
        totalEta: isNavigating && navigationRoute ? `${navigationRoute.durationMinutes} MIN` : formatMinutesAsClock(metrics.totalTripMin),
        speedKmh: b.speed,
        occupancy: b.occupancy,
        trafficLevel: hasJam ? "congested" : hasSlow ? "moderate" : b.speed < 14 ? "congested" : "smooth",
        freshnessLabel: b.freshnessLabel,
        source: b.source,
      }));

      if (!isNavigating) {
        setJourneyInfo({
          currentLocation: startPoint || ACTIVE_CAMPUS.defaultStartStop,
          nextStop: metrics.nearestToStart,
          finalDestination: destination || ACTIVE_CAMPUS.defaultDestination,
          eta: formatMinutesAsClock(metrics.totalTripMin),
          distanceKm: parseFloat((metrics.busDistToStartKm + 3.2).toFixed(1)),
          trafficLevel: hasJam ? "congested" : hasSlow ? "moderate" : "smooth",
          trafficLabel: hasJam ? "Heavy Corridor Jam" : hasSlow ? "Moderate Flow" : "Clear Corridor",
          trafficColor: hasJam ? "#ef4444" : hasSlow ? "#eab308" : "#22c55e",
          nearestBus: `Bus ${b.busNo} (${b.freshnessLabel} • ${metrics.busDistToStartKm} km away)`,
        });
      }
    },
    [userCoords, crowdJams, selectedBusNo, destination, startPoint, isNavigating, navigationRoute]
  );

  const handleFleetUpdate = useCallback(
    (nextFleet: FusedBusTelemetry[]) => {
      setFleet(nextFleet);
      syncLiveMetricsFromFleet(nextFleet);
    },
    [syncLiveMetricsFromFleet]
  );

  const sendRiderPing = useCallback(async (busNo: string, lat: number, lng: number, speed: number) => {
    try {
      const res = await fetch("/api/crowd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "rider_ping",
          bus_no: busNo,
          latitude: lat,
          longitude: lng,
          speed,
          session_id: riderSessionRef.current,
        }),
      });
      if (res.ok) {
        setRiderPingCount((c) => c + 1);
        window.dispatchEvent(new CustomEvent("ubus-crowd-updated"));
      }
    } catch {
      // ignore transient network error
    }
  }, []);

  const handleStopSharingRide = useCallback(async () => {
    if (riderWatchRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.clearWatch(riderWatchRef.current);
      riderWatchRef.current = null;
    }
    setIsSharingRide(false);
    try {
      await fetch("/api/crowd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "stop_rider_ping",
          bus_no: sharingBusNo,
          session_id: riderSessionRef.current,
        }),
      });
      window.dispatchEvent(new CustomEvent("ubus-crowd-updated"));
    } catch {
      // ignore
    }
  }, [sharingBusNo]);

  const handleStartSharingRide = useCallback(
    (busNo: string) => {
      if (riderWatchRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
        navigator.geolocation.clearWatch(riderWatchRef.current);
      }
      setSharingBusNo(busNo);
      setSelectedBusNo(busNo);
      setIsSharingRide(true);
      setRiderPingCount(0);

      if (typeof navigator !== "undefined" && navigator.geolocation) {
        riderWatchRef.current = navigator.geolocation.watchPosition(
          (pos) => {
            const spd = pos.coords.speed ? Math.max(5, Math.round(pos.coords.speed * 3.6)) : 28;
            setUserCoords([pos.coords.latitude, pos.coords.longitude]);
            sendRiderPing(busNo, pos.coords.latitude, pos.coords.longitude, spd);
          },
          () => {
            const base = fleet.find((f) => f.busNo === busNo);
            const lat = base?.latitude || ACTIVE_CAMPUS.corridorCenter[0];
            const lng = base?.longitude || ACTIVE_CAMPUS.corridorCenter[1];
            sendRiderPing(busNo, lat, lng, 28);
          },
          { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
        );
      } else {
        const base = fleet.find((f) => f.busNo === busNo);
        sendRiderPing(busNo, base?.latitude || ACTIVE_CAMPUS.corridorCenter[0], base?.longitude || ACTIVE_CAMPUS.corridorCenter[1], 28);
      }
    },
    [fleet, sendRiderPing]
  );

  useEffect(() => {
    return () => {
      if (riderWatchRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
        navigator.geolocation.clearWatch(riderWatchRef.current);
      }
    };
  }, []);

  // Listen for user location events
  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<{ latitude?: number; longitude?: number } | null>;
      const detail = customEvent?.detail;
      if (!detail) {
        setCurrentLocation("Unable to get location");
        return;
      }
      const { latitude, longitude } = detail;
      if (typeof latitude === "number" && typeof longitude === "number") {
        setUserCoords([latitude, longitude]);
        setCurrentLocation(`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
      } else {
        setCurrentLocation("Unknown");
      }
    };

    window.addEventListener("user-location", handler);
    return () => window.removeEventListener("user-location", handler);
  }, []);

  useEffect(() => {
    const handleOpenQuickRide = (e: Event) => {
      const custom = e as CustomEvent<{ busNo?: string; toggle?: boolean }>;
      if (custom.detail?.busNo) {
        setSelectedBusNo(custom.detail.busNo);
      }
      if (custom.detail?.toggle) {
        setIsQuickRideOpen((prev) => !prev);
      } else {
        setIsQuickRideOpen(true);
      }
    };
    window.addEventListener("ubus-open-quick-ride", handleOpenQuickRide);
    const handleOpenNotices = () => setIsNoticeBoardOpen(true);
    const handleOpenAuth = (e: Event) => {
      const custom = e as CustomEvent<{ mode?: "login" | "signup" }>;
      setAuthModal({ isOpen: true, mode: custom.detail?.mode || "login" });
    };
    const handleSetShake = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      const next = Boolean(custom.detail);
      setShakeEnabled(next);
      if (typeof window !== "undefined") {
        localStorage.setItem("ubus_shake_enabled", String(next));
      }
    };
    const handleGoTab = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail) setActiveTab(custom.detail);
    };
    window.addEventListener("ubus-open-notices", handleOpenNotices);
    window.addEventListener("ubus-open-auth", handleOpenAuth);
    window.addEventListener("ubus-set-shake", handleSetShake);
    window.addEventListener("ubus-go-tab", handleGoTab);
    return () => {
      window.removeEventListener("ubus-open-quick-ride", handleOpenQuickRide);
      window.removeEventListener("ubus-open-notices", handleOpenNotices);
      window.removeEventListener("ubus-open-auth", handleOpenAuth);
      window.removeEventListener("ubus-set-shake", handleSetShake);
      window.removeEventListener("ubus-go-tab", handleGoTab);
    };
  }, []);

  // Live time & date for mobile top bar
  const [mobileNow, setMobileNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setMobileNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  const mobileTime = mobileNow.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  const mobileDate = mobileNow
    .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    .toUpperCase();

  // Sync theme for desktop wrapper and footer
  const [appTheme, setAppTheme] = useState<"dark" | "light">(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("ubus_theme") as "dark" | "light") || "dark";
    }
    return "dark";
  });

  useEffect(() => {
    const themeHandler = (e: Event) => {
      const custom = e as CustomEvent<"dark" | "light">;
      if (custom.detail) setAppTheme(custom.detail);
    };
    window.addEventListener("set-map-theme", themeHandler);
    window.addEventListener("set-app-theme", themeHandler);
    return () => {
      window.removeEventListener("set-map-theme", themeHandler);
      window.removeEventListener("set-app-theme", themeHandler);
    };
  }, []);

  // Use live GPS as Start Point
  const handleUseMyLocation = useCallback(() => {
    if (userCoords) {
      setStartPoint(`My Location (${userCoords[0].toFixed(4)}, ${userCoords[1].toFixed(4)})`);
    } else {
      window.dispatchEvent(new Event("track-user"));
      setStartPoint("My GPS Location");
    }
  }, [userCoords]);

  // Real Turn-by-Turn Navigation & Traffic Calculation
  const handleStartNavigation = useCallback(async (overrideStart?: string, overrideDest?: string, overrideBusNo?: string) => {
    setIsLoadingRoute(true);

    try {
      // 1. Resolve Start Coordinates
      let startCoords: [number, number] | null = null;
      const targetStart = (overrideStart ?? startPoint).trim() || ACTIVE_CAMPUS.defaultStartStop;

      if (targetStart.toLowerCase().includes("cherag")) {
        startCoords = [23.9005, 90.4005];
      } else if (targetStart.toLowerCase().includes("my location") || targetStart.toLowerCase().includes("my gps")) {
        startCoords = userCoords || [23.8920, 90.4020];
      } else {
        const coordMatch = targetStart.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
        if (coordMatch) {
          startCoords = [parseFloat(coordMatch[1]), parseFloat(coordMatch[2])];
        } else {
          startCoords = await geocodeLocation(targetStart);
        }
      }

      if (!startCoords) {
        startCoords = userCoords || [23.9005, 90.4005];
      }

      // 2. Resolve Destination Coordinates
      let destCoords: [number, number] | null = null;
      const targetDest = (overrideDest ?? destination).trim() || ACTIVE_CAMPUS.defaultDestination;

      if (targetDest.toLowerCase().includes("kamarpara") || targetDest.toLowerCase().includes("iubat")) {
        destCoords = ACTIVE_CAMPUS.campusGateCoords;
      } else {
        const destCoordMatch = targetDest.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
        if (destCoordMatch) {
          destCoords = [parseFloat(destCoordMatch[1]), parseFloat(destCoordMatch[2])];
        } else {
          destCoords = await geocodeLocation(targetDest);
        }
      }

      if (!destCoords) {
        destCoords = ACTIVE_CAMPUS.campusGateCoords;
      }

      // 3. Use fused live fleet + crowd jam layer
      const metrics = computeRealJourneyMetrics(
        startCoords,
        destCoords,
        fleet,
        crowdJams,
        overrideBusNo ?? selectedBusNo
      );
      const nearestBus = metrics.activeBus;
      const effectiveSpeed = nearestBus && nearestBus.speed > 0 ? nearestBus.speed : 26;

      // 4. Request Real Road Polyline from OSRM with stop-dwell + ripple + crowd jam layer
      const route = await fetchOSRMRoute(
        startCoords,
        destCoords,
        effectiveSpeed,
        fleet.map((b) => ({ latitude: b.latitude, longitude: b.longitude, speed: b.speed })),
        undefined,
        crowdJams
      );

      if (route) {
        setNavigationRoute(route);
        setIsNavigating(true);
        if (nearestBus) setSelectedBusNo(nearestBus.busNo);

        const etaFormatted = `${route.durationMinutes} MIN`;
        const nearestText = nearestBus
          ? `Bus ${nearestBus.busNo} (${nearestBus.freshnessLabel} • ${metrics.busDistToStartKm} km away)`
          : "Monitoring corridor buses";

        setJourneyInfo({
          currentLocation: targetStart,
          nextStop: metrics.nearestToStart,
          finalDestination: targetDest,
          eta: etaFormatted,
          distanceKm: route.distanceKm,
          trafficLevel: route.trafficLevel,
          trafficLabel:
            route.trafficLevel === "smooth"
              ? "Smooth Flow"
              : route.trafficLevel === "moderate"
              ? "Moderate Speed"
              : "Heavy Traffic Jam",
          trafficColor: route.trafficColor,
          nearestBus: nearestText,
        });

        setBottomBusData({
          busNo: nearestBus?.busNo || "19",
          currentLocationName: nearestBus ? `${nearestBus.nearestStopName} (${nearestBus.speed} km/h)` : metrics.nearestToBus,
          nextStopName: metrics.nearestToStart,
          etaToNext: formatMinutesAsClock(metrics.etaToPickupMin),
          destinationName: targetDest,
          totalEta: etaFormatted,
          speedKmh: effectiveSpeed,
          occupancy: nearestBus?.occupancy || "seats_available",
          trafficLevel: route.trafficLevel,
          freshnessLabel: nearestBus?.freshnessLabel || "Schedule Est.",
          source: nearestBus?.source || "estimated",
        });
      }
    } catch (err) {
      console.error("Navigation error:", err);
    } finally {
      setIsLoadingRoute(false);
    }
  }, [startPoint, destination, userCoords, fleet, crowdJams, selectedBusNo]);

  // Listen for Track requests from BusSchedule
  useEffect(() => {
    const onTrackRoute = (e: Event) => {
      const custom = e as CustomEvent<{ stopName?: string; busNo?: string }>;
      const stopName = custom.detail?.stopName || ACTIVE_CAMPUS.defaultStartStop;
      const busNo = custom.detail?.busNo || "19";
      setStartPoint(stopName);
      setDestination(ACTIVE_CAMPUS.defaultDestination);
      setSelectedBusNo(busNo);
      setActiveTab("dashboard");
      handleStartNavigation(stopName, ACTIVE_CAMPUS.defaultDestination, busNo);
    };
    window.addEventListener("ubus-track-route", onTrackRoute);
    return () => window.removeEventListener("ubus-track-route", onTrackRoute);
  }, [handleStartNavigation]);

  // Reset Navigation
  const handleResetNavigation = () => {
    setStartPoint(ACTIVE_CAMPUS.defaultStartStop);
    setDestination(ACTIVE_CAMPUS.defaultDestination);
    setNavigationRoute(null);
    setIsNavigating(false);
    syncLiveMetricsFromFleet(fleet);
  };

  const handleSelectStop = (stop: KnownStop) => {
    setDestination(stop.name);
    setBottomBusData((prev) => ({ ...prev, destinationName: stop.name }));
  };

  const handleSelectBus = (bus: BusLocationItem) => {
    const busNo = bus.buses?.bus_no || "19";
    setSelectedBusNo(busNo);
    syncLiveMetricsFromFleet(fleet, busNo);
  };

  const handleMapClick = (coords: [number, number]) => {
    const nearest = findNearestKnownStop(coords[0], coords[1]);
    const label =
      nearest.distanceKm <= 0.45
        ? nearest.stop.name
        : `${coords[0].toFixed(5)}, ${coords[1].toFixed(5)}`;
    if (!startPoint) {
      setStartPoint(label);
    } else {
      setDestination(label);
    }
  };

  return (
    <div className={`flex flex-col ${isDesktopFullscreen && activeTab !== "about" && activeTab !== "home" ? "h-screen overflow-hidden" : "min-h-screen"} font-sans antialiased select-none transition-colors duration-300 ${
      appTheme === "light" ? "bg-[#f8fafc] text-slate-900" : "bg-[#141613] text-white"
    }`}>
      
      {/* Top Navbar */}
      <TopNavbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onTrackNow={() => {
          setActiveTab("dashboard");
          handleStartNavigation();
        }}
        onOpenDriver={() => {
          setActiveTab("driver");
        }}
        onOpenAuth={(mode) => setAuthModal({ isOpen: true, mode })}
        onOpenNotices={() => setIsNoticeBoardOpen(true)}
      />

      {/* Main Viewport Router */}
      <main className="flex-1 flex flex-col">
        
        {/* --- VIEW 1: ABOUT & PRODUCT OVERVIEW PAGE (Former Landing Page) --- */}
        {(activeTab === "about" || activeTab === "home") && (
          <div className="flex-1 overflow-y-auto custom-scrollbar pb-20 md:pb-0">
            <LandingPage
              theme={appTheme}
              onTrackNow={() => {
                setActiveTab("dashboard");
                handleStartNavigation();
              }}
              onOpenAuth={(mode) => setAuthModal({ isOpen: true, mode })}
            />
          </div>
        )}

        {/* --- VIEW 2: MAP DASHBOARD & SCHEDULES (Primary App Experience) --- */}
        {activeTab !== "about" && activeTab !== "home" && (
          <>
            {/* ========================================================
                A. DESKTOP & TABLET / PAD VIEWPORT (md:flex) -> Matching 2. Desktop Dashboard 1.1
               ======================================================== */}
            <div className={`hidden md:flex flex-col flex-1 transition-colors duration-300 ${
              appTheme === "light" ? "bg-[#f8fafc] text-slate-900" : "bg-[#141613] text-white"
            }`}>
              <DesktopDashboard
                activeTab={activeTab}
                onTabChange={setActiveTab}
                navigationRoute={navigationRoute}
                userCoords={userCoords}
                selectedBusNo={selectedBusNo}
                fleet={fleet}
                crowdJams={crowdJams}
                onFleetUpdate={handleFleetUpdate}
                onSelectBusNo={(busNo) => {
                  setSelectedBusNo(busNo);
                  syncLiveMetricsFromFleet(fleet, busNo);
                }}
                journeyInfo={journeyInfo}
                bottomBusData={bottomBusData}
                startPoint={startPoint}
                setStartPoint={setStartPoint}
                destination={destination}
                setDestination={setDestination}
                onEnter={() => handleStartNavigation()}
                onReset={handleResetNavigation}
                onUseMyLocation={handleUseMyLocation}
                onSelectBus={handleSelectBus}
                onSelectStop={handleSelectStop}
                onMapClick={handleMapClick}
                onOpenDriver={() => {
                  setActiveTab("driver");
                }}
                onOpenNotices={() => setIsNoticeBoardOpen(true)}
                onOpenAuth={(mode) => setAuthModal({ isOpen: true, mode })}
                onOpenQuickRide={() => setIsQuickRideOpen((prev) => !prev)}
                isSharingRide={isSharingRide}
                sharingBusNo={sharingBusNo}
                onFullscreenChange={setIsDesktopFullscreen}
              />

              {/* Shared Desktop Footer (Hidden when in Fullscreen Map Mode) */}
              {!isDesktopFullscreen && (
              <footer className={`mt-auto py-8 px-6 lg:px-10 w-full border-t transition-colors ${
                appTheme === "light"
                  ? "border-slate-200 text-slate-700"
                  : "border-[#242823] text-white"
              }`}>
                <div className="flex flex-col md:flex-row justify-between items-start gap-8 mb-8">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-7 h-7 rounded-xl bg-[#facc15] flex items-center justify-center text-black">
                        <Bus className="w-3.5 h-3.5" />
                      </div>
                      <span className={`font-black text-base tracking-tight ${
                        appTheme === "light" ? "text-slate-900" : "text-white"
                      }`}>UBus</span>
                    </div>
                    <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
                      Access live bus locations, schedules, and important updates all in one place.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-8 text-xs">
                    <div>
                      <h6 className={`font-black uppercase text-[10px] tracking-wider mb-2 ${
                        appTheme === "light" ? "text-slate-900" : "text-white"
                      }`}>Resources</h6>
                      <ul className="space-y-1.5 text-slate-400">
                        <li className="hover:text-[#facc15] cursor-pointer">Newsletter</li>
                        <li className="hover:text-[#facc15] cursor-pointer">blog</li>
                        <li className="hover:text-[#facc15] cursor-pointer">Support</li>
                      </ul>
                    </div>
                    <div>
                      <h6 className={`font-black uppercase text-[10px] tracking-wider mb-2 ${
                        appTheme === "light" ? "text-slate-900" : "text-white"
                      }`}>Socials</h6>
                      <ul className="space-y-1.5 text-slate-400">
                        <li className="hover:text-[#facc15] cursor-pointer">Facebook</li>
                        <li className="hover:text-[#facc15] cursor-pointer">LinkedIn</li>
                        <li className="hover:text-[#facc15] cursor-pointer">GitHub</li>
                      </ul>
                    </div>
                    <div>
                      <h6 className={`font-black uppercase text-[10px] tracking-wider mb-2 ${
                        appTheme === "light" ? "text-slate-900" : "text-white"
                      }`}>Important</h6>
                      <ul className="space-y-1.5 text-slate-400">
                        <li className="hover:text-[#facc15] cursor-pointer">Settings</li>
                        <li className="hover:text-[#facc15] cursor-pointer">Contact</li>
                      </ul>
                    </div>
                    <div>
                      <h6 className={`font-black uppercase text-[10px] tracking-wider mb-2 ${
                        appTheme === "light" ? "text-slate-900" : "text-white"
                      }`}>Legals</h6>
                      <ul className="space-y-1.5 text-slate-400">
                        <li className="hover:text-[#facc15] cursor-pointer">Licenses</li>
                        <li className="hover:text-[#facc15] cursor-pointer">Privacy</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className={`pt-5 flex flex-wrap items-center justify-between gap-3 text-xs border-t ${
                  appTheme === "light" ? "border-slate-200 text-slate-500" : "border-[#242823] text-slate-500"
                }`}>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span>Copyright 2026. All rights reserved</span>
                    <span aria-hidden="true">•</span>
                    <span>
                      Developed by{" "}
                      <a
                        href="https://incodebd.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-[#eab308] hover:text-[#facc15] underline-offset-4 hover:underline transition-colors"
                      >
                        Incode BD
                      </a>
                    </span>
                  </p>
                  <div className="flex items-center gap-4 text-slate-400">
                    <span className="hover:text-[#facc15] cursor-pointer">Facebook</span>
                    <span className="hover:text-[#facc15] cursor-pointer">LinkedIn</span>
                    <span className="hover:text-[#facc15] cursor-pointer">X</span>
                  </div>
                </div>
              </footer>
              )}
            </div>

            {/* ========================================================
                B. MOBILE VIEWPORT (md:hidden) -> Always-Maximized Map + Bottom Nav
               ======================================================== */}
            <div className="md:hidden fixed inset-x-0 top-[53px] bottom-[60px] z-10 overflow-hidden">
              {activeTab === "dashboard" && (
                <div
                  className={`relative w-full h-full overflow-hidden ${
                    appTheme === "light" ? "bg-[#f8fafc]" : "bg-[#141613]"
                  }`}
                >
                  {/* Full-Bleed Persistent Mobile Map */}
                  <div className="absolute inset-0 z-0">
                    <MapView
                      navigationRoute={navigationRoute}
                      userCoords={userCoords}
                      selectedBusNo={selectedBusNo}
                      theme={appTheme}
                      isFullscreen={true}
                      onMapClick={handleMapClick}
                      onSelectBus={handleSelectBus}
                      onSelectStop={handleSelectStop}
                      onFleetUpdate={handleFleetUpdate}
                    />
                  </div>

                  {/* Top Overlay: Left [Trip Panel Toggle, Time, Date] & Right [On Bus, Notice Bell] */}
                  <div className="absolute top-2 left-2.5 right-2.5 z-[450] flex items-center justify-between gap-1.5 pointer-events-auto">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setIsRightPanelOpen((prev) => !prev)}
                        title="Trip Details & Route Form"
                        aria-expanded={isRightPanelOpen}
                        className={`w-8 h-8 rounded-xl border shadow-md backdrop-blur-md flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer ${
                          isRightPanelOpen
                            ? "bg-[#facc15] border-[#facc15] text-black"
                            : appTheme === "light"
                            ? "bg-white/95 border-slate-200 text-slate-700"
                            : "bg-[#141613]/90 border-[#2c3327] text-slate-200"
                        }`}
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                      </button>
                      <div className={`h-8 text-[10px] font-bold px-2 rounded-xl border shadow-md backdrop-blur-md flex items-center gap-1 shrink-0 tabular-nums ${
                        appTheme === "light"
                          ? "bg-white/95 border-slate-200 text-slate-800"
                          : "bg-[#141613]/90 border-[#2c3327] text-slate-200"
                      }`}>
                        <Clock className={`w-3 h-3 shrink-0 ${appTheme === "light" ? "text-slate-500" : "text-slate-400"}`} />
                        <span>{mobileTime}</span>
                      </div>
                      <div className={`h-8 text-[10px] font-bold px-2 rounded-xl border shadow-md backdrop-blur-md flex items-center gap-1 shrink-0 tabular-nums ${
                        appTheme === "light"
                          ? "bg-white/95 border-slate-200 text-slate-800"
                          : "bg-[#141613]/90 border-[#2c3327] text-slate-200"
                      }`}>
                        <Calendar className={`w-3 h-3 shrink-0 ${appTheme === "light" ? "text-slate-500" : "text-slate-400"}`} />
                        <span>{mobileDate}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        data-quick-ride-trigger="true"
                        onClick={() => setIsQuickRideOpen((prev) => !prev)}
                        title="I'm On This Bus / Report Jam"
                        className={`h-8 px-2.5 rounded-xl border shadow-md backdrop-blur-md flex items-center gap-1 text-[11px] font-black active:scale-95 transition-all cursor-pointer ${
                          isSharingRide
                            ? "bg-sky-600 border-sky-500 text-white"
                            : appTheme === "light"
                            ? "bg-amber-50 border-amber-300 text-amber-900"
                            : "bg-[#28230b]/95 border-[#4c4217] text-[#facc15]"
                        }`}
                      >
                        <Radio className={`w-3 h-3 ${isSharingRide ? "animate-pulse" : ""}`} />
                        <span>{isSharingRide ? sharingBusNo : "On Bus"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsNoticeBoardOpen(true)}
                        title="Notices & Alerts"
                        className={`relative w-8 h-8 rounded-xl border shadow-md backdrop-blur-md flex items-center justify-center active:scale-95 transition-all cursor-pointer ${
                          appTheme === "light"
                            ? "bg-white/95 border-slate-200 text-slate-700"
                            : "bg-[#141613]/90 border-[#2c3327] text-[#facc15]"
                        }`}
                      >
                        <Bell className="w-3.5 h-3.5" />
                        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#facc15] rounded-full" />
                      </button>
                    </div>
                  </div>

                  {/* Floating Search Bar below Time/Date row */}
                  <div className="absolute top-11 left-2.5 right-2.5 z-[450] pointer-events-auto">
                    <LocationSearchBar
                      currentStopName={startPoint}
                      isLoading={isLoadingRoute}
                      theme={appTheme}
                      onSelectStopName={(stopName, isDest) => {
                        if (isDest) setDestination(stopName);
                        else setStartPoint(stopName);
                      }}
                      onEnter={handleStartNavigation}
                    />
                  </div>

                  {/* Docked Bottom Bus Sheet above MobileBottomNav */}
                  <div className="absolute bottom-0 inset-x-0 z-[450] pointer-events-auto">
                    <BottomBusCard
                      data={bottomBusData}
                      fleet={fleet}
                      startPoint={startPoint}
                      destination={destination}
                      crowdJams={crowdJams}
                      theme={appTheme}
                      onSelectBus={() => setSelectedBusNo(bottomBusData.busNo)}
                      onSelectBusNo={(busNo) => {
                        setSelectedBusNo(busNo);
                        syncLiveMetricsFromFleet(fleet, busNo);
                      }}
                      onFocusStop={(_, coords) => {
                        window.dispatchEvent(new CustomEvent("ubus-focus-stop", { detail: { coords } }));
                      }}
                    />
                  </div>
                </div>
              )}

              <RightPanel
                isOpen={isRightPanelOpen}
                currentLocation={currentLocation}
                startPoint={startPoint}
                setStartPoint={setStartPoint}
                destination={destination}
                setDestination={setDestination}
                journeyInfo={journeyInfo}
                isNavigating={isNavigating}
                isLoadingRoute={isLoadingRoute}
                onStart={() => handleStartNavigation()}
                onReset={handleResetNavigation}
                onUseMyLocation={handleUseMyLocation}
                onClose={() => setIsRightPanelOpen(false)}
                theme={appTheme}
              />

              {activeTab === "schedule" && (
                <div className={`h-full overflow-y-auto ${appTheme === "light" ? "bg-slate-100" : "bg-[#141613]"} custom-scrollbar p-3 pb-10 transition-colors`}>
                  <BusSchedule theme={appTheme} />
                </div>
              )}

              {activeTab === "class" && (
                <div className={`h-full overflow-y-auto ${appTheme === "light" ? "bg-slate-100" : "bg-[#141613]"} custom-scrollbar p-3 pb-10 transition-colors`}>
                  <ClassSchedule theme={appTheme} />
                </div>
              )}

              {activeTab === "settings" && (
                <div className={`h-full overflow-y-auto ${appTheme === "light" ? "bg-slate-100" : "bg-[#141613]"} custom-scrollbar p-3 pb-10 transition-colors`}>
                  <Settings theme={appTheme} />
                </div>
              )}

              {activeTab === "driver" && (
                <div className={`h-full overflow-y-auto ${appTheme === "light" ? "bg-slate-100" : "bg-[#141613]"} custom-scrollbar p-3 pb-10 transition-colors`}>
                  <DriverCockpit theme={appTheme} onBack={() => setActiveTab("dashboard")} />
                </div>
              )}
            </div>
          </>
        )}

      </main>

      {/* Persistent Mobile Bottom Navigation (stays fixed on scroll across all mobile views) */}
      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onTrackDevice={handleUseMyLocation}
        onTrackNearestBus={handleStartNavigation}
        theme={appTheme}
      />

      {/* --- Auth Modal --- */}
      <AuthModal
        isOpen={authModal.isOpen}
        onClose={() => setAuthModal({ isOpen: false, mode: "login" })}
        initialMode={authModal.mode}
        theme={appTheme}
      />

      {/* --- Campus Notice Board & Live Transit Alerts Modal --- */}
      <NoticeBoardModal
        isOpen={isNoticeBoardOpen}
        onClose={() => setIsNoticeBoardOpen(false)}
        theme={appTheme}
        onOpenReportModal={() => setIsQuickRideOpen(true)}
      />

      {/* --- Crowdsourced Rider Check-In, Shake-to-Report & Feedback Modal --- */}
      <QuickRideModal
        isOpen={isQuickRideOpen}
        onClose={() => setIsQuickRideOpen(false)}
        theme={appTheme}
        fleet={fleet}
        selectedBusNo={selectedBusNo}
        onSelectBusNo={(busNo) => {
          setSelectedBusNo(busNo);
          syncLiveMetricsFromFleet(fleet, busNo);
        }}
        isSharingRide={isSharingRide}
        sharingBusNo={sharingBusNo}
        riderPingCount={riderPingCount}
        onStartSharingRide={handleStartSharingRide}
        onStopSharingRide={handleStopSharingRide}
        shakeEnabled={shakeEnabled}
        onToggleShake={() => {
          const next = !shakeEnabled;
          setShakeEnabled(next);
          if (typeof window !== "undefined") {
            localStorage.setItem("ubus_shake_enabled", String(next));
            window.dispatchEvent(new CustomEvent("ubus-shake-changed", { detail: next }));
          }
        }}
        onCrowdUpdated={refreshCrowdSignals}
      />

      {/* --- Bottom-Right Gemini AI Transit Assistant --- */}
      <UBusChatbot theme={appTheme} />

    </div>
  );
}