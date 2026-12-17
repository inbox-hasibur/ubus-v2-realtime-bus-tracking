"use client";

import { Navigation2, RotateCcw, MapPin, Bus, Compass, Loader2, X, Route } from "lucide-react";
import { KNOWN_STOPS } from "@/lib/routing";

export interface JourneyInfo {
  currentLocation: string;
  nextStop: string;
  finalDestination: string;
  eta: string;
  distanceKm?: number;
  trafficLevel?: "smooth" | "moderate" | "congested";
  trafficLabel?: string;
  trafficColor?: string;
  nearestBus?: string;
}

interface RightPanelProps {
  isOpen: boolean;
  currentLocation?: string | null;
  startPoint: string;
  setStartPoint: (value: string) => void;
  destination: string;
  setDestination: (value: string) => void;
  journeyInfo: JourneyInfo;
  isNavigating?: boolean;
  isLoadingRoute?: boolean;
  onStart: () => void;
  onReset: () => void;
  onUseMyLocation?: () => void;
  onClose?: () => void;
  theme?: "dark" | "light";
}

export default function RightPanel({
  isOpen,
  currentLocation,
  startPoint,
  setStartPoint,
  destination,
  setDestination,
  journeyInfo,
  isNavigating = false,
  isLoadingRoute = false,
  onStart,
  onReset,
  onUseMyLocation,
  onClose,
  theme = "dark",
}: RightPanelProps) {
  const isLight = theme === "light";

  const blockCls = isLight
    ? "bg-slate-50 border-slate-200 text-slate-900"
    : "bg-[#121410] border-[#262a25] text-slate-100";

  return (
    <div
      className={`absolute top-[90px] left-2.5 w-[calc(100%-20px)] max-w-[348px] max-h-[calc(100%-174px)] flex flex-col border rounded-2xl p-4 shadow-[0_20px_50px_rgba(0,0,0,0.45)] backdrop-blur-xl z-[470] transition-all duration-300 ease-out ${
        isLight
          ? "bg-white/95 border-slate-200 text-slate-900"
          : "bg-[#161916]/95 border-[#262a25] text-white"
      } ${
        isOpen
          ? "translate-x-0 opacity-100 pointer-events-auto"
          : "-translate-x-[calc(100%+24px)] opacity-0 pointer-events-none"
      }`}
    >
      {/* Compact Header Matching Live Check-In Card Proportions */}
      <div className="flex items-center justify-between gap-2.5 shrink-0 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#facc15] text-black flex items-center justify-center shrink-0 shadow-sm">
            <Route className="w-4 h-4 stroke-[2.4]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-black leading-snug truncate">Trip Route & Telemetry</h3>
            <p className={`text-[11px] leading-snug truncate ${isLight ? "text-slate-600" : "text-slate-400"}`}>
              Configure origin, destination & live ETA
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Minimize trip panel"
            className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
              isLight
                ? "bg-slate-100 hover:bg-slate-200 text-slate-600"
                : "bg-white/5 hover:bg-white/10 text-slate-300"
            }`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Scrollable Compact Body Bounded Strictly Above Bottom Sheet */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-0.5 space-y-3">
        {/* Live ETA + Active Telemetry Strip */}
        <div className={`rounded-xl overflow-hidden border ${isLight ? "border-slate-200" : "border-[#262a25]"}`}>
          <div className="flex">
            <div className={`flex-1 p-2.5 text-center border-r ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#121410] border-[#242823]"}`}>
              <p className="text-base font-black tracking-tight tabular-nums">{journeyInfo.eta}</p>
              <p className={`text-[10px] font-bold uppercase tracking-wider tabular-nums ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                {journeyInfo.distanceKm ? `${journeyInfo.distanceKm} km trip` : "Estimated ETA"}
              </p>
            </div>
            <div className={`flex-1 p-2.5 text-center flex flex-col items-center justify-center ${isLight ? "bg-white" : "bg-[#1b1e1a]"}`}>
              <p className="text-[11px] font-black truncate max-w-[140px]">
                {journeyInfo.finalDestination}
              </p>
              <span className={`text-[9px] font-bold uppercase tracking-wider mt-0.5 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                Destination
              </span>
            </div>
          </div>

          <div
            className={`px-3 py-1.5 border-t flex items-center justify-between gap-2 text-[10px] ${
              isLight ? "bg-slate-100 border-slate-200 text-slate-700" : "bg-[#0e100f] border-[#242823] text-slate-300"
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="w-2 h-2 rounded-full shrink-0 animate-pulse"
                style={{ backgroundColor: journeyInfo.trafficColor || "#22c55e" }}
              />
              <span className="font-bold truncate">
                {journeyInfo.nearestBus || journeyInfo.trafficLabel || "Clear Corridor"}
              </span>
            </div>
            {isNavigating && (
              <span className="text-[9px] font-black text-black bg-[#facc15] px-1.5 py-0.5 rounded shrink-0">
                ACTIVE
              </span>
            )}
          </div>
        </div>

        {/* Route Inputs */}
        <div className={`rounded-xl p-3 border space-y-2.5 ${blockCls}`}>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className={`text-[10px] font-bold uppercase tracking-wider ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                Start Point
              </label>
              {onUseMyLocation && (
                <button
                  type="button"
                  onClick={onUseMyLocation}
                  className="text-[10px] font-bold text-amber-600 dark:text-[#facc15] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Compass className="w-3 h-3" /> Use GPS
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type="text"
                placeholder={currentLocation ?? "Enter start or 'My Location'..."}
                value={startPoint}
                onChange={(e) => setStartPoint(e.target.value)}
                className={`w-full h-9 text-xs font-bold px-3 pr-8 rounded-xl outline-none border transition-all ${
                  isLight
                    ? "bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-slate-900"
                    : "bg-[#181b16] border-[#2c3327] text-white placeholder:text-slate-600 focus:border-[#facc15]"
                }`}
              />
              <Navigation2 className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5" />
            </div>
          </div>

          <div>
            <label className={`text-[10px] font-bold uppercase tracking-wider mb-1 block ${isLight ? "text-slate-600" : "text-slate-400"}`}>
              Destination
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="e.g. IUBAT Campus, Abdullahpur..."
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className={`w-full h-9 text-xs font-bold px-3 pr-8 rounded-xl outline-none border transition-all ${
                  isLight
                    ? "bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-slate-900"
                    : "bg-[#181b16] border-[#2c3327] text-white placeholder:text-slate-600 focus:border-[#facc15]"
                }`}
              />
              <MapPin className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5" />
            </div>
          </div>

          <div>
            <span className={`text-[10px] font-bold uppercase tracking-wider mb-1.5 block ${isLight ? "text-slate-500" : "text-slate-400"}`}>
              Quick Stops
            </span>
            <div className="flex flex-wrap gap-1.5">
              {KNOWN_STOPS.slice(0, 5).map((stop) => (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => setDestination(stop.name)}
                  className={`text-[10px] font-bold px-2 py-1 rounded-lg border transition-all cursor-pointer ${
                    destination === stop.name
                      ? "bg-[#facc15] text-black border-[#facc15] font-black"
                      : isLight
                      ? "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                      : "bg-[#1b1e1a] text-slate-300 border-[#2f352d] hover:bg-[#252a23]"
                  }`}
                >
                  {stop.name.split("(")[0].trim()}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onStart}
            disabled={isLoadingRoute}
            className="flex-1 h-9 bg-[#facc15] hover:bg-[#eab308] text-black rounded-xl font-black text-xs shadow-sm active:scale-95 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {isLoadingRoute ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Routing...</span>
              </>
            ) : (
              <>
                <Bus className="w-3.5 h-3.5" />
                <span>{isNavigating ? "Update Route" : "Start Navigation"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onReset}
            className={`h-9 px-3.5 rounded-xl font-bold text-xs border active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer ${
              isLight
                ? "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200"
                : "bg-[#1b1e1a] hover:bg-[#252a23] text-slate-300 border-[#2f352d]"
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
}
