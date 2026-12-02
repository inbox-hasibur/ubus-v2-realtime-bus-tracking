"use client";

import { useState, useRef } from "react";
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
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  const handleTrackPointerDown = () => {
    holdTimerRef.current = setTimeout(() => {
      setShowTrackMenu(true);
    }, 280);
  };

  const handleTrackPointerUp = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  return (
    <>
      {/* Backdrop to dismiss floating rounded track options */}
      {showTrackMenu && (
        <div
          onClick={() => setShowTrackMenu(false)}
          className="md:hidden fixed inset-0 z-[655] bg-black/20 backdrop-blur-[1px]"
        />
      )}

      {/* Floating Rounded Dual Track Options (My Device & Bus Near Me) */}
      {showTrackMenu && (
        <div className="md:hidden fixed bottom-[72px] left-1/2 -translate-x-1/2 z-[660] flex items-center gap-4 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <button
            type="button"
            onClick={() => {
              setActiveTab("dashboard");
              onTrackDevice();
              setShowTrackMenu(false);
            }}
            className="flex flex-col items-center gap-1 active:scale-95 transition-transform"
          >
            <div className={`w-12 h-12 rounded-full border-2 shadow-xl flex items-center justify-center ${
              isLight
                ? "bg-white border-blue-500 text-blue-600"
                : "bg-[#161916] border-blue-400 text-blue-400"
            }`}>
              <User className="w-5 h-5 stroke-[2.4]" />
            </div>
            <span className={`text-[9px] font-black px-2 py-0.5 rounded-full shadow ${
              isLight ? "bg-white text-slate-900" : "bg-[#161916] text-white"
            }`}>
              My Device
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("dashboard");
              onTrackNearestBus();
              setShowTrackMenu(false);
            }}
            className="flex flex-col items-center gap-1 active:scale-95 transition-transform"
          >
            <div className={`w-12 h-12 rounded-full border-2 shadow-xl flex items-center justify-center ${
              isLight
                ? "bg-white border-amber-500 text-amber-600"
                : "bg-[#161916] border-[#facc15] text-[#facc15]"
            }`}>
              <Bus className="w-5 h-5 stroke-[2.4]" />
            </div>
            <span className={`text-[9px] font-black px-2 py-0.5 rounded-full shadow ${
              isLight ? "bg-white text-slate-900" : "bg-[#161916] text-white"
            }`}>
              Bus Near Me
            </span>
          </button>
        </div>
      )}

      <nav
        className={`md:hidden fixed bottom-0 left-0 right-0 z-[650] w-full border-t px-2 pt-1.5 pb-2 grid grid-cols-5 items-center select-none transition-colors ${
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

        {/* 3. Center Raised Track FAB (Tap or Press & Hold) */}
        <div className="relative flex items-center justify-center">
          <button
            type="button"
            onPointerDown={handleTrackPointerDown}
            onPointerUp={handleTrackPointerUp}
            onPointerCancel={handleTrackPointerUp}
            onClick={() => setShowTrackMenu((prev) => !prev)}
            title="Tap or Hold: Track Device / Bus Near Me"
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
    </>
  );
}
