"use client";

import { useState, useEffect, useRef } from "react";
import {
  Shield,
  Lock,
  LayoutDashboard,
  Bus,
  LogOut,
  Activity,
  AlertTriangle,
  Edit2,
  Trash2,
  Save,
  X,
  Plus,
  Cpu,
  Video,
  Send,
  CheckCircle2,
  User,
  Navigation,
  Settings as SettingsIcon,
  Sun,
  Moon,
  Layers,
  Smartphone,
  Bell,
  Radio,
  Map as MapIcon,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { supabase, signOutUser } from "@/lib/supabase";
import { ACTIVE_CAMPUS } from "@/lib/campusConfig";
import DriverCockpit from "@/components/DriverCockpit";

export interface RouteData {
  id: string;
  route_name: string;
  bus_number: string;
  route_color: string;
}

export interface BusItem {
  id: string;
  bus_no: string;
  route_name: string;
}

interface SettingsProps {
  theme?: "dark" | "light";
}

type RoleDashboard = "user" | "driver" | "admin";
const ROLES: RoleDashboard[] = ["user", "driver", "admin"];

export default function Settings({ theme: propTheme }: SettingsProps) {
  const [localTheme, setLocalTheme] = useState<"dark" | "light">(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("ubus_theme") as "dark" | "light") || "dark";
    }
    return "dark";
  });

  const [roleTab, setRoleTab] = useState<RoleDashboard>("user");
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  // User Dashboard states
  const [storedUser, setStoredUser] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("student_id");
    }
    return null;
  });
  const [mapEngine, setMapEngine] = useState<"leaflet" | "maplibre">(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("ubus_map_engine") as "leaflet" | "maplibre") || "leaflet";
    }
    return "leaflet";
  });
  const [shakeEnabled, setShakeEnabled] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("ubus_shake_enabled") !== "false";
    }
    return true;
  });

  useEffect(() => {
    const handleThemeChange = (e: Event) => {
      const custom = e as CustomEvent<"dark" | "light">;
      if (custom.detail) setLocalTheme(custom.detail);
    };
    const handleEngineChange = (e: Event) => {
      const custom = e as CustomEvent<"leaflet" | "maplibre">;
      if (custom.detail) setMapEngine(custom.detail);
    };
    const handleShakeChange = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      if (typeof custom.detail === "boolean") setShakeEnabled(custom.detail);
    };
    window.addEventListener("set-map-theme", handleThemeChange);
    window.addEventListener("set-app-theme", handleThemeChange);
    window.addEventListener("ubus-engine-changed", handleEngineChange);
    window.addEventListener("ubus-shake-changed", handleShakeChange);
    return () => {
      window.removeEventListener("set-map-theme", handleThemeChange);
      window.removeEventListener("set-app-theme", handleThemeChange);
      window.removeEventListener("ubus-engine-changed", handleEngineChange);
      window.removeEventListener("ubus-shake-changed", handleShakeChange);
    };
  }, []);

  const currentTheme = propTheme || localTheme;
  const isLight = currentTheme === "light";

  // Admin Auth & Management States
  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("admin_session") === "true";
    }
    return false;
  });
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const [isManageMode, setIsManageMode] = useState(false);
  const [isSimMode, setIsSimMode] = useState(false);
  const [routes, setRoutes] = useState<RouteData[]>([]);
  const [loading, setLoading] = useState(false);
  const [buses, setBuses] = useState<BusItem[]>([]);
  const [activeBusCount, setActiveBusCount] = useState(0);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ route_name: "", bus_number: "", route_color: "#facc15" });
  const [isAdding, setIsAdding] = useState(false);

  const [simBusNo, setSimBusNo] = useState("12");
  const [simSpeed, setSimSpeed] = useState(10);
  const [simVehicleCount, setSimVehicleCount] = useState(16);
  const [simLat, setSimLat] = useState(23.882);
  const [simLng, setSimLng] = useState(90.4005);
  const [simSuccess, setSimSuccess] = useState<string | null>(null);
  const [isSendingSim, setIsSendingSim] = useState(false);

  const [emergencyText, setEmergencyText] = useState("");
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [emergencySentMsg, setEmergencySentMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    const fetchSystemStats = async () => {
      try {
        const { data: busList } = await supabase.from("buses").select("id, bus_no, route_name");
        if (busList) setBuses(busList);

        const { data: locs } = await supabase.from("bus_locations").select("id");
        if (locs) setActiveBusCount(locs.length);
      } catch (e) {
        console.warn("Failed to fetch system stats:", e);
      }
    };
    fetchSystemStats();
  }, [isAdmin]);

  // --- User Actions ---
  const handleSetTheme = (next: "dark" | "light") => {
    setLocalTheme(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("ubus_theme", next);
      window.dispatchEvent(new CustomEvent("set-map-theme", { detail: next }));
      window.dispatchEvent(new CustomEvent("set-app-theme", { detail: next }));
    }
  };

  const handleSetEngine = (next: "leaflet" | "maplibre") => {
    setMapEngine(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("ubus_map_engine", next);
      window.dispatchEvent(new CustomEvent("switch-map-engine", { detail: next }));
      window.dispatchEvent(new CustomEvent("ubus-engine-changed", { detail: next }));
    }
  };

  const handleToggleShake = () => {
    const next = !shakeEnabled;
    setShakeEnabled(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("ubus_shake_enabled", String(next));
      window.dispatchEvent(new CustomEvent("ubus-set-shake", { detail: next }));
    }
  };

  const handleUserSignOut = async () => {
    await signOutUser();
    setStoredUser(null);
    if (typeof window !== "undefined") window.location.reload();
  };

  // --- Admin Actions ---
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const expectedPasscode = process.env.NEXT_PUBLIC_ADMIN_PASSCODE || "admin123";
    if (password === expectedPasscode) {
      setIsAdmin(true);
      localStorage.setItem("admin_session", "true");
      setError("");
      setPassword("");
    } else {
      setError("Invalid Admin Passcode");
    }
  };

  const handleAdminLogout = () => {
    setIsAdmin(false);
    setIsManageMode(false);
    setIsSimMode(false);
    localStorage.removeItem("admin_session");
  };

  const fetchRoutes = async () => {
    setLoading(true);
    try {
      const { data, error: fetchError } = await supabase
        .from("routes")
        .select("*")
        .order("bus_number", { ascending: true });
      if (fetchError) throw fetchError;
      if (data) setRoutes(data as RouteData[]);
    } catch (err: unknown) {
      console.error("Error fetching routes:", err);
    } finally {
      setLoading(false);
    }
  };

  const openManageMode = () => {
    setIsManageMode(true);
    fetchRoutes();
  };

  const startEdit = (route: RouteData) => {
    setEditingId(route.id);
    setEditForm({ route_name: route.route_name, bus_number: route.bus_number, route_color: route.route_color });
    setIsAdding(false);
  };

  const saveRoute = async () => {
    try {
      if (isAdding) {
        const { error: insertErr } = await supabase.from("routes").insert([editForm]);
        if (insertErr) throw insertErr;
      } else if (editingId) {
        const { error: updateErr } = await supabase.from("routes").update(editForm).eq("id", editingId);
        if (updateErr) throw updateErr;
      }
      setEditingId(null);
      setIsAdding(false);
      fetchRoutes();
    } catch (err: unknown) {
      console.error("Error saving route:", err);
      alert("Failed to save route. Please try again.");
    }
  };

  const deleteRoute = async (id: string) => {
    if (confirm("Are you sure you want to delete this route?")) {
      try {
        const { error: deleteErr } = await supabase.from("routes").delete().eq("id", id);
        if (deleteErr) throw deleteErr;
        fetchRoutes();
      } catch (err: unknown) {
        console.error("Error deleting route:", err);
        alert("Failed to delete route.");
      }
    }
  };

  const handleTransmitTelemetry = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSendingSim(true);
    setSimSuccess(null);

    try {
      const res = await fetch("/api/traffic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bus_no: simBusNo,
          latitude: simLat,
          longitude: simLng,
          speed: simSpeed,
          vehicle_count: simVehicleCount,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setSimSuccess(
          `Telemetry broadcasted! Status: ${data.traffic_label} (${simSpeed} km/h, ${simVehicleCount} vehicles)`
        );
      } else {
        alert(data.error || "Failed to transmit telemetry");
      }
    } catch (err) {
      console.error("Simulation error:", err);
      alert("Transmission failed. Make sure the server is reachable.");
    } finally {
      setIsSendingSim(false);
    }
  };

  const handleBroadcastEmergency = async () => {
    if (!emergencyText.trim()) return;
    try {
      await fetch("/api/crowd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "jam_report",
          stop_name: ACTIVE_CAMPUS.campusGateLabel,
          latitude: ACTIVE_CAMPUS.campusGateCoords[0],
          longitude: ACTIVE_CAMPUS.campusGateCoords[1],
          level: "congested",
          note: `ADMIN NOTICE: ${emergencyText.trim()}`,
        }),
      });
      window.dispatchEvent(new CustomEvent("ubus-crowd-updated"));
      setEmergencySentMsg(`Emergency notice published to live alerts.`);
      setTimeout(() => setEmergencySentMsg(null), 4000);
    } catch {
      // ignore transient error
    }
    setEmergencyText("");
    setShowEmergencyModal(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (t) swipeStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!swipeStartRef.current) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - swipeStartRef.current.x;
    const dy = t.clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      const idx = ROLES.indexOf(roleTab);
      const next = dx < 0 ? Math.min(ROLES.length - 1, idx + 1) : Math.max(0, idx - 1);
      setRoleTab(ROLES[next]);
    }
  };

  const surfaceCls = isLight
    ? "bg-white border-slate-200 text-slate-900 shadow-sm"
    : "bg-[#161916] border-[#262a25] text-white shadow-xl";

  const subCardCls = isLight
    ? "bg-slate-50 border-slate-200 text-slate-900"
    : "bg-[#121410] border-[#262a25] text-white";

  const mutedText = isLight ? "text-slate-600" : "text-slate-400";

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="w-full max-w-5xl mx-auto space-y-4 font-sans select-none"
    >
      {/* Top Settings Header + 3-Role Dashboard Slider */}
      <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 transition-colors ${surfaceCls}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#facc15] text-black flex items-center justify-center shrink-0 shadow-sm">
              <SettingsIcon className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-black tracking-tight leading-snug truncate">
                Settings & Role Dashboards
              </h1>
              <p className={`text-xs leading-snug ${mutedText}`}>
                Switch between User preferences, Driver telemetry & Admin controls
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <span
              className={`h-8 px-3 rounded-xl text-[11px] font-black uppercase tracking-wider border flex items-center gap-1.5 ${
                roleTab === "driver"
                  ? "bg-amber-500/15 border-amber-500/30 text-[#eab308]"
                  : roleTab === "admin"
                  ? isAdmin
                    ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-500"
                    : "bg-slate-500/15 border-slate-500/30 text-slate-400"
                  : isLight
                  ? "bg-slate-100 border-slate-200 text-slate-700"
                  : "bg-[#1d211c] border-[#2c3327] text-[#facc15]"
              }`}
            >
              {roleTab === "user"
                ? "User Mode"
                : roleTab === "driver"
                ? "Driver Cockpit"
                : isAdmin
                ? "Admin Unlocked"
                : "Admin Locked"}
            </span>
          </div>
        </div>

        {/* 3-Option Role Slider Tabs (User | Driver | Admin) */}
        <div
          role="tablist"
          aria-label="Dashboard role switcher"
          className={`grid grid-cols-3 gap-1.5 p-1 rounded-xl border ${
            isLight ? "bg-slate-100 border-slate-200" : "bg-[#121410] border-[#262a25]"
          }`}
        >
          {[
            { id: "user" as RoleDashboard, label: "User", sub: "Preferences", icon: User },
            { id: "driver" as RoleDashboard, label: "Driver", sub: "Broadcast GPS", icon: Navigation },
            { id: "admin" as RoleDashboard, label: "Admin", sub: "System Control", icon: Shield },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = roleTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRoleTab(tab.id)}
                className={`h-10 rounded-xl px-2 sm:px-3 flex items-center justify-center gap-2 text-xs transition-all cursor-pointer active:scale-[0.98] ${
                  active
                    ? "bg-[#facc15] text-black font-black shadow-sm"
                    : isLight
                    ? "text-slate-600 hover:text-slate-950 font-bold hover:bg-white/70"
                    : "text-slate-400 hover:text-white font-bold hover:bg-white/[0.04]"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          SLIDE 1: USER DASHBOARD (Account, Preferences & Quick Transit Actions)
         ===================================================================== */}
      {roleTab === "user" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 animate-in fade-in duration-150">
          {/* Left 7 Cols: Account & Preferences */}
          <div className="lg:col-span-7 space-y-4">
            {/* Account Card */}
            <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${surfaceCls}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                      isLight ? "bg-slate-100 border-slate-200 text-slate-800" : "bg-[#1d211c] border-[#2c3327] text-[#facc15]"
                    }`}
                  >
                    <User className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-black truncate">
                      {storedUser ? storedUser : "Guest Rider"}
                    </p>
                    <p className={`text-xs truncate ${mutedText}`}>
                      {storedUser ? "Signed in to UBus" : "Sign in to sync class schedules & quick ID"}
                    </p>
                  </div>
                </div>

                {storedUser ? (
                  <button
                    type="button"
                    onClick={handleUserSignOut}
                    className={`h-9 px-3.5 rounded-xl text-xs font-black border flex items-center gap-1.5 shrink-0 cursor-pointer transition-all ${
                      isLight
                        ? "bg-red-50 border-red-200 text-red-600 hover:bg-red-100"
                        : "bg-red-950/30 border-red-500/30 text-red-400 hover:bg-red-950/60"
                    }`}
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent("ubus-open-auth", { detail: { mode: "login" } }))}
                    className="h-9 px-4 rounded-xl bg-[#facc15] hover:bg-[#eab308] text-black text-xs font-black shrink-0 shadow-sm active:scale-95 transition-all cursor-pointer"
                  >
                    Sign in
                  </button>
                )}
              </div>
            </div>

            {/* Preferences Card */}
            <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${surfaceCls}`}>
              <h2 className="text-sm font-black tracking-tight">App & Map Preferences</h2>

              {/* Appearance Mode */}
              <div className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${subCardCls}`}>
                <div className="flex items-center gap-2.5">
                  {isLight ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-[#facc15]" />}
                  <div>
                    <p className="text-xs font-black">Appearance Mode</p>
                    <p className={`text-[11px] ${mutedText}`}>Synced across map, schedules & panels</p>
                  </div>
                </div>
                <div
                  className={`grid grid-cols-2 p-0.5 rounded-xl border shrink-0 ${
                    isLight ? "bg-white border-slate-200" : "bg-[#161916] border-[#262a25]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSetTheme("light")}
                    className={`h-8 px-3 rounded-lg text-xs font-black cursor-pointer transition-all ${
                      isLight ? "bg-slate-900 text-white" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Light
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetTheme("dark")}
                    className={`h-8 px-3 rounded-lg text-xs font-black cursor-pointer transition-all ${
                      !isLight ? "bg-[#facc15] text-black" : "text-slate-600 hover:text-black"
                    }`}
                  >
                    Dark
                  </button>
                </div>
              </div>

              {/* Default Map Engine */}
              <div className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${subCardCls}`}>
                <div className="flex items-center gap-2.5">
                  <Layers className="w-4 h-4 text-sky-500" />
                  <div>
                    <p className="text-xs font-black">Default Map Engine</p>
                    <p className={`text-[11px] ${mutedText}`}>Choose 2D Leaflet or 3D MapLibre vector</p>
                  </div>
                </div>
                <div
                  className={`grid grid-cols-2 p-0.5 rounded-xl border shrink-0 ${
                    isLight ? "bg-white border-slate-200" : "bg-[#161916] border-[#262a25]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSetEngine("leaflet")}
                    className={`h-8 px-3 rounded-lg text-xs font-black cursor-pointer transition-all ${
                      mapEngine === "leaflet"
                        ? "bg-[#facc15] text-black"
                        : isLight
                        ? "text-slate-600"
                        : "text-slate-400"
                    }`}
                  >
                    2D Map
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetEngine("maplibre")}
                    className={`h-8 px-3 rounded-lg text-xs font-black cursor-pointer transition-all ${
                      mapEngine === "maplibre"
                        ? "bg-[#facc15] text-black"
                        : isLight
                        ? "text-slate-600"
                        : "text-slate-400"
                    }`}
                  >
                    3D Map
                  </button>
                </div>
              </div>

              {/* Shake-to-Report Slider Toggle */}
              <div className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${subCardCls}`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <Smartphone className="w-4 h-4 text-[#eab308] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-black truncate">Shake Phone for Check-In</p>
                    <p className={`text-[11px] truncate ${mutedText}`}>Quickly report seat status or traffic</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleToggleShake}
                  className={`h-8 px-3.5 rounded-xl text-xs font-black border shrink-0 cursor-pointer transition-all ${
                    shakeEnabled
                      ? "bg-[#facc15] border-[#facc15] text-black"
                      : isLight
                      ? "bg-white border-slate-200 text-slate-600"
                      : "bg-[#161916] border-[#262a25] text-slate-400"
                  }`}
                >
                  {shakeEnabled ? "Enabled" : "Off"}
                </button>
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Quick Transit Shortcuts & Info */}
          <div className="lg:col-span-5 space-y-4">
            <div className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${surfaceCls}`}>
              <h2 className="text-sm font-black tracking-tight">Quick Rider Tools</h2>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent("ubus-open-quick-ride"))}
                  className={`w-full p-3.5 rounded-xl border flex items-center justify-between text-left transition-all cursor-pointer active:scale-[0.99] ${
                    isLight
                      ? "bg-slate-50 border-slate-200 hover:border-amber-400"
                      : "bg-[#121410] border-[#262a25] hover:border-[#facc15]/50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#facc15]/15 text-[#eab308] flex items-center justify-center shrink-0">
                      <Radio className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-black">Rider Live Check-In</p>
                      <p className={`text-[11px] ${mutedText}`}>Select bus, share GPS & seat count</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>

                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent("ubus-open-notices"))}
                  className={`w-full p-3.5 rounded-xl border flex items-center justify-between text-left transition-all cursor-pointer active:scale-[0.99] ${
                    isLight
                      ? "bg-slate-50 border-slate-200 hover:border-amber-400"
                      : "bg-[#121410] border-[#262a25] hover:border-[#facc15]/50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center shrink-0">
                      <Bell className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-black">Notices & Transit Alerts</p>
                      <p className={`text-[11px] ${mutedText}`}>Live traffic jams & campus notices</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>

                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent("ubus-go-tab", { detail: "dashboard" }))}
                  className={`w-full p-3.5 rounded-xl border flex items-center justify-between text-left transition-all cursor-pointer active:scale-[0.99] ${
                    isLight
                      ? "bg-slate-50 border-slate-200 hover:border-amber-400"
                      : "bg-[#121410] border-[#262a25] hover:border-[#facc15]/50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                      <MapIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-black">Open Live Map</p>
                      <p className={`text-[11px] ${mutedText}`}>Track shuttles & route timeline</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              </div>
            </div>

            <div className={`rounded-2xl border p-4 flex items-center justify-between gap-2 text-xs ${surfaceCls}`}>
              <div>
                <p className="font-black">UBus V2 Campus Platform</p>
                <p className={`text-[11px] ${mutedText}`}>{ACTIVE_CAMPUS.campusShortName} Realtime Transit</p>
              </div>
              <a
                href="https://incodebd.com"
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 px-3 rounded-xl border border-[#eab308]/40 bg-[#facc15]/10 text-[#eab308] font-black text-[11px] flex items-center gap-1 hover:bg-[#facc15] hover:text-black transition-all shrink-0"
              >
                <span>Incode BD</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SLIDE 2: DRIVER DASHBOARD (Live Embedded Driver Cockpit)
         ===================================================================== */}
      {roleTab === "driver" && (
        <div className="space-y-3 animate-in fade-in duration-150">
          <DriverCockpit theme={isLight ? "light" : "dark"} />
        </div>
      )}

      {/* =====================================================================
          SLIDE 3: ADMIN DASHBOARD (Unlock, Fleet Control, CRUD, YOLO Sim)
         ===================================================================== */}
      {roleTab === "admin" && (
        <div className="animate-in fade-in duration-150">
          {!isAdmin ? (
            <div className="py-6 flex items-center justify-center">
              <div className={`p-6 sm:p-8 rounded-2xl border text-center w-full max-w-sm ${surfaceCls}`}>
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4 text-[#eab308] border ${
                    isLight ? "bg-amber-50 border-amber-200" : "bg-[#1b1e1a] border-[#262a25]"
                  }`}
                >
                  <Shield className="w-6 h-6" />
                </div>
                <h2 className="text-lg font-black tracking-tight mb-1">Admin Portal</h2>
                <p className={`text-[11px] font-semibold mb-6 ${mutedText}`}>
                  Enter transport admin passcode to unlock fleet & schedule controls
                </p>

                <form onSubmit={handleLogin} className="space-y-3.5">
                  <div className="relative">
                    <input
                      type="password"
                      placeholder="Admin Passcode"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`w-full h-10 px-4 pl-10 rounded-xl text-xs font-bold outline-none border transition-all ${
                        isLight
                          ? "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-slate-900"
                          : "bg-[#121410] border-[#262a25] text-white placeholder:text-slate-500 focus:border-[#facc15]"
                      }`}
                    />
                    <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-3" />
                  </div>
                  {error && <p className="text-[11px] font-bold text-red-500">{error}</p>}
                  <button
                    type="submit"
                    className="w-full h-10 bg-[#facc15] hover:bg-[#eab308] text-black rounded-xl font-black text-xs shadow-md transition-all active:scale-95 cursor-pointer"
                  >
                    Unlock Admin Dashboard
                  </button>
                </form>
              </div>
            </div>
          ) : isSimMode ? (
            /* Hardware & YOLO Simulator View (Light & Dark Synced) */
            <div className={`rounded-2xl border p-4 sm:p-6 space-y-5 ${surfaceCls}`}>
              <div className="flex flex-wrap justify-between items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsSimMode(false)}
                  className={`h-9 px-3 rounded-xl border flex items-center gap-1.5 font-bold text-xs cursor-pointer ${
                    isLight
                      ? "bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200"
                      : "bg-[#121410] border-[#262a25] text-slate-300 hover:text-white"
                  }`}
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Back to Admin Control</span>
                </button>
                <span
                  className={`text-[10px] font-black uppercase px-3 py-1 rounded-xl border ${
                    isLight
                      ? "bg-amber-50 border-amber-300 text-amber-800"
                      : "text-[#facc15] bg-[#28230b] border-yellow-500/30"
                  }`}
                >
                  ESP32 & Vision AI Testbench
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 border rounded-xl flex items-center justify-center text-[#eab308] shrink-0 ${
                    isLight ? "bg-amber-50 border-amber-200" : "bg-[#1b1e1a] border-[#262a25]"
                  }`}
                >
                  <Cpu className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black tracking-tight">ESP32 & YOLO Traffic Ingestion</h3>
                  <p className={`text-xs ${mutedText}`}>
                    Simulate hardware GPS telemetry and camera vehicle density live
                  </p>
                </div>
              </div>

              <form onSubmit={handleTransmitTelemetry} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={`text-[10px] font-black uppercase block mb-1 ${mutedText}`}>Target Bus</label>
                    <select
                      value={simBusNo}
                      onChange={(e) => setSimBusNo(e.target.value)}
                      className={`w-full h-10 px-3 rounded-xl border text-xs font-bold outline-none focus:border-[#facc15] ${
                        isLight
                          ? "bg-slate-50 border-slate-300 text-slate-900"
                          : "bg-[#121410] border-[#262a25] text-white"
                      }`}
                    >
                      {buses.map((b) => (
                        <option key={b.id} value={b.bus_no}>
                          Bus #{b.bus_no} - {b.route_name}
                        </option>
                      ))}
                      {buses.length === 0 && (
                        <>
                          <option value="12">Bus #12 (Uttara-Campus)</option>
                          <option value="19">Bus #19 (Uttara-Campus)</option>
                          <option value="32">Bus #32 (Uttara-Campus)</option>
                        </>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className={`text-[10px] font-black uppercase block mb-1 ${mutedText}`}>Location Preset</label>
                    <select
                      onChange={(e) => {
                        const [lat, lng] = e.target.value.split(",").map(Number);
                        if (lat && lng) {
                          setSimLat(lat);
                          setSimLng(lng);
                        }
                      }}
                      className={`w-full h-10 px-3 rounded-xl border text-xs font-bold outline-none focus:border-[#facc15] ${
                        isLight
                          ? "bg-slate-50 border-slate-300 text-slate-900"
                          : "bg-[#121410] border-[#262a25] text-white"
                      }`}
                    >
                      <option value="23.8820,90.4005">Near Abdullahpur</option>
                      <option value="23.8860,90.3870">Kamarpara Bridge</option>
                      <option value="23.8759,90.3795">IUBAT Main Gate</option>
                      <option value="23.8680,90.4010">Azampur Stand</option>
                    </select>
                  </div>
                </div>

                <div className={`p-3.5 rounded-xl border ${subCardCls}`}>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-xs font-black flex items-center gap-1.5 tabular-nums">
                      <Activity className="w-3.5 h-3.5 text-[#eab308]" /> GPS Speed: {simSpeed} km/h
                    </span>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-lg ${
                        simSpeed >= 30
                          ? "bg-emerald-500/15 text-emerald-500"
                          : simSpeed >= 15
                          ? "bg-amber-500/15 text-amber-500"
                          : "bg-red-500/15 text-red-500"
                      }`}
                    >
                      {simSpeed >= 30 ? "Free Flow" : simSpeed >= 15 ? "Moderate" : "Heavy Jam"}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    value={simSpeed}
                    onChange={(e) => setSimSpeed(Number(e.target.value))}
                    className="w-full accent-[#facc15] cursor-pointer"
                  />
                </div>

                <div className={`p-3.5 rounded-xl border ${subCardCls}`}>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-xs font-black flex items-center gap-1.5 tabular-nums">
                      <Video className="w-3.5 h-3.5 text-sky-500" /> YOLO Density: {simVehicleCount} Vehicles
                    </span>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-lg ${
                        simVehicleCount >= 18
                          ? "bg-red-500/15 text-red-500"
                          : simVehicleCount >= 8
                          ? "bg-amber-500/15 text-amber-500"
                          : "bg-emerald-500/15 text-emerald-500"
                      }`}
                    >
                      {simVehicleCount >= 18 ? "Congested Road" : simVehicleCount >= 8 ? "Normal Flow" : "Clear Road"}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={30}
                    value={simVehicleCount}
                    onChange={(e) => setSimVehicleCount(Number(e.target.value))}
                    className="w-full accent-[#facc15] cursor-pointer"
                  />
                </div>

                {simSuccess && (
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center gap-2 text-emerald-500 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{simSuccess}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSendingSim}
                  className="w-full h-10 bg-[#facc15] hover:bg-[#eab308] text-black rounded-xl font-black text-xs shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSendingSim ? "Broadcasting..." : "Broadcast Telemetry to Map"}</span>
                </button>
              </form>
            </div>
          ) : isManageMode ? (
            /* Route CRUD View (Light & Dark Synced) */
            <div className={`rounded-2xl border p-4 sm:p-6 space-y-4 ${surfaceCls}`}>
              <div className="flex flex-wrap justify-between items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsManageMode(false)}
                  className={`h-9 px-3 rounded-xl border flex items-center gap-1.5 font-bold text-xs cursor-pointer ${
                    isLight
                      ? "bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200"
                      : "bg-[#121410] border-[#262a25] text-slate-300 hover:text-white"
                  }`}
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Back to Admin Control</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAdding(true);
                    setEditingId("new");
                    setEditForm({ route_name: "", bus_number: "", route_color: "#facc15" });
                  }}
                  className="h-9 px-4 rounded-xl bg-[#facc15] hover:bg-[#eab308] text-black font-black text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Route
                </button>
              </div>

              <div className="space-y-2.5 max-h-[460px] overflow-y-auto custom-scrollbar pr-1">
                {isAdding && (
                  <div className={`p-4 rounded-xl border space-y-3 ${subCardCls}`}>
                    <input
                      type="text"
                      placeholder="Bus Number (e.g. 99)"
                      className={`w-full h-9 px-3 rounded-xl text-xs font-bold border outline-none ${
                        isLight
                          ? "bg-white border-slate-300 text-slate-900"
                          : "bg-[#161916] border-[#262a25] text-white"
                      }`}
                      value={editForm.bus_number}
                      onChange={(e) => setEditForm({ ...editForm, bus_number: e.target.value })}
                    />
                    <input
                      type="text"
                      placeholder="Route Name"
                      className={`w-full h-9 px-3 rounded-xl text-xs font-bold border outline-none ${
                        isLight
                          ? "bg-white border-slate-300 text-slate-900"
                          : "bg-[#161916] border-[#262a25] text-white"
                      }`}
                      value={editForm.route_name}
                      onChange={(e) => setEditForm({ ...editForm, route_name: e.target.value })}
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={saveRoute}
                        className="flex-1 h-9 bg-[#facc15] text-black rounded-xl font-black text-xs cursor-pointer"
                      >
                        Save Route
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsAdding(false)}
                        className={`h-9 px-4 border rounded-xl font-bold text-xs cursor-pointer ${
                          isLight ? "bg-white border-slate-300 text-slate-700" : "bg-[#161916] border-[#262a25] text-slate-300"
                        }`}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {loading ? (
                  <div className={`p-8 text-center text-xs font-bold uppercase tracking-widest animate-pulse ${mutedText}`}>
                    Loading routes...
                  </div>
                ) : (
                  routes.map((route) => (
                    <div key={route.id} className={`p-3.5 rounded-xl border ${subCardCls}`}>
                      {editingId === route.id ? (
                        <div className="space-y-2.5">
                          <div className="flex gap-2">
                            <input
                              type="text"
                              className={`w-20 h-9 px-2 rounded-xl border text-xs font-black text-center outline-none ${
                                isLight
                                  ? "bg-white border-slate-300 text-slate-900"
                                  : "bg-[#161916] border-[#262a25] text-white"
                              }`}
                              value={editForm.bus_number}
                              onChange={(e) => setEditForm({ ...editForm, bus_number: e.target.value })}
                            />
                            <input
                              type="text"
                              className={`flex-1 h-9 px-3 rounded-xl border text-xs font-bold outline-none ${
                                isLight
                                  ? "bg-white border-slate-300 text-slate-900"
                                  : "bg-[#161916] border-[#262a25] text-white"
                              }`}
                              value={editForm.route_name}
                              onChange={(e) => setEditForm({ ...editForm, route_name: e.target.value })}
                            />
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={saveRoute}
                              className="flex-1 h-8 bg-emerald-600 text-white rounded-xl font-black text-xs flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" /> Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className={`h-8 px-4 border rounded-xl font-bold text-xs cursor-pointer ${
                                isLight ? "bg-white border-slate-300 text-slate-700" : "bg-[#161916] border-[#262a25] text-slate-300"
                              }`}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="min-w-[38px] px-2 h-9 rounded-xl flex items-center justify-center text-black font-black text-xs bg-[#facc15] shrink-0">
                              {route.bus_number}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-black truncate">{route.route_name}</p>
                              <p className={`text-[10px] font-semibold ${mutedText}`}>Active Route</p>
                            </div>
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEdit(route)}
                              className="p-2 text-slate-400 hover:text-[#eab308] rounded-xl transition-all cursor-pointer"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteRoute(route.id)}
                              className="p-2 text-slate-400 hover:text-red-500 rounded-xl transition-all cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            /* Main Admin Dashboard Overview */
            <div className="space-y-4">
              {/* Top Stats & Lock Controls */}
              <div className={`rounded-2xl border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 ${surfaceCls}`}>
                <div>
                  <h2 className="text-base sm:text-lg font-black tracking-tight">System Control</h2>
                  <p className={`text-xs flex items-center gap-1.5 ${mutedText}`}>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Admin Session Active</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAdminLogout}
                  className="h-9 px-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-600 hover:text-white font-black text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Lock Portal</span>
                </button>
              </div>

              {emergencySentMsg && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{emergencySentMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className={`p-4 sm:p-5 rounded-2xl border ${surfaceCls}`}>
                  <div className="flex items-center gap-2.5 mb-2">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center border ${
                        isLight ? "bg-amber-50 border-amber-200 text-amber-600" : "bg-[#1b1e1a] border-[#262a25] text-[#facc15]"
                      }`}
                    >
                      <Bus className="w-4 h-4" />
                    </div>
                    <span className={`text-[11px] font-bold uppercase ${mutedText}`}>Active Buses</span>
                  </div>
                  <p className="text-2xl sm:text-3xl font-black tabular-nums">
                    {activeBusCount}
                    <span className="text-xs sm:text-sm text-slate-400 ml-1">/ {buses.length || 6}</span>
                  </p>
                </div>

                <div className={`p-4 sm:p-5 rounded-2xl border ${surfaceCls}`}>
                  <div className="flex items-center gap-2.5 mb-2">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center border ${
                        isLight ? "bg-emerald-50 border-emerald-200 text-emerald-600" : "bg-[#1b1e1a] border-[#262a25] text-emerald-400"
                      }`}
                    >
                      <Activity className="w-4 h-4" />
                    </div>
                    <span className={`text-[11px] font-bold uppercase ${mutedText}`}>System Health</span>
                  </div>
                  <p className="text-2xl sm:text-3xl font-black text-emerald-500 tabular-nums">100%</p>
                </div>
              </div>

              {/* Management Action Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setIsSimMode(true)}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] ${
                    isLight
                      ? "bg-white border-slate-200 hover:border-amber-400"
                      : "bg-[#161916] border-[#262a25] hover:border-[#facc15]/40"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${
                        isLight ? "bg-amber-50 border-amber-200 text-amber-600" : "bg-[#1b1e1a] border-[#262a25] text-[#facc15]"
                      }`}
                    >
                      <Cpu className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black truncate">Hardware Simulator</p>
                      <p className={`text-[11px] truncate ${mutedText}`}>ESP32 & YOLO testbench</p>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={openManageMode}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] ${
                    isLight
                      ? "bg-white border-slate-200 hover:border-amber-400"
                      : "bg-[#161916] border-[#262a25] hover:border-[#facc15]/40"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${
                        isLight ? "bg-slate-100 border-slate-200 text-slate-700" : "bg-[#1b1e1a] border-[#262a25] text-slate-300"
                      }`}
                    >
                      <LayoutDashboard className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black truncate">Manage Schedules</p>
                      <p className={`text-[11px] truncate ${mutedText}`}>Edit routes & numbers</p>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setShowEmergencyModal(true)}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] ${
                    isLight
                      ? "bg-white border-slate-200 hover:border-red-400"
                      : "bg-[#161916] border-[#262a25] hover:border-red-500/40"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${
                        isLight ? "bg-red-50 border-red-200 text-red-600" : "bg-[#1b1e1a] border-[#262a25] text-red-400"
                      }`}
                    >
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black truncate">Emergency Broadcast</p>
                      <p className={`text-[11px] truncate ${mutedText}`}>Post live campus alert</p>
                    </div>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Theme-Aware Emergency Broadcast Modal */}
          {showEmergencyModal && (
            <div
              onClick={() => setShowEmergencyModal(false)}
              className="fixed inset-0 z-[800] flex items-center justify-center p-4 bg-black/50"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-sm rounded-2xl p-5 shadow-2xl border relative space-y-3.5 ${surfaceCls}`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black tracking-tight">Broadcast Emergency Alert</h3>
                  <button
                    type="button"
                    onClick={() => setShowEmergencyModal(false)}
                    className={`w-7 h-7 rounded-xl flex items-center justify-center cursor-pointer ${
                      isLight ? "bg-slate-100 text-slate-600" : "bg-white/5 text-slate-300"
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className={`text-xs ${mutedText}`}>Send an instant alert to all student dashboards & Notices.</p>

                <textarea
                  rows={3}
                  placeholder="e.g. Abdullahpur road blocked due to construction. Buses taking Kamarpara detour."
                  value={emergencyText}
                  onChange={(e) => setEmergencyText(e.target.value)}
                  className={`w-full p-3 rounded-xl text-xs font-bold outline-none border resize-none focus:border-red-500 ${
                    isLight
                      ? "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400"
                      : "bg-[#121410] border-[#262a25] text-white placeholder:text-slate-500"
                  }`}
                />

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleBroadcastEmergency}
                    className="flex-1 h-9 bg-red-600 hover:bg-red-700 text-white rounded-xl font-black text-xs shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    Send Broadcast
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEmergencyModal(false)}
                    className={`h-9 px-4 border rounded-xl font-bold text-xs cursor-pointer ${
                      isLight
                        ? "bg-slate-100 border-slate-200 text-slate-700"
                        : "bg-[#121410] border-[#262a25] text-slate-300"
                    }`}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
