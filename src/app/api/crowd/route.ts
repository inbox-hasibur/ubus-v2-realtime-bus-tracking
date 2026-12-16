import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import type { CrowdJamSignal } from '@/lib/routing';
import type { RiderPingRecord, CrowdSeatRecord, CrowdNoticeItem } from '@/lib/transitEngine';

/**
 * Crowdsourced Rider GPS, Seat Reports, Corridor Jam Signals & Quick Feedback API
 * Maintains active short-lived crowd state on the server and mirrors updates to Supabase
 * when matching fleet rows exist so Realtime subscribers update immediately.
 */

interface CrowdStore {
  riderPings: RiderPingRecord[];
  seatReports: CrowdSeatRecord[];
  jamReports: (CrowdJamSignal & { id: string; note?: string })[];
  notices: CrowdNoticeItem[];
  feedbackCount: number;
}

const globalForCrowd = globalThis as unknown as { __ubusCrowdStore?: CrowdStore };

function getStore(): CrowdStore {
  if (!globalForCrowd.__ubusCrowdStore) {
    globalForCrowd.__ubusCrowdStore = {
      riderPings: [],
      seatReports: [],
      jamReports: [],
      notices: [],
      feedbackCount: 0,
    };
  }
  const store = globalForCrowd.__ubusCrowdStore;
  const now = Date.now();
  // Expire rider pings after 10 min, seat reports after 20 min, jam reports after 30 min
  store.riderPings = store.riderPings.filter((p) => now - Date.parse(p.updatedAt) <= 10 * 60 * 1000);
  store.seatReports = store.seatReports.filter((s) => now - Date.parse(s.updatedAt) <= 20 * 60 * 1000);
  store.jamReports = store.jamReports.filter(
    (j) => !j.updatedAt || now - Date.parse(j.updatedAt) <= 30 * 60 * 1000
  );
  return store;
}

export async function GET() {
  const store = getStore();
  return NextResponse.json({
    riderPings: store.riderPings,
    seatReports: store.seatReports,
    jamReports: store.jamReports,
    notices: store.notices.slice(0, 10),
    feedbackCount: store.feedbackCount,
    serverTime: new Date().toISOString(),
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = String(body?.action || '');
    const store = getStore();
    const nowIso = new Date().toISOString();

    if (action === 'rider_ping') {
      const busNo = String(body?.bus_no || '').trim();
      const latitude = Number(body?.latitude);
      const longitude = Number(body?.longitude);
      const speed = Number.isFinite(Number(body?.speed)) ? Number(body.speed) : 26;
      const sessionId = String(body?.session_id || 'anon-rider');

      if (!busNo || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        return NextResponse.json({ error: 'bus_no, latitude, and longitude are required' }, { status: 400 });
      }

      store.riderPings = store.riderPings.filter(
        (p) => !(p.sessionId === sessionId && p.busNo === busNo)
      );
      store.riderPings.push({
        busNo,
        latitude,
        longitude,
        speed,
        sessionId,
        updatedAt: nowIso,
      });

      // Mirror to Supabase bus_locations if the bus exists in `buses`
      const { data: bus } = await supabase
        .from('buses')
        .select('id')
        .eq('bus_no', busNo)
        .maybeSingle();

      if (bus?.id) {
        const { data: existing } = await supabase
          .from('bus_locations')
          .select('id')
          .eq('bus_id', bus.id)
          .order('updated_at', { ascending: false })
          .limit(1);

        if (existing && existing.length > 0) {
          await supabase
            .from('bus_locations')
            .update({ latitude, longitude, speed, updated_at: nowIso })
            .eq('id', existing[0].id);
        } else {
          await supabase
            .from('bus_locations')
            .insert({ bus_id: bus.id, latitude, longitude, speed, updated_at: nowIso });
        }
      }

      return NextResponse.json({ success: true, activeRiders: store.riderPings.length });
    }

    if (action === 'stop_rider_ping') {
      const sessionId = String(body?.session_id || '');
      const busNo = body?.bus_no ? String(body.bus_no) : null;
      store.riderPings = store.riderPings.filter(
        (p) => !(p.sessionId === sessionId && (!busNo || p.busNo === busNo))
      );
      return NextResponse.json({ success: true });
    }

    if (action === 'seat_report') {
      const busNo = String(body?.bus_no || '').trim();
      const occupancy = body?.occupancy as CrowdSeatRecord['occupancy'];
      if (!busNo || !['seats_available', 'standing_only', 'full'].includes(occupancy)) {
        return NextResponse.json({ error: 'Valid bus_no and occupancy required' }, { status: 400 });
      }

      store.seatReports = store.seatReports.filter((s) => s.busNo !== busNo);
      store.seatReports.push({ busNo, occupancy, updatedAt: nowIso });

      // Mirror occupancy to buses.driver_number when row exists
      await supabase.from('buses').update({ driver_number: occupancy }).eq('bus_no', busNo);

      return NextResponse.json({ success: true });
    }

    if (action === 'jam_report') {
      const stopName = String(body?.stop_name || 'Campus Corridor').trim();
      const latitude = Number(body?.latitude);
      const longitude = Number(body?.longitude);
      const level = (body?.level || 'congested') as CrowdJamSignal['level'];
      const note = typeof body?.note === 'string' ? body.note.trim() : '';

      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        return NextResponse.json({ error: 'Valid stop coordinates required' }, { status: 400 });
      }

      const id = `jam-${Date.now()}`;
      store.jamReports = store.jamReports.filter((j) => j.stopName !== stopName);
      store.jamReports.push({
        id,
        stopName,
        latitude,
        longitude,
        level,
        note,
        updatedAt: nowIso,
      });

      if (level !== 'smooth') {
        store.notices.unshift({
          id,
          title: `${level === 'congested' ? 'Heavy Jam' : 'Slow Traffic'} near ${stopName}`,
          category: 'alert',
          timestamp: 'Just now',
          message:
            note ||
            `Reported by an active student rider on the corridor. ETAs have been adjusted automatically.`,
          badge: level === 'congested' ? 'CROWD JAM' : 'SLOW FLOW',
          source: 'crowd',
        });
        store.notices = store.notices.slice(0, 12);
      }

      return NextResponse.json({ success: true, jamReports: store.jamReports });
    }

    if (action === 'feedback') {
      const message = String(body?.message || '').trim();
      const category = String(body?.category || 'Feedback').trim();
      if (!message) {
        return NextResponse.json({ error: 'Feedback message is required' }, { status: 400 });
      }
      store.feedbackCount += 1;
      return NextResponse.json({ success: true, feedbackCount: store.feedbackCount, category });
    }

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (err) {
    console.error('API /api/crowd error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
