"use client";

import { useState, useEffect, useMemo } from "react";
import { ArrowLeft, ChevronDown, Clock, Search, Bus, Navigation, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { ACTIVE_CAMPUS } from "@/lib/campusConfig";

export interface BusRouteItem {
  id: string;
  route_name: string;
  default_station: string;
  time: string;
  bus_numbers: string;
  route_color?: string;
  is_shuttle?: boolean;
}

export interface RouteStationItem {
  station: string;
  time: string;
  bus: string;
}

const DEFAULT_BUS_ROUTES: BusRouteItem[] = [
  { id: "s1", route_name: "IUBAT - Metro Rail (Shuttle)", default_station: "Uttara North Metro", time: "Every 20m", bus_numbers: "Metro-S1", route_color: "#3b82f6", is_shuttle: true },
  { id: "s2", route_name: "IUBAT - College Gate (Shuttle)", default_station: "Tongi College Gate", time: "Every 25m", bus_numbers: "College-S2", route_color: "#10b981", is_shuttle: true },
  { id: "s3", route_name: "IUBAT - Azampur (Shuttle)", default_station: "Azampur Bus Stand", time: "Every 20m", bus_numbers: "Azampur-S3", route_color: "#f59e0b", is_shuttle: true },
  { id: "1", route_name: "New Market, City College", default_station: "ScienceLab", time: "06:40 AM", bus_numbers: "3, 29" },
  { id: "2", route_name: "Chandura", default_station: "Chandura", time: "06:30 AM", bus_numbers: "2, 28" },
  { id: "3", route_name: "Kaliganj", default_station: "Kaliganj", time: "06:45 AM", bus_numbers: "1" },
  { id: "4", route_name: "Kalyanpur", default_station: "Kalyanpur", time: "06:20 AM", bus_numbers: "14" },
  { id: "5", route_name: "Kalsi, Mirpur", default_station: "Dha Block Mirpur", time: "07:05 AM", bus_numbers: "31" },
  { id: "6", route_name: "Konabari, Mouchak", default_station: "Mouchak", time: "06:45 AM", bus_numbers: "4" },
  { id: "7", route_name: "Motijheel", default_station: "Shapla Chottor", time: "06:40 AM", bus_numbers: "3, 29" },
  { id: "8", route_name: "Notun Bazar", default_station: "Notun Bazar", time: "07:10 AM", bus_numbers: "3" },
  { id: "9", route_name: "Physical, Mohammadpur", default_station: "Physical", time: "06:45 AM", bus_numbers: "28" },
  { id: "10", route_name: "Rajendrapur", default_station: "Rajendrapur Cantonment", time: "06:30 AM", bus_numbers: "16" },
  { id: "11", route_name: "Rampura Bridge & Notun Bazar", default_station: "Rampura Bridge", time: "07:00 AM", bus_numbers: "2" },
  { id: "12", route_name: "Razbari, Gazipur", default_station: "Razbari", time: "06:50 AM", bus_numbers: "17" },
  { id: "13", route_name: "Savar", default_station: "Savar", time: "06:20 AM", bus_numbers: "14" },
  { id: "14", route_name: "Shimultali, Gazipur", default_station: "Shimultali", time: "06:45 AM", bus_numbers: "11" },
  { id: "15", route_name: "Signboard", default_station: "Signboard", time: "06:30 AM", bus_numbers: "23" },
];

const ROUTE_STATIONS_MAP: Record<string, RouteStationItem[]> = {
  motijheel: [
    { station: "Shapla Chottor", time: "06:40 AM", bus: "BUS 3, 29" },
    { station: "Rajarbagh", time: "06:44 AM", bus: "BUS 3, 29" },
    { station: "Malibagh Mour", time: "06:48 AM", bus: "BUS 3, 29" },
    { station: "Rampura Bazar", time: "06:55 AM", bus: "BUS 3, 29" },
    { station: "Badda Link Road", time: "07:02 AM", bus: "BUS 3, 29" },
    { station: "Notun Bazar", time: "07:10 AM", bus: "BUS 3, 29" },
    { station: "Kuril Flyover", time: "07:20 AM", bus: "BUS 3, 29" },
    { station: "Airport", time: "07:35 AM", bus: "BUS 3, 29" },
    { station: "Azampur", time: "07:45 AM", bus: "BUS 3, 29" },
    { station: "House Building", time: "07:50 AM", bus: "BUS 3, 29" },
    { station: "Abdullahpur", time: "07:56 AM", bus: "BUS 3, 29" },
    { station: "Kamarpara", time: "08:05 AM", bus: "BUS 3, 29" },
    { station: "IUBAT Campus", time: "08:15 AM", bus: "BUS 3, 29" },
  ],
  "metro": [
    { station: "Uttara North Metro Station", time: "08:00 AM", bus: "Metro-S1" },
    { station: "Diabari Bou Bazar", time: "08:06 AM", bus: "Metro-S1" },
    { station: "Uttara Sector 16", time: "08:12 AM", bus: "Metro-S1" },
    { station: "IUBAT Main Campus", time: "08:20 AM", bus: "Metro-S1" },
  ],
  "college": [
    { station: "Tongi College Gate", time: "07:45 AM", bus: "College-S2" },
    { station: "Cherag Ali Bus Stand", time: "07:52 AM", bus: "College-S2" },
    { station: "Tongi Station Road", time: "07:58 AM", bus: "College-S2" },
    { station: "Abdullahpur", time: "08:05 AM", bus: "College-S2" },
    { station: "Kamarpara", time: "08:12 AM", bus: "College-S2" },
    { station: "IUBAT Main Campus", time: "08:20 AM", bus: "College-S2" },
  ],
  "azampur": [
    { station: "Azampur Bus Stand", time: "07:50 AM", bus: "Azampur-S3" },
    { station: "House Building", time: "07:56 AM", bus: "Azampur-S3" },
    { station: "Abdullahpur", time: "08:04 AM", bus: "Azampur-S3" },
    { station: "Kamarpara", time: "08:12 AM", bus: "Azampur-S3" },
    { station: "IUBAT Main Campus", time: "08:20 AM", bus: "Azampur-S3" },
  ],
};

function inferScheduleDefaults(routeName: string, busNumber: string): { station: string; time: string; isShuttle: boolean } {
  const lower = routeName.toLowerCase();
  const isShuttle = lower.includes("shuttle") || busNumber.includes("-S");
  const firstSegment = routeName.split("-")[0]?.trim() || routeName;

  if (lower.includes("metro")) return { station: "Uttara North Metro", time: "Every 20m", isShuttle: true };
  if (lower.includes("college gate")) return { station: "Tongi College Gate", time: "Every 25m", isShuttle: true };
  if (lower.includes("azampur")) return { station: "Azampur Bus Stand", time: "Every 20m", isShuttle: true };
  if (lower.includes("mothijheel") || lower.includes("motijheel")) return { station: "Shapla Chottor", time: "06:40 AM", isShuttle: false };
  if (lower.includes("savar")) return { station: "Savar Bus Stand", time: "06:20 AM", isShuttle: false };
  if (lower.includes("chandura")) return { station: "Chandura", time: "06:30 AM", isShuttle: false };
  if (lower.includes("kallyanpur") || lower.includes("kalyanpur")) return { station: "Kalyanpur", time: "06:20 AM", isShuttle: false };
  if (lower.includes("azimpur") || lower.includes("new market")) return { station: "New Market / Azimpur", time: "06:40 AM", isShuttle: false };
  if (lower.includes("signboard")) return { station: "Signboard", time: "06:30 AM", isShuttle: false };
  if (lower.includes("rajendrapur")) return { station: "Rajendrapur", time: "06:30 AM", isShuttle: false };
  if (lower.includes("rampura")) return { station: "Rampura Bridge", time: "07:00 AM", isShuttle: false };
  if (lower.includes("kalshi") || lower.includes("kalsi")) return { station: "Kalshi / Mirpur", time: "07:05 AM", isShuttle: false };

  return { station: firstSegment, time: "06:45 AM", isShuttle };
}

function getStationsForRoute(route: BusRouteItem): RouteStationItem[] {
  const lower = route.route_name.toLowerCase();
  if (lower.includes("motijheel") || lower.includes("mothijheel")) return ROUTE_STATIONS_MAP.motijheel;
  if (lower.includes("metro")) return ROUTE_STATIONS_MAP.metro;
  if (lower.includes("college")) return ROUTE_STATIONS_MAP.college;
  if (lower.includes("azampur")) return ROUTE_STATIONS_MAP.azampur;

  const stops = route.route_name
    .split(/[-–,&]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.toLowerCase().includes("shuttle"));

  const normalizedStops = stops.length > 1 ? stops : [route.default_station, "Abdullahpur", "Kamarpara", ACTIVE_CAMPUS.campusGateLabel];
  return normalizedStops.map((stop, idx) => ({
    station: stop.toLowerCase() === "campus" ? ACTIVE_CAMPUS.campusGateLabel : stop,
    time: idx === 0 ? route.time : idx === normalizedStops.length - 1 ? "08:15 AM" : `+${idx * 15} min`,
    bus: route.bus_numbers.includes("S") ? route.bus_numbers : `BUS ${route.bus_numbers}`,
  }));
}

interface BusScheduleProps {
  theme?: "dark" | "light";
  onTrackRoute?: (stopName: string, busNo: string) => void;
}

export default function BusSchedule({ theme: propTheme, onTrackRoute }: BusScheduleProps) {
  const [routes, setRoutes] = useState<BusRouteItem[]>(DEFAULT_BUS_ROUTES);
  const [isLoadingRoutes, setIsLoadingRoutes] = useState(true);
  const [dataSource, setDataSource] = useState<"supabase" | "cached">("cached");
  const [categoryTab, setCategoryTab] = useState<"all" | "shuttles" | "city">("all");
  const [selectedRouteFilter, setSelectedRouteFilter] = useState("Show All");
  const [drilldownRoute, setDrilldownRoute] = useState<BusRouteItem | null>(null);
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [localTheme, setLocalTheme] = useState<"dark" | "light">(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("ubus_theme") as "dark" | "light") || "dark";
    }
    return "dark";
  });

  useEffect(() => {
    const handleThemeChange = (e: Event) => {
      const custom = e as CustomEvent<"dark" | "light">;
      if (custom.detail) setLocalTheme(custom.detail);
    };
    window.addEventListener("set-map-theme", handleThemeChange);
    window.addEventListener("set-app-theme", handleThemeChange);
    return () => {
      window.removeEventListener("set-map-theme", handleThemeChange);
      window.removeEventListener("set-app-theme", handleThemeChange);
    };
  }, []);

  // Hydrate directly from Supabase `routes` table
  useEffect(() => {
    let active = true;
    const loadRoutes = async () => {
      setIsLoadingRoutes(true);
      try {
        const { data, error } = await supabase
          .from("routes")
          .select("id, route_name, bus_number, route_color")
          .order("route_name", { ascending: true });

        if (!error && data && data.length > 0 && active) {
          const mapped: BusRouteItem[] = data.map((row) => {
            const busNum = String(row.bus_number || "").trim();
            const rName = String(row.route_name || "").trim();
            const inferred = inferScheduleDefaults(rName, busNum);
            return {
              id: String(row.id),
              route_name: rName,
              default_station: inferred.station,
              time: inferred.time,
              bus_numbers: busNum,
              route_color: row.route_color || "#facc15",
              is_shuttle: inferred.isShuttle,
            };
          });
          // Put shuttles first for quick access
          mapped.sort((a, b) => Number(Boolean(b.is_shuttle)) - Number(Boolean(a.is_shuttle)));
          setRoutes(mapped);
          setDataSource("supabase");
        }
      } catch (err) {
        console.warn("Could not hydrate routes from Supabase:", err);
      } finally {
        if (active) setIsLoadingRoutes(false);
      }
    };
    loadRoutes();
    return () => {
      active = false;
    };
  }, []);

  const handleSelectRouteFromFilter = (routeName: string) => {
    setSelectedRouteFilter(routeName);
    setIsFilterDropdownOpen(false);

    if (routeName !== "Show All") {
      const match = routes.find((r) =>
        r.route_name.toLowerCase().includes(routeName.toLowerCase())
      );
      if (match) setDrilldownRoute(match);
    } else {
      setDrilldownRoute(null);
    }
  };

  const handleTrackOnMap = (stopName: string, busNo: string) => {
    const firstBus = busNo.split(",")[0].trim();
    if (onTrackRoute) {
      onTrackRoute(stopName, firstBus);
    } else if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("ubus-track-route", { detail: { stopName, busNo: firstBus } })
      );
    }
  };

  const isLight = (propTheme || localTheme) === "light";

  const filteredRoutes = useMemo(() => {
    return routes.filter((r) => {
      const matchesCat =
        categoryTab === "all" ||
        (categoryTab === "shuttles" ? Boolean(r.is_shuttle) : !r.is_shuttle);
      const matchesFilter =
        selectedRouteFilter === "Show All" ||
        r.route_name.toLowerCase().includes(selectedRouteFilter.toLowerCase());
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        r.route_name.toLowerCase().includes(q) ||
        r.default_station.toLowerCase().includes(q) ||
        r.bus_numbers.toLowerCase().includes(q);
      return matchesCat && matchesFilter && matchesSearch;
    });
  }, [routes, categoryTab, selectedRouteFilter, searchQuery]);

  const currentStationsList = useMemo(
    () => (drilldownRoute ? getStationsForRoute(drilldownRoute) : []),
    [drilldownRoute]
  );

  return (
    <div
      className={`w-full max-w-3xl mx-auto py-4 sm:py-6 px-3 sm:px-4 font-sans transition-colors ${
        isLight ? "text-slate-900" : "text-white"
      }`}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className={`text-xl sm:text-2xl font-black tracking-tight ${isLight ? "text-slate-900" : "text-white"}`}>
              Bus Schedule
            </h1>
            <span
              className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                dataSource === "supabase"
                  ? isLight
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : "bg-emerald-950/50 border-emerald-700/50 text-emerald-300"
                  : isLight
                  ? "bg-slate-100 border-slate-200 text-slate-600"
                  : "bg-[#1c201a] border-[#2c3327] text-slate-300"
              }`}
            >
              {isLoadingRoutes ? "Syncing..." : dataSource === "supabase" ? `${routes.length} Live Routes` : "Offline Cache"}
            </span>
          </div>
          <p className={`text-xs mt-1 leading-relaxed ${isLight ? "text-slate-600" : "text-slate-400"}`}>
            Official {ACTIVE_CAMPUS.campusShortName} shuttles &amp; city bus corridors — tap any route to view pickup stops or track on the map.
          </p>
        </div>

        {/* Route Dropdown Filter */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
            className={`h-9 flex items-center gap-2 rounded-xl px-3.5 text-xs font-bold transition-all shadow-sm active:scale-95 border ${
              isLight
                ? "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800"
                : "bg-[#1b1e1a] hover:bg-[#252a23] border-[#2f352d] text-slate-200"
            }`}
          >
            <span className={isLight ? "text-slate-500" : "text-slate-400"}>Route</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#eab308]" />
            <span className="text-[#eab308] font-black max-w-[110px] truncate">{selectedRouteFilter}</span>
          </button>

          {isFilterDropdownOpen && (
            <div
              className={`absolute right-0 top-full mt-2 w-64 rounded-2xl p-2 shadow-2xl z-30 animate-in fade-in zoom-in-95 duration-150 max-h-72 overflow-y-auto custom-scrollbar border ${
                isLight
                  ? "bg-white/95 backdrop-blur-xl border-slate-200 text-slate-900 shadow-slate-900/10"
                  : "bg-[#161916]/95 backdrop-blur-xl border-[#262a25] text-white"
              }`}
            >
              <button
                type="button"
                onClick={() => handleSelectRouteFromFilter("Show All")}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                  isLight ? "hover:bg-slate-100 text-slate-900" : "hover:bg-white/10 text-white"
                }`}
              >
                Show All ({routes.length})
              </button>
              {routes.map((route) => (
                <button
                  type="button"
                  key={route.id}
                  onClick={() => handleSelectRouteFromFilter(route.route_name.split("-")[0].trim())}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors truncate ${
                    isLight
                      ? "hover:bg-slate-100 text-slate-700 hover:text-slate-900"
                      : "hover:bg-white/10 text-slate-300 hover:text-white"
                  }`}
                >
                  {route.route_name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Drilldown View */}
      {drilldownRoute ? (
        <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-200">
          <div
            className={`flex flex-wrap items-center justify-between gap-3 pb-3 border-b ${
              isLight ? "border-slate-200" : "border-[#242823]"
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setDrilldownRoute(null);
                setSelectedRouteFilter("Show All");
              }}
              className="h-9 px-3 rounded-xl flex items-center gap-1.5 text-xs font-black text-amber-600 dark:text-[#facc15] hover:bg-amber-500/10 transition-colors uppercase tracking-wider active:scale-95 shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Routes</span>
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <span className={`text-xs sm:text-sm font-black truncate ${isLight ? "text-slate-900" : "text-white"}`}>
                {drilldownRoute.route_name}
              </span>
              <button
                type="button"
                onClick={() => handleTrackOnMap(drilldownRoute.default_station, drilldownRoute.bus_numbers)}
                className="h-8 px-3 rounded-lg bg-[#facc15] hover:bg-[#eab308] text-black text-xs font-black flex items-center gap-1.5 shrink-0 shadow-sm active:scale-95 transition-all"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Track</span>
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {currentStationsList.map((st, i) => (
              <div
                key={i}
                className={`rounded-xl p-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 shadow-sm transition-all border ${
                  isLight
                    ? "bg-white border-slate-200 hover:border-slate-300"
                    : "bg-[#161916] border-[#262a25] hover:border-[#3d453a]"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-6 h-6 rounded-full bg-[#facc15]/15 border border-[#facc15]/40 text-amber-600 dark:text-[#facc15] text-[10px] font-black flex items-center justify-center shrink-0 tabular-nums">
                    {i + 1}
                  </div>
                  <div className="min-w-0">
                    <p className={`text-xs sm:text-sm font-bold leading-snug truncate ${isLight ? "text-slate-900" : "text-white"}`}>
                      {st.station}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div
                    className={`flex items-center gap-1.5 text-xs font-bold px-2.5 py-1.5 rounded-lg border tabular-nums ${
                      isLight
                        ? "bg-slate-100 text-slate-700 border-slate-200"
                        : "bg-[#1b1e1a] text-slate-200 border-[#2f352d]"
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 text-[#eab308]" />
                    <span>{st.time}</span>
                  </div>
                  <span className="text-xs font-black text-black bg-[#facc15] px-2.5 py-1.5 rounded-lg whitespace-nowrap">
                    {st.bus}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Category Filter + Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div
              className={`inline-flex p-1 rounded-xl border shrink-0 ${
                isLight ? "bg-slate-100 border-slate-200" : "bg-[#121410] border-[#262a25]"
              }`}
            >
              {(
                [
                  { id: "all", label: "All" },
                  { id: "shuttles", label: "Shuttles" },
                  { id: "city", label: "City Routes" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                    categoryTab === tab.id
                      ? "bg-[#facc15] text-black shadow-sm"
                      : isLight
                      ? "text-slate-600 hover:text-slate-900"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1">
              <input
                type="text"
                placeholder="Search route, station, or bus #..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full h-10 rounded-xl px-3.5 pl-9 text-xs outline-none transition-all border ${
                  isLight
                    ? "bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-slate-900"
                    : "bg-[#121410] border-[#262a25] text-white placeholder:text-slate-500 focus:border-[#facc15]"
                }`}
              />
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            </div>
          </div>

          {isLoadingRoutes ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs font-bold text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-[#facc15]" />
              <span>Loading campus routes...</span>
            </div>
          ) : filteredRoutes.length === 0 ? (
            <div
              className={`rounded-xl p-8 text-center border text-xs font-semibold ${
                isLight ? "bg-slate-50 border-slate-200 text-slate-600" : "bg-[#161916] border-[#262a25] text-slate-400"
              }`}
            >
              No matching routes found. Try another stop or bus number.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredRoutes.map((route) => (
                <div
                  key={route.id}
                  className={`rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-3 shadow-sm hover:shadow-md transition-all group border ${
                    isLight
                      ? "bg-white border-slate-200 hover:border-slate-300"
                      : "bg-[#161916] border-[#262a25] hover:border-[#3d453a]"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <span
                      className="w-1.5 self-stretch rounded-full shrink-0"
                      style={{ backgroundColor: route.route_color || "#facc15" }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3
                          className={`text-xs sm:text-sm font-black leading-snug truncate ${
                            isLight ? "text-slate-900" : "text-white"
                          }`}
                        >
                          {route.route_name}
                        </h3>
                        {route.is_shuttle && (
                          <span
                            className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded border ${
                              isLight
                                ? "bg-sky-50 border-sky-200 text-sky-700"
                                : "bg-sky-950/60 border-sky-700/50 text-sky-300"
                            }`}
                          >
                            Shuttle
                          </span>
                        )}
                      </div>
                      <p className={`text-xs mt-1 leading-snug truncate ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                        Pickup: <span className={`font-semibold ${isLight ? "text-slate-800" : "text-slate-200"}`}>{route.default_station}</span>
                        <span className="mx-1.5 opacity-40">•</span>
                        <span className="tabular-nums font-bold text-amber-600 dark:text-[#facc15]">{route.time}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`hidden sm:inline-flex items-center gap-1 text-xs font-black px-2.5 py-1.5 rounded-lg border ${
                        isLight
                          ? "bg-slate-100 border-slate-200 text-slate-800"
                          : "bg-[#1b1e1a] border-[#2f352d] text-[#facc15]"
                      }`}
                    >
                      <Bus className="w-3.5 h-3.5" />
                      <span>{route.bus_numbers}</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => handleTrackOnMap(route.default_station, route.bus_numbers)}
                      title="Focus this route on Live Map"
                      className={`h-9 px-3 rounded-lg text-xs font-black border transition-all active:scale-95 flex items-center gap-1 ${
                        isLight
                          ? "bg-[#111827] hover:bg-black text-white border-slate-900"
                          : "bg-[#facc15] hover:bg-[#eab308] text-black border-yellow-400"
                      }`}
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Track</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDrilldownRoute(route)}
                      className={`h-9 px-3 rounded-lg border font-bold text-xs transition-all active:scale-95 ${
                        isLight
                          ? "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200"
                          : "bg-[#1b1e1a] hover:bg-[#252a23] text-slate-200 border-[#2f352d]"
                      }`}
                    >
                      Stops →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
