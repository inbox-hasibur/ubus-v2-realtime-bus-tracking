# Changelog

All notable changes to **UBUS V2** are documented in this file.

## [2.2.1] - 2026-12-18

### Changed
- **Cleaned Up Main Navigation (`TopNavbar.tsx`, `DesktopDashboard.tsx`)**: Removed `Driver App` from the Desktop navbar, left sidebar, Fullscreen dropdown, and `UBus Menu` `2x2` grid (`Map`, `Departure`, `Classes`, `Settings`) so Desktop navigation aligns cleanly with Mobile bottom navigation.
- **Redesigned `Settings` with 3-Dashboard Slider (`Settings.tsx`, `page.tsx`)**: Rebuilt `Settings` following UBus design principles and Light/Dark theme parity with a swipeable **`User` | `Driver` | `Admin`** role slider — offering a practical **User** preferences hub (Account, Theme, 2D/3D Map Engine, Shake-to-Report, Quick Rider Shortcuts), an embedded **Driver** GPS Telemetry Cockpit (`DriverCockpit`), and a Light/Dark theme-synced **Admin** Portal (Hardware/YOLO Simulator, Supabase Route CRUD, Emergency Broadcasts).

## [2.2.0] - 2026-12-17

### Changed
- **Unified Design System & Nav Control Sizing (`TopNavbar.tsx`, `page.tsx`, `DesktopDashboard.tsx`)**: Standardized every navbar and toolbar pill/button to uniform **`h-8 rounded-xl`** (`TopNavbar` & Mobile bar) and **`h-9 rounded-xl`** (Desktop subheader/fullscreen), fixing mismatched capsule vs. curved-rectangle heights & radii.
- **Redesigned `UBus Menu` Drawer (`TopNavbar.tsx`)**: Replaced stacked full-width banners with a clean `2x2` icon tile grid (`Map`, `Departure`, `Classes`, `Driver App`), structured list rows (`Notices`, `Appearance Mode`, `About & Team`, `Settings`), and aligned account footer.
- **Synchronized Time & Date Icons (`DesktopDashboard.tsx`, `page.tsx`)**: Added `<Clock />` and `<Calendar />` icons to standard desktop subheader pills and unified `<Clock />` to match `<Calendar />` in subtle neutral slate color (`text-slate-500` / `text-slate-400`) across all views.
- **Mobile Left-Side Compact `RightPanel` (`page.tsx`, `RightPanel.tsx`, `QuickRideModal.tsx`)**: Moved the `<SlidersHorizontal />` Trip toggle button to the left of `<Clock />` in the mobile top bar, and converted `RightPanel` into a sleek left-sliding floating card (`top-[90px]`, `max-h-[calc(100%-174px)]`) matching `QuickRideModal` proportions with zero top or bottom overlap.

## [2.1.9] - 2026-12-16

### Changed
- **Unified Mobile & Desktop Navigation Names & Icons (`TopNavbar.tsx`, `DesktopDashboard.tsx`)**: Aligned Desktop header links, sidebar menu items, icons, and Fullscreen dropdown names with Mobile bottom nav (`Map`, `Departure`, `Classes`, `Driver App`, `Settings`).
- **Default View Set to `Route Timeline` (`DesktopDashboard.tsx`, `BottomBusCard.tsx`)**: Switched default active view across Desktop Fullscreen, Desktop Standard, and Mobile expandable card to **`Route Timeline`** first (`Nav & ETA` / `Summary` accessible via tab or swipe).

## [2.1.8] - 2026-12-16

### Changed
- **Unified Companion `"I'm On Bus"` & `"More"` Panel (`QuickRideModal.tsx`, `RouteTimeline.tsx`, `DesktopDashboard.tsx`, `page.tsx`)**: Unified **`More`** in `RouteTimeline` and **`I'm On Bus`** so both toggle the same sleek companion panel on desktop — automatically matching the width, height, and vertical position directly beside the left fullscreen panel (or beside the standard right panel) with zero blur, live bus-switching on tap, `Report Jam`, `Feedback`, swipeable sliders, and centered popup mode on mobile.

## [2.1.7] - 2026-12-16

