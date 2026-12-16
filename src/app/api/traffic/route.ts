import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getTrafficStatus } from '@/lib/routing';

/**
 * UBus Traffic & YOLO Camera Data Ingestion Endpoint
 * Accepts live telemetry from ESP32 GPS module, Driver Cockpit, and ESP32-CAM YOLO inference.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { bus_no, latitude, longitude, speed, vehicle_count } = body;

    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      return NextResponse.json(
        { error: 'Valid latitude and longitude numbers are required' },
        { status: 400 }
      );
    }

    const currentSpeed = typeof speed === 'number' ? speed : 30;
    const count = typeof vehicle_count === 'number' ? vehicle_count : undefined;
    const traffic = getTrafficStatus(currentSpeed, count);
    const nowIso = new Date().toISOString();

    if (bus_no) {
      const { data: bus } = await supabase
        .from('buses')
        .select('id')
        .eq('bus_no', String(bus_no))
        .maybeSingle();

      if (bus?.id) {
        // Keep a single latest row per bus_id instead of appending duplicates
        const { data: existingRows } = await supabase
          .from('bus_locations')
          .select('id')
          .eq('bus_id', bus.id)
          .order('updated_at', { ascending: false })
          .limit(1);

        if (existingRows && existingRows.length > 0) {
          await supabase
            .from('bus_locations')
            .update({
              latitude,
              longitude,
              speed: currentSpeed,
              updated_at: nowIso,
            })
            .eq('id', existingRows[0].id);
        } else {
          await supabase.from('bus_locations').insert({
            bus_id: bus.id,
            latitude,
            longitude,
            speed: currentSpeed,
            updated_at: nowIso,
          });
        }
      }
    }

    return NextResponse.json({
      success: true,
      traffic_level: traffic.level,
      traffic_label: traffic.label,
      traffic_color: traffic.color,
      speed: currentSpeed,
      vehicle_count: count,
      timestamp: nowIso,
    });
  } catch (err: unknown) {
    console.error('API /api/traffic error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    status: 'online',
    description: 'UBus Real-Time Traffic & YOLO Camera API',
    sample_payload: {
      bus_no: '12',
      latitude: 23.8820,
      longitude: 90.4005,
      speed: 8.5,
      vehicle_count: 22,
    },
  });
}
