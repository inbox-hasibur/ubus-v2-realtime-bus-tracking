# FRONTEND-MAP (UI & Design Bug-Fix Reference)

Quick reference for fixing layout, responsiveness, theme, and visual bugs.

## 1. Responsive Breakpoints & Viewport Split

| Breakpoint | Active Shell | Source |
| :--- | :--- | :--- |
| `< 768px` (Mobile) | Always-maximized map + top Time/Date/Notify/Settings + `LocationSearchBar` + 1-row `BottomBusCard` + `MobileBottomNav` | `src/app/page.tsx` (`md:hidden`, `h-[calc(100dvh-53px)]`) |
| `>= 768px` (`md:` Tablet) | Full-bleed `DesktopDashboard` with `w-20` icon-only sidebar | `src/components/DesktopDashboard.tsx` |
| `>= 1024px` (`lg:` Desktop) | Full-bleed `DesktopDashboard` with `w-52` sidebar + 12-col grid (8/9 map, 4/3 form) | `src/components/DesktopDashboard.tsx` |
| Fullscreen (`F` / button) | Viewport-locked map (`fixed inset-x-0 top-[53px] bottom-0`, no footer), vertically centered left collapsible panel with 90° capsule, centered right map controls | `src/components/DesktopDashboard.tsx` |

## 2. Theme System (Dark / Light Sync)

- **Storage key**: `localStorage.getItem("ubus_theme")` (`"dark"` | `"light"`).
- **Broadcast events**: `set-map-theme` and `set-app-theme` with `detail: "dark" | "light"`.
- **Theme-aware components**:
  - `TopNavbar.tsx` (header + mobile drawer)
  - `DesktopDashboard.tsx` (windowed frame + fullscreen overlay + sidebar)
  - `page.tsx` (desktop wrapper + footer + mobile schedule wrappers)
  - `LocationSearchBar.tsx` & `BottomBusCard.tsx` (accept `theme` prop)
  - `BusSchedule.tsx`, `ClassSchedule.tsx`, `Settings.tsx`, `DriverCockpit.tsx` (accept `theme` prop + listen to `set-app-theme` / `set-map-theme`)
  - `Map.tsx` & `MapLibreView.tsx` (switch tile/vector styles on theme change)

## 3. Z-Index & Overlay Layers

| Layer | Z-Index | Component |
| :--- | :--- | :--- |
| Map canvas | `z-0` | `Map.tsx` / `MapLibreView.tsx` |
| Map internal controls / expand button | `z-[400]` | `DesktopDashboard.tsx`, `Map.tsx` / Leaflet controls |
| Mobile bottom nav & AI chatbot | `z-[550]` / `z-[560]` | `MobileBottomNav.tsx`, `UBusChatbot.tsx` |
| Mobile Trip Details drawer (`RightPanel`) | `z-[600]` | `RightPanel.tsx` |
| `TopNavbar` sticky header & mobile drawer | `z-[650]` | `TopNavbar.tsx` |
| Modals (`AuthModal`, `NoticeBoardModal`, fullscreen schedule) | `z-[700]` / `z-50` | `page.tsx`, `DesktopDashboard.tsx` |

## 4. UI Component & Styling Map

