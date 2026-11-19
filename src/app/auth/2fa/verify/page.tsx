"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  Laptop,
} from "lucide-react";

export default function TwoFactorVerifyPage() {
  const router = useRouter();

  const [email, setEmail] = React.useState("");
  const [digits, setDigits] = React.useState(["", "", "", "", "", ""]);
  const [useBackupCode, setUseBackupCode] = React.useState(false);
  const [backupCode, setBackupCode] = React.useState("");
  const [rememberDevice, setRememberDevice] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);

  const inputRefs = React.useRef<(HTMLInputElement | null)[]>([]);

  React.useEffect(() => {
    inputRefs.current[0]?.focus();
  }, [useBackupCode]);

  React.useEffect(() => {
    fetch("/api/v1/auth/2fa/status")
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && json.data?.email) {
          setEmail(json.data.email);
        } else {
          router.push("/auth/login");
        }
      })
      .catch(() => router.push("/auth/login"));
  }, [router]);

  const handleDigitChange = (index: number, val: string) => {
    const clean = val.replace(/\D/g, "");
    const next = [...digits];
    if (clean.length > 1) {
      const pasted = clean.slice(0, 6).split("");
      for (let i = 0; i < 6; i++) next[i] = pasted[i] || "";
      setDigits(next);
      inputRefs.current[Math.min(pasted.length, 5)]?.focus();
      return;
    }
    next[index] = clean;
    setDigits(next);
    if (clean && index < 5) inputRefs.current[index + 1]?.focus();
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
        setError("Please enter an emergency recovery backup code.");
        return;
      }
    } else if (digits.join("").length !== 6) {
      setError("Please enter all 6 digits from your authenticator app.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: useBackupCode ? undefined : digits.join(""),
          backupCode: useBackupCode ? backupCode.trim() : undefined,
          rememberDevice,
        }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setError(json?.error?.message || "Invalid verification code.");
        setLoading(false);
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        router.push("/overview");
        router.refresh();
      }, 450);
    } catch {
      setError("Unable to verify code. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-background font-sans antialiased flex flex-col justify-between relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[750px] h-[380px] bg-gradient-to-b from-primary/10 via-sky-500/5 to-transparent blur-[120px] rounded-full pointer-events-none -z-10" />

      <header className="w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between z-10">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-black text-sm shadow-sm">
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

      <main className="w-full max-w-md mx-auto px-4 py-6 z-10 flex-1 flex flex-col justify-center">
        <div className="rounded-2xl border border-border bg-card p-7 sm:p-9 shadow-lg space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex size-14 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20 text-primary">
              <ShieldCheck className="size-7" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-foreground">
              Two-Factor Verification
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground font-medium">
              Enter the security code from your authenticator app
              {email ? (
                <>
                  {" "}for <strong className="text-foreground">{email}</strong>
                </>
              ) : null}
              .
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs font-bold">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-xs font-bold">
              <CheckCircle2 className="size-4 shrink-0" />
              <span>Verified! Opening your workspace...</span>
            </div>
          )}

          <form onSubmit={handleVerify} className="space-y-5">
            {!useBackupCode ? (
              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground block">
                  6-Digit Authenticator Code
                </label>
                <div className="flex items-center justify-center gap-2">
                  {digits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={digit}
                      onChange={(e) => handleDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(idx, e)}
                      className="size-11 sm:size-12 text-center text-lg font-bold rounded-xl border border-input bg-background text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 font-mono"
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
                    placeholder="e.g. ABCD-1234"
                    value={backupCode}
                    onChange={(e) => setBackupCode(e.target.value.toUpperCase())}
                    className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2.5 text-sm text-foreground uppercase outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 font-mono font-bold"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Each recovery code is single-use and permanently consumed after sign-in.
                </p>
              </div>
            )}

            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-border bg-muted/40 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={rememberDevice}
                onChange={(e) => setRememberDevice(e.target.checked)}
                className="mt-0.5 rounded border-input"
              />
              <div className="space-y-0.5">
                <span className="font-bold text-foreground flex items-center gap-1.5">
                  <Laptop className="size-3.5 text-primary" />
                  Trust this browser for 30 days
                </span>
                <span className="text-[11px] text-muted-foreground block">
                  Only enable on your personal, password-protected workstation.
                </span>
              </div>
            </label>

            <button
              type="submit"
              disabled={loading || success}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50"
            >
              <span>{loading ? "Verifying..." : "Verify & Sign In"}</span>
              <ArrowRight className="size-4" />
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setUseBackupCode((v) => !v);
                  setError(null);
                }}
                className="text-xs font-bold text-primary hover:underline"
              >
                {useBackupCode
                  ? "Use 6-digit authenticator app code instead"
                  : "Lost your device? Use an emergency recovery backup code"}
              </button>
            </div>
          </form>
        </div>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-6 py-5 text-center text-[11px] text-muted-foreground">
        &copy; {new Date().getFullYear()} Mkataba Enterprise CLM • RFC 6238 TOTP Security
      </footer>
    </div>
  );
}
