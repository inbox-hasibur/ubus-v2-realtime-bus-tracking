# Project Backlog & Sprints

## Sprint 1 — Core Tracking & Schedules (Completed)
- [x] Next.js App Router + Tailwind CSS + Supabase client setup (`src/lib/supabase.ts`)
- [x] Leaflet map integration with custom bus number markers (`src/components/Map.tsx`)
- [x] Bus schedule viewer with route search & station drilldown (`src/components/BusSchedule.tsx`)
- [x] Class schedule manager with Add / Modify / Delete & notification toggle (`src/components/ClassSchedule.tsx`)
- [x] Admin route CRUD in Settings (`src/components/Settings.tsx`)

## Sprint 2 — v2.0 UI Overhaul & Dual Map Engine (Completed)
- [x] MapLibre GL 3D vector map engine (`src/components/MapLibreView.tsx`)
- [x] OSRM road routing, Overpass API stops & micro-segmented traffic (`src/lib/routing.ts`)
- [x] IoT telemetry endpoint for ESP32 GPS & ESP32-CAM YOLO (`src/app/api/traffic/route.ts`)
- [x] Dedicated Driver Cockpit route & component (`src/app/driver/page.tsx`, `src/components/DriverCockpit.tsx`)
- [x] Desktop dashboard + fullscreen mode + Light/Dark theme sync (`src/components/DesktopDashboard.tsx`)
- [x] Mobile floating search bar, bottom bus card, auth modal, notice board (`src/components/LocationSearchBar.tsx`, `BottomBusCard.tsx`, `AuthModal.tsx`, `NoticeBoardModal.tsx`)

## Sprint 3 — Documentation, Branding & Responsive Polish (Completed)
- [x] Merge `origin/main` (`v2.0.0`) into `upgrade`
- [x] Create `documentation/` suite (`ABOUT-PROJECT.md`, `BACKLOG.md`, `CHANGELOG.md`, `CODEBASE-MAP.md`, `FRONTEND-MAP.md`, `DEVELOPER_GUIDE.md`)
- [x] Create `AGENTS.md` with `upgrade` branch & commit message rules
- [x] Update `README.md` with custom `public/icon.svg` and 2% rounded `public/preview.png`
- [x] Replace default favicon with `src/app/icon.svg` & `src/app/layout.tsx` metadata
- [x] Fix mobile `100dvh` height, theme-aware mobile drawer/cards, live clock/date, and 720p fullscreen fit
- [x] Full-bleed edge-to-edge `DesktopDashboard`, elevated `TopNavbar`, and `MobileBottomNav` with raised center Track FAB
- [x] Fixed `MobileBottomNav` position, Guest/Auth state sync, minimal `LandingPage`, and reliable `Leaflet 2D` default
- [x] `Google Streets` default across all modes, grayed-out unavailable layers, CARTO GL 3D vector fix, and Gemini AI chatbot (`/api/chat`)
- [x] Fullscreen map overlap fix, extra map navigation controls, custom bot-smile icon, passwordless Student ID login & routine image scan (`/api/scan-schedule`)
- [x] Mobile standard unobstructed map view + desktop-aligned controls & fullscreen mode (`page.tsx`, `Map.tsx`)
- [x] Persistent mobile `MapView` (`ResizeObserver`), 1-row minimized `BottomBusCard`, and `z-[600]` `RightPanel` overlap fix
- [x] Theme-yellow rounded bus markers, bus-stand icon-only pins, and Bus 19 Abdullahpur default
- [x] Mobile live Time/Date header, `Departure` tab, dual `My Device`/`Bus Near Me` Track FAB, and compact mobile map pills
- [x] Unified always-maximized mobile map, icon-only right-stack Layer Studio, draggable `UBusChatbot`, and `z-[700]`+ drawers/modals
- [x] Fixed `fixed inset-x-0 top-[53px] bottom-[60px]` mobile map bounds and non-blurred kidney-bean Track dock
- [x] Decluttered mobile map: `2D/3D` in top header gap and icon-only Overpass `<Radio />` in right stack
- [x] Cleaned up `TopNavbar` & `DesktopDashboard` duplicate buttons, right-aligned theme toggle, and moved map controls into a Google-Maps-style right-side `<Layers />` popover (`Map.tsx`, `MapLibreView.tsx`)

