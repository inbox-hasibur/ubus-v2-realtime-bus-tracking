"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  X,
  Bus,
  Radio,
  AlertTriangle,
  MessageSquare,
  Smartphone,
  CheckCircle2,
  Users,
  Loader2,
  Navigation,
  ArrowUpDown,
} from "lucide-react";
import { KNOWN_STOPS } from "@/lib/routing";
import { getSortedBusCatalog, type FusedBusTelemetry } from "@/lib/transitEngine";

interface QuickRideModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme?: "dark" | "light";
  fleet: FusedBusTelemetry[];
  selectedBusNo?: string | null;
  onSelectBusNo?: (busNo: string) => void;
  isSharingRide: boolean;
  sharingBusNo: string;
  riderPingCount: number;
  onStartSharingRide: (busNo: string) => void;
  onStopSharingRide: () => void;
  shakeEnabled: boolean;
  onToggleShake: () => void;
  onCrowdUpdated?: () => void;
}

const TABS: ("ride" | "jam" | "feedback")[] = ["ride", "jam", "feedback"];

interface CompanionLayout {
  isDesktopAnchored: boolean;
  side: "right" | "left" | "fallback";
  top?: number;
  left?: number;
  right?: number;
  width?: number;
  height?: number;
}

export default function QuickRideModal({
  isOpen,
  onClose,
  theme = "dark",
  fleet,
  selectedBusNo,
  onSelectBusNo,
  isSharingRide,
  sharingBusNo,
  riderPingCount,
  onStartSharingRide,
  onStopSharingRide,
  shakeEnabled,
  onToggleShake,
  onCrowdUpdated,
}: QuickRideModalProps) {
  const [tab, setTab] = useState<"ride" | "jam" | "feedback">("ride");
  const [chosenBus, setChosenBus] = useState<string>(sharingBusNo || selectedBusNo || "19");
  const [busSortOrder, setBusSortOrder] = useState<"asc" | "desc">("asc");
  const sortedCatalog = useMemo(() => getSortedBusCatalog(fleet, busSortOrder), [fleet, busSortOrder]);
  const [jamStopId, setJamStopId] = useState<string>(KNOWN_STOPS[2]?.id || "abdullahpur");
  const [jamLevel, setJamLevel] = useState<"smooth" | "moderate" | "congested">("congested");
  const [jamNote, setJamNote] = useState("");
  const [feedbackCat, setFeedbackCat] = useState("Accuracy");
  const [feedbackText, setFeedbackText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [layout, setLayout] = useState<CompanionLayout>({ isDesktopAnchored: false, side: "fallback" });

  const cardRef = useRef<HTMLDivElement | null>(null);
  const swipeRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (sharingBusNo) setChosenBus(sharingBusNo);
    else if (selectedBusNo) setChosenBus(selectedBusNo);
  }, [sharingBusNo, selectedBusNo]);

  const computeCompanionLayout = useCallback(() => {
    if (typeof window === "undefined" || window.innerWidth < 768) {
      setLayout({ isDesktopAnchored: false, side: "fallback" });
      return;
    }

    const candidates = Array.from(document.querySelectorAll<HTMLElement>("[data-timeline-card='true']"));
    const visibleCard = candidates.find((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 50 && r.height > 50;
    });

    if (!visibleCard) {
      setLayout({
        isDesktopAnchored: true,
        side: "fallback",
        top: 68,
        right: 20,
        width: 340,
        height: Math.min(540, window.innerHeight - 96),
      });
      return;
    }

    const rect = visibleCard.getBoundingClientRect();
    const targetWidth = Math.max(320, Math.min(360, Math.round(rect.width)));
    const targetHeight = Math.max(420, Math.min(window.innerHeight - 96, Math.round(rect.height)));
    const targetTop = Math.max(66, Math.min(window.innerHeight - targetHeight - 20, Math.round(rect.top)));
    const cardOnLeft = rect.left + rect.width / 2 < window.innerWidth / 2;

    if (cardOnLeft) {
      // Expand right beside the fullscreen left panel + 90-degree capsule
      const rightEdge = Math.max(16, Math.round(rect.right));
      const leftPos = Math.min(window.innerWidth - targetWidth - 16, rightEdge + 38);
      setLayout({
        isDesktopAnchored: true,
        side: "right",
        top: targetTop,
        left: leftPos,
        width: targetWidth,
        height: targetHeight,
      });
    } else {
      // Expand immediately to the left of the standard desktop right panel
      const leftPos = Math.max(16, Math.round(rect.left - targetWidth - 16));
      setLayout({
        isDesktopAnchored: true,
        side: "left",
        top: targetTop,
        left: leftPos,
        width: targetWidth,
        height: targetHeight,
      });
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const raf = requestAnimationFrame(computeCompanionLayout);
    window.addEventListener("resize", computeCompanionLayout);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", computeCompanionLayout);
    };
  }, [isOpen, computeCompanionLayout]);

  // Dismiss on Escape or outside click without blurring or blocking companion panel
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (cardRef.current?.contains(target)) return;
      if (target.closest("[data-quick-ride-trigger='true']")) return;
      if (window.innerWidth >= 768 && target.closest("[data-timeline-card='true']")) return;
      onClose();
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  const isLight = theme === "light";

  const showToast = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3500);
  };

  const handleSelectBus = (busNo: string) => {
    if (isSharingRide) return;
    setChosenBus(busNo);
    onSelectBusNo?.(busNo);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (t) swipeRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!swipeRef.current) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - swipeRef.current.x;
    const dy = t.clientY - swipeRef.current.y;
    swipeRef.current = null;
    if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      const idx = TABS.indexOf(tab);
      const next = dx < 0 ? Math.min(TABS.length - 1, idx + 1) : Math.max(0, idx - 1);
      setTab(TABS[next]);
    }
  };

  const handleSeatReport = async (occupancy: "seats_available" | "standing_only" | "full") => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/crowd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "seat_report",
          bus_no: chosenBus,
          occupancy,
        }),
      });
      if (res.ok) {
        onCrowdUpdated?.();
        window.dispatchEvent(new CustomEvent("ubus-crowd-updated"));
        showToast(`Seat status updated for ${chosenBus}!`);
      }
    } catch {
      showToast("Could not update right now. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitJam = async (e: React.FormEvent) => {
    e.preventDefault();
    const stop = KNOWN_STOPS.find((s) => s.id === jamStopId) || KNOWN_STOPS[0];
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/crowd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "jam_report",
          stop_name: stop.name,
          latitude: stop.coords[0],
          longitude: stop.coords[1],
          level: jamLevel,
          note: jamNote,
        }),
      });
      if (res.ok) {
        setJamNote("");
        onCrowdUpdated?.();
        window.dispatchEvent(new CustomEvent("ubus-crowd-updated"));
        showToast(`Corridor report posted near ${stop.name.split("(")[0].trim()}!`);
      }
    } catch {
      showToast("Failed to post report.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/crowd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "feedback",
          category: feedbackCat,
          message: feedbackText,
        }),
      });
      if (res.ok) {
        setFeedbackText("");
        showToast("Thanks! Your feedback helps improve UBUS accuracy.");
      }
    } catch {
      showToast("Could not send feedback right now.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeBusMeta = fleet.find((b) => b.busNo === chosenBus);

  const desktopStyle: React.CSSProperties | undefined = layout.isDesktopAnchored
    ? {
        top: `${layout.top ?? 72}px`,
        ...(layout.left !== undefined ? { left: `${layout.left}px` } : {}),
        ...(layout.right !== undefined ? { right: `${layout.right}px` } : {}),
        width: `${layout.width ?? 340}px`,
        height: layout.height ? `${layout.height}px` : undefined,
      }
    : undefined;

  return (
    <div
      className={`fixed inset-0 z-[850] pointer-events-none ${
        !layout.isDesktopAnchored
          ? "bg-black/30 pointer-events-auto flex items-center justify-center p-3.5"
          : ""
      }`}
    >
      <div
        ref={cardRef}
        style={desktopStyle}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`pointer-events-auto flex flex-col border rounded-2xl p-4 shadow-[0_20px_50px_rgba(0,0,0,0.45)] select-none animate-in fade-in duration-150 ${
          layout.side === "right"
            ? "fixed slide-in-from-left-4"
            : layout.side === "left"
            ? "fixed slide-in-from-right-4"
            : layout.isDesktopAnchored
            ? "fixed"
            : "relative w-full max-w-[356px] max-h-[calc(100dvh-200px)] zoom-in-95"
        } ${
          isLight ? "bg-white/95 border-slate-200 text-slate-900" : "bg-[#161916]/95 border-[#262a25] text-white"
        } backdrop-blur-xl`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2.5 shrink-0 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#facc15] text-black flex items-center justify-center shrink-0 shadow-sm">
              <Radio className="w-4 h-4 stroke-[2.4]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black leading-snug truncate">Rider Live Check-In</h3>
              <p className={`text-[11px] leading-snug truncate ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                All buses, live GPS, jams & feedback
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className={`w-7 h-7 rounded-xl flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
              isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-600" : "bg-white/5 hover:bg-white/10 text-slate-300"
            }`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Swappable Tabs (On Bus | Report Jam | Feedback) */}
        <div
          className={`grid grid-cols-3 gap-1 p-1 rounded-xl border shrink-0 mb-3 ${
            isLight ? "bg-slate-100 border-slate-200" : "bg-[#121410] border-[#262a25]"
          }`}
        >
          {[
            { id: "ride", label: "On Bus", icon: Bus },
            { id: "jam", label: "Report Jam", icon: AlertTriangle },
            { id: "feedback", label: "Feedback", icon: MessageSquare },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as "ride" | "jam" | "feedback")}
                className={`h-8 rounded-lg text-[11px] font-black flex items-center justify-center gap-1 transition-all cursor-pointer ${
                  active
                    ? "bg-[#facc15] text-black shadow-sm"
                    : isLight
                    ? "text-slate-600 hover:text-slate-900"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Icon className="w-3 h-3 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {statusMsg && (
          <div
            className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 shrink-0 mb-2.5 ${
              isLight
                ? "bg-amber-50 border-amber-200 text-amber-900"
                : "bg-[#facc15]/10 border-[#facc15]/30 text-[#facc15]"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{statusMsg}</span>
          </div>
        )}

        {/* Scrollable Content Body matching companion panel height */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-0.5 space-y-3">
          {/* TAB 1: ALL BUSES + LIVE GPS + SEATS */}
          {tab === "ride" && (
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className={`text-[11px] font-bold truncate ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                    Select Shuttle or Bus
                  </label>
                  <button
                    type="button"
                    disabled={isSharingRide}
                    onClick={() => setBusSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))}
                    className={`h-6 px-2 rounded-lg text-[10px] font-black border flex items-center gap-1 shrink-0 cursor-pointer transition-all disabled:opacity-50 ${
                      isLight
                        ? "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                        : "bg-[#121410] border-[#262a25] text-[#facc15]"
                    }`}
                  >
                    <ArrowUpDown className="w-2.5 h-2.5" />
                    <span>{busSortOrder === "asc" ? "1 → 32" : "32 → 1"}</span>
                  </button>
                </div>

                {/* Shuttles First + Sorted City Bus Grid */}
                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-1.5">
                    {sortedCatalog.shuttles.map((s) => {
                      const active = chosenBus === s.busNo;
                      const shortSub =
                        s.busNo === "Metro-S1"
                          ? "Uttara Metro"
                          : s.busNo === "College-S2"
                          ? "College Gate"
                          : "Azampur";
                      return (
                        <button
                          key={s.busNo}
                          type="button"
                          disabled={isSharingRide}
                          onClick={() => handleSelectBus(s.busNo)}
                          className={`px-2 py-1.5 rounded-xl border text-left transition-all cursor-pointer active:scale-95 disabled:opacity-60 min-w-0 ${
                            active
                              ? "bg-[#facc15] border-[#facc15] text-black shadow-sm"
                              : isLight
                              ? "bg-slate-50 border-slate-200 text-slate-800 hover:border-slate-400"
                              : "bg-[#121410] border-[#262a25] text-white hover:border-[#facc15]/50"
                          }`}
                        >
                          <p className="text-[11px] font-black truncate">{s.busNo}</p>
                          <p className={`text-[9px] font-semibold truncate ${active ? "text-black/75" : isLight ? "text-slate-500" : "text-slate-400"}`}>
                            {shortSub}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {sortedCatalog.buses.map((b) => {
                      const active = chosenBus === b.busNo;
                      return (
                        <button
                          key={b.busNo}
                          type="button"
                          disabled={isSharingRide}
                          onClick={() => handleSelectBus(b.busNo)}
                          title={b.routeName}
                          className={`h-8 rounded-lg border text-xs font-black tabular-nums transition-all cursor-pointer active:scale-95 disabled:opacity-60 ${
                            active
                              ? "bg-[#facc15] border-[#facc15] text-black shadow-sm"
                              : isLight
                              ? "bg-slate-50 border-slate-200 text-slate-800 hover:border-slate-400"
                              : "bg-[#121410] border-[#262a25] text-slate-200 hover:border-[#facc15]/50"
                          }`}
                        >
                          {b.busNo}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activeBusMeta && (
                  <p className={`text-[10px] mt-1.5 leading-snug truncate ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                    Status: <span className="font-bold">{activeBusMeta.freshnessLabel}</span> •{" "}
                    <span className="font-bold">{activeBusMeta.nearestStopName}</span>
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => (isSharingRide ? onStopSharingRide() : onStartSharingRide(chosenBus))}
                className={`w-full h-10 rounded-xl font-black text-xs flex items-center justify-center gap-2 shadow-md active:scale-[0.99] transition-all cursor-pointer ${
                  isSharingRide
                    ? "bg-red-600 hover:bg-red-700 text-white"
                    : "bg-[#facc15] hover:bg-[#eab308] text-black"
                }`}
              >
                <Navigation className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {isSharingRide
                    ? `Stop Sharing ${sharingBusNo} (${riderPingCount} pings)`
                    : `I'm On ${chosenBus} — Share Live GPS`}
                </span>
              </button>

              <div className={`pt-2.5 border-t ${isLight ? "border-slate-200" : "border-[#242823]"}`}>
                <div className="flex items-center gap-1.5 mb-2">
                  <Users className="w-3.5 h-3.5 text-[#eab308] shrink-0" />
                  <span className={`text-[11px] font-bold truncate ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                    Update Seat Availability ({chosenBus})
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: "seats_available", label: "Seats Open", cls: "hover:border-amber-400" },
                    { id: "standing_only", label: "Standing", cls: "hover:border-amber-500" },
                    { id: "full", label: "Bus Full", cls: "hover:border-red-500" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleSeatReport(opt.id as "seats_available" | "standing_only" | "full")}
                      className={`h-8 rounded-xl text-[11px] font-bold border transition-all active:scale-95 cursor-pointer ${
                        isLight
                          ? `bg-slate-50 border-slate-200 text-slate-800 ${opt.cls}`
                          : `bg-[#121410] border-[#262a25] text-slate-200 ${opt.cls}`
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: REPORT TRAFFIC JAM */}
          {tab === "jam" && (
            <form onSubmit={handleSubmitJam} className="space-y-3">
              <div>
                <label className={`text-xs font-bold block mb-1.5 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                  Corridor / Stop Location
                </label>
                <select
                  value={jamStopId}
                  onChange={(e) => setJamStopId(e.target.value)}
                  className={`w-full h-9 rounded-xl px-3 text-xs font-bold border outline-none ${
                    isLight
                      ? "bg-slate-50 border-slate-300 text-slate-900"
                      : "bg-[#121410] border-[#262a25] text-white"
                  }`}
                >
                  {KNOWN_STOPS.map((stop) => (
                    <option key={stop.id} value={stop.id}>
                      {stop.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`text-xs font-bold block mb-1.5 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                  Traffic Condition
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: "smooth", label: "Clear", activeCls: "bg-slate-900 text-white border-slate-700" },
                    { id: "moderate", label: "Slow", activeCls: "bg-amber-500 text-black border-amber-400" },
                    { id: "congested", label: "Heavy Jam", activeCls: "bg-red-600 text-white border-red-500" },
                  ].map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setJamLevel(lvl.id as "smooth" | "moderate" | "congested")}
                      className={`h-8 rounded-xl text-[11px] font-black border transition-all cursor-pointer ${
                        jamLevel === lvl.id
                          ? lvl.activeCls
                          : isLight
                          ? "bg-slate-50 border-slate-200 text-slate-700"
                          : "bg-[#121410] border-[#262a25] text-slate-300"
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={`text-xs font-bold block mb-1.5 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                  Optional Note
                </label>
                <input
                  type="text"
                  value={jamNote}
                  onChange={(e) => setJamNote(e.target.value)}
                  placeholder="e.g. Waterlogging or flyover bottleneck"
                  className={`w-full h-9 rounded-xl px-3 text-xs border outline-none ${
                    isLight
                      ? "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400"
                      : "bg-[#121410] border-[#262a25] text-white placeholder:text-slate-500"
                  }`}
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-10 rounded-xl bg-[#facc15] hover:bg-[#eab308] text-black font-black text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <AlertTriangle className="w-4 h-4" />}
                <span>Broadcast Traffic Update</span>
              </button>
            </form>
          )}

          {/* TAB 3: FEEDBACK */}
          {tab === "feedback" && (
            <form onSubmit={handleSubmitFeedback} className="space-y-3">
              <div className="flex gap-1.5">
                {["Accuracy", "UI / Bug", "Route Request"].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFeedbackCat(cat)}
                    className={`flex-1 h-8 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                      feedbackCat === cat
                        ? "bg-[#facc15] text-black border-yellow-400 font-black"
                        : isLight
                        ? "bg-slate-50 border-slate-200 text-slate-700"
                        : "bg-[#121410] border-[#262a25] text-slate-300"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <textarea
                rows={4}
                required
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="Tell us which bus timing, stop coordinate, or UI screen needs improvement..."
                className={`w-full rounded-xl p-3 text-xs leading-relaxed border outline-none resize-none ${
                  isLight
                    ? "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400"
                    : "bg-[#121410] border-[#262a25] text-white placeholder:text-slate-500"
                }`}
              />

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-10 rounded-xl bg-[#facc15] hover:bg-[#eab308] text-black font-black text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageSquare className="w-4 h-4" />}
                <span>Send Quick Feedback</span>
              </button>
            </form>
          )}
        </div>

        {/* Shake-to-Report Slider Toggle Footer */}
        <div
          className={`pt-2.5 mt-2.5 border-t flex items-center justify-between gap-2 text-[11px] shrink-0 ${
            isLight ? "border-slate-200 text-slate-600" : "border-[#242823] text-slate-400"
          }`}
        >
          <span className="flex items-center gap-1.5 min-w-0 truncate">
            <Smartphone className="w-3.5 h-3.5 text-[#eab308] shrink-0" />
            <span className="truncate">Shake phone to open</span>
          </span>
          <button
            type="button"
            onClick={onToggleShake}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black border transition-all shrink-0 cursor-pointer ${
              shakeEnabled
                ? "bg-[#facc15]/20 border-[#facc15]/40 text-[#eab308]"
                : isLight
                ? "bg-slate-100 border-slate-300 text-slate-600"
                : "bg-[#121410] border-[#262a25] text-slate-400"
            }`}
          >
            {shakeEnabled ? "Enabled" : "Off"}
          </button>
        </div>
      </div>
    </div>
  );
}