### Changed
- **Bottom-Start to Top-Finish Milestone Direction (`RouteTimeline.tsx`)**: Reversed timeline flow so route **Start** sits at the bottom and climbs upward to **Finish** at the top, showing **Travelled** segments & timestamps in Yellow (`#facc15` / `#eab308`) and **Untravelled** segments as crisp dark/white milestone rings & tracks (`white/25` / `slate-300`), while auto-centering the active bus inside the scroll viewport.
- **Non-Blurred Side-Anchored Bus Pickers (`RouteTimeline.tsx`, `QuickRideModal.tsx`, `DesktopDashboard.tsx`, `BottomBusCard.tsx`)**: Removed backdrop blur and full-screen dimming; clicking **`More`** now floats the sorted `All Buses & Shuttles` card directly beside the active panel over the unblurred map, and `QuickRideModal` docks cleanly without blurring the map.

## [2.1.6] - 2026-12-16

### Changed
- **Theme-Matched Timeline Progress (`RouteTimeline.tsx`)**: Replaced clashing green progress bars/dots/timestamps with signature UBus Yellow (`#facc15` / amber) for completed & active segments and crisp White/Slate (`white/25`, `slate-300`) for remaining stops across Dark and Light modes.
- **Complete Sorted All-Bus Catalog & `"More"` Picker Modal (`transitEngine.ts`, `RouteTimeline.tsx`, `QuickRideModal.tsx`)**: Replaced overflowing horizontal bus chips with 3 clean non-clipping quick chips + a **`More`** button that opens a portal-centered **All Buses & Shuttles** tap grid (`Metro-S1`, `College-S2`, `Azampur-S3` shuttles first, followed by all route buses `1 -> 32` with `Asc / Desc` toggle), and upgraded `QuickRideModal` (`I'm On Bus`) to use the same complete sorted tap grid.

## [2.1.5] - 2026-12-16

### Added
- **Live Vertical Route Progression Timeline (`RouteTimeline.tsx`, `transitEngine.ts`)**: Added `buildLiveRouteTimeline()` and shared `<RouteTimeline />` UI showing chronological station sequence, live arrival/departure clock times (`Arr | Dep`), passed vs. upcoming green/gray track indicators, active moving bus pin, Pickup/Drop/Jam badges, bus/shuttle switcher pills, and click-to-focus map navigation (`ubus-focus-stop` in both `Map.tsx` and `MapLibreView.tsx`).
- **Swappable View Modes (`DesktopDashboard.tsx`, `BottomBusCard.tsx`)**: Added 2-option swappable (`Nav & ETA` ↔ `Route Timeline`) tabs and touch swipe support inside both desktop fullscreen left card (with 2 interactive swapper indicator dots on the 90° capsule toggle), standard desktop right panel, and mobile expandable `BottomBusCard` (vertical scrollable timeline inside `max-h-[38dvh]`).

## [2.1.4] - 2026-12-16

### Changed
- **Bus Schedule Visual Cleanup (`BusSchedule.tsx`)**: Removed the multi-colored left vertical indicator bars from route schedule cards for a cleaner, uniform layout.
- **Incode BD Developer Credit (`src/app/page.tsx`, `LandingPage.tsx`)**: Added `"Developed by Incode BD"` with a clickable external redirect link to `https://incodebd.com` in the site footer and About bottom section.
- **Vertically Centered Floating Map Controls & Fullscreen Panel (`DesktopDashboard.tsx`, `Map.tsx`, `MapLibreView.tsx`)**: Vertically centered the left collapsible Navigation & Stats card (`top-1/2 -translate-y-1/2`) in desktop fullscreen and vertically centered the right-side map control stack (`md:top-1/2 md:-translate-y-1/2`) across both `Leaflet 2D` and `MapLibre 3D` renderers while keeping top/bottom action buttons clear.

## [2.1.3] - 2026-12-16

### Changed
- **Driver Cockpit Redesign (`DriverCockpit.tsx`)**: Redesigned the Driver Cockpit with a clean command header (including `Metro-S1`, `College-S2`, `Azampur-S3` shuttles), broadcast session card with `Device GPS` / `Corridor Fallback` badge, live `/api/crowd` mirroring for shuttles, 1-tap road condition broadcasts (`Heavy Jam`, `Slow Traffic`, `Rain Delay`, `Road Diversion`), dynamic per-route checkpoints, and full Light/Dark theme contrast.
- **Guest Badge & Restored Weather + Road Stats (`DesktopDashboard.tsx`)**: Replaced the redundant `Guest • Sign in` and sidebar `Sign In` buttons with a clean standard `<User />` + `Guest` badge (top-right subheader & bottom-left sidebar), and restored the live weather + road stats pill (`🌤️ 28°C Dhaka • Clear Roads` synced with Open-Meteo + corridor traffic).
- **Mobile Sheet Up-Arrow Handle (`BottomBusCard.tsx`)**: Replaced the flat top drag bar with a compact centered Up/Down arrow pill placed half-outside / half-inside the top border edge (`-top-3`) and tightened top card padding.

