"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Building2,
  FileCheck2,
  Globe,
} from "lucide-react";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next") || "/overview";
  const nextPath = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/overview";
  const resetDone = searchParams.get("reset") === "success";

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Please enter both your work email and password.");
      return;
    }

    setLoading(true);
    try {
      try {
        sessionStorage.clear();
      } catch {
        // Ignore
      }

      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setError(json?.error?.message || "Invalid work email or password.");
        setLoading(false);
        return;
      }

      if (json.requiresPasswordReset) {
        router.push("/auth/change-password");
        return;
      }

      if (json.requires2FASetup) {
        router.push("/auth/2fa/setup");
        return;
      }

      if (json.requires2FA) {
        router.push("/auth/2fa/verify");
        return;
      }

      window.location.href = nextPath;
    } catch {
      setError("Unable to connect to sign-in service. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-white text-slate-900 grid grid-cols-1 lg:grid-cols-2">
      {/* Left Side: Minimalist Clean White Form */}
      <div className="flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-white">
        <header className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-white font-black text-sm shadow-xs transition-transform group-hover:scale-105">
              MK
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">
              Mkataba<span className="text-primary font-black">.</span>
            </span>
          </Link>
        </header>

        <div className="w-full max-w-sm mx-auto my-auto py-10 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
              Welcome back
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              Sign in with your authorized work credentials to access your workspace.
            </p>
          </div>

          {resetDone && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
              <CheckCircle2 className="size-4 shrink-0" />
              <span>Password updated. Sign in with your new password.</span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="text-xs font-bold text-slate-800 block">
                Work Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 size-4 text-slate-400" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="text-xs font-bold text-slate-800">
                  Password
                </label>
                <span className="text-[11px] text-slate-400 font-medium">
                  Need a reset? Contact Admin
                </span>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 size-4 text-slate-400" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-primary/90 disabled:opacity-60 transition-all"
            >
              <span>{loading ? "Signing in..." : "Sign In"}</span>
              <ArrowRight className="size-4" />
            </button>
          </form>
        </div>

        <footer className="text-[11px] text-slate-400">
          &copy; {new Date().getFullYear()} Mkataba Enterprise CLM. All rights reserved.
        </footer>
      </div>

      {/* Right Side: Sleek Minimalist White/Alabaster Architectural Panel */}
      <div className="hidden lg:flex flex-col justify-between p-14 bg-slate-50/70 border-l border-slate-100">
        <div className="flex justify-end">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-600 shadow-2xs">
            <ShieldCheck className="size-3.5 text-primary" />
            <span>Protected Enterprise Workspace</span>
          </div>
        </div>

        <div className="max-w-md mx-auto space-y-8">
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-widest text-primary">
              Contract Lifecycle Governance
            </p>
            <h2 className="text-3xl font-black tracking-tight text-slate-900 leading-tight">
              One unified platform for every legal entity, approval stage, and obligation.
            </h2>
            <p className="text-sm text-slate-500 leading-relaxed">
              Manage contracts across your holding group and operating subsidiaries with granular role profiles, two-factor protection, and full auditability.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3">
            <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Building2 className="size-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900">Multi-Entity Access Scoping</div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Automatic workspace isolation by subsidiary with consolidated holding group oversight.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <FileCheck2 className="size-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900">End-to-End Approval Workflows</div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Configurable approval stages, clause redlining, e-signatures, and renewal tracking.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Globe className="size-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900">Role-Based Governance &amp; 2FA</div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Enforced first-login password resets, active session controls, and authenticator app protection.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-slate-400 text-right">
          ISO 27001 &amp; SOC2 Aligned Security Architecture
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-white text-xs text-slate-400">
          Loading sign-in...
        </div>
      }
    >
      <LoginContent />
    </React.Suspense>
  );
}