| Area | File | Key Elements / Classes |
| :--- | :--- | :--- |
| Global CSS & Map Markers | `src/app/globals.css` | `.bus-marker-badge`, `.bus-marker-pointer`, `.user-gps-marker`, `.user-pulse-ring` |
| Header & Mobile Menu | `src/components/TopNavbar.tsx` | Unified `h-8 rounded-xl` toolbar controls (`Map`, `Departure`, `Classes`, `About & Team`, `Theme`, `Auth`) & redesigned `2x2` menu (`Map`, `Departure`, `Classes`, `Settings`) |
| Mobile Bottom Nav | `src/components/MobileBottomNav.tsx` | Fixed `bottom-0 z-40` 5-slot bar (`Map`, `Departure`, raised yellow Track FAB, `Classes`, `Settings`) |
| Desktop Frame | `src/components/DesktopDashboard.tsx` | Full-bleed `w-full` block, aligned sidebar (`Map`, `Departure`, `Classes`, `Settings`, `Support`), `Route Timeline` default (`Nav & ETA` swapper + 2-dot capsule in fullscreen) |
| Map & Layers Popover | `src/components/Map.tsx` & `MapLibreView.tsx` | Vertically centered desktop right-side control stack (`Compass`, `Campus`, `Fit Buses`, `GPS`, `+/-`, `<Layers />`) opening a Google-Maps-style Map Type, 2D/3D, Overpass & Routing popover |
| Rider Check-In & Shake | `src/components/QuickRideModal.tsx` & `src/hooks/useShakeDetector.ts` | Unified side-companion panel on desktop (`More` & `I'm On Bus`) matching panel size beside timeline (mobile popup), with all-bus grid, GPS share, jam & feedback tabs |
| About & Team | `src/components/LandingPage.tsx` | Minimal theme-aware overview, 3-card highlights, testimonials, team, `/api/crowd` contact form, and `Incode BD` credit link |
| AI Assistant | `src/components/UBusChatbot.tsx` | Floating bottom-right (`bottom-20 md:bottom-5 right-3 md:right-5 z-40`) Gemini chat widget |
| Mobile Search Bar | `src/components/LocationSearchBar.tsx` | `max-w-md`, mode switcher (`Current` / `Destination`), stop dropdown |
| Mobile Bottom Card | `src/components/BottomBusCard.tsx` | Docked `rounded-t-2xl` bottom sheet (`bottom-0 inset-x-0`), `-top-3` arrow handle, `Route Timeline` default & Summary swipeable views |
| Route Progression Timeline | `src/components/RouteTimeline.tsx` | Bottom-Start to Top-Finish progression with Yellow travelled & dark/white untravelled milestones, `"More"` trigger opening unified companion bus panel, and map jumps |
| Mobile Trip Drawer | `src/components/RightPanel.tsx` | Left-sliding compact trip & telemetry card (`top-[90px] max-w-[348px] max-h-[calc(100%-174px)]`) triggered from top-left `<SlidersHorizontal />` |
| Bus Timetable | `src/components/BusSchedule.tsx` | Hydrated Supabase routes, `All / Shuttles / City Routes` filter, stop drilldown & `Track` map jump |
| Class Routine | `src/components/ClassSchedule.tsx` | Supabase + localStorage persistence, day filter, live countdowns, shuttle leave-by banner & CRUD |
| Settings & Role Hubs | `src/components/Settings.tsx` | 3-Role Dashboard Slider (**`User` | `Driver` | `Admin`**) with User preferences, embedded `DriverCockpit`, and Light/Dark-synced Admin console |

## 5. Design System Principles
- **Typography & Line Spacing**: Root uses `Geist` (`--font-geist-sans`) with `leading-relaxed` (`1.625`) on descriptions, `leading-snug` on card headings, and `tabular-nums` on live clocks, stopwatches, speeds, and ETAs.
- **Contrast**: Explicit theme-aware pairs across both modes — Light (`bg-white` / `bg-slate-50` with `text-slate-900` / `text-slate-600`, `border-slate-200`) and Dark (`bg-[#141613]` / `bg-[#161916]` with `text-white` / `text-slate-300`, `border-[#262a25]`), never hardcoding light text on light cards.
- **Alignment & Proportion**: Uniform control heights (`h-9` / `h-10`), consistent card padding (`p-4 sm:p-5`), balanced desktop 12-col split (`lg:col-span-7 xl:col-span-8` map, `lg:col-span-5 xl:col-span-4` travel & fleet panel), and aligned icon-label pairs.
- **Emphasis & Whitespace**: Clear primary CTA (`#facc15` dark / `#111827` light), concise status confidence badges (`LIVE`, `RIDER`, `EST`), and clean breathing room between section groups.

## 6. Common Design Bug-Fix Lookup

- **Mobile bottom card clipped by browser bar**: Check `h-[calc(100dvh-53px)]` in `src/app/page.tsx`.
- **Fullscreen panel buttons cut off on 720p laptop**: Check `max-h-[calc(100%-84px)] overflow-y-auto` on the right floating card in `DesktopDashboard.tsx`.
- **Component stuck in dark mode when light mode is active**: Ensure component listens to both `set-map-theme` and `set-app-theme` or receives `theme={appTheme}`.
- **Narrow 360px phone row overflow**: Use `min-w-0 flex-1` on text containers and `truncate` / `flex-wrap sm:flex-nowrap` on badge rows.