## [2.1.2] - 2026-12-16

### Fixed
- **Proper Fullscreen & Footer Fix (`DesktopDashboard.tsx`, `page.tsx`)**: Locked desktop fullscreen mode cleanly to the viewport (`fixed inset-x-0 top-[53px] bottom-0 z-[520]`) and hid the page footer while fullscreen is active, eliminating the footer overflow and top-edge clipping bug; switching tabs in `TopNavbar` also cleanly exits fullscreen.
- **Left-Side Collapsible Fullscreen Panel & Right-Edge Map Controls (`DesktopDashboard.tsx`, `Map.tsx`, `MapLibreView.tsx`)**: Moved the fullscreen Navigation & Stats panel to the left (`left-0`) with an attached 90-degree vertical capsule toggle on its right border (collapse/expand with vertical pill bar + chevron), while keeping all map control icons (`Compass`, `Campus`, `Fit Buses`, `GPS`, `+/-`, `<Layers />`) pinned cleanly along the right edge (`md:right-4`).
- **Decluttered Standard Desktop Dashboard (`DesktopDashboard.tsx`)**: Removed the horizontal fleet/station list strip above the map in minimized desktop mode.
- **Stray Map Click & Contrast Fixes (`Map.tsx`, `MapLibreView.tsx`, `page.tsx`, `DriverCockpit.tsx`, `Settings.tsx`)**: Switched custom map pin selection to explicit right-click (`contextmenu`) with nearest-stop naming so panning/tapping the map never overwrites Destination with raw coordinates, and fixed remaining light-mode text contrast in `DriverCockpit.tsx` and `Settings.tsx`.

## [2.1.1] - 2026-12-16

### Fixed
- **Mobile Top Bar & Docked Bottom Sheet (`page.tsx`, `BottomBusCard.tsx`, `UBusChatbot.tsx`)**: Removed the redundant `2D/3D` toggle from the mobile top bar (now accessed solely inside the right-side `<Layers />` popover) so `Time`, `Date`, `On Bus`, `Bell`, and `Settings` align at `h-8` without clipping; docked `BottomBusCard` flush to the bottom edge with a minimal pill handle and aligned freshness badge (`bottom-[168px]` on `UBusChatbot`).

## [2.1.0] - 2026-12-16

### Added
- **Multi-Source Live Telemetry & ETA Fusion (`src/lib/transitEngine.ts`)**: Deduplicates `bus_locations` by latest timestamp, fuses crowdsourced rider GPS pings and seat reports, classifies live confidence (`Live GPS`, `Rider Live`, `Schedule Est.`), and calculates real corridor pickup/trip ETAs (replacing hardcoded placeholder ETAs).
- **Complex Traffic Jam Layer & Ripple Propagation (`src/lib/routing.ts`)**: Added stop-dwell awareness (pausing at `KNOWN_STOPS` is not misclassified as a jam), backward yellow ripple propagation behind congested segments, and live crowd jam report overlays affecting route colors and ETAs.
- **Crowdsourced Rider GPS, Shake-to-Report & Feedback (`/api/crowd`, `QuickRideModal.tsx`, `useShakeDetector.ts`)**: Added opt-in `DeviceMotionEvent` shake detection and 1-tap `"I'm On Bus"` check-in modal for live rider location sharing, seat availability reporting (`Seats Open`, `Standing`, `Bus Full`), corridor jam reporting, and quick feedback.
- **Live Fleet & Shuttles Strip (`LiveFleetBar.tsx`)**: Displays active buses and shuttles (`Metro-S1`, `College-S2`, `Azampur-S3`, `19`, `12`, `32`) with real-time source/freshness badges and 1-tap map focus.
- **Multi-Campus Config & Installable PWA (`src/lib/campusConfig.ts`, `public/manifest.json`, `layout.tsx`)**: Centralized campus/corridor configuration for portability across universities/organizations and added PWA web manifest + viewport metadata.

