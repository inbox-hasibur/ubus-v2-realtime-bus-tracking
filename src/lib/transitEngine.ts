import { calculateDistanceKm, KNOWN_STOPS, KnownStop, CrowdJamSignal } from "@/lib/routing";

export type TelemetrySource = "driver" | "rider" | "estimated";
export type TelemetryConfidence = "live" | "recent" | "estimated";

export interface RawBusLocationRow {
  id?: string;
  bus_id?: string;
  latitude: number;
  longitude: number;
  speed: number;
  updated_at?: string | null;
  buses?: {
    bus_no?: string;
    route_name?: string;
    driver_number?: string;
    status?: string;
  } | null;
}

export interface RiderPingRecord {
  busNo: string;
  latitude: number;
  longitude: number;
  speed: number;
  updatedAt: string;
  sessionId: string;
}

export interface CrowdSeatRecord {
  busNo: string;
  occupancy: "seats_available" | "standing_only" | "full";
  updatedAt: string;
}

export interface CrowdNoticeItem {
  id: string;
  title: string;
  category: "service" | "alert" | "schedule" | "system";
  timestamp: string;
  message: string;
  badge: string;
  source: "crowd" | "system";
}

export interface FusedBusTelemetry {
  busNo: string;
  routeName: string;
  latitude: number;
  longitude: number;
  speed: number;
  occupancy: string;
  source: TelemetrySource;
  confidence: TelemetryConfidence;
  riderCount: number;
  updatedAt: string;
  freshnessLabel: string;
  nearestStopName: string;
}

interface CorridorPreset {
  busNo: string;
  routeName: string;
  waypoints: [number, number][];
}

const CORRIDOR_PRESETS: CorridorPreset[] = [
  {
    busNo: "19",
    routeName: "Abdullahpur - IUBAT Campus",
    waypoints: [
      [23.8920, 90.4020],
      [23.8895, 90.3945],
      [23.8860, 90.3870],
      [23.8808, 90.3832],
      [23.8759, 90.3795],
    ],
  },
  {
    busNo: "12",
    routeName: "Tongi - IUBAT Campus",
    waypoints: [
      [23.9005, 90.4005],
      [23.8950, 90.4020],
      [23.8920, 90.4020],
      [23.8860, 90.3870],
      [23.8759, 90.3795],
    ],
  },
  {
    busNo: "32",
    routeName: "Uttara - IUBAT Campus",
    waypoints: [
      [23.8680, 90.4010],
      [23.8745, 90.3980],
      [23.8835, 90.3910],
      [23.8759, 90.3795],
    ],
  },
  {
    busNo: "Metro-S1",
    routeName: "IUBAT - Metro Rail (Shuttle)",
    waypoints: [
      [23.8692, 90.3676],
      [23.8725, 90.3735],
      [23.8759, 90.3795],
    ],
  },
  {
    busNo: "College-S2",
    routeName: "IUBAT - College Gate (Shuttle)",
    waypoints: [
      [23.9065, 90.4008],
      [23.8950, 90.4015],
      [23.8860, 90.3870],
      [23.8759, 90.3795],
    ],
  },
  {
    busNo: "Azampur-S3",
    routeName: "IUBAT - Azampur (Shuttle)",
    waypoints: [
      [23.8680, 90.4010],
      [23.8745, 90.3980],
      [23.8810, 90.3895],
      [23.8759, 90.3795],
    ],
  },
];

export function findNearestKnownStop(lat: number, lng: number): { stop: KnownStop; distanceKm: number } {
  let closest = KNOWN_STOPS[0];
  let minDist = Infinity;
  for (const stop of KNOWN_STOPS) {
    const d = calculateDistanceKm(lat, lng, stop.coords[0], stop.coords[1]);
    if (d < minDist) {
      minDist = d;
      closest = stop;
    }
  }
  return { stop: closest, distanceKm: minDist };
}

