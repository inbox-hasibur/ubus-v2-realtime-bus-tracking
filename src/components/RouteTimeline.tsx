"use client";

import { useMemo } from "react";
import { Bus, MapPin, AlertTriangle, Navigation } from "lucide-react";
import { CrowdJamSignal } from "@/lib/routing";
import {
  buildLiveRouteTimeline,
  FusedBusTelemetry,
  TimelineStopEntry,
} from "@/lib/transitEngine";

interface RouteTimelineProps {
  selectedBusNo: string;
  fleet?: FusedBusTelemetry[];
  startPoint?: string;
  destination?: string;
  crowdJams?: CrowdJamSignal[];
  theme?: "dark" | "light";
  compact?: boolean;
  maxHeightClass?: string;
  onSelectBusNo?: (busNo: string) => void;
  onFocusStop?: (stopName: string, coords: [number, number]) => void;
}

const DEFAULT_BUS_TABS = ["19", "12", "32", "Metro-S1", "College-S2", "Azampur-S3"];

export default function RouteTimeline({
  selectedBusNo,
  fleet = [],
  startPoint,
  destination,
  crowdJams = [],
  theme = "dark",
  compact = false,
  maxHeightClass = "max-h-[340px]",
  onSelectBusNo,
  onFocusStop,
}: RouteTimelineProps) {
  const isLight = theme === "light";

  const busOptions = useMemo(() => {
    const merged = new Set<string>(DEFAULT_BUS_TABS);
    for (const f of fleet) {
      if (f.busNo) merged.add(f.busNo);
    }
    if (selectedBusNo) merged.add(selectedBusNo);
    return Array.from(merged);
  }, [fleet, selectedBusNo]);

  const timeline = useMemo(
    () => buildLiveRouteTimeline(selectedBusNo || "19", fleet, startPoint, destination, crowdJams),
    [selectedBusNo, fleet, startPoint, destination, crowdJams]
  );

  const isStopReachedOrBeforeBus = (stop: TimelineStopEntry, idx: number) =>
    stop.state === "passed" || stop.state === "current" || idx <= timeline.activeSegmentIndex;

  return (
    <div className="flex flex-col min-h-0">
      {/* Compact Bus / Shuttle Selector Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2">
        {busOptions.map((bus) => {
          const active = bus === timeline.busNo;
          return (
            <button
              key={bus}
              type="button"
              onClick={() => onSelectBusNo?.(bus)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black shrink-0 border transition-all cursor-pointer active:scale-95 ${
                active
                  ? "bg-[#facc15] text-black border-[#facc15] shadow-sm"
                  : isLight
                  ? "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                  : "bg-[#1c201a] border-[#2c3327] text-slate-300 hover:text-white"
              }`}
            >
              {bus}
            </button>
          );
        })}
      </div>

      {/* Active Route Strip */}
      <div
        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border mb-2.5 ${
          isLight
            ? "bg-emerald-50/70 border-emerald-200 text-slate-900"
            : "bg-[#1a1f19] border-[#293226] text-white"
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-6 h-6 rounded-lg bg-[#facc15] text-black font-black text-[10px] flex items-center justify-center shrink-0">
            {timeline.busNo.replace(/-S\d+$/, "S")}
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-black leading-tight truncate">{timeline.routeName}</p>
            <p className={`text-[10px] font-semibold truncate ${isLight ? "text-slate-600" : "text-slate-400"}`}>
              {timeline.speedKmh} km/h • {timeline.freshnessLabel}
            </p>
          </div>
        </div>
        <span
          className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md shrink-0 ${
            timeline.source === "driver" || timeline.source === "rider"
              ? "bg-emerald-500/15 text-emerald-500"
              : isLight
              ? "bg-white text-slate-600 border border-slate-200"
              : "bg-white/10 text-slate-300"
          }`}
        >
          {timeline.source === "estimated" ? "EST" : "LIVE"}
        </span>
      </div>

      {/* Vertical Scrollable Station Progression */}
      <div
        className={`${maxHeightClass} overflow-y-auto overscroll-contain touch-pan-y custom-scrollbar pr-1`}
      >
        {timeline.stops.map((stop, idx) => {
          const isFirst = idx === 0;
          const isLast = idx === timeline.stops.length - 1;
          const reachedTop = idx > 0 && isStopReachedOrBeforeBus(stop, idx);
          const reachedBottom = !isLast && (stop.state === "passed" || idx < timeline.activeSegmentIndex);
          const busEnRouteHere =
            !isLast &&
            idx === timeline.activeSegmentIndex &&
            stop.state !== "current";

          return (
            <div key={`${stop.name}-${idx}`} className="flex items-stretch gap-2.5">
              {/* 1. Time Column */}
              <div className="w-[58px] shrink-0 text-right pt-0.5 tabular-nums">
                <p
                  className={`text-[11px] font-black leading-tight ${
                    stop.state === "passed" || stop.state === "current"
                      ? "text-emerald-500"
                      : stop.state === "next"
                      ? isLight
                        ? "text-amber-600"
                        : "text-[#facc15]"
                      : isLight
                      ? "text-slate-600"
                      : "text-slate-400"
                  }`}
                >
                  {stop.displayClock}
                </p>
                <p
                  className={`text-[9px] font-bold leading-tight mt-0.5 ${
                    stop.state === "current"
                      ? "text-[#eab308]"
                      : stop.state === "passed"
                      ? isLight
                        ? "text-emerald-700/80"
                        : "text-emerald-400/80"
                      : isLight
                      ? "text-slate-500"
                      : "text-slate-500"
                  }`}
                >
                  {stop.etaBadge}
                </p>
              </div>

              {/* 2. Continuous Vertical Line & Stop Marker */}
              <div className="w-6 shrink-0 flex flex-col items-center relative">
                {/* Upper Segment Connector */}
                {!isFirst ? (
                  <div
                    className={`w-[3px] h-2 rounded-b-full ${
                      reachedTop
                        ? "bg-emerald-500"
                        : isLight
                        ? "bg-slate-200"
                        : "bg-[#2c3327]"
                    }`}
                  />
                ) : (
                  <div className="h-2" />
                )}

                {/* Station Dot / Live Bus Marker */}
                {stop.state === "current" ? (
                  <div
                    title={`Bus ${timeline.busNo} is currently here`}
                    className="w-6 h-6 -my-0.5 rounded-full bg-[#facc15] text-black flex items-center justify-center shadow-md ring-4 ring-[#facc15]/25 z-10 shrink-0"
                  >
                    <Bus className="w-3.5 h-3.5" />
                  </div>
                ) : (
                  <div
                    className={`w-3.5 h-3.5 rounded-full border-[2.5px] z-10 shrink-0 ${
                      stop.state === "passed"
                        ? "border-emerald-500 bg-emerald-500/25"
                        : stop.state === "next"
                        ? isLight
                          ? "border-emerald-500 bg-white ring-2 ring-emerald-500/20"
                          : "border-[#facc15] bg-[#161916] ring-2 ring-[#facc15]/20"
                        : isLight
                        ? "border-slate-300 bg-white"
                        : "border-[#3c4538] bg-[#161916]"
                    }`}
                  />
                )}

                {/* Lower Segment Connector + En-route Bus Badge */}
                {!isLast && (
                  <div className="flex-1 w-full flex flex-col items-center relative min-h-[26px]">
                    {busEnRouteHere ? (
                      <>
                        <div className="w-[3px] flex-1 bg-emerald-500 rounded-t-full" />
                        <div
                          title={`Bus ${timeline.busNo} moving toward ${timeline.stops[idx + 1]?.name}`}
                          className="my-0.5 w-5 h-5 rounded-full bg-[#facc15] text-black flex items-center justify-center shadow-md ring-4 ring-[#facc15]/25 z-10 shrink-0"
                        >
                          <Bus className="w-3 h-3" />
                        </div>
                        <div
                          className={`w-[3px] flex-1 rounded-b-full ${
                            isLight ? "bg-slate-200" : "bg-[#2c3327]"
                          }`}
                        />
                      </>
                    ) : (
                      <div
                        className={`w-[3px] flex-1 ${
                          reachedBottom
                            ? "bg-emerald-500"
                            : isLight
                            ? "bg-slate-200"
                            : "bg-[#2c3327]"
                        }`}
                      />
                    )}
                  </div>
                )}
              </div>

              {/* 3. Station Title & Arrival / Departure Details */}
              <button
                type="button"
                onClick={() => onFocusStop?.(stop.name, stop.coords)}
                className={`flex-1 min-w-0 text-left rounded-xl px-2 transition-colors ${
                  compact ? "pb-3 pt-0.5" : "pb-3.5 pt-0.5"
                } ${
                  isLight ? "hover:bg-slate-100/80" : "hover:bg-white/[0.04]"
                }`}
              >
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className={`text-xs font-black leading-snug ${
                      stop.state === "current" || stop.state === "next"
                        ? isLight
                          ? "text-slate-950"
                          : "text-white"
                        : stop.state === "passed"
                        ? isLight
                          ? "text-slate-700"
                          : "text-slate-200"
                        : isLight
                        ? "text-slate-800"
                        : "text-slate-200"
                    }`}
                  >
                    {stop.name}
                  </span>

                  {stop.isPickup && (
                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-500 leading-none">
                      Pickup
                    </span>
                  )}
                  {stop.isDestination && (
                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 leading-none">
                      Drop
                    </span>
                  )}
                  {stop.hasJam && (
                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-500 leading-none inline-flex items-center gap-0.5">
                      <AlertTriangle className="w-2.5 h-2.5" /> Jam
                    </span>
                  )}
                </div>

                <div
                  className={`text-[10px] mt-0.5 flex items-center gap-1.5 flex-wrap tabular-nums ${
                    isLight ? "text-slate-500" : "text-slate-400"
                  }`}
                >
                  {isFirst ? (
                    <span>Origin • Dep: {stop.departureClock}</span>
                  ) : isLast ? (
                    <span>Destination • Arr: {stop.arrivalClock}</span>
                  ) : (
                    <span>
                      Arr: {stop.arrivalClock} | Dep: {stop.departureClock}
                    </span>
                  )}
                  {stop.state === "next" && (
                    <span className="inline-flex items-center gap-0.5 text-emerald-500 font-bold">
                      <Navigation className="w-2.5 h-2.5" />
                      {stop.distanceFromBusKm} km away
                    </span>
                  )}
                  {busEnRouteHere && (
                    <span className="w-full text-[9px] font-black text-[#eab308] flex items-center gap-1 pt-0.5">
                      <MapPin className="w-2.5 h-2.5 shrink-0" />
                      Bus {timeline.busNo} heading here ({timeline.speedKmh} km/h)
                    </span>
                  )}
                </div>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
