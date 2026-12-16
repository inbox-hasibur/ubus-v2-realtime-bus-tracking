"use client";

import { Navigation2, RotateCcw, MapPin, Bus, Compass, Loader2, X } from "lucide-react";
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

  const cardCls = isLight
    ? "bg-white border-slate-200 text-slate-900 shadow-xl"
    : "bg-[#161916] border-[#262a25] text-white shadow-2xl";

  const blockCls = isLight
    ? "bg-slate-50 border-slate-200 text-slate-900"
    : "bg-[#1b1e1a] border-[#2f352d] text-slate-100";

  return (
    <div
      className={`fixed sm:absolute top-14 sm:top-20 right-3 left-3 sm:left-auto w-auto sm:w-[340px] max-h-[calc(100dvh-145px)] overflow-y-auto custom-scrollbar space-y-3 z-[600] transition-all duration-300 ${
        isOpen ? "translate-x-0 opacity-100" : "translate-x-[120%] opacity-0 pointer-events-none"
      }`}
    >
      {onClose && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className={`h-8 px-3 rounded-lg border text-xs font-bold flex items-center gap-1.5 shadow-lg ${
              isLight
                ? "bg-white/95 border-slate-300 text-slate-700 hover:text-black"
                : "bg-[#161916]/95 border-[#262a25] text-slate-300 hover:text-white"
            }`}
          >
            <X className="w-3.5 h-3.5" />
            <span>Close</span>
          </button>
        </div>
      )}

      {/* Live Estimated Travel Time Card */}
      <div className={`p-4 rounded-xl border space-y-3 ${cardCls}`}>
        <h3 className={`text-xs font-black uppercase tracking-wider ${isLight ? "text-slate-500" : "text-slate-400"}`}>
          Live Estimated Travel Time
        </h3>

        <div className={`flex flex-col rounded-xl overflow-hidden border ${isLight ? "border-slate-200" : "border-[#262a25]"}`}>
          <div className="flex">
            <div className={`flex-1 p-3.5 text-center border-r ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#121410] border-[#242823]"}`}>
              <p className="text-xl font-black tracking-tight tabular-nums">{journeyInfo.eta}</p>
              <p className={`text-[10px] font-bold uppercase tracking-wider mt-0.5 tabular-nums ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                {journeyInfo.distanceKm ? `${journeyInfo.distanceKm} km trip` : "Estimated ETA"}
              </p>
            </div>
            <div className={`flex-1 p-3 text-center flex flex-col items-center justify-center ${isLight ? "bg-white" : "bg-[#1b1e1a]"}`}>
              <p className="text-xs font-black uppercase tracking-wider truncate max-w-[130px]">
                {journeyInfo.finalDestination}
              </p>
              <span className={`text-[10px] font-bold uppercase tracking-wider mt-0.5 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                Destination
              </span>
            </div>
          </div>

          {journeyInfo.trafficLabel && (
            <div
              className={`px-3 py-2 border-t flex items-center justify-between ${
                isLight ? "bg-slate-100 border-slate-200" : "bg-[#0e100f] border-[#242823]"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full animate-pulse"
                  style={{ backgroundColor: journeyInfo.trafficColor || "#22c55e" }}
                />
                <span className={`text-[11px] font-bold uppercase tracking-wide ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                  {journeyInfo.trafficLabel}
                </span>
              </div>
              {isNavigating && (
                <span className="text-[9px] font-black text-black bg-[#facc15] px-2 py-0.5 rounded-md">
                  ACTIVE
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Live Travel Information Card */}
      <div className={`p-4 rounded-xl border space-y-2.5 ${cardCls}`}>
        <h3 className={`text-xs font-black uppercase tracking-wider ${isLight ? "text-slate-500" : "text-slate-400"}`}>
          Trip Telemetry
        </h3>
        <div className={`rounded-xl p-3 border ${blockCls}`}>
          <p className={`text-[10px] font-bold uppercase tracking-wider ${isLight ? "text-slate-500" : "text-slate-400"}`}>
            Origin / Pickup
          </p>
          <p className="text-xs font-bold leading-snug mt-0.5 truncate">{journeyInfo.currentLocation}</p>
        </div>
        <div className={`rounded-xl p-3 border ${blockCls}`}>
          <p className={`text-[10px] font-bold uppercase tracking-wider ${isLight ? "text-slate-500" : "text-slate-400"}`}>
            Nearest Active Bus
          </p>
          <p className="text-xs font-bold leading-snug mt-0.5">{journeyInfo.nearestBus || "Monitoring active buses..."}</p>
          <p className={`text-[11px] mt-0.5 ${isLight ? "text-slate-500" : "text-slate-400"}`}>{journeyInfo.nextStop}</p>
        </div>
      </div>

      {/* Input Action Card */}
      <div className={`p-4 rounded-xl border space-y-3 ${cardCls}`}>
        {/* Start Point */}
        <div className="relative group">
          <div className="flex items-center justify-between mb-1">
            <label className={`text-[11px] font-bold uppercase tracking-wider ${isLight ? "text-slate-600" : "text-slate-400"}`}>
              Start Point
            </label>
            {onUseMyLocation && (
              <button
                type="button"
                onClick={onUseMyLocation}
                className="text-[11px] font-bold text-amber-600 dark:text-[#facc15] hover:underline flex items-center gap-1"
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
              className={`w-full h-10 text-xs font-bold px-3 pr-9 rounded-xl outline-none border transition-all ${
                isLight
                  ? "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-slate-900"
                  : "bg-[#121410] border-[#262a25] text-white placeholder:text-slate-600 focus:border-[#facc15]"
              }`}
            />
            <Navigation2 className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3" />
          </div>
        </div>

        {/* Destination */}
        <div>
          <label className={`text-[11px] font-bold uppercase tracking-wider mb-1 block ${isLight ? "text-slate-600" : "text-slate-400"}`}>
            Destination
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="e.g. IUBAT Campus, Abdullahpur..."
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className={`w-full h-10 text-xs font-bold px-3 pr-9 rounded-xl outline-none border transition-all ${
                isLight
                  ? "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-slate-900"
                  : "bg-[#121410] border-[#262a25] text-white placeholder:text-slate-600 focus:border-[#facc15]"
              }`}
            />
            <MapPin className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3" />
          </div>
        </div>

        {/* Quick Stop Chips */}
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
                className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-all ${
                  destination === stop.name
                    ? "bg-[#facc15] text-black border-[#facc15] font-black"
                    : isLight
                    ? "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                    : "bg-[#1b1e1a] text-slate-300 border-[#2f352d] hover:bg-[#252a23]"
                }`}
              >
                {stop.name.split("(")[0].trim()}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onStart}
            disabled={isLoadingRoute}
            className="flex-1 h-10 bg-[#facc15] hover:bg-[#eab308] text-black rounded-xl font-black text-xs uppercase tracking-wider shadow-md active:scale-95 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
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
            title="Reset Navigation"
            className={`h-10 px-3 rounded-xl border active:scale-95 transition-all ${
              isLight
                ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
                : "bg-[#1b1e1a] hover:bg-[#252a23] text-slate-300 hover:text-white border-[#2f352d]"
            }`}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
