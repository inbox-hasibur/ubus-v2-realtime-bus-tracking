"use client";

import { useState, useEffect, useMemo } from "react";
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
  isSharingRide: boolean;
  sharingBusNo: string;
  riderPingCount: number;
  onStartSharingRide: (busNo: string) => void;
  onStopSharingRide: () => void;
  shakeEnabled: boolean;
  onToggleShake: () => void;
  onCrowdUpdated?: () => void;
}

export default function QuickRideModal({
  isOpen,
  onClose,
  theme = "dark",
  fleet,
  selectedBusNo,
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

  useEffect(() => {
    if (sharingBusNo) setChosenBus(sharingBusNo);
    else if (selectedBusNo) setChosenBus(selectedBusNo);
  }, [sharingBusNo, selectedBusNo]);

  if (!isOpen) return null;
  const isLight = theme === "light";

  const showToast = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3500);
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

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[750] bg-black/15 md:bg-transparent flex items-end md:items-start justify-center md:justify-end p-3 pb-20 md:pt-[70px] md:pr-6 md:pb-6 animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-md max-h-[90dvh] overflow-y-auto custom-scrollbar border rounded-2xl p-5 sm:p-6 shadow-2xl select-none space-y-4 ${
          isLight ? "bg-white border-slate-200 text-slate-900" : "bg-[#161916] border-[#262a25] text-white"
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#facc15] text-black flex items-center justify-center shrink-0 shadow-md">
              <Radio className="w-5 h-5 stroke-[2.4]" />
            </div>
            <div>
              <h3 className="text-base font-black leading-snug">Rider Live Check-In</h3>
              <p className={`text-xs leading-snug ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                Share bus GPS, report seats, or flag traffic jams
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
              isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-600" : "bg-white/5 hover:bg-white/10 text-slate-300"
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div
          className={`grid grid-cols-3 gap-1 p-1 rounded-xl border ${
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
                className={`h-9 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 transition-all ${
                  active
                    ? "bg-[#facc15] text-black shadow-sm"
                    : isLight
                    ? "text-slate-600 hover:text-slate-900"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {statusMsg && (
          <div
            className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
              isLight
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-emerald-950/50 border-emerald-700/60 text-emerald-300"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* TAB 1: RIDER GPS + SEATS */}
        {tab === "ride" && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label className={`text-xs font-bold ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                  Tap the bus or shuttle you are riding
                </label>
                <button
                  type="button"
                  disabled={isSharingRide}
                  onClick={() => setBusSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))}
                  className={`h-7 px-2 rounded-lg text-[10px] font-black border flex items-center gap-1 cursor-pointer transition-all disabled:opacity-50 ${
                    isLight
                      ? "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                      : "bg-[#121410] border-[#262a25] text-[#facc15]"
                  }`}
                >
                  <ArrowUpDown className="w-3 h-3" />
                  <span>{busSortOrder === "asc" ? "1 → 32" : "32 → 1"}</span>
                </button>
              </div>

              {/* Shuttles First + Sorted City Bus Grid */}
              <div className="space-y-2 max-h-44 overflow-y-auto custom-scrollbar pr-0.5">
                <div className="grid grid-cols-3 gap-1.5">
                  {sortedCatalog.shuttles.map((s) => {
                    const active = chosenBus === s.busNo;
                    return (
                      <button
                        key={s.busNo}
                        type="button"
                        disabled={isSharingRide}
                        onClick={() => setChosenBus(s.busNo)}
                        className={`px-2 py-2 rounded-xl border text-left transition-all cursor-pointer active:scale-95 disabled:opacity-60 ${
                          active
                            ? "bg-[#facc15] border-[#facc15] text-black shadow-sm"
                            : isLight
                            ? "bg-slate-50 border-slate-200 text-slate-800 hover:border-slate-400"
                            : "bg-[#121410] border-[#262a25] text-white hover:border-[#facc15]/50"
                        }`}
                      >
                        <p className="text-[11px] font-black truncate">{s.busNo}</p>
                        <p className={`text-[9px] font-semibold truncate ${active ? "text-black/75" : isLight ? "text-slate-500" : "text-slate-400"}`}>
                          {s.routeName}
                        </p>
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5">
                  {sortedCatalog.buses.map((b) => {
                    const active = chosenBus === b.busNo;
                    return (
                      <button
                        key={b.busNo}
                        type="button"
                        disabled={isSharingRide}
                        onClick={() => setChosenBus(b.busNo)}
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
                <p className={`text-[11px] mt-2 leading-snug ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                  Current status: <span className="font-bold">{activeBusMeta.freshnessLabel}</span> near{" "}
                  <span className="font-bold">{activeBusMeta.nearestStopName}</span>
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => (isSharingRide ? onStopSharingRide() : onStartSharingRide(chosenBus))}
              className={`w-full h-11 rounded-xl font-black text-xs flex items-center justify-center gap-2 shadow-md active:scale-[0.99] transition-all ${
                isSharingRide
                  ? "bg-red-600 hover:bg-red-700 text-white"
                  : "bg-[#facc15] hover:bg-[#eab308] text-black"
              }`}
            >
              <Navigation className="w-4 h-4" />
              <span>
                {isSharingRide
                  ? `Stop Sharing ${sharingBusNo} (${riderPingCount} pings sent)`
                  : `I'm On ${chosenBus} — Share Live GPS`}
              </span>
            </button>

            <div className={`pt-3 border-t ${isLight ? "border-slate-200" : "border-[#242823]"}`}>
              <div className="flex items-center gap-1.5 mb-2">
                <Users className="w-3.5 h-3.5 text-[#eab308]" />
                <span className={`text-xs font-bold ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                  Update Seat Availability ({chosenBus})
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "seats_available", label: "Seats Open", cls: "hover:border-emerald-500" },
                  { id: "standing_only", label: "Standing", cls: "hover:border-amber-500" },
                  { id: "full", label: "Bus Full", cls: "hover:border-red-500" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleSeatReport(opt.id as "seats_available" | "standing_only" | "full")}
                    className={`h-9 rounded-xl text-xs font-bold border transition-all active:scale-95 ${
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
          <form onSubmit={handleSubmitJam} className="space-y-3.5">
            <div>
              <label className={`text-xs font-bold block mb-1.5 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                Corridor / Stop Location
              </label>
              <select
                value={jamStopId}
                onChange={(e) => setJamStopId(e.target.value)}
                className={`w-full h-10 rounded-xl px-3 text-xs font-bold border outline-none ${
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
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "smooth", label: "Clear", activeCls: "bg-emerald-600 text-white border-emerald-500" },
                  { id: "moderate", label: "Slow", activeCls: "bg-amber-500 text-black border-amber-400" },
                  { id: "congested", label: "Heavy Jam", activeCls: "bg-red-600 text-white border-red-500" },
                ].map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setJamLevel(lvl.id as "smooth" | "moderate" | "congested")}
                    className={`h-9 rounded-xl text-xs font-black border transition-all ${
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
                className={`w-full h-10 rounded-xl px-3 text-xs border outline-none ${
                  isLight
                    ? "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400"
                    : "bg-[#121410] border-[#262a25] text-white placeholder:text-slate-500"
                }`}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-10 rounded-xl bg-[#facc15] hover:bg-[#eab308] text-black font-black text-xs flex items-center justify-center gap-2"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <AlertTriangle className="w-4 h-4" />}
              <span>Broadcast Traffic Update</span>
            </button>
          </form>
        )}

        {/* TAB 3: FEEDBACK */}
        {tab === "feedback" && (
          <form onSubmit={handleSubmitFeedback} className="space-y-3.5">
            <div className="flex gap-2">
              {["Accuracy", "UI / Bug", "Route Request"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFeedbackCat(cat)}
                  className={`flex-1 h-8 rounded-lg text-xs font-bold border transition-all ${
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
              rows={3}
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
              className="w-full h-10 rounded-xl bg-[#facc15] hover:bg-[#eab308] text-black font-black text-xs flex items-center justify-center gap-2"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageSquare className="w-4 h-4" />}
              <span>Send Quick Feedback</span>
            </button>
          </form>
        )}

        {/* Shake-to-Report Toggle Footer */}
        <div
          className={`pt-3 border-t flex items-center justify-between gap-2 text-xs ${
            isLight ? "border-slate-200 text-slate-600" : "border-[#242823] text-slate-400"
          }`}
        >
          <span className="flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5 text-[#eab308]" />
            <span>Shake phone to open check-in</span>
          </span>
          <button
            type="button"
            onClick={onToggleShake}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-black border transition-all ${
              shakeEnabled
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-500"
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
