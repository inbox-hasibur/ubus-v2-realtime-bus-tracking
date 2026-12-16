"use client";

import { useRef, useState } from "react";
import { ChevronUp, ChevronDown, MapPin, Gauge, Users, Compass, Eye, Route, LayoutList } from "lucide-react";
import RouteTimeline from "@/components/RouteTimeline";
import type { CrowdJamSignal } from "@/lib/routing";
import type { FusedBusTelemetry } from "@/lib/transitEngine";

export interface BottomBusCardData {
  busNo: string;
  currentLocationName: string;
  nextStopName: string;
  etaToNext: string;
  destinationName: string;
  totalEta: string;
  speedKmh?: number;
  occupancy?: "seats_available" | "standing_only" | "full" | string;
  trafficLevel?: "smooth" | "moderate" | "congested";
  vehicleCount?: number;
  freshnessLabel?: string;
  source?: "driver" | "rider" | "estimated";
}

interface BottomBusCardProps {
  data: BottomBusCardData;
  fleet?: FusedBusTelemetry[];
  startPoint?: string;
  destination?: string;
  crowdJams?: CrowdJamSignal[];
  onExpandToggle?: () => void;
  onSelectBus?: () => void;
  onSelectBusNo?: (busNo: string) => void;
  onFocusStop?: (stopName: string, coords: [number, number]) => void;
  theme?: "dark" | "light";
}

