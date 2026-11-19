"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Check,
} from "lucide-react";

export default function ChangePasswordPage() {
  const router = useRouter();
  const [userEmail, setUserEmail] = React.useState("");
  const [userName, setUserName] = React.useState("");
  const [forcedReset, setForcedReset] = React.useState(true);
  const [minLength, setMinLength] = React.useState(10);
  const [checking, setChecking] = React.useState(true);
  const [sessionExpired, setSessionExpired] = React.useState(false);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showNew, setShowNew] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/v1/auth/change-password/status", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && json.data) {
          setUserEmail(json.data.email || "");
          setUserName(json.data.name || "");
          setForcedReset(Boolean(json.data.forcedReset));
          setMinLength(Number(json.data.minPasswordLength) || 10);
        } else {
          setSessionExpired(true);
        }
      })
      .catch(() => setSessionExpired(true))
      .finally(() => setChecking(false));
  }, []);

  const checks = [
    { label: `At least ${minLength} characters`, ok: newPassword.length >= minLength },
    { label: "Uppercase letter (A-Z)", ok: /[A-Z]/.test(newPassword) },
    { label: "Lowercase letter (a-z)", ok: /[a-z]/.test(newPassword) },
    { label: "Number (0-9)", ok: /[0-9]/.test(newPassword) },
    { label: "Special character (!@#$%^&*)", ok: /[^A-Za-z0-9]/.test(newPassword) },
    { label: "Passwords match", ok: newPassword.length > 0 && newPassword === confirmPassword },
  ];

  const allChecksValid = checks.every((c) => c.ok);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!allChecksValid) {
      setError("Please satisfy all password requirements before continuing.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: forcedReset ? undefined : currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setError(json?.error?.message || "Failed to update password.");
        setSubmitting(false);
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        if (json.requires2FASetup) {
          router.push("/auth/2fa/setup");
        } else if (json.requires2FA) {
          router.push("/auth/2fa/verify");
        } else {
          window.location.href = "/overview";
        }
      }, 450);
    } catch {
      setError("Network error while updating password.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-white text-slate-900 grid grid-cols-1 lg:grid-cols-2">
      {/* Left Side: Clean White Form */}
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

        <div className="w-full max-w-sm mx-auto my-auto py-8 space-y-5">
          {checking ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Verifying session...
            </div>
          ) : sessionExpired ? (
            <div className="space-y-4 text-center py-4">
              <div className="inline-flex size-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 mx-auto">
                <AlertCircle className="size-6" />
              </div>
              <h1 className="text-lg font-black text-slate-900">Session Expired</h1>
              <p className="text-xs text-slate-500">
                Please sign in again using your temporary password to set a new password.
              </p>
              <Link
                href="/auth/login"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-white hover:bg-primary/90"
              >
                <span>Return to Sign In</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <h1 className="text-2xl font-black tracking-tight text-slate-900">
                  Set your new password
                </h1>
                <p className="text-xs text-slate-500 font-medium">
                  {forcedReset
                    ? `Welcome${userName ? `, ${userName}` : ""}. Create a personal password for `
                    : "Update the password for "}
                  <strong className="text-slate-900">{userEmail}</strong>.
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
                  <span>Password updated! Signing you in...</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {!forcedReset && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800 block">Current Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3 size-4 text-slate-400" />
                      <input
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter current password"
                        className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800 block">New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3 size-4 text-slate-400" />
                    <input
                      type={showNew ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Create a strong password"
                      className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-10 py-2.5 text-sm text-slate-900 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew((v) => !v)}
                      className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-slate-700"
                    >
                      {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800 block">Confirm New Password</label>
                  <div className="relative">
                    <ShieldCheck className="absolute left-3.5 top-3 size-4 text-slate-400" />
                    <input
                      type={showConfirm ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your new password"
                      className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-10 py-2.5 text-sm text-slate-900 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-slate-700"
                    >
                      {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !allChecksValid || success}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-primary/90 disabled:opacity-50 transition-all"
                >
                  <span>{submitting ? "Saving..." : "Save Password & Continue"}</span>
                  <ArrowRight className="size-4" />
                </button>
              </form>
            </>
          )}
        </div>

        <footer className="text-[11px] text-slate-400">
          &copy; {new Date().getFullYear()} Mkataba Enterprise CLM
        </footer>
      </div>

      {/* Right Side: Minimalist Password Security Checklist */}
      <div className="hidden lg:flex flex-col justify-center p-14 bg-slate-50/70 border-l border-slate-100">
        <div className="max-w-md mx-auto space-y-6">
          <div className="inline-flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <KeyRound className="size-6" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black tracking-tight text-slate-900">
              Account Security Standards
            </h2>
            <p className="text-sm text-slate-500">
              Your new password replaces your temporary credentials and activates your workspace session immediately.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5 shadow-2xs">
            <div className="text-xs font-bold text-slate-900 mb-1">Password Requirements</div>
            {checks.map((item) => (
              <div
                key={item.label}
                className={`flex items-center gap-2.5 text-xs font-medium ${
                  item.ok ? "text-emerald-600" : "text-slate-500"
                }`}
              >
                <span
                  className={`flex size-4 items-center justify-center rounded-full border ${
                    item.ok
                      ? "bg-emerald-50 border-emerald-300 text-emerald-600"
                      : "border-slate-200 bg-slate-50"
                  }`}
                >
                  {item.ok && <Check className="size-2.5" />}
                </span>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
