"use client";

import type { FusedBusTelemetry } from "@/lib/transitEngine";
import { Radio, Users } from "lucide-react";

interface LiveFleetBarProps {
  fleet: FusedBusTelemetry[];
  selectedBusNo?: string | null;
  onSelectBus: (bus: FusedBusTelemetry) => void;
  theme?: "dark" | "light";
}

export default function LiveFleetBar({
  fleet,
  selectedBusNo,
  onSelectBus,
  theme = "dark",
}: LiveFleetBarProps) {
  const isLight = theme === "light";
  if (fleet.length === 0) return null;

  return (
    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
      {fleet.map((bus) => {
        const isSelected = Boolean(selectedBusNo && bus.busNo === selectedBusNo);
        const dotColor =
          bus.confidence === "live"
            ? bus.source === "rider"
              ? "bg-sky-500"
              : "bg-emerald-500"
            : bus.confidence === "recent"
            ? "bg-amber-400"
            : "bg-slate-400";

        return (
          <button
            key={bus.busNo}
            type="button"
            onClick={() => onSelectBus(bus)}
            className={`shrink-0 rounded-xl px-3 py-2 border text-left transition-all active:scale-95 flex items-center gap-2.5 ${
              isSelected
                ? isLight
                  ? "bg-slate-900 border-slate-900 text-white shadow-md"
                  : "bg-[#1f241d] border-[#facc15] text-white shadow-md"
                : isLight
                ? "bg-white border-slate-200 hover:border-slate-300 text-slate-900"
                : "bg-[#161916] border-[#262a25] hover:border-[#383e35] text-slate-200"
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-[#facc15] text-black font-black text-[11px] flex items-center justify-center shrink-0">
              {bus.busNo.replace("-S", "S")}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${dotColor} ${bus.confidence === "live" ? "animate-pulse" : ""}`} />
                <span className="text-xs font-black truncate max-w-[110px]">{bus.nearestStopName}</span>
              </div>
              <div
                className={`flex items-center gap-1.5 text-[10px] font-semibold mt-0.5 tabular-nums ${
                  isSelected ? "text-slate-300" : isLight ? "text-slate-500" : "text-slate-400"
                }`}
              >
                <Radio className="w-2.5 h-2.5 shrink-0" />
                <span>{bus.freshnessLabel}</span>
                {bus.riderCount > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-sky-400 font-bold">
                    <Users className="w-2.5 h-2.5" />
                    {bus.riderCount}
                  </span>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
