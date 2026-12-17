# CODEBASE-MAP

## 1. File Tree

```text
src/
├── app/
│   ├── layout.tsx              # Root HTML shell, Geist fonts, PWA manifest & viewport metadata
│   ├── globals.css             # Tailwind v4 @theme inline Geist font, scrollbars, bus & GPS markers
│   ├── icon.svg                # App SVG favicon
│   ├── page.tsx                # Main SPA router: TopNavbar + DesktopDashboard / Mobile Map + QuickRideModal
│   ├── driver/page.tsx         # Standalone /driver route wrapping DriverCockpit + theme toggle
│   ├── api/traffic/route.ts    # POST/GET telemetry ingestion (single-row bus_locations update per bus)
│   ├── api/crowd/route.ts      # POST/GET crowdsourced rider pings, seat reports, jam reports & feedback
│   ├── api/chat/route.ts       # POST Gemini-powered UBus AI Assistant endpoint (with local fallback)
│   └── api/scan-schedule/route.ts # POST Gemini Vision routine image OCR endpoint
├── components/
│   ├── TopNavbar.tsx           # Unified h-8 rounded-xl header, redesigned 2x2 grid menu drawer, theme toggle & auth triggers
│   ├── MobileBottomNav.tsx     # Mobile 5-slot bottom nav bar (Map, Departure, Track FAB, Classes, Settings)
│   ├── DesktopDashboard.tsx    # Full-bleed dashboard (Map, Departure, Classes, Settings, Support), Clock/Calendar icons, Route Timeline default
│   ├── LiveFleetBar.tsx        # Reusable fleet/shuttle strip component with source/freshness badges
│   ├── QuickRideModal.tsx      # Unified side-companion / mobile-popup card (All Buses grid + GPS sharing + Jam & Feedback tabs)
│   ├── Map.tsx                 # Dual-engine map wrapper (Leaflet 2D + MapLibre 3D), Google-style side Layers popover, crowd fusion
│   ├── MapLibreView.tsx        # MapLibre GL 3D vector renderer + fused fleet markers + shared layerControl slot
│   ├── RightPanel.tsx          # Compact left-sliding mobile Trip Route & Telemetry card bounded cleanly between search & bottom sheet
│   ├── LocationSearchBar.tsx   # Mobile top floating stop selector & navigation trigger
│   ├── BottomBusCard.tsx       # Mobile bottom floating card with swappable Summary / vertical scrollable RouteTimeline
│   ├── RouteTimeline.tsx       # Bottom-Start -> Top-Finish vertical timeline (Yellow/White-Dark milestones) + More trigger
│   ├── BusSchedule.tsx         # Hydrated Supabase route list, shuttle/city filter, stop drilldown & Map Track (clean borderless cards)
│   ├── ClassSchedule.tsx       # Supabase + localStorage student routine, day filter, live countdown & departure helper
│   ├── DriverCockpit.tsx       # Redesigned driver GPS & shuttle broadcaster, road incident & occupancy cockpit
│   ├── Settings.tsx            # Redesigned 3-Dashboard Slider (User Preferences | Driver Cockpit | Admin Control, Light/Dark synced)
│   ├── AuthModal.tsx           # Theme-aware Login / Sign-up modal (Supabase Auth + localStorage student_id)
│   ├── NoticeBoardModal.tsx    # Theme-aware Notice Board merging live /api/crowd jam alerts & campus notices
│   ├── LandingPage.tsx         # About & Team overview, /api/crowd connected contact form & Incode BD credit link
│   ├── UBusChatbot.tsx         # Draggable Gemini AI campus transit assistant widget
│   ├── DashboardUI.tsx         # Reusable PanelCard, InfoBlock, NavItem primitives
│   ├── Sidebar.tsx             # Legacy collapsible sidebar (superseded by DesktopDashboard)
│   └── StudentLogin.tsx        # Legacy student ID login component
├── hooks/
│   └── useShakeDetector.ts     # DeviceMotionEvent shake gesture detector for QuickRideModal
└── lib/
    ├── campusConfig.ts         # Centralized campus/organization config for multi-campus portability
    ├── transitEngine.ts        # Telemetry deduplication, rider/driver fusion, ETA, corridor timeline & sorted fleet catalog
    ├── supabase.ts             # Supabase client, isSupabaseConfigured, getCurrentUser, signOutUser
    ├── routing.ts              # KNOWN_STOPS, MAP_PROVIDERS, OSRM, Overpass, stop-dwell & ripple jam segmentation
    └── transitData.ts          # Legacy stop coordinates, Haversine distance & ETA helpers
```

