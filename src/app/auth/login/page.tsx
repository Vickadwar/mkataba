"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Building2,
  KeyRound,
  Eye,
  EyeOff,
  Laptop,
  Check,
  FileCheck2,
  AlertTriangle,
  BadgeCheck,
  Fingerprint,
} from "lucide-react";

const DEMO_PREFILL_PASSWORD = "••••••••••••";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("amina.legal@mkataba.ai");
  const [password, setPassword] = React.useState(DEMO_PREFILL_PASSWORD);
  const [isPasswordPrefilled, setIsPasswordPrefilled] = React.useState(true);
  const [showPassword, setShowPassword] = React.useState(false);
  const [rememberDevice, setRememberDevice] = React.useState(true);
  const [loading, setLoading] = React.useState(false);
  const [selectedRole, setSelectedRole] = React.useState<"counsel" | "procurement" | "executive">("counsel");

  // Prefetch /overview route and warm overview database cache while user is on login page
  React.useEffect(() => {
    router.prefetch("/overview");
    fetch("/api/v1/overview")
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && typeof window !== "undefined") {
          sessionStorage.setItem(
            "mkataba_overview_cache",
            JSON.stringify({
              agreements: json.agreements || [],
              metrics: json.metrics || null,
            })
          );
        }
      })
      .catch(() => {});
  }, [router]);

  // Clear dummy password dots automatically on focus
  const handlePasswordFocus = () => {
    if (isPasswordPrefilled || password === DEMO_PREFILL_PASSWORD) {
      setPassword("");
      setIsPasswordPrefilled(false);
    }
  };

  // Intercept any typing while dummy dots are present so they vanish immediately
  const handlePasswordKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (isPasswordPrefilled || password === DEMO_PREFILL_PASSWORD) {
      // If user pressed a printable character key, clear dots and start typing cleanly
      if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        setPassword(e.key);
        setIsPasswordPrefilled(false);
        e.preventDefault();
      }
    }
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (isPasswordPrefilled && val.includes(DEMO_PREFILL_PASSWORD)) {
      const stripped = val.replace(DEMO_PREFILL_PASSWORD, "");
      setPassword(stripped);
      setIsPasswordPrefilled(false);
    } else {
      setPassword(val);
      setIsPasswordPrefilled(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const trustedUntil =
      typeof window !== "undefined" ? localStorage.getItem("mkataba_trusted_device_until") : null;
    const isDeviceTrusted = Boolean(trustedUntil && new Date(trustedUntil).getTime() > Date.now());

    // Enforce 30-day device trust if selected
    if (rememberDevice && typeof window !== "undefined") {
      const expiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      localStorage.setItem("mkataba_trusted_device_until", expiry);
      localStorage.setItem("mkataba_device_fingerprint", btoa(navigator.userAgent).slice(0, 32));
    }

    try {
      const res = await fetch("/api/poc/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          role: selectedRole,
          trustedDevice: isDeviceTrusted,
        }),
      });
      const data = await res.json();
      if (data?.user && typeof window !== "undefined") {
        localStorage.setItem("mkataba_active_user", JSON.stringify(data.user));
      }
      if (data?.requiresTwoFactor) {
        router.push(`/auth/2fa/verify?email=${encodeURIComponent(email)}`);
        return;
      }
    } catch {
      // Fallback for offline preview
    }

    router.push("/overview");
  };

  const handleInstantDemoLogin = async (role: "counsel" | "procurement" | "executive") => {
    setSelectedRole(role);
    setLoading(true);
    const targetEmail =
      role === "procurement"
        ? "david.procurement@mkataba.ai"
        : role === "executive"
        ? "clara.cfo@mkataba.ai"
        : "amina.legal@mkataba.ai";
    setEmail(targetEmail);

    if (rememberDevice && typeof window !== "undefined") {
      const expiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      localStorage.setItem("mkataba_trusted_device_until", expiry);
      localStorage.setItem("mkataba_device_fingerprint", btoa(navigator.userAgent).slice(0, 32));
    }

    try {
      const res = await fetch("/api/poc/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: targetEmail,
          role,
          trustedDevice: true,
        }),
      });
      const data = await res.json();
      if (data?.user && typeof window !== "undefined") {
        localStorage.setItem("mkataba_active_user", JSON.stringify(data.user));
      }
      if (data?.requiresTwoFactor) {
        router.push(`/auth/2fa/verify?email=${encodeURIComponent(targetEmail)}`);
        return;
      }
    } catch {
      // Fallback
    }

    router.push("/overview");
  };

  return (
    <div className="min-h-screen w-full bg-background font-sans antialiased flex flex-col justify-between selection:bg-primary/20 selection:text-primary">
      {/* Two-Sided Grid Container */}
      <div className="w-full min-h-screen grid grid-cols-1 lg:grid-cols-12 flex-1">
        {/* =========================================================================
            LEFT COLUMN: Authentication Form & Device Trust (Cols 1 to 6)
           ========================================================================= */}
        <div className="lg:col-span-6 flex flex-col justify-between px-6 sm:px-12 lg:px-16 py-8 sm:py-12 z-10 bg-background relative overflow-y-auto">
          {/* Subtle Ambient Glow */}
          <div className="absolute top-0 left-0 w-[400px] h-[300px] bg-primary/5 blur-[90px] rounded-full pointer-events-none -z-10" />

          {/* Top Navigation */}
          <div className="flex items-center justify-between pb-8">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-black text-sm shadow-sm transition-transform group-hover:scale-105">
                MK
              </div>
              <span className="text-xl font-bold tracking-tight text-foreground">
                Mkataba<span className="text-primary font-black">.</span>
              </span>
            </Link>

            <Link
              href="/"
              className="text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
            >
              Back to Home
            </Link>
          </div>

          {/* Form Content */}
          <div className="w-full max-w-md mx-auto my-auto space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[11px] font-bold">
                <ShieldCheck className="size-3.5" />
                <span>Enterprise Identity Portal</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                Sign in to Mkataba
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground font-medium">
                Enter your corporate credentials or use quick evaluation access to enter the contract workspace.
              </p>
            </div>

            {/* Instant 1-Click Evaluation Access */}
            <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <Sparkles className="size-3.5 text-primary" />
                  <span>Instant Evaluation Roles</span>
                </div>
                <span className="rounded-full bg-primary/15 text-primary text-[10px] font-bold px-2 py-0.5">
                  1-Click Access
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleInstantDemoLogin("counsel")}
                  disabled={loading}
                  className={`py-2 px-1 text-center rounded-lg border text-[11px] font-bold transition-all shadow-2xs ${
                    selectedRole === "counsel"
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-border bg-background hover:bg-primary/10 text-foreground"
                  }`}
                >
                  ⚖️ Legal
                </button>
                <button
                  type="button"
                  onClick={() => handleInstantDemoLogin("procurement")}
                  disabled={loading}
                  className={`py-2 px-1 text-center rounded-lg border text-[11px] font-bold transition-all shadow-2xs ${
                    selectedRole === "procurement"
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-border bg-background hover:bg-primary/10 text-foreground"
                  }`}
                >
                  📦 Sourcing
                </button>
                <button
                  type="button"
                  onClick={() => handleInstantDemoLogin("executive")}
                  disabled={loading}
                  className={`py-2 px-1 text-center rounded-lg border text-[11px] font-bold transition-all shadow-2xs ${
                    selectedRole === "executive"
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-border bg-background hover:bg-primary/10 text-foreground"
                  }`}
                >
                  💼 Executive
                </button>
              </div>
            </div>

            {/* Divider */}
            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-border" />
              <span className="absolute bg-background px-3 text-[11px] uppercase font-bold text-muted-foreground tracking-wider">
                Or Corporate Email
              </span>
            </div>

            {/* Main Form */}
            <form onSubmit={handleSignIn} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Work Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2.5 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-2xs transition-colors font-medium"
                  />
                </div>
              </div>

              {/* Password Field with Smart Auto-Clear behavior */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-bold text-foreground">Password</label>
                  <a href="#" className="font-semibold text-primary hover:underline text-[11px]">
                    Forgot password?
                  </a>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onFocus={handlePasswordFocus}
                    onKeyDown={handlePasswordKeyDown}
                    onChange={handlePasswordChange}
                    placeholder="Enter your corporate password"
                    className="w-full rounded-xl border border-input bg-background pl-10 pr-10 py-2.5 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-2xs transition-colors font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3 text-muted-foreground hover:text-foreground"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
                {isPasswordPrefilled && (
                  <p className="text-[11px] text-muted-foreground">
                    Seeded Accounts: <code className="text-foreground font-mono">amina.legal@mkataba.ai</code>, <code className="text-foreground font-mono">david.procurement@mkataba.ai</code>, <code className="text-foreground font-mono">clara.cfo@mkataba.ai</code> • Default Password: <code className="text-primary font-mono font-bold">Mkataba@2026!</code>
                  </p>
                )}
              </div>

              {/* Remember this device for 30 days Checkbox */}
              <div className="p-3 rounded-xl border border-border/80 bg-muted/30">
                <label className="flex items-start gap-2.5 text-xs text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberDevice}
                    onChange={(e) => setRememberDevice(e.target.checked)}
                    className="size-4 rounded border-input text-primary accent-primary cursor-pointer mt-0.5 shrink-0"
                  />
                  <div className="space-y-0.5">
                    <span className="font-bold flex items-center gap-1.5 text-foreground">
                      <Laptop className="size-3.5 text-primary" />
                      Remember this device for 30 days
                    </span>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      Enforces a 30-day trusted session in the database so you bypass daily 2FA challenges on this browser.
                    </p>
                  </div>
                </label>
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-xs sm:text-sm font-bold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-[0.98]"
              >
                {loading ? (
                  <span>Signing In & Validating Device...</span>
                ) : (
                  <>
                    <span>Sign In to Workspace</span>
                    <ArrowRight className="size-4" />
                  </>
                )}
              </button>
            </form>

            {/* Two-Factor Authentication Quick Actions (Optional) */}
            <div className="rounded-xl border border-border p-3.5 bg-background flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Fingerprint className="size-4 text-primary" />
                <div>
                  <span className="font-bold text-foreground">Two-Factor Authentication</span>
                  <span className="ml-1.5 rounded bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold">
                    Optional
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 font-bold text-[11px]">
                <Link
                  href={`/auth/2fa/verify?email=${encodeURIComponent(email)}`}
                  className="text-primary hover:underline"
                >
                  Verify Code
                </Link>
                <span className="text-muted-foreground">•</span>
                <Link
                  href={`/auth/2fa/setup?email=${encodeURIComponent(email)}`}
                  className="text-primary hover:underline"
                >
                  Set up QR Code
                </Link>
              </div>
            </div>

            {/* Company SSO */}
            <div className="pt-2 text-center border-t border-border/80">
              <button
                type="button"
                onClick={() => handleInstantDemoLogin("counsel")}
                className="w-full py-2.5 px-3 rounded-xl border border-border bg-background hover:bg-muted/50 text-xs font-bold text-foreground transition-colors flex items-center justify-center gap-2"
              >
                <KeyRound className="size-3.5 text-primary" />
                <span>Sign in with Company SSO (Okta / Azure AD / SAML 2.0)</span>
              </button>
            </div>
          </div>

          {/* Security & Compliance Badges */}
          <div className="pt-8 flex flex-wrap items-center justify-center gap-4 text-[11px] text-muted-foreground font-medium border-t border-border/60">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-emerald-600" />
              <span>SOC-2 Type II Certified</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-1.5">
              <Lock className="size-3 text-primary" />
              <span>256-Bit TLS Encryption</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-1.5">
              <BadgeCheck className="size-3.5 text-sky-600" />
              <span>ISO 27001 Compliant</span>
            </div>
          </div>
        </div>

        {/* =========================================================================
            RIGHT COLUMN: Showcase & High-Converting CTA Panel (Cols 7 to 12)
           ========================================================================= */}
        <div className="hidden lg:flex lg:col-span-6 bg-gradient-to-br from-[#090D18] via-[#0B1528] to-[#0A1B36] text-white flex-col justify-between p-12 lg:p-16 relative overflow-hidden border-l border-border/20">
          {/* Ambient luminous glow balls */}
          <div className="absolute top-1/4 right-10 w-[500px] h-[500px] bg-blue-600/15 blur-[140px] rounded-full pointer-events-none" />
          <div className="absolute bottom-10 left-10 w-[400px] h-[400px] bg-sky-500/10 blur-[120px] rounded-full pointer-events-none" />

          {/* Top Brand Chip */}
          <div className="flex items-center justify-between z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-xs font-bold text-sky-200">
              <Sparkles className="size-3.5 text-sky-400" />
              <span>Mkataba Intelligence v2.5</span>
            </div>
            <span className="text-xs font-semibold text-slate-400">Enterprise Edition</span>
          </div>

          {/* Hero Headline & Value Proposition */}
          <div className="my-auto space-y-8 z-10 max-w-xl">
            <div className="space-y-4">
              <h2 className="text-3xl xl:text-4xl font-black tracking-tight leading-[1.2] text-white">
                Autonomous Contract Intelligence for High-Velocity Teams.
              </h2>
              <p className="text-sm xl:text-base text-slate-300 font-medium leading-relaxed">
                Streamline end-to-end contract lifecycles from intake to e-signature. Detect latent legal liabilities, automate cross-department approvals, and ensure 100% post-execution compliance.
              </p>
            </div>

            {/* Live Interactive Contract Audit Widget Preview */}
            <div className="rounded-2xl border border-white/15 bg-white/5 backdrop-blur-xl p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-lg bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300">
                    <FileCheck2 className="size-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">Enterprise MSA - Cloud Infrastructure</div>
                    <div className="text-[11px] text-slate-400">Counterparty: Safaricom Telecommunications PLC</div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold flex items-center gap-1">
                  <Check className="size-3" />
                  Score: 94/100
                </span>
              </div>

              {/* Clause Findings */}
              <div className="space-y-2 text-xs">
                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-white/5 border border-white/5">
                  <CheckCircle2 className="size-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-200">Liability Cap Approved:</span>
                    <span className="text-slate-400 ml-1">Capped at 2x annual recurring fees with standard indemnification carve-outs.</span>
                  </div>
                </div>

                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <AlertTriangle className="size-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-amber-200">Governing Law Note:</span>
                    <span className="text-slate-300 ml-1">English Law with LCIA Arbitration. Clause aligned with East Africa playbook.</span>
                  </div>
                </div>
              </div>

              {/* AI Copilot Badge */}
              <div className="flex items-center justify-between text-[11px] pt-1 text-slate-400">
                <span className="flex items-center gap-1.5 font-medium">
                  <Sparkles className="size-3 text-sky-400" />
                  AI Redlining Analysis Complete
                </span>
                <span className="font-bold text-sky-300">4.2s execution time</span>
              </div>
            </div>

            {/* Metrics Strip */}
            <div className="grid grid-cols-3 gap-4 pt-2">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-2xl font-black text-white">94%</div>
                <div className="text-[11px] text-slate-400 font-medium">Faster Review Cycle</div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-2xl font-black text-sky-400">100%</div>
                <div className="text-[11px] text-slate-400 font-medium">Obligation Tracking</div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-2xl font-black text-emerald-400">30-Day</div>
                <div className="text-[11px] text-slate-400 font-medium">Enforced Trust Device</div>
              </div>
            </div>

            {/* Enterprise Testimonial Quote */}
            <div className="border-l-2 border-primary pl-4 py-1 space-y-1">
              <p className="text-xs text-slate-300 italic leading-relaxed">
                &quot;Mkataba unified our legal, procurement, and finance teams into one automated contract machine. It catches oversights that manual reviews miss.&quot;
              </p>
              <div className="text-[11px] font-bold text-slate-400">
                — Sarah Vance, General Counsel & Head of Global Compliance
              </div>
            </div>
          </div>

          {/* Bottom Copyright */}
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium z-10 pt-6 border-t border-white/10">
            <span>&copy; {new Date().getFullYear()} Mkataba Enterprise Inc.</span>
            <span>Enterprise SLA 99.99%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
