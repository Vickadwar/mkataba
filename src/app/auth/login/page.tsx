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
  KeyRound,
  Building2,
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

      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Unable to connect to authentication server. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-background font-sans antialiased flex flex-col justify-between selection:bg-primary/20 selection:text-primary relative overflow-hidden">
      {/* Subtle Ambient Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[780px] h-[360px] bg-gradient-to-b from-primary/10 via-sky-500/5 to-transparent blur-[120px] rounded-full pointer-events-none -z-10" />

      {/* Top Navigation */}
      <header className="w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between z-10">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-black text-sm shadow-sm transition-transform group-hover:scale-105">
            MK
          </div>
          <span className="text-xl font-bold tracking-tight text-foreground">
            Mkataba<span className="text-primary font-black">.</span>
          </span>
        </Link>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold">
          <ShieldCheck className="size-3.5" />
          <span>Enterprise Session Protected</span>
        </div>
      </header>

      {/* Main Centered Login Card */}
      <main className="w-full max-w-md mx-auto px-4 py-6 z-10 flex-1 flex flex-col justify-center">
        <div className="rounded-2xl border border-border bg-card p-7 sm:p-9 shadow-lg space-y-6">
          <div className="space-y-2 text-center">
            <div className="inline-flex size-12 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20 text-primary mx-auto">
              <KeyRound className="size-6" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-foreground">
              Sign in to Mkataba
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground font-medium">
              Authorized enterprise workspace access. Enter your provisioned work credentials.
            </p>
          </div>

          {resetDone && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
              <CheckCircle2 className="size-4 shrink-0" />
              <span>Your password was updated. Sign in with your new password.</span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs font-bold">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="text-xs font-bold text-foreground block"
              >
                Work Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="text-xs font-bold text-foreground"
                >
                  Password
                </label>
                <span className="text-[11px] text-muted-foreground font-medium">
                  Forgot password? Contact your Administrator
                </span>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-input bg-background pl-10 pr-10 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-2.5 p-1 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-60 transition-all active:scale-[0.99]"
            >
              <span>{loading ? "Authenticating..." : "Sign In to Workspace"}</span>
              <ArrowRight className="size-4" />
            </button>
          </form>

          <div className="pt-4 border-t border-border space-y-2 text-center">
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground font-medium">
              <Building2 className="size-3.5 text-primary" />
              <span>Multi-Entity Scoped Access • RBAC &amp; TOTP 2FA Enabled</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Accounts are provisioned directly by your organization administrator. If you were issued a temporary password, you will be prompted to set a permanent password after signing in.
            </p>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-6 py-5 text-center text-[11px] text-muted-foreground">
        &copy; {new Date().getFullYear()} Mkataba Enterprise CLM • Cryptographic Session &amp; Audit Governance
      </footer>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background text-xs text-muted-foreground">
          Loading secure sign-in...
        </div>
      }
    >
      <LoginContent />
    </React.Suspense>
  );
}