function interpolateCorridorPoint(waypoints: [number, number][], phaseOffset: number, nowMs: number): [number, number] {
  if (waypoints.length === 0) return [23.8759, 90.3795];
  if (waypoints.length === 1) return waypoints[0];

  // Cycle slowly across the corridor every 24 minutes so estimated positions reflect schedule flow
  const cycleMs = 24 * 60 * 1000;
  const rawProgress = ((nowMs + phaseOffset * 180_000) % cycleMs) / cycleMs;
  const pingPong = rawProgress <= 0.5 ? rawProgress * 2 : (1 - rawProgress) * 2;
  const scaled = pingPong * (waypoints.length - 1);
  const idx = Math.min(waypoints.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const [lat1, lng1] = waypoints[idx];
  const [lat2, lng2] = waypoints[idx + 1];
  return [lat1 + (lat2 - lat1) * frac, lng1 + (lng2 - lng1) * frac];
}

export function formatFreshnessLabel(
  updatedAt: string | null | undefined,
  source: TelemetrySource,
  riderCount: number
): string {
  if (source === "estimated") return "Schedule Est.";
  const ts = updatedAt ? Date.parse(updatedAt) : NaN;
  if (Number.isNaN(ts)) return source === "rider" ? "Rider Live" : "Live GPS";

  const ageSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  const ageText =
    ageSec < 60
      ? `${ageSec}s ago`
      : ageSec < 3600
      ? `${Math.floor(ageSec / 60)}m ago`
      : `${Math.floor(ageSec / 3600)}h ago`;

  if (source === "rider") {
    return riderCount > 1 ? `${riderCount} riders • ${ageText}` : `Rider • ${ageText}`;
  }
  return `Live • ${ageText}`;
}

/**
 * Deduplicate raw Supabase `bus_locations` rows (keeping newest `updated_at` per bus),
 * merge active crowdsourced rider pings + seat reports, and annotate source/freshness.
 */
export function fuseFleetTelemetry(
  rawRows: RawBusLocationRow[] = [],
  riderPings: RiderPingRecord[] = [],
  seatReports: CrowdSeatRecord[] = [],
  nowMs: number = Date.now()
): FusedBusTelemetry[] {
  const LIVE_WINDOW_MS = 5 * 60 * 1000;
  const RECENT_WINDOW_MS = 20 * 60 * 1000;
  const RIDER_WINDOW_MS = 10 * 60 * 1000;

  // 1. Deduplicate DB rows by bus_no (keep most recent updated_at)
  const latestDbByBus = new Map<string, RawBusLocationRow>();
  for (const row of rawRows) {
    const busNo = row.buses?.bus_no?.trim();
    if (!busNo) continue;
    const prev = latestDbByBus.get(busNo);
    const curTs = row.updated_at ? Date.parse(row.updated_at) : 0;
    const prevTs = prev?.updated_at ? Date.parse(prev.updated_at) : 0;
    if (!prev || curTs >= prevTs) {
      latestDbByBus.set(busNo, row);
    }
  }

  // 2. Group active rider pings by busNo
  const pingsByBus = new Map<string, RiderPingRecord[]>();
  for (const ping of riderPings) {
    const ts = Date.parse(ping.updatedAt);
    if (Number.isNaN(ts) || nowMs - ts > RIDER_WINDOW_MS) continue;
    const list = pingsByBus.get(ping.busNo) || [];
    list.push(ping);
    pingsByBus.set(ping.busNo, list);
  }

  // 3. Map latest seat report per bus
  const seatByBus = new Map<string, CrowdSeatRecord>();
  for (const rep of seatReports) {
    const prev = seatByBus.get(rep.busNo);
    if (!prev || Date.parse(rep.updatedAt) >= Date.parse(prev.updatedAt)) {
      seatByBus.set(rep.busNo, rep);
    }
  }

  // 4. Union of preset fleet + DB buses + rider buses
  const busNumbers = new Set<string>([
    ...CORRIDOR_PRESETS.map((p) => p.busNo),
    ...latestDbByBus.keys(),
    ...pingsByBus.keys(),
  ]);

  const result: FusedBusTelemetry[] = [];
  let presetIndex = 0;

  for (const busNo of busNumbers) {
    const dbRow = latestDbByBus.get(busNo);
    const activePings = pingsByBus.get(busNo) || [];
    const seatRep = seatByBus.get(busNo);
    const preset = CORRIDOR_PRESETS.find((p) => p.busNo === busNo);
    const routeName = dbRow?.buses?.route_name || preset?.routeName || "Campus Route";

    let latitude = dbRow?.latitude ?? 23.8820;
    let longitude = dbRow?.longitude ?? 90.3850;
    let speed = dbRow?.speed ?? 28;
    let source: TelemetrySource = "estimated";
    let confidence: TelemetryConfidence = "estimated";
    let updatedAt = dbRow?.updated_at || new Date(nowMs).toISOString();
    let riderCount = 0;

    if (activePings.length > 0) {
      // Deduplicate by sessionId keeping newest ping per rider
      const bySession = new Map<string, RiderPingRecord>();
      for (const p of activePings) {
        const prev = bySession.get(p.sessionId);
        if (!prev || Date.parse(p.updatedAt) >= Date.parse(prev.updatedAt)) {
          bySession.set(p.sessionId, p);
        }
      }
      const uniquePings = Array.from(bySession.values());
      riderCount = uniquePings.length;
      latitude = uniquePings.reduce((s, p) => s + p.latitude, 0) / uniquePings.length;
      longitude = uniquePings.reduce((s, p) => s + p.longitude, 0) / uniquePings.length;
      speed = Math.round(uniquePings.reduce((s, p) => s + (p.speed || 26), 0) / uniquePings.length);
      updatedAt = uniquePings
        .map((p) => p.updatedAt)
        .sort()
        .slice(-1)[0];
      source = "rider";
      confidence = "live";
    } else if (dbRow?.updated_at) {
      const ageMs = nowMs - Date.parse(dbRow.updated_at);
      if (!Number.isNaN(ageMs) && ageMs <= LIVE_WINDOW_MS) {
        source = "driver";
        confidence = "live";
      } else if (!Number.isNaN(ageMs) && ageMs <= RECENT_WINDOW_MS) {
        source = "driver";
        confidence = "recent";
      } else if (preset) {
        const [estLat, estLng] = interpolateCorridorPoint(preset.waypoints, presetIndex, nowMs);
        latitude = estLat;
        longitude = estLng;
        speed = 26;
        source = "estimated";
        confidence = "estimated";
        updatedAt = new Date(nowMs).toISOString();
      }
    } else if (preset) {
      const [estLat, estLng] = interpolateCorridorPoint(preset.waypoints, presetIndex, nowMs);
      latitude = estLat;
      longitude = estLng;
      speed = 26;
      source = "estimated";
      confidence = "estimated";
      updatedAt = new Date(nowMs).toISOString();
    }

    presetIndex += 1;
    const occupancy = seatRep?.occupancy || dbRow?.buses?.driver_number || "seats_available";
    const nearest = findNearestKnownStop(latitude, longitude);

    result.push({
      busNo,
      routeName,
      latitude,
      longitude,
      speed,
      occupancy,
      source,
      confidence,
      riderCount,
      updatedAt,
      freshnessLabel: formatFreshnessLabel(updatedAt, source, riderCount),
      nearestStopName: nearest.stop.name.split("(")[0].trim(),
    });
  }

  // Sort live buses first, then shuttles, then numeric
  const weight = (b: FusedBusTelemetry) => (b.confidence === "live" ? 0 : b.confidence === "recent" ? 1 : 2);
  return result.sort((a, b) => weight(a) - weight(b) || a.busNo.localeCompare(b.busNo));
}

export function formatMinutesAsClock(minutes: number): string {
  const safeMin = Math.max(1, Math.round(minutes));
  if (safeMin >= 60) {
    const hrs = Math.floor(safeMin / 60);
    const rem = safeMin % 60;
    return `${String(hrs).padStart(2, "0")}:${String(rem).padStart(2, "0")} H`;
  }
  return `${String(safeMin).padStart(2, "0")} MIN`;
}

export function computeRealJourneyMetrics(
  startCoords: [number, number],
  destCoords: [number, number],
  fleet: FusedBusTelemetry[],
  crowdJams: CrowdJamSignal[] = [],
  preferredBusNo?: string | null
) {
  const activeBus =
    (preferredBusNo && fleet.find((b) => b.busNo === preferredBusNo)) ||
    fleet.reduce<FusedBusTelemetry | null>((best, cur) => {
      if (!best) return cur;
      const dCur = calculateDistanceKm(startCoords[0], startCoords[1], cur.latitude, cur.longitude);
      const dBest = calculateDistanceKm(startCoords[0], startCoords[1], best.latitude, best.longitude);
      return dCur < dBest ? cur : best;
    }, null);

  const busDistToStartKm = activeBus
    ? calculateDistanceKm(activeBus.latitude, activeBus.longitude, startCoords[0], startCoords[1])
    : 2.1;
  const corridorSpeed = Math.max(12, activeBus?.speed || 26);
  const jamPenaltyFactor = crowdJams.some((j) => j.level === "congested")
    ? 1.45
    : crowdJams.some((j) => j.level === "moderate")
    ? 1.2
    : 1.0;

  const roadFactor = 1.25;
  const etaToPickupMin = Math.max(2, Math.round(((busDistToStartKm * roadFactor) / corridorSpeed) * 60 * jamPenaltyFactor));

  const tripDistKm = calculateDistanceKm(startCoords[0], startCoords[1], destCoords[0], destCoords[1]);
  const totalTripMin = Math.max(3, Math.round(((tripDistKm * roadFactor) / corridorSpeed) * 60 * jamPenaltyFactor));

  const nearestToBus = activeBus
    ? findNearestKnownStop(activeBus.latitude, activeBus.longitude).stop.name
    : "Abdullahpur Bus Stand";

  const nearestToStart = findNearestKnownStop(startCoords[0], startCoords[1]).stop.name;

  return {
    activeBus,
    busDistToStartKm,
    etaToPickupMin,
    totalTripMin,
    nearestToBus,
    nearestToStart,
  };
}
