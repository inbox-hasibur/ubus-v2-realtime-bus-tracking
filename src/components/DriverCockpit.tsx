"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Play,
  Square,
  Users,
  AlertTriangle,
  ArrowLeft,
  Activity,
  Gauge,
  Bus as BusIcon,
  ShieldAlert,
  Plus,
  Minus,
  MapPin,
  Radio,
  CheckCircle2,
  Navigation,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { ACTIVE_CAMPUS } from "@/lib/campusConfig";
import { KNOWN_STOPS } from "@/lib/routing";

interface BusOption {
  id: string;
  bus_no: string;
  route_name: string;
  driver_name?: string;
  status?: string;
}

type CapacityLevel = "seats_available" | "standing_only" | "full";

interface CheckpointStop {
  name: string;
  dist: string;
  eta: string;
}

const CHECKPOINT_PRESETS: Record<string, CheckpointStop[]> = {
  "Metro-S1": [
    { name: "Uttara North Metro Station", dist: "0.0 km", eta: "Origin" },
    { name: "Diabari Bou Bazar", dist: "1.3 km", eta: "4 min" },
    { name: "Uttara Sector 16", dist: "2.4 km", eta: "8 min" },
    { name: ACTIVE_CAMPUS.campusGateLabel, dist: "3.6 km", eta: "12 min" },
  ],
  "College-S2": [
    { name: "Tongi College Gate", dist: "0.0 km", eta: "Origin" },
    { name: "Cherag Ali Bus Stand", dist: "1.1 km", eta: "4 min" },
    { name: "Abdullahpur Bus Stand", dist: "2.8 km", eta: "9 min" },
    { name: "Kamarpara Bridge", dist: "4.4 km", eta: "14 min" },
    { name: ACTIVE_CAMPUS.campusGateLabel, dist: "5.7 km", eta: "18 min" },
  ],
  "Azampur-S3": [
    { name: "Azampur Bus Stand", dist: "0.0 km", eta: "Origin" },
    { name: "House Building (Uttara)", dist: "1.4 km", eta: "5 min" },
    { name: "Abdullahpur Bus Stand", dist: "2.9 km", eta: "10 min" },
    { name: "Kamarpara Bridge", dist: "4.5 km", eta: "15 min" },
    { name: ACTIVE_CAMPUS.campusGateLabel, dist: "5.8 km", eta: "19 min" },
  ],
  default: [
    { name: "Cherag Ali Bus Stand", dist: "0.0 km", eta: "Origin" },
    { name: "Tongi Station Road", dist: "1.2 km", eta: "3 min" },
    { name: "Abdullahpur Bus Stand", dist: "2.8 km", eta: "7 min" },
    { name: "House Building (Uttara)", dist: "4.1 km", eta: "11 min" },
    { name: "Kamarpara Bridge", dist: "5.5 km", eta: "15 min" },
    { name: ACTIVE_CAMPUS.campusGateLabel, dist: "6.8 km", eta: "19 min" },
  ],
};

const BUILTIN_FLEET: BusOption[] = [
  { id: "19", bus_no: "19", route_name: "Abdullahpur - IUBAT Campus", driver_name: "Campus Pilot" },
  { id: "12", bus_no: "12", route_name: "Tongi - IUBAT Campus", driver_name: "Campus Pilot" },
  { id: "32", bus_no: "32", route_name: "Uttara - IUBAT Campus", driver_name: "Campus Pilot" },
  { id: "Metro-S1", bus_no: "Metro-S1", route_name: "IUBAT - Metro Rail (Shuttle)", driver_name: "Shuttle Pilot" },
  { id: "College-S2", bus_no: "College-S2", route_name: "IUBAT - College Gate (Shuttle)", driver_name: "Shuttle Pilot" },
  { id: "Azampur-S3", bus_no: "Azampur-S3", route_name: "IUBAT - Azampur (Shuttle)", driver_name: "Shuttle Pilot" },
];

interface DriverCockpitProps {
  theme?: "dark" | "light";
  onBack?: () => void;
}

