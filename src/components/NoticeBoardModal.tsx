"use client";

import { useState, useEffect } from "react";
import { X, Bell, Radio, AlertTriangle } from "lucide-react";
import { ACTIVE_CAMPUS } from "@/lib/campusConfig";
import type { CrowdNoticeItem } from "@/lib/transitEngine";

export interface NoticeItem {
  id: string;
  title: string;
  category: "service" | "alert" | "schedule" | "system";
  timestamp: string;
  message: string;
  badge: string;
  source?: "crowd" | "system";
}

const DEFAULT_NOTICES: NoticeItem[] = [
  {
    id: "1",
    title: "Crowdsourced Rider GPS & Shuttles Active",
    category: "service",
    timestamp: "Live System",
    message:
      "Students riding Metro-S1, College-S2, Azampur-S3, or city buses can tap 'I'm On This Bus' (or shake their phone) to share real-time GPS and seat status.",
    badge: "RIDER LIVE",
    source: "system",
  },
  {
    id: "2",
    title: "Tongi – Abdullahpur Peak Corridor Advisory",
    category: "alert",
    timestamp: "Morning Peak",
    message:
      "Expect slower speeds around Cherag Ali and Abdullahpur between 07:45 AM – 09:30 AM. Check the corridor Jam Layer for real-time red/yellow segments.",
    badge: "CORRIDOR",
    source: "system",
  },
  {
    id: "3",
    title: "AI Vision & ESP32 Telemetry Ready",
    category: "system",
    timestamp: "Active",
    message:
      "IoT GPS + ESP32-CAM YOLO telemetry and OSRM stop-dwell estimation automatically adjust arrival times across all active routes.",
    badge: "LIVE AI",
    source: "system",
  },
];

interface NoticeBoardModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme?: "dark" | "light";
  onOpenReportModal?: () => void;
}

export default function NoticeBoardModal({
  isOpen,
  onClose,
  theme = "dark",
  onOpenReportModal,
}: NoticeBoardModalProps) {
  const [crowdNotices, setCrowdNotices] = useState<CrowdNoticeItem[]>([]);
  const isLight = theme === "light";

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    fetch("/api/crowd")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.notices)) {
          setCrowdNotices(data.notices);
        }
      })
      .catch(() => {
        // fallback silently
      });
    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const combinedNotices: NoticeItem[] = [...crowdNotices, ...DEFAULT_NOTICES];

  const getBadgeStyle = (category: NoticeItem["category"], source?: "crowd" | "system") => {
    if (source === "crowd" || category === "alert") {
      return isLight
        ? "bg-red-50 border-red-200 text-red-700"
        : "bg-[#2b0d0d] border-[#4a1818] text-[#fca5a5]";
    }
    if (category === "service") {
      return isLight
        ? "bg-amber-50 border-amber-200 text-amber-800"
        : "bg-[#28230b] border-[#4c4217] text-[#facc15]";
    }
    if (category === "system") {
      return isLight
        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
        : "bg-[#0c2419] border-[#164630] text-[#7be4aa]";
    }
    return isLight
      ? "bg-slate-100 border-slate-200 text-slate-700"
      : "bg-[#1f241d] border-[#2f382b] text-slate-200";
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[750] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-lg border rounded-2xl p-5 sm:p-6 shadow-2xl select-none ${
          isLight
            ? "bg-white border-slate-200 text-slate-900"
            : "bg-[#161916] border-[#262a25] text-white"
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between pb-4 border-b ${
            isLight ? "border-slate-200" : "border-[#242823]"
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                isLight
                  ? "bg-amber-50 border-amber-200 text-amber-600"
                  : "bg-[#28230b] border-[#4c4217] text-[#facc15]"
              }`}
            >
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className={`text-base font-black leading-snug ${isLight ? "text-slate-900" : "text-white"}`}>
                Notice Board &amp; Live Alerts
              </h3>
              <p className={`text-xs leading-snug ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                Crowd jam reports &amp; {ACTIVE_CAMPUS.campusShortName} transit updates
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
              isLight
                ? "bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-black"
                : "bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white"
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Notices List */}
        <div className="my-4 space-y-3 max-h-[400px] overflow-y-auto pr-1 custom-scrollbar">
          {combinedNotices.map((notice) => (
            <div
              key={notice.id}
              className={`border rounded-xl p-4 transition-all ${
                isLight
                  ? "bg-slate-50 border-slate-200 hover:border-slate-300"
                  : "bg-[#1d211c] border-[#2f352d] hover:border-[#3d453a]"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-md border ${getBadgeStyle(
                    notice.category,
                    notice.source
                  )}`}
                >
                  {notice.source === "crowd" ? (
                    <AlertTriangle className="w-3 h-3" />
                  ) : (
                    <Radio className="w-3 h-3" />
                  )}
                  <span>{notice.badge}</span>
                </span>
                <span className={`text-[11px] font-semibold ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                  {notice.timestamp}
                </span>
              </div>

              <h4 className={`text-sm font-black leading-snug mb-1.5 ${isLight ? "text-slate-900" : "text-white"}`}>
                {notice.title}
              </h4>

              <p className={`text-xs leading-relaxed ${isLight ? "text-slate-600" : "text-slate-300"}`}>
                {notice.message}
              </p>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div
          className={`pt-3 border-t flex flex-wrap items-center justify-between gap-2 text-xs ${
            isLight ? "border-slate-200 text-slate-600" : "border-[#242823] text-slate-400"
          }`}
        >
          <span>Live community + {ACTIVE_CAMPUS.campusShortName} dispatch</span>
          <div className="flex items-center gap-2">
            {onOpenReportModal && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenReportModal();
                }}
                className={`h-9 px-3.5 rounded-xl font-bold text-xs border transition-all ${
                  isLight
                    ? "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800"
                    : "bg-[#1c201a] hover:bg-[#252b21] border-[#2c3327] text-slate-200"
                }`}
              >
                Report Jam
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="h-9 bg-[#facc15] hover:bg-[#eab308] text-black font-black text-xs px-4 rounded-xl transition-all"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