---

## 2. Architecture

- **Entry Points**:
  - `/` → `src/app/page.tsx` (`App`)
  - `/driver` → `src/app/driver/page.tsx` (`DriverPage`)
  - `/api/traffic` → `src/app/api/traffic/route.ts` (`POST`, `GET`)
  - `/api/crowd` → `src/app/api/crowd/route.ts` (`POST`, `GET`)
  - `/api/chat` → `src/app/api/chat/route.ts` (`POST`)
  - `/api/scan-schedule` → `src/app/api/scan-schedule/route.ts` (`POST`)
- **Modules**:
  - **Shell & Navigation**: `TopNavbar`, `MobileBottomNav`, `DesktopDashboard`, `LandingPage`
  - **Geospatial & Telemetry**: `Map` (Leaflet), `MapLibreView` (MapLibre GL), `routing.ts` (OSRM + Overpass + Ripple Jam), `transitEngine.ts`, `campusConfig.ts`
  - **Transit, Crowd & Student Features**: `LiveFleetBar`, `QuickRideModal`, `useShakeDetector`, `BusSchedule`, `ClassSchedule`, `RightPanel`, `LocationSearchBar`, `BottomBusCard`, `UBusChatbot`
  - **Driver & Admin**: `DriverCockpit`, `Settings`, `AuthModal`, `NoticeBoardModal`
- **System Flow**:
  - Desktop (`md:`+): `TopNavbar` → `DesktopDashboard` (Sidebar + `Map` + Inline Trip Form, or Fullscreen Map overlay).
  - Mobile (`< md`): `TopNavbar` → Full-viewport `Map` + `LocationSearchBar` + `BottomBusCard` + slide-over `RightPanel`.
  - Cross-component signals use `window` `CustomEvent`s (`set-map-theme`, `set-app-theme`, `track-user`, `toggle-map-layer`, `user-location`).

---

## 3. Knowledge Graph

- `src/app/page.tsx`
  - imports: `TopNavbar`, `MobileBottomNav`, `LandingPage`, `DesktopDashboard`, `LocationSearchBar`, `BottomBusCard`, `BusSchedule`, `ClassSchedule`, `RightPanel`, `Settings`, `DriverCockpit`, `AuthModal`, `NoticeBoardModal`, `Map` (dynamic `ssr: false`), `supabase`, `routing.ts` (`fetchOSRMRoute`, `geocodeLocation`, `calculateDistanceKm`)
- `src/components/DesktopDashboard.tsx`
  - imports: `Map` (dynamic `ssr: false`), `BusSchedule`, `ClassSchedule`, `Settings`, `DriverCockpit`, `routing.ts` (`KNOWN_STOPS`, `RouteResult`, `KnownStop`), `supabase.ts` (`signOutUser`)
- `src/components/Map.tsx`
  - imports: `MapLibreView`, `supabase.ts` (`supabase`), `routing.ts` (`RouteResult`, `KNOWN_STOPS`, `MAP_PROVIDERS`, `fetchOverpassBusStops`)
- `src/components/RightPanel.tsx`
  - imports: `DashboardUI` (`PanelCard`, `InfoBlock`), `routing.ts` (`KNOWN_STOPS`)
- `src/components/BusSchedule.tsx`, `DriverCockpit.tsx`, `Settings.tsx`, `AuthModal.tsx`
  - import: `supabase.ts` (`supabase`)
- `src/app/api/traffic/route.ts`
  - imports: `supabase.ts` (`supabase`), `routing.ts` (`getTrafficStatus`)

---

## 4. Frontend Map

- **Pages**:
  - `src/app/page.tsx` (`App`): owns `activeTab`, `authModal`, `isNoticeBoardOpen`, `isMobileFullscreenMap`, `isRightPanelOpen`, `userCoords`, `startPoint`, `destination`, `navigationRoute`, `selectedBusNo`, `bottomBusData`, `journeyInfo`, `appTheme`.
  - `src/app/driver/page.tsx` (`DriverPage`): owns `theme` and renders `DriverCockpit`.
