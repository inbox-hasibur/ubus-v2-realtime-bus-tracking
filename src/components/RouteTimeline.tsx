"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  Flag,
} from "lucide-react";
import { CrowdJamSignal } from "@/lib/routing";
import {
  buildLiveRouteTimeline,
  FusedBusTelemetry,
  getSortedBusCatalog,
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
  const [pickerPos, setPickerPos] = useState<{
    top?: number;
    left?: number;
    right?: number;
    bottom?: number;
    isMobile: boolean;
  }>({ isMobile: false });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const pickerRef = useRef<HTMLDivElement | null>(null);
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

  const catalog = useMemo(() => getSortedBusCatalog(fleet, sortOrder), [fleet, sortOrder]);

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

  // Close the non-blurred side picker on outside click or Escape
  useEffect(() => {
    if (!isBusPickerOpen) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        pickerRef.current &&
        !pickerRef.current.contains(target) &&
        containerRef.current &&
        !containerRef.current.contains(target)
      ) {
        setIsBusPickerOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsBusPickerOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isBusPickerOpen]);

  const handleOpenPickerBeside = () => {
    if (isBusPickerOpen) {
      setIsBusPickerOpen(false);
      return;
    }
    if (typeof window !== "undefined") {
      const card = containerRef.current?.closest("[data-timeline-card='true']") as HTMLElement | null;
      const rect = (card || containerRef.current)?.getBoundingClientRect();
      if (window.innerWidth < 768 || !rect) {
        setPickerPos({ isMobile: true, bottom: 82 });
      } else {
        const cardCenterX = rect.left + rect.width / 2;
        const cardOnLeft = cardCenterX < window.innerWidth / 2;
        const estimatedHeight = 430;
        const clampedTop = Math.max(66, Math.min(window.innerHeight - estimatedHeight - 20, rect.top));
        if (cardOnLeft && window.innerWidth - rect.right >= 340) {
          // Beside right edge of left panel (past capsule toggle, over open map, zero blur)
          setPickerPos({ isMobile: false, top: clampedTop, left: Math.round(rect.right + 42) });
        } else if (!cardOnLeft && rect.left >= 340) {
          // Beside left edge of right panel (over open map, zero blur)
          setPickerPos({ isMobile: false, top: clampedTop, right: Math.round(window.innerWidth - rect.left + 16) });
        } else {
          setPickerPos({ isMobile: false, top: clampedTop, left: Math.max(16, Math.round((window.innerWidth - 360) / 2)) });
        }
      }
    }
    setIsBusPickerOpen(true);
  };

  return (
    <div ref={containerRef} className="flex flex-col min-h-0">
      {/* Compact Non-Overflowing Quick Bus Row + "More" Side-Picker Trigger */}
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
          onClick={handleOpenPickerBeside}
          className={`px-2.5 h-7 rounded-lg text-[10px] font-black shrink-0 border flex items-center gap-1 transition-all cursor-pointer active:scale-95 ${
            isBusPickerOpen
              ? "bg-[#facc15] border-[#facc15] text-black"
              : isLight
              ? "bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200"
              : "bg-[#1f241c] border-[#333a2f] text-[#facc15] hover:bg-[#272e23]"
          }`}
        >
          <span>More</span>
          <ChevronDown className={`w-3 h-3 transition-transform ${isBusPickerOpen ? "rotate-180" : ""}`} />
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
                {/* Upper Segment Connector (heading up toward Finish) */}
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

                {/* Stop Milestone Node */}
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

                {/* Lower Segment Connector (connecting down toward Start) + En-Route Moving Bus */}
                {!isBottomStart && (
                  <div className="flex-1 w-full flex flex-col items-center relative min-h-[26px]">
                    {lowerIsBusEnRoute ? (
                      <>
                        {/* Above bus = untravelled */}
                        <div className={`w-[3px] flex-1 ${isLight ? "bg-slate-300" : "bg-white/25"}`} />
                        <div
                          ref={activeBusAnchorRef}
                          title={`Bus ${timeline.busNo} moving up toward ${stop.name}`}
                          className="my-0.5 w-5 h-5 rounded-full bg-[#facc15] text-black flex items-center justify-center shadow-md ring-4 ring-[#facc15]/25 z-10 shrink-0"
                        >
                          <Bus className="w-3 h-3" />
                        </div>
                        {/* Below bus = travelled yellow */}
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

      {/* Non-Blurred Floating "All Buses & Shuttles" Picker Anchored Beside Panel */}
      {isBusPickerOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={pickerRef}
            style={
              pickerPos.isMobile
                ? { bottom: `${pickerPos.bottom ?? 82}px`, left: "12px", right: "12px" }
                : {
                    top: `${pickerPos.top ?? 80}px`,
                    ...(pickerPos.left !== undefined ? { left: `${pickerPos.left}px` } : {}),
                    ...(pickerPos.right !== undefined ? { right: `${pickerPos.right}px` } : {}),
                  }
            }
            className={`fixed z-[800] w-auto md:w-[370px] max-w-md mx-auto md:mx-0 rounded-2xl border p-4 shadow-[0_20px_50px_rgba(0,0,0,0.45)] space-y-3.5 select-none animate-in fade-in zoom-in-95 duration-150 ${
              isLight
                ? "bg-white border-slate-200 text-slate-900"
                : "bg-[#161916] border-[#2f352d] text-white"
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#facc15] text-black flex items-center justify-center shrink-0">
                  <Bus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black leading-snug">All Buses & Shuttles</h3>
                  <p className={`text-[10px] ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                    Tap any bus to track live milestones
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))}
                  className={`h-7 px-2.5 rounded-lg text-[10px] font-black border flex items-center gap-1 cursor-pointer active:scale-95 transition-all ${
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
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                    isLight
                      ? "bg-slate-100 hover:bg-slate-200 text-slate-600"
                      : "bg-white/5 hover:bg-white/10 text-slate-300"
                  }`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Shuttles First + Sorted Buses List */}
            <div className="max-h-[50dvh] overflow-y-auto custom-scrollbar space-y-3.5 pr-0.5">
              <div>
                <p
                  className={`text-[10px] font-black uppercase tracking-wider mb-1.5 ${
                    isLight ? "text-slate-500" : "text-slate-400"
                  }`}
                >
                  Campus Shuttles
                </p>
                <div className="grid grid-cols-3 gap-1.5">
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
                        className={`p-2 rounded-xl border text-left transition-all cursor-pointer active:scale-95 flex flex-col gap-0.5 ${
                          active
                            ? "bg-[#facc15] border-[#facc15] text-black shadow-md"
                            : isLight
                            ? "bg-slate-50 border-slate-200 text-slate-900 hover:border-slate-400"
                            : "bg-[#1c201a] border-[#2c3327] text-white hover:border-[#facc15]/60"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full gap-1">
                          <span className="text-[11px] font-black truncate">{item.busNo}</span>
                          {active && <Check className="w-3 h-3 shrink-0" />}
                        </div>
                        <span
                          className={`text-[9px] font-semibold truncate w-full ${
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

              <div>
                <p
                  className={`text-[10px] font-black uppercase tracking-wider mb-1.5 ${
                    isLight ? "text-slate-500" : "text-slate-400"
                  }`}
                >
                  Route Buses ({sortOrder === "asc" ? "Ascending" : "Descending"})
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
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
                        className={`p-2 rounded-xl border text-left transition-all cursor-pointer active:scale-95 flex flex-col gap-0.5 ${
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
          </div>,
          document.body
        )}
    </div>
  );
}
