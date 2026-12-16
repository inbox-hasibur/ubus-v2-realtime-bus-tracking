"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Bus,
  MapPin,
  AlertTriangle,
  Navigation,
  ChevronDown,
  ArrowUpDown,
  X,
  Check,
} from "lucide-react";
import { CrowdJamSignal } from "@/lib/routing";
import {
  buildLiveRouteTimeline,
  FusedBusTelemetry,
  getSortedBusCatalog,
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

const PINNED_QUICK_BUSES = ["19", "12", "Metro-S1"];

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
  const [isBusPickerOpen, setIsBusPickerOpen] = useState(false);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const timeline = useMemo(
    () => buildLiveRouteTimeline(selectedBusNo || "19", fleet, startPoint, destination, crowdJams),
    [selectedBusNo, fleet, startPoint, destination, crowdJams]
  );

  // Fit 3 quick chips cleanly without horizontal clipping + "More" trigger button
  const quickChips = useMemo(() => {
    const active = timeline.busNo || "19";
    if (PINNED_QUICK_BUSES.includes(active)) return PINNED_QUICK_BUSES;
    return [active, "19", "Metro-S1"];
  }, [timeline.busNo]);

  const catalog = useMemo(() => getSortedBusCatalog(fleet, sortOrder), [fleet, sortOrder]);

  const isStopReachedOrBeforeBus = (stop: TimelineStopEntry, idx: number) =>
    stop.state === "passed" || stop.state === "current" || idx <= timeline.activeSegmentIndex;

  return (
    <div className="flex flex-col min-h-0">
      {/* Compact Non-Overflowing Quick Bus Row + "More" All-Buses Trigger */}
      <div className="flex items-center justify-between gap-1.5 pb-2">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          {quickChips.map((bus) => {
            const active = bus === timeline.busNo;
            return (
              <button
                key={bus}
                type="button"
                onClick={() => onSelectBusNo?.(bus)}
                className={`px-2.5 h-7 rounded-lg text-[10px] font-black shrink-0 border transition-all cursor-pointer active:scale-95 ${
                  active
                    ? isLight
                      ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                      : "bg-[#facc15] text-black border-[#facc15] shadow-sm"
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

        <button
          type="button"
          onClick={() => setIsBusPickerOpen(true)}
          className={`px-2.5 h-7 rounded-lg text-[10px] font-black shrink-0 border flex items-center gap-1 transition-all cursor-pointer active:scale-95 ${
            isLight
              ? "bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200"
              : "bg-[#1f241c] border-[#333a2f] text-[#facc15] hover:bg-[#272e23]"
          }`}
        >
          <span>More</span>
          <ChevronDown className="w-3 h-3" />
        </button>
      </div>

      {/* Active Route Header Card (Theme Matched) */}
      <div
        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border mb-2.5 ${
          isLight
            ? "bg-white border-slate-200 text-slate-900"
            : "bg-[#1d211c] border-[#2f352d] text-white"
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="min-w-[26px] px-1.5 h-6 rounded-lg bg-[#facc15] text-black font-black text-[10px] flex items-center justify-center shrink-0">
            {timeline.busNo.replace(/-S\d+$/, "S")}
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-black leading-tight truncate">{timeline.routeName}</p>
            <p className={`text-[10px] font-semibold truncate tabular-nums ${isLight ? "text-slate-500" : "text-slate-400"}`}>
              {timeline.speedKmh} km/h • {timeline.freshnessLabel}
            </p>
          </div>
        </div>
        <span
          className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md shrink-0 ${
            timeline.source === "driver" || timeline.source === "rider"
              ? "bg-[#facc15]/20 text-[#eab308]"
              : isLight
              ? "bg-slate-100 text-slate-600 border border-slate-200"
              : "bg-white/10 text-slate-300"
          }`}
        >
          {timeline.source === "estimated" ? "EST" : "LIVE"}
        </span>
      </div>

      {/* Vertical Scrollable Station Progression (Yellow Completed / White Remaining) */}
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
              {/* 1. Time Column (Yellow = passed/completed, White = remaining) */}
              <div className="w-[58px] shrink-0 text-right pt-0.5 tabular-nums">
                <p
                  className={`text-[11px] font-black leading-tight ${
                    stop.state === "passed" || stop.state === "current"
                      ? isLight
                        ? "text-amber-600"
                        : "text-[#facc15]"
                      : stop.state === "next"
                      ? isLight
                        ? "text-slate-900"
                        : "text-white"
                      : isLight
                      ? "text-slate-500"
                      : "text-white/70"
                  }`}
                >
                  {stop.displayClock}
                </p>
                <p
                  className={`text-[9px] font-bold leading-tight mt-0.5 ${
                    stop.state === "passed" || stop.state === "current"
                      ? isLight
                        ? "text-amber-700/80"
                        : "text-[#facc15]/80"
                      : isLight
                      ? "text-slate-400"
                      : "text-white/55"
                  }`}
                >
                  {stop.etaBadge}
                </p>
              </div>

              {/* 2. Vertical Line & Stop Indicator (Yellow = progressed, White = remaining) */}
              <div className="w-6 shrink-0 flex flex-col items-center relative">
                {/* Upper Segment Connector */}
                {!isFirst ? (
                  <div
                    className={`w-[3px] h-2 rounded-b-full ${
                      reachedTop
                        ? isLight
                          ? "bg-[#eab308]"
                          : "bg-[#facc15]"
                        : isLight
                        ? "bg-slate-300"
                        : "bg-white/25"
                    }`}
                  />
                ) : (
                  <div className="h-2" />
                )}

                {/* Station Node / Live Bus Badge */}
                {stop.state === "current" ? (
                  <div
                    title={`Bus ${timeline.busNo} is currently here`}
                    className="w-6 h-6 -my-0.5 rounded-full bg-[#facc15] text-black flex items-center justify-center shadow-md ring-4 ring-[#facc15]/30 z-10 shrink-0"
                  >
                    <Bus className="w-3.5 h-3.5" />
                  </div>
                ) : (
                  <div
                    className={`w-3.5 h-3.5 rounded-full border-[2.5px] z-10 shrink-0 ${
                      stop.state === "passed"
                        ? isLight
                          ? "border-[#eab308] bg-[#facc15]"
                          : "border-[#facc15] bg-[#facc15]"
                        : stop.state === "next"
                        ? isLight
                          ? "border-slate-900 bg-white ring-2 ring-slate-900/15"
                          : "border-white bg-[#161916] ring-2 ring-white/25"
                        : isLight
                        ? "border-slate-400 bg-white"
                        : "border-white/55 bg-[#161916]"
                    }`}
                  />
                )}

                {/* Lower Segment Connector + Moving Bus Pin */}
                {!isLast && (
                  <div className="flex-1 w-full flex flex-col items-center relative min-h-[26px]">
                    {busEnRouteHere ? (
                      <>
                        <div className={`w-[3px] flex-1 rounded-t-full ${isLight ? "bg-[#eab308]" : "bg-[#facc15]"}`} />
                        <div
                          title={`Bus ${timeline.busNo} moving toward ${timeline.stops[idx + 1]?.name}`}
                          className="my-0.5 w-5 h-5 rounded-full bg-[#facc15] text-black flex items-center justify-center shadow-md ring-4 ring-[#facc15]/25 z-10 shrink-0"
                        >
                          <Bus className="w-3 h-3" />
                        </div>
                        <div
                          className={`w-[3px] flex-1 rounded-b-full ${
                            isLight ? "bg-slate-300" : "bg-white/25"
                          }`}
                        />
                      </>
                    ) : (
                      <div
                        className={`w-[3px] flex-1 ${
                          reachedBottom
                            ? isLight
                              ? "bg-[#eab308]"
                              : "bg-[#facc15]"
                            : isLight
                            ? "bg-slate-300"
                            : "bg-white/25"
                        }`}
                      />
                    )}
                  </div>
                )}
              </div>

              {/* 3. Station Title & Details */}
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
                      stop.state === "passed" || stop.state === "current"
                        ? isLight
                          ? "text-slate-900"
                          : "text-white"
                        : stop.state === "next"
                        ? isLight
                          ? "text-slate-950"
                          : "text-white"
                        : isLight
                        ? "text-slate-700"
                        : "text-white/80"
                    }`}
                  >
                    {stop.name}
                  </span>

                  {stop.isPickup && (
                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-400 leading-none">
                      Pickup
                    </span>
                  )}
                  {stop.isDestination && (
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.5 rounded leading-none ${
                        isLight ? "bg-slate-900/10 text-slate-900" : "bg-white/15 text-white"
                      }`}
                    >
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
                    <span
                      className={`inline-flex items-center gap-0.5 font-bold ${
                        isLight ? "text-slate-700" : "text-white"
                      }`}
                    >
                      <Navigation className="w-2.5 h-2.5" />
                      {stop.distanceFromBusKm} km away
                    </span>
                  )}
                  {busEnRouteHere && (
                    <span
                      className={`w-full text-[9px] font-black flex items-center gap-1 pt-0.5 ${
                        isLight ? "text-amber-600" : "text-[#facc15]"
                      }`}
                    >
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

      {/* "More" Complete Bus & Shuttle Picker Modal (Shuttles first + Sorted Buses) */}
      {isBusPickerOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setIsBusPickerOpen(false)}
            className="fixed inset-0 z-[800] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-4 select-none ${
                isLight
                  ? "bg-white border-slate-200 text-slate-900"
                  : "bg-[#161916] border-[#262a25] text-white"
              }`}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#facc15] text-black flex items-center justify-center shrink-0">
                    <Bus className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black leading-snug">All Buses & Shuttles</h3>
                    <p className={`text-[11px] ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                      Tap any bus to view live timeline
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))}
                    className={`h-8 px-2.5 rounded-xl text-[11px] font-black border flex items-center gap-1 cursor-pointer active:scale-95 transition-all ${
                      isLight
                        ? "bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200"
                        : "bg-[#1d211c] border-[#2f352d] text-[#facc15] hover:bg-[#262c24]"
                    }`}
                    title="Toggle ascending or descending bus order"
                  >
                    <ArrowUpDown className="w-3 h-3" />
                    <span>{sortOrder === "asc" ? "1 → 32" : "32 → 1"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsBusPickerOpen(false)}
                    className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                      isLight
                        ? "bg-slate-100 hover:bg-slate-200 text-slate-600"
                        : "bg-white/5 hover:bg-white/10 text-slate-300"
                    }`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable Shuttles + City Buses List */}
              <div className="max-h-[58dvh] overflow-y-auto custom-scrollbar space-y-4 pr-1">
                {/* Section 1: Shuttles First */}
                <div>
                  <p
                    className={`text-[10px] font-black uppercase tracking-wider mb-2 ${
                      isLight ? "text-slate-500" : "text-slate-400"
                    }`}
                  >
                    Campus Shuttles
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {catalog.shuttles.map((item) => {
                      const active = item.busNo === timeline.busNo;
                      return (
                        <button
                          key={item.busNo}
                          type="button"
                          onClick={() => {
                            onSelectBusNo?.(item.busNo);
                            setIsBusPickerOpen(false);
                          }}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer active:scale-95 flex sm:flex-col items-center sm:items-start justify-between gap-2 ${
                            active
                              ? "bg-[#facc15] border-[#facc15] text-black shadow-md"
                              : isLight
                              ? "bg-slate-50 border-slate-200 text-slate-900 hover:border-slate-400"
                              : "bg-[#1c201a] border-[#2c3327] text-white hover:border-[#facc15]/60"
                          }`}
                        >
                          <div className="flex items-center justify-between w-full gap-1">
                            <span className="text-xs font-black">{item.busNo}</span>
                            {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </div>
                          <span
                            className={`text-[10px] font-semibold truncate w-full ${
                              active ? "text-black/80" : isLight ? "text-slate-500" : "text-slate-400"
                            }`}
                          >
                            {item.routeName}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Section 2: All Numbered City Buses (Ascending / Descending) */}
                <div>
                  <p
                    className={`text-[10px] font-black uppercase tracking-wider mb-2 ${
                      isLight ? "text-slate-500" : "text-slate-400"
                    }`}
                  >
                    Route Buses ({sortOrder === "asc" ? "Ascending" : "Descending"})
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {catalog.buses.map((item) => {
                      const active = item.busNo === timeline.busNo;
                      return (
                        <button
                          key={item.busNo}
                          type="button"
                          onClick={() => {
                            onSelectBusNo?.(item.busNo);
                            setIsBusPickerOpen(false);
                          }}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer active:scale-95 flex flex-col gap-0.5 ${
                            active
                              ? "bg-[#facc15] border-[#facc15] text-black shadow-md"
                              : isLight
                              ? "bg-slate-50 border-slate-200 text-slate-900 hover:border-slate-400"
                              : "bg-[#1c201a] border-[#2c3327] text-white hover:border-[#facc15]/60"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-black tabular-nums">Bus {item.busNo}</span>
                            {active && <Check className="w-3 h-3 shrink-0" />}
                          </div>
                          <span
                            className={`text-[9px] font-semibold truncate ${
                              active ? "text-black/75" : isLight ? "text-slate-500" : "text-slate-400"
                            }`}
                          >
                            {item.routeName}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