## Sprint 4 — Live Data, Complex Jam Layer & Multi-Campus Engine (Completed)
- [x] Create multi-campus/organization configuration (`src/lib/campusConfig.ts`) for general-purpose portability
- [x] Build multi-source telemetry & ETA fusion engine (`src/lib/transitEngine.ts`): deduplicate `bus_locations`, tag freshness/confidence (`Driver/IoT Live`, `Rider Live`, `Schedule Est.`), and compute real corridor ETAs (remove hardcoded mock times)
- [x] Upgrade OSRM micro-segmentation (`src/lib/routing.ts`) with stop-dwell awareness, upstream jam ripple propagation, and crowd jam overlays
- [x] Hydrate `BusSchedule.tsx` directly from Supabase `routes` table (all 19 routes + Metro/College/Azampur shuttles) with `"Track on Map"` action
- [x] Persist `ClassSchedule.tsx` entries per student/user in Supabase `class_schedules` with day-of-week filter, live countdown, and departure reminder
- [x] Connect `NoticeBoardModal.tsx` to live crowd jam alerts, active shuttle updates, and campus transit notices

## Sprint 5 — Crowdsourced Rider GPS, Shake-to-Report & PWA (Completed)
- [x] Build `/api/crowd` ingestion + consensus endpoint and clean single-row `bus_locations` updates in `/api/traffic`
- [x] Add `QuickRideModal.tsx` + `useShakeDetector.ts` (`DeviceMotionEvent` shake popup + 1-tap button) for `"I'm On This Bus"` rider GPS sharing, seat occupancy reporting, jam reporting, and quick feedback
- [x] Add `LiveFleetBar` / shuttle status selector so riders can inspect & focus any active bus or shuttle in 1 tap
- [x] Add `public/manifest.json` and PWA metadata in `src/app/layout.tsx` for instant mobile home-screen installation

## Sprint 6 — Design Principles & Production Build Polish (Completed)
- [x] Apply the 8 design principles (*Emphasis, Contrast, Whitespace, Movement, Repetition, Proportion, Balance, Alignment*) plus typography (`Geist`, `tabular-nums`, clean `leading-*` line spacing) across all components and light/dark themes
- [x] Fix light-mode contrast regressions (`NoticeBoardModal.tsx`, `RightPanel.tsx`, `AuthModal.tsx`, `DesktopDashboard.tsx`, `DriverCockpit.tsx`, `Settings.tsx`)
- [x] Lock desktop fullscreen to viewport (`no footer bug`), move collapsible Navigation/Stats card to left with 90° capsule toggle, keep map controls on right edge, and declutter minimized desktop view
- [x] Redesign `DriverCockpit.tsx`, simplify Guest indicators (`<User />` + `Guest`), restore live weather + road stats pill, and add half-outside `-top-3` up-arrow sheet handle (`BottomBusCard.tsx`)
- [x] Remove multi-colored left bars in `BusSchedule.tsx`, vertically center desktop fullscreen left panel and right map control stack, and add `"Developed by Incode BD"` link (`https://incodebd.com`) at the bottom
- [x] Add swappable 2-mode (`Nav & ETA` ↔ vertical scrollable `Route Timeline`) experience across desktop panels (`DesktopDashboard.tsx` with 2-dot capsule switcher) and mobile bottom sheet (`BottomBusCard.tsx` + `RouteTimeline.tsx`)
- [x] Match timeline progress to brand Yellow/White theme and add sorted All-Buses tap grids (`Shuttles` first + `1 -> 32` / `32 -> 1`) via `"More"` modal in `RouteTimeline.tsx` and `QuickRideModal.tsx`
- [x] Orient `RouteTimeline.tsx` bottom-Start to top-Finish (Yellow travelled vs. dark/white untravelled milestones) and position non-blurred `"More"` / `"I'm On Bus"` bus pickers beside the panel
- [x] Unify `RouteTimeline` `"More"` trigger with `QuickRideModal` (`I'm On Bus`) as a size-matched side companion card on desktop (with bus list, Report Jam & Feedback tabs) and popup on mobile
- [x] Align desktop nav/sidebar icons and tab names with mobile (`Map`, `Departure`, `Classes`, `Driver App`, `Settings`) and set **`Route Timeline`** as default view
- [x] Unify navbar/toolbar control heights (`h-8`/`h-9 rounded-xl`), match `<Clock />` & `<Calendar />` across desktop/mobile, redesign `UBus Menu` drawer, and relocate & resize mobile `RightPanel` to slide from the left
- [x] Remove `Driver App` from main Desktop nav/sidebar (`Map`, `Departure`, `Classes`, `Settings`) and redesign `Settings.tsx` with a 3-Dashboard Role Slider (**`User` | `Driver` | `Admin`**) following Light/Dark design principles
- [x] Verify TypeScript (`tsc --noEmit`), ESLint (`npm run lint`), and Next.js production build (`npm run build`)

## Sprint 7 — Next Up (Pending)
- [ ] Add automated Playwright E2E and Vitest unit tests for `transitEngine.ts`, OSRM ripple segmentation, and schedule CRUD
- [ ] Add optional Supabase tables (`crowd_reports`, `notices`) with RLS policies for durable multi-instance serverless persistence
- [ ] Add background push/Web Notification reminders for class departure countdown alerts
