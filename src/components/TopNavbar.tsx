"use client";

import { useState, useEffect } from "react";
import {
  Bus,
  ChevronDown,
  Bell,
  Sun,
  Moon,
  Map as MapIcon,
  Calendar,
  Navigation,
  Settings,
  Users,
  X,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { signOutUser } from "@/lib/supabase";

interface TopNavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onTrackNow?: () => void;
  onOpenDriver?: () => void;
  onOpenAuth?: (mode: "login" | "signup") => void;
  onOpenNotices?: () => void;
}

export default function TopNavbar({
  activeTab,
  setActiveTab,
  onOpenDriver,
  onOpenAuth,
  onOpenNotices,
}: TopNavbarProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [navTheme, setNavTheme] = useState<"dark" | "light">(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("ubus_theme") as "dark" | "light") || "dark";
    }
    return "dark";
  });

  useEffect(() => {
    const handleThemeChange = (e: Event) => {
      const custom = e as CustomEvent<"dark" | "light">;
      if (custom.detail) setNavTheme(custom.detail);
    };
    window.addEventListener("set-map-theme", handleThemeChange);
    window.addEventListener("set-app-theme", handleThemeChange);
    return () => {
      window.removeEventListener("set-map-theme", handleThemeChange);
      window.removeEventListener("set-app-theme", handleThemeChange);
    };
  }, []);

  const toggleTheme = () => {
    const next = navTheme === "dark" ? "light" : "dark";
    setNavTheme(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("ubus_theme", next);
      window.dispatchEvent(new CustomEvent("set-map-theme", { detail: next }));
      window.dispatchEvent(new CustomEvent("set-app-theme", { detail: next }));
    }
  };

  const isLight = navTheme === "light";

  const [currentUser, setCurrentUser] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("student_id");
    }
    return null;
  });

  const handleNav = (tab: string) => {
    setActiveTab(tab);
    setIsMenuOpen(false);
    if (tab === "dashboard" && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("ubus-go-home"));
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setCurrentUser(null);
    window.location.reload();
  };

  const userInitials = currentUser
    ? currentUser
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "MM";

  const navPillClass = (isActive: boolean, accentDriver = false) =>
    `h-8 px-3 rounded-xl text-xs font-bold flex items-center transition-all cursor-pointer ${
      isActive
        ? isLight
          ? "bg-slate-100 text-slate-950 font-black border border-slate-300"
          : "bg-[#1f241d] text-[#facc15] font-black border border-[#2f382b]"
        : accentDriver
        ? isLight
          ? "text-amber-700 hover:bg-amber-50"
          : "text-amber-400 hover:text-amber-300 hover:bg-[#1a1d18]"
        : isLight
        ? "text-slate-600 hover:text-slate-950 hover:bg-slate-100/70"
        : "text-slate-300 hover:text-[#facc15] hover:bg-[#1a1d18]"
    }`;

  return (
    <>
      {/* --- Top Navigation Header Bar (Unified h-8 rounded-xl controls) --- */}
      <header
        className={`sticky top-0 z-[650] w-full border-b px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between select-none transition-colors duration-200 ${
          isLight
            ? "bg-white/95 backdrop-blur-md border-slate-200 text-slate-900 shadow-md shadow-slate-900/5"
            : "bg-[#0e100f]/95 backdrop-blur-md border-[#242823] text-white shadow-lg shadow-black/40"
        }`}
      >
        {/* Left: Brand Logo (Links directly to Map home) */}
        <div
          onClick={() => handleNav("dashboard")}
          className="flex items-center gap-2 cursor-pointer group shrink-0"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#facc15] to-[#eab308] flex items-center justify-center text-black shadow-md shadow-yellow-500/20 group-hover:scale-105 transition-transform">
            <Bus className="w-4 h-4 stroke-[2.5]" />
          </div>
          <span
            className={`font-black text-lg tracking-tight group-hover:text-amber-500 transition-colors leading-none ${
              isLight ? "text-slate-900" : "text-white"
            }`}
          >
            UBus
          </span>
          <span
            className={`hidden sm:inline-flex items-center h-6 px-2 rounded-xl text-[9px] font-black uppercase tracking-widest border ${
              isLight
                ? "bg-amber-100 border-amber-200 text-amber-700"
                : "bg-[#1c201a] border-[#2c3327] text-amber-400"
            }`}
          >
            Realtime
          </span>
        </div>

        {/* Center Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-2">
          <button type="button" onClick={() => handleNav("dashboard")} className={navPillClass(activeTab === "dashboard")}>
            Map
          </button>
          <button type="button" onClick={() => handleNav("schedule")} className={navPillClass(activeTab === "schedule")}>
            Departure
          </button>
          <button type="button" onClick={() => handleNav("class")} className={navPillClass(activeTab === "class")}>
            Classes
          </button>
          <button type="button" onClick={() => handleNav("about")} className={navPillClass(activeTab === "about")}>
            About & Team
          </button>
          <button
            type="button"
            onClick={() => {
              if (onOpenDriver) onOpenDriver();
              else handleNav("driver");
            }}
            className={navPillClass(activeTab === "driver", true)}
          >
            Driver App
          </button>
        </nav>

        {/* Center Mobile/Tablet Unified Menu Button (Matched h-8 rounded-xl) */}
        <div className="flex lg:hidden items-center">
          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-expanded={isMenuOpen}
            className={`h-8 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 border cursor-pointer ${
              isMenuOpen
                ? "bg-[#facc15] border-[#facc15] text-black font-black"
                : isLight
                ? "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800"
                : "bg-[#171a16] hover:bg-[#252a23] border-[#262a25] text-slate-200"
            }`}
          >
            <span>Menu</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                isMenuOpen ? "rotate-180 text-black" : "text-[#eab308]"
              }`}
            />
          </button>
        </div>

        {/* Right Section: Consistent h-8 rounded-xl Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Theme Switcher Button */}
          <button
            type="button"
            onClick={toggleTheme}
            title={`Switch to ${isLight ? "Dark" : "Light"} Mode`}
            className={`w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer transition-all active:scale-95 border ${
              isLight
                ? "bg-slate-100 border-slate-200 text-indigo-600 hover:bg-slate-200"
                : "bg-[#171a16] border-[#262a25] text-[#facc15] hover:bg-[#252a23]"
            }`}
          >
            {isLight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </button>

          {/* Compact Mobile Auth Trigger */}
          {!currentUser && (
            <button
              type="button"
              onClick={() => onOpenAuth?.("login")}
              className={`sm:hidden h-8 px-3 rounded-xl text-xs font-bold border transition-colors ${
                isLight
                  ? "border-slate-200 text-slate-800 hover:bg-slate-200 bg-slate-100"
                  : "border-[#262a25] text-slate-200 hover:text-white bg-[#171a16]"
              }`}
            >
              Sign in
            </button>
          )}

          {/* Desktop Notice Control */}
          <div className="hidden lg:flex items-center">
            <button
              type="button"
              onClick={() => onOpenNotices?.()}
              title="Campus Transit Notices & Alerts"
              className={`relative w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer transition-colors active:scale-95 border ${
                isLight
                  ? "bg-slate-100 border-slate-200 text-slate-700 hover:text-amber-600"
                  : "bg-[#171a16] border-[#262a25] text-slate-300 hover:text-[#facc15]"
              }`}
            >
              <Bell className="w-3.5 h-3.5 text-[#facc15]" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#facc15] rounded-full animate-ping" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#facc15] rounded-full" />
            </button>
          </div>

          {/* User Profile or Login/Signup Triggers (Matched h-8 rounded-xl) */}
          {currentUser ? (
            <div
              className={`hidden sm:flex items-center gap-2 pl-2 border-l ${
                isLight ? "border-slate-200" : "border-[#242823]"
              }`}
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#facc15] to-[#eab308] flex items-center justify-center text-black font-black text-xs shadow-sm">
                {userInitials}
              </div>
              <span
                className={`hidden xl:inline text-xs font-bold truncate max-w-[120px] ${
                  isLight ? "text-slate-800" : "text-slate-200"
                }`}
              >
                {currentUser}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                title="Log Out"
                className={`h-8 px-3 rounded-xl text-xs font-bold transition-all border ${
                  isLight
                    ? "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800"
                    : "bg-[#171a16] hover:bg-[#252a23] border-[#262a25] text-[#facc15]"
                }`}
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenAuth?.("login")}
                className={`h-8 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  isLight
                    ? "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800"
                    : "bg-[#171a16] hover:bg-[#252a23] border-[#262a25] text-slate-200 hover:text-white"
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth?.("signup")}
                className="h-8 px-3.5 rounded-xl bg-[#facc15] hover:bg-[#eab308] text-black text-xs font-black shadow-md shadow-yellow-500/15 active:scale-95 transition-all cursor-pointer"
              >
                Sign up
              </button>
            </div>
          )}
        </div>
      </header>

      {/* --- Redesigned Compact Navigation Drawer (Clean Grid + Quick Actions) --- */}
      {isMenuOpen && (
        <div
          onClick={() => setIsMenuOpen(false)}
          className="fixed inset-0 z-[700] bg-black/45 flex flex-col items-center justify-start pt-14 px-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm border rounded-2xl p-4 shadow-2xl flex flex-col space-y-3.5 animate-in slide-in-from-top-3 duration-200 ${
              isLight
                ? "bg-white border-slate-200 text-slate-900"
                : "bg-[#161916] border-[#2f352d] text-white"
            }`}
          >
            {/* Header Row */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#facc15] flex items-center justify-center text-black shadow-sm">
                  <Bus className="w-4 h-4 stroke-[2.5]" />
                </div>
                <div>
                  <p className="text-sm font-black leading-tight">UBus Menu</p>
                  <p className={`text-[10px] font-semibold ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                    Navigation & Quick Tools
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsMenuOpen(false)}
                aria-label="Close menu"
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                  isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-700" : "bg-[#1f241c] hover:bg-[#2a3126] text-slate-300"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Primary Navigation 2x2 Tile Grid */}
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: "dashboard", label: "Map", sub: "Live tracker", icon: MapIcon },
                { id: "schedule", label: "Departure", sub: "Bus timetable", icon: Bus },
                { id: "class", label: "Classes", sub: "My routine", icon: Calendar },
                { id: "driver", label: "Driver App", sub: "GPS broadcast", icon: Navigation, isDriver: true },
              ].map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.isDriver && onOpenDriver) {
                        setIsMenuOpen(false);
                        onOpenDriver();
                      } else {
                        handleNav(item.id);
                      }
                    }}
                    className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer active:scale-95 ${
                      active
                        ? "bg-[#facc15] border-[#facc15] text-black shadow-sm"
                        : isLight
                        ? "bg-slate-50 border-slate-200 text-slate-900 hover:bg-slate-100"
                        : "bg-[#1d211c] border-[#2c3327] text-white hover:border-[#facc15]/50"
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        active
                          ? "bg-black/15 text-black"
                          : isLight
                          ? "bg-white text-slate-700 border border-slate-200"
                          : "bg-[#141713] text-[#facc15] border border-[#262a25]"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black leading-tight truncate">{item.label}</p>
                      <p
                        className={`text-[10px] font-semibold truncate ${
                          active ? "text-black/75" : isLight ? "text-slate-500" : "text-slate-400"
                        }`}
                      >
                        {item.sub}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Structured Tool & Secondary Links List */}
            <div
              className={`rounded-xl border divide-y overflow-hidden ${
                isLight ? "bg-slate-50 border-slate-200 divide-slate-200" : "bg-[#121410] border-[#262a25] divide-[#222720]"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  onOpenNotices?.();
                }}
                className={`w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold transition-colors cursor-pointer ${
                  isLight ? "hover:bg-slate-100 text-slate-800" : "hover:bg-white/[0.04] text-slate-200"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Bell className="w-4 h-4 text-[#eab308]" />
                  <span>Notices & Transit Alerts</span>
                </span>
                <span className="w-2 h-2 rounded-full bg-[#facc15]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  toggleTheme();
                }}
                className={`w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold transition-colors cursor-pointer ${
                  isLight ? "hover:bg-slate-100 text-slate-800" : "hover:bg-white/[0.04] text-slate-200"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {isLight ? <Moon className="w-4 h-4 text-indigo-600" /> : <Sun className="w-4 h-4 text-[#facc15]" />}
                  <span>Appearance Mode</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase ${
                    isLight ? "bg-slate-200 text-slate-700" : "bg-[#1f241d] text-[#facc15]"
                  }`}
                >
                  {isLight ? "Light" : "Dark"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleNav("about")}
                className={`w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === "about"
                    ? "text-[#eab308] font-black"
                    : isLight
                    ? "hover:bg-slate-100 text-slate-800"
                    : "hover:bg-white/[0.04] text-slate-200"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-sky-500" />
                  <span>About & Team</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </button>

              <button
                type="button"
                onClick={() => handleNav("settings")}
                className={`w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === "settings"
                    ? "text-[#eab308] font-black"
                    : isLight
                    ? "hover:bg-slate-100 text-slate-800"
                    : "hover:bg-white/[0.04] text-slate-200"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Settings className="w-4 h-4 text-slate-400" />
                  <span>Settings</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </button>
            </div>

            {/* Bottom Account Bar (Consistent Rounded-xl Controls) */}
            <div className="pt-0.5">
              {currentUser ? (
                <div
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border ${
                    isLight ? "bg-slate-50 border-slate-200" : "bg-[#1d211c] border-[#2c3327]"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[#facc15] text-black font-black text-xs flex items-center justify-center shrink-0">
                      {userInitials}
                    </div>
                    <span className="text-xs font-bold truncate">{currentUser}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className={`h-8 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer ${
                      isLight
                        ? "bg-white border-slate-200 text-red-600 hover:bg-red-50"
                        : "bg-[#141613] border-[#262a25] text-[#facc15] hover:bg-white/5"
                    }`}
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onOpenAuth?.("login");
                    }}
                    className={`h-9 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      isLight
                        ? "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800"
                        : "bg-[#1d211c] hover:bg-[#252a23] border-[#2c3327] text-slate-200"
                    }`}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onOpenAuth?.("signup");
                    }}
                    className="h-9 rounded-xl bg-[#facc15] hover:bg-[#eab308] text-black font-black text-xs shadow-sm transition-all cursor-pointer"
                  >
                    Sign up
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
