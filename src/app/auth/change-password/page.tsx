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
  const [userEmail, setUserEmail] = React.useState<string>("");
  const [userName, setUserName] = React.useState<string>("");
  const [forcedReset, setForcedReset] = React.useState<boolean>(true);
  const [minLength, setMinLength] = React.useState<number>(10);
  const [checking, setChecking] = React.useState<boolean>(true);
  const [sessionExpired, setSessionExpired] = React.useState<boolean>(false);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showNew, setShowNew] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/v1/auth/change-password/status")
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
    { label: "Contains an uppercase letter (A-Z)", ok: /[A-Z]/.test(newPassword) },
    { label: "Contains a lowercase letter (a-z)", ok: /[a-z]/.test(newPassword) },
    { label: "Contains a number (0-9)", ok: /[0-9]/.test(newPassword) },
    { label: "Contains a special character (!@#$%^&*)", ok: /[^A-Za-z0-9]/.test(newPassword) },
    { label: "Passwords match", ok: newPassword.length > 0 && newPassword === confirmPassword },
  ];

  const allChecksValid = checks.every((c) => c.ok);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!allChecksValid) {
      setError("Please satisfy all password security requirements before continuing.");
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
          router.push("/overview");
          router.refresh();
        }
      }, 600);
    } catch {
      setError("Network error while updating password.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-background font-sans antialiased flex flex-col justify-between relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[750px] h-[360px] bg-gradient-to-b from-primary/10 via-sky-500/5 to-transparent blur-[120px] rounded-full pointer-events-none -z-10" />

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
        <div className="rounded-2xl border border-border bg-card p-7 sm:p-8 shadow-lg space-y-5">
          {checking ? (
            <div className="py-8 text-center text-xs text-muted-foreground font-medium">
              Verifying secure password reset session...
            </div>
          ) : sessionExpired ? (
            <div className="space-y-4 text-center py-4">
              <div className="inline-flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive mx-auto">
                <AlertCircle className="size-6" />
              </div>
              <h1 className="text-lg font-black text-foreground">
                Password Reset Session Expired
              </h1>
              <p className="text-xs text-muted-foreground">
                Please sign in again using your work email and temporary password to set your new password.
              </p>
              <Link
                href="/auth/login"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground hover:bg-primary/90"
              >
                <span>Return to Sign In</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-2 text-center">
                <div className="inline-flex size-12 items-center justify-center rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 mx-auto">
                  <KeyRound className="size-6" />
                </div>
                <h1 className="text-2xl font-black tracking-tight text-foreground">
                  Set Your New Password
                </h1>
                <p className="text-xs text-muted-foreground font-medium">
                  {forcedReset
                    ? `Welcome${userName ? `, ${userName}` : ""}. A password update is required before entering your workspace`
                    : "Update your account password"}
                  {userEmail ? (
                    <>
                      {" "}for <strong className="text-foreground">{userEmail}</strong>.
                    </>
                  ) : (
                    "."
                  )}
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
                  <span>Password updated securely! Signing you in...</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {!forcedReset && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground block">
                      Current Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
                      <input
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter current password"
                        className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
                    <input
                      type={showNew ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Create a strong permanent password"
                      className="w-full rounded-xl border border-input bg-background pl-10 pr-10 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew((v) => !v)}
                      className="absolute right-3 top-2.5 p-1 text-muted-foreground hover:text-foreground"
                    >
                      {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <ShieldCheck className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
                    <input
                      type={showConfirm ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your new password"
                      className="w-full rounded-xl border border-input bg-background pl-10 pr-10 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      className="absolute right-3 top-2.5 p-1 text-muted-foreground hover:text-foreground"
                    >
                      {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                {/* Real-time password complexity checklist */}
                <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-1.5">
                  <div className="text-[11px] font-bold text-foreground mb-1">
                    Security Requirements
                  </div>
                  {checks.map((item) => (
                    <div
                      key={item.label}
                      className={`flex items-center gap-2 text-[11px] font-medium ${
                        item.ok ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
                      }`}
                    >
                      <span
                        className={`flex size-4 items-center justify-center rounded-full border ${
                          item.ok
                            ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-600"
                            : "border-border"
                        }`}
                      >
                        {item.ok && <Check className="size-2.5" />}
                      </span>
                      <span>{item.label}</span>
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={submitting || !allChecksValid || success}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50 transition-all"
                >
                  <span>{submitting ? "Updating Password..." : "Save Password & Continue"}</span>
                  <ArrowRight className="size-4" />
                </button>
              </form>
            </>
          )}
        </div>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-6 py-5 text-center text-[11px] text-muted-foreground">
        &copy; {new Date().getFullYear()} Mkataba Enterprise CLM • Scrypt Salted Password Governance
      </footer>
    </div>
  );
}