export default function BottomBusCard({
  data,
  fleet = [],
  startPoint,
  destination,
  crowdJams = [],
  onSelectBus,
  onSelectBusNo,
  onFocusStop,
  theme = "dark",
}: BottomBusCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [viewMode, setViewMode] = useState<"summary" | "timeline">("timeline");
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const isLight = theme === "light";

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (t) swipeStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!swipeStartRef.current) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - swipeStartRef.current.x;
    const dy = t.clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;
    // Only swap views on a clear horizontal gesture so vertical scrolling inside timeline never swaps
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      setViewMode(dx < 0 ? "summary" : "timeline");
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto select-none transition-all duration-300">
      {/* --- Main Docked Bottom Sheet with Half-In/Half-Out Up Arrow --- */}
      <div
        data-timeline-card="true"
        className={`relative backdrop-blur-xl border border-b-0 rounded-t-2xl px-3.5 pt-3 pb-2.5 shadow-[0_-8px_24px_rgba(0,0,0,0.28)] transition-colors ${
          isLight
            ? "bg-white/95 border-slate-200 text-slate-900"
            : "bg-[#141613]/95 border-[#262a25] text-white"
        }`}
      >
        {/* Centered Up/Down Arrow Button (Half Outside, Half Inside Top Border) */}
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-label={isExpanded ? "Collapse bus card" : "Expand bus card"}
          className={`absolute -top-3 left-1/2 -translate-x-1/2 z-10 w-9 h-6 rounded-full border shadow-md flex items-center justify-center cursor-pointer active:scale-95 transition-all ${
            isLight
              ? "bg-white border-slate-300 text-slate-700 hover:text-black"
              : "bg-[#1c201a] border-[#2f352d] text-[#facc15] hover:bg-[#252b21]"
          }`}
        >
          {isExpanded ? <ChevronDown className="w-4 h-4 stroke-[2.5]" /> : <ChevronUp className="w-4 h-4 stroke-[2.5]" />}
        </button>

        {/* 1. Bus Current Location Row (Always visible, even when minimized) */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <p
              className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 leading-none ${
                isLight ? "text-slate-600" : "text-slate-400"
              }`}
            >
              <MapPin className="w-3 h-3 text-[#eab308] shrink-0" />
              <span>Bus current location</span>
            </p>
            {data.freshnessLabel && (
              <span
                className={`text-[10px] font-black px-2 py-0.5 rounded-md leading-none tabular-nums ${
                  data.source === "rider"
                    ? "bg-sky-500/15 text-sky-500"
                    : data.source === "driver"
                    ? "bg-emerald-500/15 text-emerald-500"
                    : isLight
                    ? "bg-slate-100 text-slate-600"
                    : "bg-white/10 text-slate-300"
                }`}
              >
                {data.freshnessLabel}
              </span>
            )}
          </div>
          <div
            onClick={() => setIsExpanded(!isExpanded)}
            className={`flex items-center gap-2.5 border rounded-xl p-2 cursor-pointer ${
              isLight ? "bg-slate-100 border-slate-200" : "bg-[#1b1e1a] border-[#2f352d]"
            }`}
          >
            {/* Yellow Rounded Bus Number Badge */}
            <div className="min-w-[38px] px-2 h-8 rounded-lg bg-[#facc15] text-black font-black text-xs flex items-center justify-center shrink-0 shadow-sm">
              {data.busNo || "19"}
            </div>
            <div className="flex-1 min-w-0 pr-1">
              <p
                className={`text-xs sm:text-sm font-black leading-snug truncate ${
                  isLight ? "text-slate-900" : "text-slate-100"
                }`}
              >
                {data.currentLocationName || "Abdullahpur Bus Stand"}
              </p>
            </div>
            <span
              className={`text-[11px] font-black px-2.5 py-1 rounded-lg shrink-0 tabular-nums ${
                isLight ? "bg-white text-slate-800 border border-slate-200" : "bg-[#141613] text-[#facc15] border border-[#262a25]"
              }`}
            >
              {data.etaToNext || "06 MIN"}
            </span>
          </div>
        </div>

        {/* --- Expandable Swappable Drawer (Summary <-> Vertical Scrollable Timeline) --- */}
        {isExpanded && (
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className={`mt-2.5 pt-2.5 border-t space-y-2.5 animate-in fade-in slide-in-from-bottom-2 duration-200 ${
              isLight ? "border-slate-200" : "border-[#242823]"
            }`}
          >
            {/* Swapper Pill Bar + Two Indicator Dots */}
            <div className="flex items-center justify-between gap-2">
              <div
                className={`flex-1 grid grid-cols-2 p-0.5 rounded-xl border ${
                  isLight ? "bg-slate-100 border-slate-200" : "bg-[#1b1e1a] border-[#2a3027]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setViewMode("timeline")}
                  className={`h-7 rounded-lg text-[11px] font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    viewMode === "timeline"
                      ? isLight
                        ? "bg-white text-slate-900 shadow-sm"
                        : "bg-[#facc15] text-black shadow-sm"
                      : isLight
                      ? "text-slate-500 hover:text-slate-800"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Route className="w-3 h-3" />
                  <span>Route Timeline</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("summary")}
                  className={`h-7 rounded-lg text-[11px] font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    viewMode === "summary"
                      ? isLight
                        ? "bg-white text-slate-900 shadow-sm"
                        : "bg-[#facc15] text-black shadow-sm"
                      : isLight
                      ? "text-slate-500 hover:text-slate-800"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <LayoutList className="w-3 h-3" />
                  <span>Summary</span>
                </button>
              </div>
              <div className="flex items-center gap-1 px-1" aria-hidden="true">
                <span
                  className={`h-1.5 rounded-full transition-all ${
                    viewMode === "timeline"
                      ? "w-4 bg-[#facc15]"
                      : isLight
                      ? "w-1.5 bg-slate-300"
                      : "w-1.5 bg-white/25"
                  }`}
                />
                <span
                  className={`h-1.5 rounded-full transition-all ${
                    viewMode === "summary"
                      ? "w-4 bg-[#facc15]"
                      : isLight
                      ? "w-1.5 bg-slate-300"
                      : "w-1.5 bg-white/25"
                  }`}
                />
              </div>
            </div>

            {viewMode === "summary" ? (
              <div className="space-y-2">
                {/* Estimated Time Row */}
                <div>
                  <p
                    className={`text-[9px] font-bold uppercase tracking-wider mb-1 ${
                      isLight ? "text-slate-500" : "text-slate-400"
                    }`}
                  >
                    Estimated time
                  </p>
                  <div
                    className={`flex items-center gap-2.5 border rounded-lg p-1.5 sm:p-2 ${
                      isLight ? "bg-slate-100 border-slate-200" : "bg-[#1b1e1a] border-[#2f352d]"
                    }`}
                  >
                    <div
                      className={`px-2.5 h-7 rounded-lg font-black text-xs flex items-center justify-center shrink-0 border ${
                        isLight
                          ? "bg-white border-slate-200 text-slate-900"
                          : "bg-[#2b0d0d] border-[#4a1818] text-[#fca5a5]"
                      }`}
                    >
                      {data.etaToNext || "00:12 M"}
                    </div>
                    <div className="flex-1 min-w-0 pr-1">
                      <p className={`text-xs font-bold truncate ${isLight ? "text-slate-800" : "text-slate-200"}`}>
                        {data.nextStopName || "Cherag Ali, Tongi, Gazipur"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Destination Row */}
                <div>
                  <p
                    className={`text-[9px] font-bold uppercase tracking-wider mb-1 ${
                      isLight ? "text-slate-500" : "text-slate-400"
                    }`}
                  >
                    Destination
                  </p>
                  <div
                    className={`flex items-center gap-2.5 border rounded-lg p-1.5 sm:p-2 ${
                      isLight ? "bg-slate-100 border-slate-200" : "bg-[#1b1e1a] border-[#2f352d]"
                    }`}
                  >
                    <div
                      className={`px-2.5 h-7 rounded-lg font-black text-xs flex items-center justify-center shrink-0 border ${
                        isLight
                          ? "bg-white border-slate-200 text-slate-900"
                          : "bg-[#2b0d0d] border-[#4a1818] text-[#fca5a5]"
                      }`}
                    >
                      {data.totalEta || "00:12 M"}
                    </div>
                    <div className="flex-1 min-w-0 pr-1">
                      <p className={`text-xs font-bold truncate ${isLight ? "text-slate-800" : "text-slate-200"}`}>
                        {data.destinationName || "Kamarpara, IUBAT University"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  {/* Live Speed */}
                  <div
                    className={`p-2 rounded-xl border ${
                      isLight ? "bg-slate-100 border-slate-200" : "bg-[#1b1e1a] border-[#2f352d]"
                    }`}
                  >
                    <div
                      className={`flex items-center justify-center gap-1 text-[9px] font-bold mb-0.5 ${
                        isLight ? "text-slate-500" : "text-slate-400"
                      }`}
                    >
                      <Gauge className="w-3 h-3 text-sky-500" />
                      <span>Speed</span>
                    </div>
                    <p className={`text-xs font-black tabular-nums ${isLight ? "text-slate-900" : "text-white"}`}>
                      {data.speedKmh ?? 32} km/h
                    </p>
                  </div>

                  {/* Occupancy */}
                  <div
                    className={`p-2 rounded-xl border ${
                      isLight ? "bg-slate-100 border-slate-200" : "bg-[#1b1e1a] border-[#2f352d]"
                    }`}
                  >
                    <div
                      className={`flex items-center justify-center gap-1 text-[9px] font-bold mb-0.5 ${
                        isLight ? "text-slate-500" : "text-slate-400"
                      }`}
                    >
                      <Users className="w-3 h-3 text-amber-500" />
                      <span>Seats</span>
                    </div>
                    <p className="text-xs font-black text-amber-500">
                      {data.occupancy === "full"
                        ? "Bus Full"
                        : data.occupancy === "standing_only"
                        ? "Standing"
                        : "Seats Open"}
                    </p>
                  </div>

                  {/* AI Traffic Vision */}
                  <div
                    className={`p-2 rounded-xl border ${
                      isLight ? "bg-slate-100 border-slate-200" : "bg-[#1b1e1a] border-[#2f352d]"
                    }`}
                  >
                    <div
                      className={`flex items-center justify-center gap-1 text-[9px] font-bold mb-0.5 ${
                        isLight ? "text-slate-500" : "text-slate-400"
                      }`}
                    >
                      <Eye className="w-3 h-3 text-emerald-500" />
                      <span>AI Flow</span>
                    </div>
                    <p className="text-xs font-black text-emerald-500">
                      {data.trafficLevel === "congested"
                        ? "Jam (Red)"
                        : data.trafficLevel === "moderate"
                        ? "Moderate"
                        : "Clear Flow"}
                    </p>
                  </div>
                </div>

                {onSelectBus && (
                  <button
                    type="button"
                    onClick={onSelectBus}
                    className="w-full bg-[#facc15] hover:bg-[#eab308] text-black font-black text-xs py-2 rounded-xl transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Track Bus #{data.busNo} Live</span>
                  </button>
                )}
              </div>
            ) : (
              /* Vertical Scrollable Live Route Progression */
              <RouteTimeline
                selectedBusNo={data.busNo || "19"}
                fleet={fleet}
                startPoint={startPoint}
                destination={destination || data.destinationName}
                crowdJams={crowdJams}
                theme={theme}
                compact
                maxHeightClass="max-h-[38dvh]"
                onSelectBusNo={(busNo) => onSelectBusNo?.(busNo)}
                onFocusStop={(stopName, coords) => {
                  onFocusStop?.(stopName, coords);
                }}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
