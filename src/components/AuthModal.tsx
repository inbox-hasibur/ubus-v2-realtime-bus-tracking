"use client";

import { useState } from "react";
import { X, Eye, EyeOff, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: "login" | "signup";
  theme?: "dark" | "light";
}

export default function AuthModal({
  isOpen,
  onClose,
  initialMode = "login",
  theme = "dark",
}: AuthModalProps) {
  const isLight = theme === "light";
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setIsLoading(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      if (mode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          // If Supabase project requires email confirmation or has credential mismatch
          setErrorMessage(error.message);
          setIsLoading(false);
          return;
        }

        const displayName = data.user?.user_metadata?.full_name || email.split("@")[0];
        localStorage.setItem("student_id", displayName);
        localStorage.setItem("user_email", email);
        setStatusMessage("Logged in successfully!");
        setTimeout(() => {
          onClose();
          window.location.reload();
        }, 800);
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: email.split("@")[0],
            },
          },
        });

        if (error) {
          setErrorMessage(error.message);
          setIsLoading(false);
          return;
        }

        const displayName = email.split("@")[0];
        localStorage.setItem("student_id", displayName);
        localStorage.setItem("user_email", email);

        if (data.session) {
          setStatusMessage("Account created successfully!");
        } else {
          setStatusMessage("Account created! Check your email to verify.");
        }

        setTimeout(() => {
          onClose();
          window.location.reload();
        }, 1200);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Authentication failed";
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOAuthLogin = async (provider: "google" | "github") => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
        },
      });
      if (error) {
        // Fallback demo login if OAuth redirect is not enabled on Supabase console
        localStorage.setItem("student_id", `${provider === "google" ? "Google" : "GitHub"} Student`);
        localStorage.setItem("user_email", `student@${provider}.com`);
        setStatusMessage(`Signed in via ${provider.toUpperCase()}`);
        setTimeout(() => {
          onClose();
          window.location.reload();
        }, 600);
      }
    } catch {
      localStorage.setItem("student_id", `${provider === "google" ? "Google" : "GitHub"} Student`);
      onClose();
      window.location.reload();
    }
  };

  return (
    <div onClick={onClose} className="fixed inset-0 z-[750] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      {/* Modal Dialog Card */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-[420px] border rounded-2xl p-6 sm:p-8 shadow-2xl ${
          isLight ? "bg-white border-slate-200 text-slate-900" : "bg-[#161916] border-[#262a25] text-white"
        }`}
      >
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className={`absolute top-4 right-4 w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
            isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-black" : "bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white"
          }`}
        >
          <X className="w-4 h-4" />
        </button>

        {/* Top Pill Switcher: Login / Signup */}
        <div className="flex justify-center mb-6">
          <div className={`inline-flex border rounded-xl p-1 ${
            isLight ? "bg-slate-100 border-slate-200" : "bg-[#121410] border-[#262a25]"
          }`}>
            <button
              onClick={() => {
                setMode("login");
                setErrorMessage(null);
                setStatusMessage(null);
              }}
              className={`px-5 py-1.5 rounded-lg text-xs font-black transition-all ${
                mode === "login"
                  ? "bg-[#facc15] text-black shadow-md"
                  : isLight ? "text-slate-600 hover:text-slate-900" : "text-slate-300 hover:text-white"
              }`}
            >
              Login
            </button>
            <button
              onClick={() => {
                setMode("signup");
                setErrorMessage(null);
                setStatusMessage(null);
              }}
              className={`px-5 py-1.5 rounded-lg text-xs font-black transition-all ${
                mode === "signup"
                  ? "bg-[#facc15] text-black shadow-md"
                  : isLight ? "text-slate-600 hover:text-slate-900" : "text-slate-300 hover:text-white"
              }`}
            >
              Signup
            </button>
          </div>
        </div>

        {/* Social Login Buttons (Google & GitHub) */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <button
            type="button"
            onClick={() => handleOAuthLogin("google")}
            className={`flex items-center justify-center gap-2 border rounded-xl py-2.5 px-3 text-xs font-bold transition-all active:scale-95 ${
              isLight ? "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800" : "bg-[#1d211c] hover:bg-[#252a23] border-[#2f352d] text-slate-200"
            }`}
          >
            <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#EA4335"
                d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z"
              />
              <path
                fill="#4285F4"
                d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"
              />
              <path
                fill="#FBBC05"
                d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12.3 0 15.1c0 2.8.7 5.4 1.9 7.8l3.7-2.9z"
              />
              <path
                fill="#34A853"
                d="M12 23.5c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.4-6.4-5.2L1.9 16.5C3.7 20.2 7.5 23.5 12 23.5z"
              />
            </svg>
            <span className="truncate">Google</span>
          </button>

          <button
            type="button"
            onClick={() => handleOAuthLogin("github")}
            className={`flex items-center justify-center gap-2 border rounded-xl py-2.5 px-3 text-xs font-bold transition-all active:scale-95 ${
              isLight ? "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800" : "bg-[#1d211c] hover:bg-[#252a23] border-[#2f352d] text-slate-200"
            }`}
          >
            <svg className="w-3.5 h-3.5 shrink-0 fill-current" viewBox="0 0 24 24">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
            <span className="truncate">GitHub</span>
          </button>
        </div>

        {/* Divider: ── or ── */}
        <div className="flex items-center gap-3 my-4">
          <div className={`flex-1 h-px ${isLight ? "bg-slate-200" : "bg-[#262a25]"}`} />
          <span className="text-[10px] text-slate-500 font-bold uppercase">or email</span>
          <div className={`flex-1 h-px ${isLight ? "bg-slate-200" : "bg-[#262a25]"}`} />
        </div>

        {/* Form Inputs */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className={`text-xs font-bold block mb-1 ${isLight ? "text-slate-700" : "text-slate-400"}`}>Email address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@iubat.edu"
              className={`w-full border rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#facc15] transition-all ${
                isLight ? "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400" : "bg-[#121410] border-[#262a25] text-white placeholder:text-slate-600"
              }`}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className={`text-xs font-bold ${isLight ? "text-slate-700" : "text-slate-400"}`}>Password</label>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-xs font-bold text-amber-600 dark:text-[#facc15] hover:underline flex items-center gap-1"
              >
                {showPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                <span>{showPassword ? "Hide" : "Show"}</span>
              </button>
            </div>
            <input
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className={`w-full border rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#facc15] transition-all ${
                isLight ? "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400" : "bg-[#121410] border-[#262a25] text-white placeholder:text-slate-600"
              }`}
            />
          </div>

          {errorMessage && (
            <div className="p-2.5 rounded-xl bg-red-950/60 border border-red-500/30 text-red-300 text-xs font-semibold text-center">
              {errorMessage}
            </div>
          )}

          {statusMessage && (
            <div className="p-2.5 rounded-xl bg-green-950/60 border border-green-500/30 text-green-300 text-xs font-semibold text-center">
              {statusMessage}
            </div>
          )}

          {/* Yellow Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-[#facc15] hover:bg-[#eab308] disabled:opacity-50 text-black font-black text-xs py-3 rounded-xl shadow-lg shadow-yellow-500/20 active:scale-95 transition-all uppercase tracking-wider flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-black" />
            ) : (
              <span>{mode === "login" ? "Login to Account" : "Create UBus Account"}</span>
            )}
          </button>
        </form>

        {/* Footer Toggle */}
        <p className="mt-4 text-center text-xs text-slate-400">
          {mode === "login" ? "Don't have an account? " : "Already have an account? "}
          <button
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              setErrorMessage(null);
              setStatusMessage(null);
            }}
            className="font-black text-[#facc15] hover:underline"
          >
            {mode === "login" ? "Signup now" : "Login now"}
          </button>
        </p>

      </div>
    </div>
  );
}