### Changed
- **Hydrated Schedules & Live Notices (`BusSchedule.tsx`, `ClassSchedule.tsx`, `NoticeBoardModal.tsx`)**: Hydrated all 19 routes (including shuttles) from Supabase `routes` with `"Track"` map navigation; synced `ClassSchedule` with Supabase `class_schedules`, day-of-week filter, live countdowns, and shuttle leave-by reminders; connected `NoticeBoardModal` to live crowd jam alerts from `/api/crowd`.
- **Single-Row Fleet Telemetry (`src/app/api/traffic/route.ts`)**: Updated `bus_locations` ingestion to update the latest row per `bus_id` rather than inserting duplicate location rows.
- **Design Principles & Theme Contrast Overhaul (`globals.css`, `layout.tsx`, `DesktopDashboard.tsx`, `RightPanel.tsx`, `AuthModal.tsx`, `BottomBusCard.tsx`, `LandingPage.tsx`)**: Bound `Geist` font properly, applied `tabular-nums`, improved line-height (`leading-snug` / `leading-relaxed`), standardized `h-9`/`h-10` control alignment, balanced desktop `7/5` (`8/4`) grid proportions, and fixed light-mode contrast across modals and panels.

## [2.0.12] - 2026-12-16

### Changed
- **Top Navbar Cleanup (`TopNavbar.tsx`)**: Removed the duplicate yellow `MAP` button (the `UBus` brand logo always navigates to the home Live Map view and dispatches `ubus-go-home`), kept `menu` centered on mobile/tablet (`< lg`), and aligned the Dark/Light theme toggle to the right side next to Auth/Profile across all viewports.
- **Removed Duplicate Dashboard Controls (`DesktopDashboard.tsx`)**: Removed the repeated `Light Mode` / `Dark Mode` button from the subheader and the repeated `Fullscreen Map` button from the welcome bar (keeping the bottom-right map expand button), and wired `ubus-go-home` to exit fullscreen when returning home via the logo.
- **Google-Maps-Style Side Layers Menu (`Map.tsx`, `MapLibreView.tsx`)**: Removed the top-left floating engine/OSM/routing bar and bottom-left `Google Streets` pill; added a unified `<Layers />` icon button to the right-side control stack in both `Leaflet 2D` and `MapLibre 3D` modes that opens a Google-Maps-style popover with Map Type cards (`Default`, `Satellite`, `Terrain`, `OSM`), `Leaflet 2D` / `MapLibre 3D` switcher, `OSM Stops` (Overpass), `Routing` (`OSRM` / `Valhalla`), and `Live Traffic Flow` toggles.

## [2.0.11] - 2026-12-02

### Changed
- **Decluttered Mobile Map (`page.tsx`, `Map.tsx`)**: Moved `2D / 3D` engine switcher into the top header bar next to Date, moved `Overpass Stops` as an icon-only `<Radio />` button into the right-side control stack below `<Layers />`, and hid the redundant floating top bar on mobile.

## [2.0.10] - 2026-12-02

### Fixed
- **Mobile Viewport Height Collapse (`page.tsx`)**: Replaced `flex-1` mobile wrapper with explicit `fixed inset-x-0 top-[53px] bottom-[60px] z-10` so the map, top Time/Date/Notify/Settings bar, `LocationSearchBar`, and `BottomBusCard` always render at full viewport height.
- **Kidney-Bean Track Pill (`MobileBottomNav.tsx`)**: Removed background blur/dimming and unified `My Device` + `Bus Near Me` into a sleek `rounded-[28px]` pill dock above the center Track button.

## [2.0.9] - 2026-12-02

### Changed
- **Unified Mobile Fullscreen Map (`page.tsx`, `Map.tsx`)**: Removed the mobile minimize/maximize toggle so mobile always uses the full-bleed map with top Time, Date, Notice Bell, Trip Settings, and `LocationSearchBar`.
- **Icon-Only Mobile Layer Studio (`Map.tsx`)**: Placed the `<Layers />` icon button inside the right-side map control stack on mobile.
- **Draggable Chatbot (`UBusChatbot.tsx`)**: Added pointer drag-to-move support and positioned the default mobile button cleanly above `BottomBusCard` (`bottom-[165px] right-2.5`).
- **Tighter `BottomBusCard.tsx` & Rounded Track Popup (`MobileBottomNav.tsx`)**: Reduced top padding on `BottomBusCard`, added tap + press-and-hold rounded circular `My Device` / `Bus Near Me` buttons at `z-[660]`, and raised all drawers/modals (`z-[700]` / `z-[750]`) above the map.

## [2.0.8] - 2026-12-02