export default function DriverCockpit({ theme = "dark", onBack }: DriverCockpitProps) {
  const isLight = theme === "light";

  const [buses, setBuses] = useState<BusOption[]>(BUILTIN_FLEET);
  const [selectedBusId, setSelectedBusId] = useState<string>(BUILTIN_FLEET[0].id);
  const [isTripActive, setIsTripActive] = useState(false);
  const [gpsSource, setGpsSource] = useState<"standby" | "device" | "corridor">("standby");
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [currentCoords, setCurrentCoords] = useState<{ lat: number; lng: number }>({
    lat: ACTIVE_CAMPUS.corridorCenter[0],
    lng: ACTIVE_CAMPUS.corridorCenter[1],
  });
  const [capacity, setCapacity] = useState<CapacityLevel>("seats_available");
  const [passengerCount, setPassengerCount] = useState<number>(28);
  const [lastTransmitTime, setLastTransmitTime] = useState<string>("Standby");
  const [packetCount, setPacketCount] = useState<number>(0);
  const [incidentMessage, setIncidentMessage] = useState<string | null>(null);
  const [isSosActive, setIsSosActive] = useState(false);
  const [currentStopIdx, setCurrentStopIdx] = useState(0);
  const [tripSeconds, setTripSeconds] = useState(0);

  const [driverName] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("student_id") || "Campus Driver";
    }
    return "Campus Driver";
  });

  const watchIdRef = useRef<number | null>(null);
  const heartbeatRef = useRef<NodeJS.Timeout | null>(null);
  const latestCoordsRef = useRef<{ lat: number; lng: number; speed: number }>({
    lat: ACTIVE_CAMPUS.corridorCenter[0],
    lng: ACTIVE_CAMPUS.corridorCenter[1],
    speed: 30,
  });

  useEffect(() => {
    if (!isTripActive) return;
    const interval = setInterval(() => setTripSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [isTripActive]);

  const formatStopwatch = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  useEffect(() => {
    let active = true;
    supabase
      .from("buses")
      .select("id, bus_no, route_name, driver_name, status")
      .order("bus_no")
      .then(({ data }) => {
        if (!active || !data || data.length === 0) return;
        const merged: BusOption[] = [...(data as BusOption[])];
        for (const builtin of BUILTIN_FLEET) {
          if (!merged.some((b) => b.bus_no === builtin.bus_no)) {
            merged.push(builtin);
          }
        }
        setBuses(merged);
        const savedId = localStorage.getItem("driver_bus_id");
        if (savedId && merged.some((b) => b.id === savedId)) {
          setSelectedBusId(savedId);
        } else {
          setSelectedBusId(merged[0].id);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedBus = useMemo(
    () => buses.find((b) => b.id === selectedBusId) || buses[0],
    [buses, selectedBusId]
  );

  const timeline = useMemo(
    () => CHECKPOINT_PRESETS[selectedBus?.bus_no || ""] || CHECKPOINT_PRESETS.default,
    [selectedBus]
  );

  const handleSelectBus = (id: string) => {
    setSelectedBusId(id);
    setCurrentStopIdx(0);
    if (typeof window !== "undefined") localStorage.setItem("driver_bus_id", id);
  };

  const transmitTelemetry = useCallback(
    async (lat: number, lng: number, speed: number) => {
      if (!selectedBus) return;
      try {
        const res = await fetch("/api/traffic", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bus_no: selectedBus.bus_no,
            latitude: lat,
            longitude: lng,
            speed,
          }),
        });
        // Also mirror to /api/crowd so non-DB buses like shuttles show LIVE immediately
        await fetch("/api/crowd", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "rider_ping",
            bus_no: selectedBus.bus_no,
            latitude: lat,
            longitude: lng,
            speed,
            session_id: `driver-${selectedBus.bus_no}`,
          }),
        }).catch(() => {});

        if (res.ok) {
          setLastTransmitTime(
            new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
          );
          setPacketCount((c) => c + 1);
          window.dispatchEvent(new CustomEvent("ubus-crowd-updated"));
        }
      } catch (e) {
        console.warn("Telemetry transmit failed:", e);
      }
    },
    [selectedBus]
  );

  const startTrip = () => {
    setTripSeconds(0);
    setPacketCount(0);
    setIsTripActive(true);

    if (typeof navigator !== "undefined" && navigator.geolocation) {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const speedKmh = pos.coords.speed ? Math.max(4, Math.round(pos.coords.speed * 3.6)) : 28;
          latestCoordsRef.current = { lat, lng, speed: speedKmh };
          setGpsSource("device");
          setCurrentCoords({ lat, lng });
          setCurrentSpeed(speedKmh);
          transmitTelemetry(lat, lng, speedKmh);
        },
        () => {
          const fallbackLat = ACTIVE_CAMPUS.corridorCenter[0];
          const fallbackLng = ACTIVE_CAMPUS.corridorCenter[1];
          latestCoordsRef.current = { lat: fallbackLat, lng: fallbackLng, speed: 30 };
          setGpsSource("corridor");
          setCurrentCoords({ lat: fallbackLat, lng: fallbackLng });
          setCurrentSpeed(30);
          transmitTelemetry(fallbackLat, fallbackLng, 30);
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
      );
    }

    heartbeatRef.current = setInterval(() => {
      const { lat, lng, speed } = latestCoordsRef.current;
      transmitTelemetry(lat, lng, speed);
    }, 10000);
  };

  const stopTrip = () => {
    setIsTripActive(false);
    setGpsSource("standby");
    setTripSeconds(0);
    setCurrentSpeed(0);
    if (watchIdRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
    if (selectedBus) {
      fetch("/api/crowd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "stop_rider_ping",
          bus_no: selectedBus.bus_no,
          session_id: `driver-${selectedBus.bus_no}`,
        }),
      }).catch(() => {});
    }
  };

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
    };
  }, []);

  const handleCapacityChange = async (level: CapacityLevel) => {
    setCapacity(level);
    if (!selectedBus) return;
    try {
      await fetch("/api/crowd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "seat_report",
          bus_no: selectedBus.bus_no,
          occupancy: level,
        }),
      });
      window.dispatchEvent(new CustomEvent("ubus-crowd-updated"));
    } catch {
      // non-blocking
    }
  };

  const handleReportIncident = async (label: string, level: "moderate" | "congested") => {
    setIncidentMessage(`${label} broadcasted for Bus ${selectedBus?.bus_no || "19"}`);
    const stop = KNOWN_STOPS[Math.min(currentStopIdx, KNOWN_STOPS.length - 1)] || KNOWN_STOPS[0];
    try {
      await fetch("/api/crowd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "jam_report",
          stop_name: stop.name,
          latitude: currentCoords.lat || stop.coords[0],
          longitude: currentCoords.lng || stop.coords[1],
          level,
          note: `Driver report (Bus ${selectedBus?.bus_no || "19"}): ${label}`,
        }),
      });
      window.dispatchEvent(new CustomEvent("ubus-crowd-updated"));
    } catch {
      // non-blocking
    }
  };

  const triggerSos = () => {
    const next = !isSosActive;
    setIsSosActive(next);
    setIncidentMessage(
      next
        ? `SOS Dispatch Alert active for Bus ${selectedBus?.bus_no || "19"} — ${ACTIVE_CAMPUS.campusShortName} Transport notified.`
        : null
    );
  };

  const surfaceCls = isLight
    ? "bg-white border-slate-200 text-slate-900 shadow-sm"
    : "bg-[#161916] border-[#262a25] text-white shadow-xl";

  const innerCls = isLight
    ? "bg-slate-50 border-slate-200 text-slate-900"
    : "bg-[#1b1e1a] border-[#2c3327] text-white";

  return (
    <div
      className={`w-full max-w-6xl mx-auto space-y-4 font-sans transition-colors duration-200 select-none ${
        isLight ? "text-slate-900" : "text-white"
      }`}
    >
      {/* Top Command Header */}
      <div className={`p-4 sm:p-5 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${surfaceCls}`}>
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all active:scale-95 shrink-0 ${
                isLight
                  ? "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800"
                  : "bg-[#1c201a] hover:bg-[#252b21] border-[#2c3327] text-slate-200"
              }`}
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}

          <div className="w-10 h-10 rounded-xl bg-[#facc15] flex items-center justify-center text-black shadow-md shrink-0">
            <BusIcon className="w-5 h-5 stroke-[2.5]" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-black tracking-tight leading-snug">
                Driver Cockpit
              </h2>
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-md border ${
                  isTripActive
                    ? isLight
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                    : isLight
                    ? "bg-slate-100 text-slate-600 border-slate-200"
                    : "bg-white/5 text-slate-400 border-[#2c3327]"
                }`}
              >
                <Radio className={`w-3 h-3 ${isTripActive ? "animate-pulse" : ""}`} />
                <span>{isTripActive ? "Live Broadcasting" : "Standby"}</span>
              </span>
            </div>
            <p className={`text-xs mt-0.5 truncate ${isLight ? "text-slate-600" : "text-slate-400"}`}>
              Pilot: <span className="font-bold text-amber-600 dark:text-[#facc15]">{driverName}</span> •{" "}
              {selectedBus?.route_name || "Campus Route"}
            </p>
          </div>
        </div>

        {/* Vehicle Selector + SOS */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={selectedBusId}
            onChange={(e) => handleSelectBus(e.target.value)}
            disabled={isTripActive}
            aria-label="Select Vehicle"
            className={`h-9 px-3 rounded-xl text-xs font-black border outline-none transition-all cursor-pointer ${
              isLight
                ? "bg-slate-50 border-slate-300 text-slate-900 focus:border-slate-900"
                : "bg-[#1b1e1a] border-[#2c3327] text-white focus:border-[#facc15]"
            } ${isTripActive ? "opacity-60 cursor-not-allowed" : ""}`}
          >
            {buses.map((bus) => (
              <option key={bus.id} value={bus.id} className={isLight ? "bg-white text-slate-900" : "bg-[#141613] text-white"}>
                {bus.bus_no.includes("-S") ? bus.bus_no : `Bus #${bus.bus_no}`} ({bus.route_name})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={triggerSos}
            className={`h-9 px-3.5 rounded-xl text-xs font-black border flex items-center gap-1.5 active:scale-95 transition-all ${
              isSosActive
                ? "bg-red-600 text-white border-red-500 animate-pulse"
                : isLight
                ? "bg-red-50 hover:bg-red-100 text-red-700 border-red-200"
                : "bg-[#281313] hover:bg-[#381616] text-red-400 border-red-900/60"
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>{isSosActive ? "SOS Active" : "SOS Alert"}</span>
          </button>
        </div>
      </div>

      {/* Status / Incident Banner */}
      {incidentMessage && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-3 ${
            isSosActive
              ? "bg-red-600/15 border-red-500/40 text-red-500"
              : isLight
              ? "bg-amber-50 border-amber-200 text-amber-900"
              : "bg-amber-500/15 border-amber-500/30 text-amber-300"
          }`}
        >
          <div className="flex items-center gap-2">
            {isSosActive ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{incidentMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setIncidentMessage(null);
              setIsSosActive(false);
            }}
            className="text-[11px] font-black uppercase underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main 12-Col Cockpit Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left 7 Cols: Trip Control + Telemetry + Corridor Reports */}
        <div className="lg:col-span-7 space-y-4">
          {/* Trip Broadcast Hero Card */}
          <div className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${surfaceCls}`}>
            <div>
              <div className="flex items-center gap-2">
                <p className={`text-[11px] font-bold uppercase tracking-wider ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                  Broadcast Session
                </p>
                {gpsSource !== "standby" && (
                  <span className="text-[10px] font-black px-2 py-0.5 rounded bg-sky-500/15 text-sky-500">
                    {gpsSource === "device" ? "Device GPS" : "Corridor Fallback"}
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-2.5 mt-1">
                <span className="text-3xl sm:text-4xl font-mono font-black tracking-tight tabular-nums text-[#eab308]">
                  {formatStopwatch(tripSeconds)}
                </span>
                <span className={`text-xs font-bold ${isLight ? "text-slate-500" : "text-slate-400"}`}>Elapsed</span>
              </div>
              <p className={`text-xs mt-1.5 flex items-center gap-1.5 tabular-nums ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                <Activity className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>
                  {packetCount} pings sent • Last sync: {lastTransmitTime}
                </span>
              </p>
            </div>

            <div className="shrink-0">
              {!isTripActive ? (
                <button
                  type="button"
                  onClick={startTrip}
                  className="w-full sm:w-auto h-12 px-6 rounded-xl bg-[#facc15] hover:bg-[#eab308] text-black font-black text-sm shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all"
                >
                  <Play className="w-4 h-4 fill-black" />
                  <span>Start Trip</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopTrip}
                  className="w-full sm:w-auto h-12 px-6 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black text-sm shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all"
                >
                  <Square className="w-4 h-4 fill-white" />
                  <span>End Trip</span>
                </button>
              )}
            </div>
          </div>

          {/* Speedometer & Coordinates */}
          <div className={`p-5 rounded-2xl border space-y-4 ${surfaceCls}`}>
            <div className={`flex items-center justify-between border-b pb-3 ${isLight ? "border-slate-200" : "border-[#242823]"}`}>
              <span className={`text-xs font-black uppercase tracking-wider flex items-center gap-1.5 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                <Gauge className="w-4 h-4 text-[#eab308]" />
                <span>Live Vehicle Telemetry</span>
              </span>
              <span
                className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-md border ${
                  currentSpeed >= 45
                    ? "bg-red-500/15 text-red-500 border-red-500/30"
                    : currentSpeed >= 18
                    ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
                    : "bg-amber-500/15 text-amber-500 border-amber-500/30"
                }`}
              >
                {!isTripActive ? "Parked" : currentSpeed >= 45 ? "High Speed" : currentSpeed >= 18 ? "Normal Pace" : "Slow / Jam"}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className={`p-3.5 rounded-xl border ${innerCls}`}>
                <p className={`text-[11px] font-bold ${isLight ? "text-slate-500" : "text-slate-400"}`}>Speed</p>
                <p className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-[#eab308] mt-1">{currentSpeed}</p>
                <p className={`text-[10px] font-bold mt-0.5 ${isLight ? "text-slate-500" : "text-slate-400"}`}>KM/H</p>
              </div>

              <div className={`p-3.5 rounded-xl border ${innerCls}`}>
                <p className={`text-[11px] font-bold ${isLight ? "text-slate-500" : "text-slate-400"}`}>Latitude</p>
                <p className={`text-xs sm:text-sm font-black font-mono tabular-nums mt-2 ${isLight ? "text-slate-900" : "text-slate-100"}`}>
                  {currentCoords.lat.toFixed(4)}
                </p>
                <p className={`text-[10px] font-bold mt-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>North</p>
              </div>

              <div className={`p-3.5 rounded-xl border ${innerCls}`}>
                <p className={`text-[11px] font-bold ${isLight ? "text-slate-500" : "text-slate-400"}`}>Longitude</p>
                <p className={`text-xs sm:text-sm font-black font-mono tabular-nums mt-2 ${isLight ? "text-slate-900" : "text-slate-100"}`}>
                  {currentCoords.lng.toFixed(4)}
                </p>
                <p className={`text-[10px] font-bold mt-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>East</p>
              </div>
            </div>

            {/* 1-Tap Road Condition Broadcast */}
            <div className={`pt-3 border-t ${isLight ? "border-slate-200" : "border-[#242823]"}`}>
              <p className={`text-[11px] font-bold uppercase tracking-wider mb-2 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                Broadcast Road Condition to Map
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { label: "Heavy Jam", level: "congested" as const },
                  { label: "Slow Traffic", level: "moderate" as const },
                  { label: "Rain Delay", level: "moderate" as const },
                  { label: "Road Diversion", level: "congested" as const },
                ].map((tag) => (
                  <button
                    key={tag.label}
                    type="button"
                    onClick={() => handleReportIncident(tag.label, tag.level)}
                    className={`h-9 px-3 rounded-xl text-xs font-bold border transition-all active:scale-95 ${
                      isLight
                        ? "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800"
                        : "bg-[#1a1d18] hover:bg-[#252b21] border-[#2c3327] text-slate-200"
                    }`}
                  >
                    {tag.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Passenger Occupancy & Checkpoint Progression */}
        <div className="lg:col-span-5 space-y-4">
          {/* Occupancy Card */}
          <div className={`p-5 rounded-2xl border space-y-3.5 ${surfaceCls}`}>
            <div className={`flex items-center justify-between border-b pb-3 ${isLight ? "border-slate-200" : "border-[#242823]"}`}>
              <span className={`text-xs font-black uppercase tracking-wider flex items-center gap-1.5 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                <Users className="w-4 h-4 text-[#eab308]" />
                <span>Passenger Load</span>
              </span>
              <span className={`text-xs font-black tabular-nums ${isLight ? "text-slate-800" : "text-slate-200"}`}>
                {passengerCount} / 52 Seats
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "seats_available" as const, label: "Seats Open", activeCls: "bg-emerald-500 text-black border-emerald-400" },
                { id: "standing_only" as const, label: "Standing", activeCls: "bg-[#facc15] text-black border-yellow-400" },
                { id: "full" as const, label: "Bus Full", activeCls: "bg-red-600 text-white border-red-500" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleCapacityChange(opt.id)}
                  className={`h-10 rounded-xl text-xs font-black border transition-all active:scale-95 ${
                    capacity === opt.id
                      ? opt.activeCls
                      : isLight
                      ? "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                      : "bg-[#1a1d18] border-[#2c3327] text-slate-300 hover:bg-[#252b21]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className={`p-3 rounded-xl border flex items-center justify-between ${innerCls}`}>
              <span className={`text-xs font-bold ${isLight ? "text-slate-600" : "text-slate-400"}`}>Boarded Count</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPassengerCount((p) => Math.max(0, p - 1))}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center border active:scale-95 ${
                    isLight ? "bg-white border-slate-300 text-slate-800" : "bg-[#121410] border-[#2f352d] text-white"
                  }`}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-base font-black font-mono tabular-nums w-7 text-center">{passengerCount}</span>
                <button
                  type="button"
                  onClick={() => setPassengerCount((p) => Math.min(65, p + 1))}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center border active:scale-95 ${
                    isLight ? "bg-white border-slate-300 text-slate-800" : "bg-[#121410] border-[#2f352d] text-white"
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Checkpoint Timeline */}
          <div className={`p-5 rounded-2xl border space-y-3 ${surfaceCls}`}>
            <div className={`flex items-center justify-between border-b pb-3 ${isLight ? "border-slate-200" : "border-[#242823]"}`}>
              <span className={`text-xs font-black uppercase tracking-wider flex items-center gap-1.5 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                <MapPin className="w-4 h-4 text-sky-500" />
                <span>Route Checkpoints</span>
              </span>
              <button
                type="button"
                onClick={() => setCurrentStopIdx((i) => (i + 1) % timeline.length)}
                className="text-[11px] font-black text-amber-600 dark:text-[#facc15] hover:underline flex items-center gap-1"
              >
                <Navigation className="w-3 h-3" />
                <span>Next Stop</span>
              </button>
            </div>

            <div className="space-y-2">
              {timeline.map((stop, idx) => {
                const isPassed = idx < currentStopIdx;
                const isCurrent = idx === currentStopIdx;

                return (
                  <button
                    key={stop.name}
                    type="button"
                    onClick={() => setCurrentStopIdx(idx)}
                    className={`w-full p-3 rounded-xl border flex items-center justify-between gap-2 text-left transition-all ${
                      isCurrent
                        ? isLight
                          ? "bg-amber-50 border-amber-300 text-amber-950"
                          : "bg-[#facc15]/15 border-yellow-400/50 text-[#facc15]"
                        : isPassed
                        ? isLight
                          ? "bg-slate-50 border-slate-200 text-slate-400"
                          : "bg-[#121410] border-[#242823] text-slate-500"
                        : isLight
                        ? "bg-white border-slate-200 text-slate-800 hover:bg-slate-50"
                        : "bg-[#1a1d18] border-[#2c3327] text-slate-200 hover:bg-[#252b21]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                          isCurrent ? "bg-[#eab308] animate-pulse" : isPassed ? "bg-emerald-500" : "bg-slate-400"
                        }`}
                      />
                      <span className="text-xs font-bold truncate">{stop.name}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 text-[11px] font-bold tabular-nums">
                      <span className={isLight ? "text-slate-500" : "text-slate-400"}>{stop.dist}</span>
                      <span
                        className={`px-2 py-0.5 rounded-md font-black ${
                          isCurrent
                            ? "bg-[#facc15] text-black"
                            : isLight
                            ? "bg-slate-100 text-slate-700"
                            : "bg-white/10 text-slate-300"
                        }`}
                      >
                        {stop.eta}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
