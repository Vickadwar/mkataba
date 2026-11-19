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
  Lock,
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
    fetch("/api/v1/auth/2fa/status", { cache: "no-store" })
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
        setError("Please enter a recovery backup code.");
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
        window.location.href = "/overview";
      }, 350);
    } catch {
      setError("Unable to verify code. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-white text-slate-900 grid grid-cols-1 lg:grid-cols-2">
      {/* Left Side: Clean White Verification Form */}
      <div className="flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-white">
        <header className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-white font-black text-sm shadow-xs">
              MK
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">
              Mkataba<span className="text-primary font-black">.</span>
            </span>
          </Link>
          <Link
            href="/auth/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Sign In</span>
          </Link>
        </header>

        <div className="w-full max-w-sm mx-auto my-auto py-8 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-black tracking-tight text-slate-900">
              Two-Factor Verification
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              Enter the 6-digit code from your authenticator app
              {email ? (
                <>
                  {" "}for <strong className="text-slate-900">{email}</strong>
                </>
              ) : null}
              .
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
              <CheckCircle2 className="size-4 shrink-0" />
              <span>Verified! Opening your workspace...</span>
            </div>
          )}

          <form onSubmit={handleVerify} className="space-y-5">
            {!useBackupCode ? (
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-800 block">
                  6-Digit Security Code
                </label>
                <div className="flex items-center justify-between gap-2">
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
                      className="size-12 text-center text-lg font-bold rounded-xl border border-slate-200 bg-white text-slate-900 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 font-mono"
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 block">
                  Recovery Backup Code
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3.5 top-3 size-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. ABCD-1234"
                    value={backupCode}
                    onChange={(e) => setBackupCode(e.target.value.toUpperCase())}
                    className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 uppercase outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 font-mono font-bold"
                  />
                </div>
              </div>
            )}

            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={rememberDevice}
                onChange={(e) => setRememberDevice(e.target.checked)}
                className="mt-0.5 rounded border-slate-300"
              />
              <div>
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Laptop className="size-3.5 text-primary" />
                  Trust this browser for 30 days
                </span>
                <span className="text-[11px] text-slate-500 block mt-0.5">
                  Skip 2FA prompts on this personal workstation for 30 days.
                </span>
              </div>
            </label>

            <button
              type="submit"
              disabled={loading || success}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-primary/90 disabled:opacity-50"
            >
              <span>{loading ? "Verifying..." : "Verify & Continue"}</span>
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
                  ? "Use 6-digit authenticator code instead"
                  : "Use an emergency recovery backup code"}
              </button>
            </div>
          </form>
        </div>

        <footer className="text-[11px] text-slate-400">
          &copy; {new Date().getFullYear()} Mkataba Enterprise CLM
        </footer>
      </div>

      {/* Right Side: Minimalist Security Context */}
      <div className="hidden lg:flex flex-col justify-center p-14 bg-slate-50/70 border-l border-slate-100">
        <div className="max-w-md mx-auto space-y-5">
          <div className="inline-flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <ShieldCheck className="size-6" />
          </div>
          <h2 className="text-2xl font-black tracking-tight text-slate-900">
            Two-Factor Account Protection
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed">
            Every sign-in is verified against your authenticator app or a single-use emergency backup code to protect sensitive contracts and approvals.
          </p>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-start gap-3 shadow-2xs">
            <Lock className="size-4 text-primary shrink-0 mt-0.5" />
            <div className="text-xs text-slate-600 leading-relaxed">
              Lost access to your authenticator device? Use one of your saved recovery codes or ask your organization administrator to reset your 2FA enrollment.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