### Changed
- **Mobile Bottom Nav (`MobileBottomNav.tsx`)**: Renamed `Busses` tab to `Departure` and added a 2-option popup (`My Device` human icon + `Bus Near Me` bus icon) on the center Track FAB.
- **Mobile Standard Header (`page.tsx`)**: Replaced `Track Near Me` / `Fullscreen` buttons with live `Time` & `Date` pills in minimized mode (Fullscreen remains on the map corner).
- **Mobile Map Controls & Chatbot (`Map.tsx`, `UBusChatbot.tsx`)**: Shrunk top floating map pills on mobile, repositioned Layer Studio & Chatbot above `BottomBusCard` to eliminate overlaps.

## [2.0.7] - 2026-12-02

### Changed
- **Unified Yellow Rounded Bus Markers (`Map.tsx`, `MapLibreView.tsx`)**: Removed rectangular `12` bus boxes and changed all rounded bus markers (`19`, `32`, `07`, `04`) to theme-yellow (`#facc15`) circular badges.
- **Clean Bus-Stand Icon Markers (`Map.tsx`, `MapLibreView.tsx`)**: Replaced floating stop text labels with minimal circular bus-stand SVG icons (stop names still appear on click in `Popup`).
- **Default Dummy Bus (`page.tsx`)**: Updated default active bus from `12` (`Hossen Market`) to `19` (`Abdullahpur Bus Stand, Uttara`).

## [2.0.6] - 2026-12-02

### Fixed
- **Persistent Mobile Map & Fullscreen Resize (`page.tsx`, `Map.tsx`)**: Kept a single persistent `<MapView>` across standard and fullscreen toggles with a `ResizeObserver` calling `map.invalidateSize()` so the map never disappears on maximize.
- **Collapsible `BottomBusCard.tsx`**: Minimized by default to a single compact `Bus current location` row, maximizing mobile map height; expands on tap for ETA, Destination, Speed, Seats, and AI Flow.
- **Overlay Z-Index Hierarchy (`RightPanel.tsx`, `TopNavbar.tsx`, `MobileBottomNav.tsx`, `UBusChatbot.tsx`)**: Raised `RightPanel` (`z-[600]` + Close button), `TopNavbar` (`z-[650]`), `UBusChatbot` (`z-[560]`), and `MobileBottomNav` (`z-[550]`) above Leaflet's `z-[400]` controls so panels never overlap map buttons.

## [2.0.5] - 2026-12-02

### Fixed
- **Mobile Standard & Fullscreen Map Views (`page.tsx`, `Map.tsx`)**: Redesigned mobile dashboard into a clean standard view (Quick Action Bar + `LocationSearchBar` + dedicated `360px` unobstructed map box with all Desktop map controls + `BottomBusCard` below) and a non-overlapping mobile fullscreen mode with responsive control offsets.

## [2.0.4] - 2026-11-26

### Added
- **Class Schedule Image Scan & Student ID Login (`ClassSchedule.tsx`, `/api/scan-schedule`)**: Added passwordless Student ID login (e.g. `22303089`) with per-ID saved schedules, routine image upload with Gemini Vision OCR auto-detect, and an always-available routine image viewer modal.
- **Map Navigation Controls (`Map.tsx`)**: Added Focus Campus (`MapPin`) and Fit All Active Buses (`Bus`) controls.

### Changed
- **Chatbot Icon (`UBusChatbot.tsx`)**: Replaced generic message icon with a custom two-eye + smile chatbot SVG icon.
- **Fullscreen Map Overlap Fix (`Map.tsx`, `DesktopDashboard.tsx`)**: Offset top-left, bottom-left, and right map controls when `isFullscreen` is active so overlays never collide.
- Removed the Traffic toggle pill from `Map.tsx`.

## [2.0.3] - 2026-11-25

### Added
- **UBus AI Assistant (`UBusChatbot.tsx`, `/api/chat`)**: Added a floating bottom-right Gemini-powered transit chatbot with built-in IUBAT fallback responses.

### Changed
- **Google Streets Default**: Set `Google Streets` (`google`) as the default map provider in all modes (`dark` & `light`), kept the 4 working layers (`Google Streets`, `OSM`, `Google Satellite & Hybrid`, `Google Terrain`), and grayed out unavailable API-gated layers in Layer Studio.
- **MapLibre 3D Vector Fix**: Switched `MapLibreView.tsx` to CARTO free GL vector styles (`dark-matter-gl-style` / `voyager-gl-style`) so 3D vector mode renders roads reliably.

