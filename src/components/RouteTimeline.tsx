"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  Bus,
  MapPin,
  AlertTriangle,
  Navigation,
  ChevronDown,
  Flag,
} from "lucide-react";
import { CrowdJamSignal } from "@/lib/routing";
import {
  buildLiveRouteTimeline,
  FusedBusTelemetry,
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

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const activeBusAnchorRef = useRef<HTMLDivElement | null>(null);

  const timeline = useMemo(
    () => buildLiveRouteTimeline(selectedBusNo || "19", fleet, startPoint, destination, crowdJams),
    [selectedBusNo, fleet, startPoint, destination, crowdJams]
  );

  // Reverse chronological stops so Start sits at the bottom and Finish sits at the top
  const reversedStops = useMemo(() => [...timeline.stops].reverse(), [timeline.stops]);
  const isAtExactStop = useMemo(
    () => timeline.stops.some((s) => s.state === "current"),
    [timeline.stops]
  );

  // Fit 3 quick chips cleanly without horizontal clipping + "More" trigger button
  const quickChips = useMemo(() => {
    const active = timeline.busNo || "19";
    if (PINNED_QUICK_BUSES.includes(active)) return PINNED_QUICK_BUSES;
    return [active, "19", "Metro-S1"];
  }, [timeline.busNo]);

  // Keep the active bus position centered within the timeline's own scroll box when switching buses
  useEffect(() => {
    const scroller = scrollContainerRef.current;
    const anchor = activeBusAnchorRef.current;
    if (!scroller || !anchor) return;
    const scrollerRect = scroller.getBoundingClientRect();
    const anchorRect = anchor.getBoundingClientRect();
    const offset = anchorRect.top - scrollerRect.top - scroller.clientHeight / 2 + anchorRect.height / 2;
    scroller.scrollTop += offset;
  }, [timeline.busNo]);

  const handleOpenAllBuses = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("ubus-open-quick-ride", {
          detail: { busNo: timeline.busNo, toggle: true },
        })
      );
    }
  };

  return (
    <div className="flex flex-col min-h-0">
      {/* Compact Non-Overflowing Quick Bus Row + Unified "More" (Rider Check-In / All Buses) Trigger */}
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
          data-quick-ride-trigger="true"
          onClick={handleOpenAllBuses}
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

      {/* Active Route Header Card */}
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

      {/* Bottom-Start -> Top-Finish Milestone Timeline (Yellow Travelled / Dark-White Untravelled) */}
      <div
        ref={scrollContainerRef}
        className={`${maxHeightClass} overflow-y-auto overscroll-contain touch-pan-y custom-scrollbar pr-1`}
      >
        {reversedStops.map((stop) => {
          const k = stop.index; // 0 = Start (bottom), N-1 = Finish (top)
          const total = timeline.stops.length;
          const isTopFinish = k === total - 1;
          const isBottomStart = k === 0;

          // Segment going UP from dot `k` to `k+1`: travelled yellow whenever bus already departed `k`
          const upperTravelled = !isTopFinish && stop.state === "passed";

          // Segment going DOWN from dot `k` to `k-1`:
          const lowerIsBusEnRoute = !isBottomStart && !isAtExactStop && timeline.activeSegmentIndex === k - 1;
          const lowerFullyTravelled =
            !isBottomStart && (stop.state === "passed" || stop.state === "current");

          return (
            <div key={`${stop.name}-${k}`} className="flex items-stretch gap-2.5">
              {/* 1. Time Column (Yellow = travelled, Crisp Dark/White = untravelled milestones) */}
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
                      ? "text-slate-600"
                      : "text-slate-300"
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
                      : "text-slate-400"
                  }`}
                >
                  {stop.etaBadge}
                </p>
              </div>

              {/* 2. Continuous Vertical Track: Travelled Yellow (Bottom -> Bus), Untravelled Dark/White Milestones (Bus -> Top) */}
              <div className="w-6 shrink-0 flex flex-col items-center relative">
                {!isTopFinish ? (
                  <div
                    className={`w-[3px] h-2.5 ${
                      upperTravelled
                        ? isLight
                          ? "bg-[#eab308]"
                          : "bg-[#facc15]"
                        : isLight
                        ? "bg-slate-300"
                        : "bg-white/25"
                    }`}
                  />
                ) : (
                  <div className="h-2.5" />
                )}

                {stop.state === "current" ? (
                  <div
                    ref={activeBusAnchorRef}
                    title={`Bus ${timeline.busNo} is currently here`}
                    className="w-6 h-6 -my-0.5 rounded-full bg-[#facc15] text-black flex items-center justify-center shadow-md ring-4 ring-[#facc15]/30 z-10 shrink-0"
                  >
                    <Bus className="w-3.5 h-3.5" />
                  </div>
                ) : (
                  <div
                    className={`w-3.5 h-3.5 rounded-full border-[2.5px] z-10 shrink-0 flex items-center justify-center ${
                      stop.state === "passed"
                        ? isLight
                          ? "border-[#eab308] bg-[#facc15]"
                          : "border-[#facc15] bg-[#facc15]"
                        : stop.state === "next"
                        ? isLight
                          ? "border-slate-800 bg-white ring-2 ring-slate-800/15"
                          : "border-white bg-[#1e221c] ring-2 ring-white/25"
                        : isLight
                        ? "border-slate-400 bg-slate-100"
                        : "border-white/60 bg-[#121411]"
                    }`}
                  />
                )}

                {!isBottomStart && (
                  <div className="flex-1 w-full flex flex-col items-center relative min-h-[26px]">
                    {lowerIsBusEnRoute ? (
                      <>
                        <div className={`w-[3px] flex-1 ${isLight ? "bg-slate-300" : "bg-white/25"}`} />
                        <div
                          ref={activeBusAnchorRef}
                          title={`Bus ${timeline.busNo} moving up toward ${stop.name}`}
                          className="my-0.5 w-5 h-5 rounded-full bg-[#facc15] text-black flex items-center justify-center shadow-md ring-4 ring-[#facc15]/25 z-10 shrink-0"
                        >
                          <Bus className="w-3 h-3" />
                        </div>
                        <div className={`w-[3px] flex-1 ${isLight ? "bg-[#eab308]" : "bg-[#facc15]"}`} />
                      </>
                    ) : (
                      <div
                        className={`w-[3px] flex-1 ${
                          lowerFullyTravelled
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

              {/* 3. Station Title & Milestone Metadata */}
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
                        : "text-slate-300"
                    }`}
                  >
                    {stop.name}
                  </span>

                  {isTopFinish && (
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.5 rounded leading-none inline-flex items-center gap-0.5 ${
                        isLight ? "bg-slate-900 text-white" : "bg-white/15 text-white"
                      }`}
                    >
                      <Flag className="w-2.5 h-2.5" /> Finish
                    </span>
                  )}
                  {isBottomStart && (
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.5 rounded leading-none ${
                        isLight ? "bg-amber-100 text-amber-800" : "bg-[#facc15]/20 text-[#facc15]"
                      }`}
                    >
                      Start
                    </span>
                  )}
                  {stop.isPickup && (
                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-400 leading-none">
                      Pickup
                    </span>
                  )}
                  {stop.isDestination && !isTopFinish && (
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
                  {isBottomStart ? (
                    <span>Origin • Dep: {stop.departureClock}</span>
                  ) : isTopFinish ? (
                    <span>Destination • Arr: {stop.arrivalClock}</span>
                  ) : (
                    <span>
                      Arr: {stop.arrivalClock} | Dep: {stop.departureClock}
                    </span>
                  )}
                  {stop.state === "next" && (
                    <span
                      className={`inline-flex items-center gap-0.5 font-bold ${
                        isLight ? "text-slate-800" : "text-white"
                      }`}
                    >
                      <Navigation className="w-2.5 h-2.5" />
                      {stop.distanceFromBusKm} km ahead
                    </span>
                  )}
                  {lowerIsBusEnRoute && (
                    <span
                      className={`w-full text-[9px] font-black flex items-center gap-1 pt-0.5 ${
                        isLight ? "text-amber-600" : "text-[#facc15]"
                      }`}
                    >
                      <MapPin className="w-2.5 h-2.5 shrink-0" />
                      Bus {timeline.busNo} heading up to {stop.name.split("(")[0].trim()} ({timeline.speedKmh} km/h)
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
