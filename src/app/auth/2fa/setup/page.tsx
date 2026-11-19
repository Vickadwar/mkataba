"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Smartphone,
  KeyRound,
  Copy,
  Check,
  Download,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  PowerOff,
  CheckCircle2,
} from "lucide-react";
import { QRCodeDisplay } from "@/components/ui/qr-code";

export default function TwoFactorSetupPage() {
  const router = useRouter();

  const [loadingStatus, setLoadingStatus] = React.useState(true);
  const [email, setEmail] = React.useState("");
  const [secret, setSecret] = React.useState("");
  const [totpUri, setTotpUri] = React.useState("");
  const [isCurrentlyEnabled, setIsCurrentlyEnabled] = React.useState(false);
  const [enforcedSetup, setEnforcedSetup] = React.useState(false);
  const [backupCodesRemaining, setBackupCodesRemaining] = React.useState(0);
  const [generatedBackupCodes, setGeneratedBackupCodes] = React.useState<string[] | null>(null);

  const [copiedKey, setCopiedKey] = React.useState(false);
  const [copiedCodes, setCopiedCodes] = React.useState(false);
  const [code, setCode] = React.useState(["", "", "", "", "", ""]);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [statusBanner, setStatusBanner] = React.useState<string | null>(null);

  const inputRefs = React.useRef<(HTMLInputElement | null)[]>([]);

  const fetchStatus = React.useCallback(async () => {
    setLoadingStatus(true);
    try {
      const res = await fetch("/api/v1/auth/2fa/status", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        router.push("/auth/login");
        return;
      }
      setEmail(json.data.email || "");
      setSecret(json.data.secret || "");
      setTotpUri(json.data.otpauthUri || "");
      setIsCurrentlyEnabled(Boolean(json.data.twoFactorEnabled));
      setEnforcedSetup(Boolean(json.data.enforcedSetup));
      setBackupCodesRemaining(Number(json.data.backupCodesRemaining) || 0);
    } catch {
      setError("Failed to load 2FA configuration.");
    } finally {
      setLoadingStatus(false);
    }
  }, [router]);

  React.useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const handleCopyKey = () => {
    if (!secret) return;
    navigator.clipboard.writeText(secret);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const handleCopyCodes = () => {
    if (!generatedBackupCodes) return;
    navigator.clipboard.writeText(generatedBackupCodes.join("\n"));
    setCopiedCodes(true);
    setTimeout(() => setCopiedCodes(false), 2000);
  };

  const handleDownloadCodes = () => {
    if (!generatedBackupCodes) return;
    const content = `MKATABA - 2FA RECOVERY BACKUP CODES\nAccount: ${email}\nGenerated: ${new Date().toISOString()}\n\nEach code can only be used once:\n${generatedBackupCodes.map((c, i) => `${i + 1}. ${c}`).join("\n")}\n`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mkataba-2fa-backup-codes.txt";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDigitChange = (index: number, val: string) => {
    const clean = val.replace(/\D/g, "");
    const next = [...code];
    if (clean.length > 1) {
      const digits = clean.slice(0, 6).split("");
      for (let i = 0; i < 6; i++) next[i] = digits[i] || "";
      setCode(next);
      inputRefs.current[Math.min(digits.length, 5)]?.focus();
      return;
    }
    next[index] = clean;
    setCode(next);
    if (clean && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullCode = code.join("");
    if (fullCode.length !== 6) {
      setError("Enter all 6 digits from your authenticator app.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/auth/2fa/enable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: fullCode }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error?.message || "Invalid 6-digit code. Please try again.");
        setSubmitting(false);
        return;
      }

      setIsCurrentlyEnabled(true);
      setGeneratedBackupCodes(json.data.backupCodes || []);
      setBackupCodesRemaining((json.data.backupCodes || []).length);
      setStatusBanner("Two-Factor Authentication is now active. Save your recovery codes below.");
      setSubmitting(false);
    } catch {
      setError("Network error while activating 2FA.");
      setSubmitting(false);
    }
  };

  const handleDisable2fa = async () => {
    setError(null);
    const res = await fetch("/api/v1/auth/2fa/disable", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setError(json?.error?.message || "Cannot disable 2FA.");
      return;
    }
    setGeneratedBackupCodes(null);
    setStatusBanner("Two-Factor Authentication has been disabled.");
    fetchStatus();
  };

  return (
    <div className="min-h-screen w-full bg-white text-slate-900 grid grid-cols-1 lg:grid-cols-2">
      {/* Left Side: Clean White Verification / Action Panel */}
      <div className="flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-white">
        <header className="flex items-center justify-between">
          <Link href="/overview" className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-white font-black text-sm shadow-xs">
              MK
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">
              Mkataba<span className="text-primary font-black">.</span>
            </span>
          </Link>

          {!enforcedSetup && (
            <Link
              href="/overview"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft className="size-3.5" />
              <span>Back to Workspace</span>
            </Link>
          )}
        </header>

        <div className="w-full max-w-md mx-auto my-auto py-8 space-y-5">
          {loadingStatus ? (
            <div className="py-10 text-center text-xs text-slate-400">Loading 2FA setup...</div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <h1 className="text-2xl font-black tracking-tight text-slate-900">
                    Two-Factor Authentication
                  </h1>
                  <p className="text-xs text-slate-500">
                    Account: <strong className="text-slate-900">{email}</strong>
                  </p>
                </div>
                {isCurrentlyEnabled && !generatedBackupCodes && (
                  <button
                    type="button"
                    onClick={handleDisable2fa}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100"
                  >
                    <PowerOff className="size-3.5" />
                    <span>Disable</span>
                  </button>
                )}
              </div>

              {statusBanner && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span>{statusBanner}</span>
                </div>
              )}

              {error && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">
                  <AlertCircle className="size-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {generatedBackupCodes ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <KeyRound className="size-4 text-amber-600" />
                        One-Time Recovery Codes
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleCopyCodes}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold hover:bg-slate-50"
                        >
                          {copiedCodes ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                          <span>{copiedCodes ? "Copied" : "Copy"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadCodes}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold hover:bg-slate-50"
                        >
                          <Download className="size-3" />
                          <span>.txt</span>
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Save these codes securely now. They are shown only once.
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {generatedBackupCodes.map((c) => (
                        <div
                          key={c}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-center font-mono text-xs font-bold text-slate-900"
                        >
                          {c}
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      window.location.href = "/overview";
                    }}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white hover:bg-primary/90"
                  >
                    <span>Continue to Workspace</span>
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              ) : isCurrentlyEnabled ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-700">
                    <CheckCircle2 className="size-5" />
                    <span>2FA is Enabled on Your Account</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    You have <strong className="text-slate-900">{backupCodesRemaining}</strong> unused emergency recovery code(s) remaining.
                  </p>
                  <Link
                    href="/overview"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary/90"
                  >
                    <span>Return to Workspace</span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleActivate} className="space-y-5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800 block">
                      Enter 6-Digit Verification Code
                    </label>
                    <p className="text-[11px] text-slate-500">
                      After scanning the QR code on the right with Google Authenticator, Microsoft Authenticator, or Authy, enter the 6-digit code below.
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    {code.map((digit, idx) => (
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
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-primary/90 disabled:opacity-50"
                  >
                    <span>{submitting ? "Verifying..." : "Verify & Activate 2FA"}</span>
                    <ArrowRight className="size-4" />
                  </button>
                </form>
              )}
            </>
          )}
        </div>

        <footer className="text-[11px] text-slate-400">
          &copy; {new Date().getFullYear()} Mkataba Enterprise CLM
        </footer>
      </div>

      {/* Right Side: Clean QR Pairing Panel */}
      <div className="flex flex-col justify-center p-8 sm:p-14 bg-slate-50/70 border-t lg:border-t-0 lg:border-l border-slate-100">
        <div className="max-w-sm mx-auto w-full space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold text-slate-700 shadow-2xs">
            <Smartphone className="size-3.5 text-primary" />
            <span>Authenticator App Pairing</span>
          </div>

          {!isCurrentlyEnabled && totpUri ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xs text-center">
              <div className="text-xs font-bold text-slate-900">Scan QR Code</div>
              <div className="flex justify-center">
                <QRCodeDisplay value={totpUri} size={190} />
              </div>
              <div className="space-y-1.5 text-left pt-2 border-t border-slate-100">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Or enter manual setup key
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs font-bold text-slate-900 break-all">
                    {secret}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyKey}
                    className="rounded-lg border border-slate-200 bg-white p-2 hover:bg-slate-50"
                    title="Copy Key"
                  >
                    {copiedKey ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5 text-slate-600" />}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 shadow-2xs">
              <ShieldCheck className="size-7 text-primary" />
              <div className="text-sm font-black text-slate-900">Protected with TOTP 2FA</div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Two-Factor Authentication protects your account with time-based one-time passwords generated on your mobile device.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