- **State & Persistence**:
  - `localStorage`: `ubus_theme` (`"dark" | "light"`), `student_id`, `user_display_name`.
  - `window` events: `set-map-theme`, `set-app-theme`, `track-user`, `toggle-map-layer`, `user-location`, `ubus-go-home`, `switch-map-engine`, `ubus-engine-changed`, `ubus-crowd-updated`, `ubus-track-route`, `ubus-focus-stop`, `ubus-open-quick-ride`, `ubus-open-notices`, `ubus-open-auth`, `ubus-set-shake`, `ubus-go-tab`.
- **CSS**:
  - `src/app/globals.css`: `@import "tailwindcss"`, `.bus-marker-badge`, `.bus-marker-pointer`, `.leaflet-interactive`, `.user-gps-marker`, `.user-pulse-ring`, `.user-dot`.
  - Tailwind CSS v4 inline utility classes across all components.

---

## 5. Backend Map

- **API Routes**:
  - `src/app/api/traffic/route.ts`: `POST` updates the latest `bus_locations` row per `bus_id` and returns traffic classification; `GET` returns API online status.
  - `src/app/api/crowd/route.ts`: `POST` handles `rider_ping`, `stop_rider_ping`, `seat_report`, `jam_report`, and `feedback` (mirroring GPS/occupancy to Supabase `bus_locations` / `buses` when present); `GET` returns active rider pings, seat reports, jam signals, and crowd notices.
- **Database (Supabase PostgreSQL)**:
  - `buses` — bus metadata (`id`, `bus_no`, `route_name`, `driver_number`, `status`)
  - `bus_locations` — live GPS (`id`, `bus_id`, `latitude`, `longitude`, `speed`, `updated_at`), subscribed via Supabase Realtime
  - `routes` — route schedules (`id`, `route_name`, `bus_number`, `route_color`), hydrated in `BusSchedule.tsx` and managed via CRUD in `Settings.tsx`
  - `class_schedules` — user class schedules (`id`, `course_name`, `class_day`, `class_time`, `room_no`, `user_id`), synced in `ClassSchedule.tsx`
  - `route_geometry` — polyline points + route color, queried in `Map.tsx`

---

## 6. Data Flow

1. **Navigation & Jam-Aware ETA**: User enters `startPoint`/`destination` → `page.tsx` `handleStartNavigation()` → `geocodeLocation()` + fused fleet telemetry + `crowdJams` → `fetchOSRMRoute()` (stop-dwell + ripple jam segmentation) → sets `navigationRoute`, `journeyInfo`, `bottomBusData` → `Map.tsx` / `MapLibreView.tsx` draws segmented route polyline.
2. **Multi-Source Bus Tracking**: ESP32 / `DriverCockpit` (`POST /api/traffic`) or Student Rider (`POST /api/crowd` `rider_ping`) → updates `bus_locations` & crowd store → `Map.tsx` fuses DB + rider pings + schedule estimates via `fuseFleetTelemetry()` and updates `LiveFleetBar` & map markers.
3. **Shake-to-Report & User GPS**: Shake phone (`useShakeDetector`) or tap `"I'm On Bus"` → `QuickRideModal` shares rider GPS, updates seats, or posts corridor jam alerts (`/api/crowd` + `NoticeBoardModal`). Click "Track Near Me" / Crosshair → dispatches `track-user` → `Map.tsx` / `MapLibreView.tsx` calls `navigator.geolocation` → dispatches `user-location`.

---

## 7. Change Impact

- **Critical Shared Files**:
  - `src/lib/routing.ts`: changing `RouteResult`, `KnownStop`, or `MAP_PROVIDERS` impacts `page.tsx`, `DesktopDashboard.tsx`, `Map.tsx`, `MapLibreView.tsx`, `RightPanel.tsx`, and `api/traffic/route.ts`.
  - `src/lib/supabase.ts`: changing client or auth helpers impacts `page.tsx`, `TopNavbar.tsx`, `DesktopDashboard.tsx`, `Map.tsx`, `BusSchedule.tsx`, `DriverCockpit.tsx`, `Settings.tsx`, and `api/traffic/route.ts`.
  - `src/components/Map.tsx`: changing `MapProps` or `BusLocationItem` impacts `page.tsx` and `DesktopDashboard.tsx`.
- **Verification**: `npx tsc --noEmit` (typecheck) and `npm run lint` / `npm run build`.