## [2.0.2] - 2026-11-25

### Changed
- **Fixed Mobile Bottom Nav**: Locked `MobileBottomNav` (`fixed bottom-0 z-40`) so it stays visible while scrolling any mobile view.
- **Guest & Auth Flow**: Removed hardcoded `"Manjur Matin"` fallback; unauthenticated users now see `"Live Campus Bus Tracker"` and a `"Guest • Sign in"` trigger synced with Supabase Auth.
- **Minimal About Us (`LandingPage.tsx`)**: Redesigned About Us with a minimal, theme-aware layout and removed the chunky bus graphic.
- **Reliable Map Default**: Set `Leaflet 2D` as the default map engine in `Map.tsx` so street maps load reliably out of the box.
- **Cleaner TopNavbar & Reduced Roundness**: Removed duplicate time/date pills from `TopNavbar.tsx` and tightened card/button corners (`rounded-lg`).

## [2.0.1] - 2026-11-25

### Added
- **Mobile Bottom Navigation (`MobileBottomNav.tsx`)**: Added a 5-slot mobile bottom bar with Map, Buses, a raised circular yellow Track FAB, Classes, and Settings.
- **Full-Bleed Desktop Layout**: Elevated `TopNavbar` with backdrop blur/shadow and made `DesktopDashboard` edge-to-edge (`w-full`, no rounded outer box) with larger responsive map height.
- **Documentation Sync Rule (`AGENTS.md`)**: Enforced automatic updates to `CHANGELOG.md`, `BACKLOG.md`, `CODEBASE-MAP.md`, and `FRONTEND-MAP.md` before every push.

### Fixed
- Synced `TopNavbar` tabs with `DesktopDashboard` sidebar state.
- Fixed Light Mode map tiles in `Map.tsx` to use CartoDB Voyager (`carto`) for reliable street rendering, and added dark-mode canvas filtering in `MapLibreView.tsx`.
- Unified `TopNavbar` bus logo, `src/app/icon.svg` favicon, and `public/ubus-logo.svg` README logo.

## [2.0.0] - 2026-11-25

### Added
- **Dual Map Engine**: Added MapLibre GL 3D vector map engine (`MapLibreView.tsx`) alongside Leaflet raster maps, with OpenFreeMap Liberty, Bright, Positron, CartoDB Dark Matter, CartoDB Voyager, and OpenStreetMap layers.
- **Driver Cockpit (`/driver`)**: Dedicated driver view (`DriverCockpit.tsx`) for live GPS broadcasting and trip status updates.
- **Traffic & IoT Ingestion API (`/api/traffic`)**: REST endpoint accepting live telemetry from ESP32 GPS modules and ESP32-CAM YOLO vehicle detection.
- **OSRM & Overpass Integration (`src/lib/routing.ts`)**: Real turn-by-turn road routing, micro-segmented traffic layers, and live Overpass API bus stop discovery.
- **Auth & Notice Board**: Added `AuthModal.tsx` for login/signup and `NoticeBoardModal.tsx` for campus transit announcements.
- **Desktop & Mobile Redesign**: Added `TopNavbar.tsx`, `DesktopDashboard.tsx`, `LocationSearchBar.tsx`, `BottomBusCard.tsx`, `LandingPage.tsx`, and fullscreen mobile map toggle with dark/light mode sync.

### Changed
- Merged `origin/main` (`v2.0.0`) into `upgrade` (`9e25adc`), preserving `.user-gps-marker` pulse styling in `globals.css` and `isSupabaseConfigured` export in `src/lib/supabase.ts`.

---

## [1.2.0] - 2026-10-09

### Added
- Connected live Supabase database queries and real-time subscriptions for bus locations.
- Added user GPS pulse marker styling and interactive `RightPanel` ETA & navigation controls.

### Fixed
- Resolved build crashes, missing environment variable fallbacks, React hook rule violations, and ESLint errors.

---

## [1.1.0] - 2026-01-10

### Added
- **Class Schedule & Notifications**: Added student ID-based class schedule management with time-left notifications and auto-time calculation logic.
- **Admin Dashboard**: Added route CRUD operations in the admin interface.
- **Responsive Navigation**: Added collapsible desktop sidebar and icon-only mobile sidebar.

---

## [1.0.0] - Initial Release

### Added
- Initial Next.js + Supabase + Leaflet real-time university bus tracking dashboard.
- Bus schedule viewer with search/filter and custom bus number map markers.
