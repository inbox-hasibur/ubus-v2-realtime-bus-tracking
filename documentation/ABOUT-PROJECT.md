# About UBUS V2

## 1. Concept
**UBUS V2** is a real-time university shuttle and campus bus tracking web application (pre-configured for IUBAT and designed for multi-campus/organization deployment). It delivers immediate, practical accuracy for students without waiting on proprietary hardware rollouts by fusing **crowdsourced rider GPS ("I'm On This Bus")**, **driver telemetry (`/driver`)**, **IoT ESP32/YOLO feeds (`/api/traffic`)**, and **schedule-anchored corridor estimation** alongside OSRM road routing, ripple-aware traffic jam layers, live timetables, and student class routines.

## 2. Core Strategy & Architecture Pillars
- **Multi-Source Live Telemetry Fusion**: Combines active Driver/IoT GPS, opt-in Student Rider GPS co-movement pings, and schedule-based position estimation, each tagged with clear source and freshness confidence (`Live GPS`, `Rider Live`, `Schedule Est.`).
- **Complex Traffic Jam Layer & Ripple Estimation**: Micro-segments OSRM corridors with stop-dwell awareness (distinguishing scheduled station stops from mid-corridor jams), backward yellow ripple propagation, and crowd-reported jam overlays for accurate ETAs.
- **Shake-to-Report & Instant Crowd Signals**: `DeviceMotionEvent` shake detection (and 1-tap quick trigger) opens a fast check-in sheet so riders can share bus GPS, seat availability (`Seats Open`, `Standing`, `Bus Full`), road jams, or UX feedback.
- **Installable PWA & General-Purpose Config**: Centralized `campusConfig.ts` + web app manifest (`manifest.json`) enables instant home-screen installation across Android/iOS without app-store delays and easy white-label rollout to other campuses or bus fleets.

## 3. Tech Stack
- **Framework**: Next.js 16.1.1 (App Router, Turbopack), React 19.2.3
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4 (`@tailwindcss/postcss`), `clsx`, `tailwind-merge`, `lucide-react`
- **Database & Realtime**: Supabase (`@supabase/supabase-js` 2.90.0 — PostgreSQL, Realtime WebSockets, Auth)
- **Map Engines**:
  - **MapLibre GL** (`maplibre-gl` 6.15.0) — 3D vector maps
  - **Leaflet** (`leaflet` 1.9.4, `react-leaflet` 5.0.0) — 2D raster maps (Google Streets, Satellite, Terrain, OSM)
- **Routing & Geodata**: OSRM (turn-by-turn road paths), Overpass API (live bus stop discovery)
- **Telemetry & AI APIs**: `/api/traffic`, `/api/crowd`, `/api/chat`, `/api/scan-schedule`

## 4. Architecture Overview
- **Client-First App Router**: `src/app/page.tsx` acts as the main viewport router, rendering `DesktopDashboard` on `md:`+ screens and a fullscreen map + floating `LocationSearchBar` / `BottomBusCard` on mobile (`< md`).
- **Dedicated Driver Route**: `src/app/driver/page.tsx` renders `DriverCockpit` for live driver GPS broadcasting.
- **Event-Driven Map & Theme Sync**: Components communicate cross-tree via `window` `CustomEvent`s (`set-map-theme`, `set-app-theme`, `track-user`, `toggle-map-layer`, `user-location`, `ubus-go-home`, `switch-map-engine`, `ubus-engine-changed`).
- **Realtime Data Layer**: `Map.tsx` and `MapLibreView.tsx` subscribe to Supabase `bus_locations` and merge live crowd state from `/api/crowd`; `BusSchedule.tsx` and `Settings.tsx` sync with Supabase `routes`; `ClassSchedule.tsx` syncs with `class_schedules`.

## 4. File Tree
```text
ubus-v2-realtime-bus-tracking/
├── AGENTS.md
├── README.md
├── .env.example
├── .gitignore
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tailwind.config.ts
├── tsconfig.json
├── documentation/
│   ├── ABOUT-PROJECT.md
│   ├── BACKLOG.md
│   ├── CHANGELOG.md
│   ├── CODEBASE-MAP.md
│   ├── DEVELOPER_GUIDE.md
│   └── FRONTEND-MAP.md
├── public/
│   ├── icon.svg
│   ├── preview.png
│   └── ... (default svg assets)
└── src/
    ├── app/
    │   ├── api/traffic/route.ts
    │   ├── driver/page.tsx
    │   ├── globals.css
    │   ├── icon.svg
    │   ├── layout.tsx
    │   └── page.tsx
    ├── components/
    │   ├── AuthModal.tsx
    │   ├── BottomBusCard.tsx
    │   ├── BusSchedule.tsx
    │   ├── ClassSchedule.tsx
    │   ├── DashboardUI.tsx
    │   ├── DesktopDashboard.tsx
    │   ├── DriverCockpit.tsx
    │   ├── LandingPage.tsx
    │   ├── LocationSearchBar.tsx
    │   ├── Map.tsx
    │   ├── MapLibreView.tsx
    │   ├── NoticeBoardModal.tsx
    │   ├── RightPanel.tsx
    │   ├── Settings.tsx
    │   ├── Sidebar.tsx
    │   ├── StudentLogin.tsx
    │   └── TopNavbar.tsx
    └── lib/
        ├── routing.ts
        ├── supabase.ts
        └── transitData.ts
```
