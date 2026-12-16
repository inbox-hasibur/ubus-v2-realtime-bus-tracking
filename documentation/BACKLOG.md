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

## Sprint 4 — Next Up (Pending)
- [ ] Hydrate `BusSchedule.tsx` directly from Supabase `routes` table instead of `DEFAULT_BUS_ROUTES` fallback
- [ ] Persist `ClassSchedule.tsx` entries per authenticated student in Supabase
- [ ] Connect `NoticeBoardModal.tsx` to a live `notices` Supabase table
- [ ] Fix OneDrive/Windows `maplibre-gl.css` Turbopack build or verify production build in CI
- [ ] Add automated E2E / component tests for routing and schedule CRUD
