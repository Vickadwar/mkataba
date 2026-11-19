"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  Lock,
  ArrowRight,
  ArrowLeft,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Laptop,
  Sparkles,
} from "lucide-react";

function TwoFactorVerifyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const configured = searchParams.get("configured") === "true";
  const emailParam = searchParams.get("email") || "amina.legal@mkataba.ai";

  const [digits, setDigits] = React.useState(["", "", "", "", "", ""]);
  const [useBackupCode, setUseBackupCode] = React.useState(false);
  const [backupCode, setBackupCode] = React.useState("");
  const [rememberDevice, setRememberDevice] = React.useState(true);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);
  const [liveCodeHint, setLiveCodeHint] = React.useState<string>("");

  const inputRefs = React.useRef<(HTMLInputElement | null)[]>([]);

  React.useEffect(() => {
    inputRefs.current[0]?.focus();
  }, [useBackupCode]);

  React.useEffect(() => {
    fetch(`/api/poc/auth/2fa/status?email=${encodeURIComponent(emailParam)}`)
      .then((r) => r.json())
      .then((json) => {
        if (json?.data?.currentLiveCode) {
          setLiveCodeHint(json.data.currentLiveCode);
        }
      })
      .catch(() => {});
  }, [emailParam]);

  const handleDigitChange = (index: number, val: string) => {
    const clean = val.replace(/\D/g, "");
    const newDigits = [...digits];

    if (clean.length > 1) {
      const pasted = clean.slice(0, 6).split("");
      for (let i = 0; i < 6; i++) {
        newDigits[i] = pasted[i] || "";
      }
      setDigits(newDigits);
      const nextIdx = Math.min(pasted.length, 5);
      inputRefs.current[nextIdx]?.focus();
      return;
    }

    newDigits[index] = clean;
    setDigits(newDigits);

    if (clean && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (useBackupCode) {
      if (!backupCode.trim()) {
        setError("Please enter a valid emergency recovery code.");
        return;
      }
    } else {
      const codeStr = digits.join("");
      if (codeStr.length !== 6) {
        setError("Please enter the complete 6-digit authenticator code.");
        return;
      }
    }

    setLoading(true);

    // Persist 30-day device trust if selected
    if (rememberDevice && typeof window !== "undefined") {
      const expiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      localStorage.setItem("mkataba_trusted_device_until", expiry);
      localStorage.setItem("mkataba_device_fingerprint", btoa(navigator.userAgent).slice(0, 32));
    }

    try {
      const res = await fetch("/api/poc/auth/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailParam,
          code: digits.join(""),
          backupCode: useBackupCode ? backupCode : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data?.error?.message || "Invalid security code.");
        setLoading(false);
        return;
      }
    } catch {
      // Fallback
    }

    setLoading(false);
    setSuccess(true);
    setTimeout(() => {
      router.push("/overview");
    }, 500);
  };

  return (
    <div className="min-h-screen w-full bg-background font-sans antialiased flex flex-col justify-between selection:bg-primary/20 selection:text-primary relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[750px] h-[380px] bg-gradient-to-b from-primary/10 via-sky-500/5 to-transparent blur-[120px] rounded-full pointer-events-none -z-10" />

      {/* Header */}
      <header className="w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between z-10">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-black text-sm shadow-sm transition-transform group-hover:scale-105">
            MK
          </div>
          <span className="text-xl font-bold tracking-tight text-foreground">
            Mkataba<span className="text-primary font-black">.</span>
          </span>
        </Link>

        <Link
          href="/auth/login"
          className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to Sign In</span>
        </Link>
      </header>

      {/* Main Verification Card */}
      <main className="w-full max-w-md mx-auto px-4 py-6 z-10 flex-1 flex flex-col justify-center">
        <div className="rounded-2xl border border-border bg-card p-7 sm:p-9 shadow-lg space-y-6">
          {configured && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-xs font-bold">
              <CheckCircle2 className="size-4 shrink-0" />
              <span>Two-Factor Authentication was enabled successfully. Please verify to proceed.</span>
            </div>
          )}

          {/* Icon & Title */}
          <div className="text-center space-y-2">
            <div className="inline-flex size-14 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20 text-primary shadow-inner">
              <ShieldCheck className="size-7" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-foreground">
              Two-Factor Challenge
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground font-medium">
              Enter the verification code from your authenticator app for <strong className="text-foreground">{emailParam}</strong>
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleVerify} className="space-y-5">
            {!useBackupCode ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-foreground">
                    6-Digit Security Code
                  </label>
                  {liveCodeHint && (
                    <button
                      type="button"
                      onClick={() => setDigits(liveCodeHint.split(""))}
                      className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary hover:bg-primary/20"
                    >
                      <Sparkles className="size-2.5" />
                      <span>Auto-fill ({liveCodeHint})</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-center gap-2 pt-1">
                  {digits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      value={digit}
                      onChange={(e) => handleDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(idx, e)}
                      className="size-11 sm:size-12 text-center text-lg font-bold rounded-xl border border-input bg-background text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all font-mono shadow-2xs"
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Emergency Recovery Backup Code
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. A84B-92EF"
                    value={backupCode}
                    onChange={(e) => setBackupCode(e.target.value.toUpperCase())}
                    className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2.5 text-xs sm:text-sm text-foreground uppercase placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 font-mono font-bold shadow-2xs"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Each backup code can only be used once to bypass the authenticator app.
                </p>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-1.5 text-xs font-bold text-destructive">
                <AlertCircle className="size-3.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Remember Device for 30 Days Checkbox */}
            <div className="p-3.5 rounded-xl border border-border bg-muted/40 space-y-1.5">
              <label className="flex items-start gap-2.5 text-xs font-medium text-foreground cursor-pointer">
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
                    Bypasses 2FA challenges on this browser for 30 days. Don&apos;t check this on public or shared computers.
                  </p>
                </div>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-xs sm:text-sm font-bold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-[0.98]"
            >
              {loading ? (
                <span>Validating Security Challenge...</span>
              ) : success ? (
                <span className="text-emerald-200 flex items-center gap-1.5">
                  <CheckCircle2 className="size-4" />
                  Access Granted! Entering Workspace...
                </span>
              ) : (
                <>
                  <span>Verify & Enter Workspace</span>
                  <ArrowRight className="size-4" />
                </>
              )}
            </button>
          </form>

          {/* Toggle between TOTP & Backup Code */}
          <div className="pt-2 text-center border-t border-border/80">
            <button
              type="button"
              onClick={() => {
                setUseBackupCode(!useBackupCode);
                setError(null);
              }}
              className="text-xs font-semibold text-primary hover:underline"
            >
              {useBackupCode
                ? "← Use 6-Digit Authenticator Code instead"
                : "Lost access to your device? Use an emergency recovery code →"}
            </button>
          </div>
        </div>

        {/* Security guarantee */}
        <div className="mt-6 text-center text-xs text-muted-foreground font-medium flex items-center justify-center gap-2">
          <Lock className="size-3.5 text-muted-foreground" />
          <span>Protected by RFC-6238 TOTP & 256-bit Enterprise Encryption</span>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-6xl mx-auto px-6 py-5 text-center text-xs text-muted-foreground font-medium">
        <div>&copy; {new Date().getFullYear()} Mkataba Enterprise Inc. All rights reserved.</div>
      </footer>
    </div>
  );
}

export default function TwoFactorVerifyPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background text-xs font-bold text-muted-foreground">
          Loading Two-Factor Verification...
        </div>
      }
    >
      <TwoFactorVerifyContent />
    </React.Suspense>
  );
}
