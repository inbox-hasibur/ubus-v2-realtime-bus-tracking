"use client";

import { useState } from "react";
import { Map, Bus, Calendar, Settings, Navigation, User } from "lucide-react";

interface MobileBottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onTrackDevice: () => void;
  onTrackNearestBus: () => void;
  theme?: "dark" | "light";
}

export default function MobileBottomNav({
  activeTab,
  setActiveTab,
  onTrackDevice,
  onTrackNearestBus,
  theme = "dark",
}: MobileBottomNavProps) {
  const [showTrackMenu, setShowTrackMenu] = useState(false);
  const isLight = theme === "light";

  const itemClass = (isActive: boolean) =>
    `flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-lg transition-all active:scale-95 ${
      isActive
        ? isLight
          ? "text-slate-950 font-black"
          : "text-[#facc15] font-black"
        : isLight
          ? "text-slate-400 hover:text-slate-700 font-semibold"
          : "text-slate-500 hover:text-slate-200 font-semibold"
    }`;

  return (
    <nav
      className={`md:hidden fixed bottom-0 left-0 right-0 z-[550] w-full border-t px-2 pt-1.5 pb-2 grid grid-cols-5 items-center select-none transition-colors ${
        isLight
          ? "bg-white/95 backdrop-blur-xl border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.06)]"
          : "bg-[#121411]/95 backdrop-blur-xl border-[#242823] shadow-[0_-4px_24px_rgba(0,0,0,0.45)]"
      }`}
    >
      {/* 1. Live Map */}
      <button
        type="button"
        onClick={() => {
          setShowTrackMenu(false);
          setActiveTab("dashboard");
        }}
        className={itemClass(activeTab === "dashboard")}
      >
        <Map className="w-5 h-5 stroke-[2.2]" />
        <span className="text-[10px] leading-none">Map</span>
      </button>

      {/* 2. Departure Schedule */}
      <button
        type="button"
        onClick={() => {
          setShowTrackMenu(false);
          setActiveTab("schedule");
        }}
        className={itemClass(activeTab === "schedule")}
      >
        <Bus className="w-5 h-5 stroke-[2.2]" />
        <span className="text-[10px] leading-none">Departure</span>
      </button>

      {/* 3. Center Raised Track FAB with 2-option popup (My Device / Bus Near Me) */}
      <div className="relative flex items-center justify-center">
        {showTrackMenu && (
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 flex items-center gap-3 z-[600] animate-in fade-in slide-in-from-bottom-2 duration-150">
            <button
              type="button"
              onClick={() => {
                setActiveTab("dashboard");
                onTrackDevice();
                setShowTrackMenu(false);
              }}
              className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg border shadow-xl active:scale-95 transition-all ${
                isLight
                  ? "bg-white border-slate-200 text-slate-900"
                  : "bg-[#161916] border-[#262a25] text-white"
              }`}
            >
              <div className="w-7 h-7 rounded-full bg-blue-500/15 text-blue-500 flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
              <span className="text-[9px] font-black whitespace-nowrap">My Device</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("dashboard");
                onTrackNearestBus();
                setShowTrackMenu(false);
              }}
              className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg border shadow-xl active:scale-95 transition-all ${
                isLight
                  ? "bg-white border-slate-200 text-slate-900"
                  : "bg-[#161916] border-[#262a25] text-white"
              }`}
            >
              <div className="w-7 h-7 rounded-full bg-[#facc15]/20 text-[#facc15] flex items-center justify-center">
                <Bus className="w-4 h-4" />
              </div>
              <span className="text-[9px] font-black whitespace-nowrap">Bus Near Me</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowTrackMenu((prev) => !prev)}
          title="Track Device or Nearest Bus"
          className={`-mt-6 w-12 h-12 rounded-full bg-gradient-to-tr from-[#eab308] to-[#facc15] text-black flex items-center justify-center shadow-lg shadow-yellow-500/30 border-4 active:scale-95 transition-transform ${
            isLight ? "border-white" : "border-[#121411]"
          }`}
        >
          <Navigation className="w-5 h-5 stroke-[2.5]" />
        </button>
      </div>

      {/* 4. Class Schedule */}
      <button
        type="button"
        onClick={() => {
          setShowTrackMenu(false);
          setActiveTab("class");
        }}
        className={itemClass(activeTab === "class")}
      >
        <Calendar className="w-5 h-5 stroke-[2.2]" />
        <span className="text-[10px] leading-none">Classes</span>
      </button>

      {/* 5. Settings */}
      <button
        type="button"
        onClick={() => {
          setShowTrackMenu(false);
          setActiveTab("settings");
        }}
        className={itemClass(activeTab === "settings")}
      >
        <Settings className="w-5 h-5 stroke-[2.2]" />
        <span className="text-[10px] leading-none">Settings</span>
      </button>
    </nav>
  );
}
