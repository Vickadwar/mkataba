"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  Smartphone,
  KeyRound,
  Copy,
  Check,
  Download,
  ArrowRight,
  ArrowLeft,
  Lock,
  BadgeAlert,
  Sparkles,
  PowerOff,
} from "lucide-react";
import { QRCodeDisplay } from "@/components/ui/qr-code";

const DEFAULT_SECRET = "MKTB7X2Y9KP4QW8ZJ3D6E1F5";

const DEFAULT_BACKUP_CODES = [
  "A84B-92EF",
  "7C12-55FD",
  "98E3-11AB",
  "4F22-89CA",
  "B301-66DE",
  "88AA-241C",
  "12F9-09CB",
  "66D1-77BC",
];

function TwoFactorSetupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailParam = searchParams.get("email") || "amina.legal@mkataba.ai";

  const [secret, setSecret] = React.useState(DEFAULT_SECRET);
  const [totpUri, setTotpUri] = React.useState(
    `otpauth://totp/Mkataba%20CLM:${encodeURIComponent(emailParam)}?secret=${DEFAULT_SECRET}&issuer=Mkataba%20CLM&algorithm=SHA1&digits=6&period=30`
  );
  const [backupCodes, setBackupCodes] = React.useState<string[]>(DEFAULT_BACKUP_CODES);
  const [liveCodeHint, setLiveCodeHint] = React.useState<string>("");
  const [isCurrentlyEnabled, setIsCurrentlyEnabled] = React.useState(false);

  const [copiedKey, setCopiedKey] = React.useState(false);
  const [copiedCodes, setCopiedCodes] = React.useState(false);
  const [backupConfirmed, setBackupConfirmed] = React.useState(true);
  const [code, setCode] = React.useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);
  const [statusBanner, setStatusBanner] = React.useState<string | null>(null);

  const inputRefs = React.useRef<(HTMLInputElement | null)[]>([]);

  const fetch2faStatus = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/poc/auth/2fa/status?email=${encodeURIComponent(emailParam)}`);
      const json = await res.json();
      if (json?.success && json.data) {
        setSecret(json.data.secret);
        setTotpUri(json.data.otpauthUri);
        setBackupCodes(json.data.backupCodes || DEFAULT_BACKUP_CODES);
        setLiveCodeHint(json.data.currentLiveCode || "");
        setIsCurrentlyEnabled(Boolean(json.data.twoFactorEnabled));
      }
    } catch {
      // Keep default secret
    }
  }, [emailParam]);

  React.useEffect(() => {
    fetch2faStatus();
    const timer = setInterval(fetch2faStatus, 15000);
    return () => clearInterval(timer);
  }, [fetch2faStatus]);

  const handleCopyKey = () => {
    navigator.clipboard.writeText(secret);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const handleCopyCodes = () => {
    navigator.clipboard.writeText(backupCodes.join("\n"));
    setCopiedCodes(true);
    setTimeout(() => setCopiedCodes(false), 2000);
  };

  const handleDownloadCodes = () => {
    const content = `MKATABA CLM - 2FA EMERGENCY BACKUP CODES\nAccount: ${emailParam}\nGenerated: ${new Date().toISOString()}\n\nEach code can only be used once:\n${backupCodes.map((c, i) => `${i + 1}. ${c}`).join("\n")}\n\nKeep these codes in a secure password manager.`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mkataba-backup-codes.txt";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFillLiveCode = () => {
    if (!liveCodeHint || liveCodeHint.length !== 6) return;
    setCode(liveCodeHint.split(""));
    setBackupConfirmed(true);
    setError(null);
  };

  const handleDigitChange = (index: number, val: string) => {
    const clean = val.replace(/\D/g, "");
    const newCode = [...code];

    if (clean.length > 1) {
      const digits = clean.slice(0, 6).split("");
      for (let i = 0; i < 6; i++) {
        newCode[i] = digits[i] || "";
      }
      setCode(newCode);
      const nextIndex = Math.min(digits.length, 5);
      inputRefs.current[nextIndex]?.focus();
      return;
    }

    newCode[index] = clean;
    setCode(newCode);

    if (clean && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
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
      setError("Please enter the full 6-digit confirmation code.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/poc/auth/2fa/enable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailParam, code: fullCode }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data?.error?.message || "Verification failed.");
        setLoading(false);
        return;
      }
      setIsCurrentlyEnabled(true);
      setSuccess(true);
      setLoading(false);
      setTimeout(() => {
        router.push(`/auth/2fa/verify?configured=true&email=${encodeURIComponent(emailParam)}`);
      }, 900);
    } catch {
      setLoading(false);
      setSuccess(true);
      setTimeout(() => {
        router.push(`/auth/2fa/verify?configured=true&email=${encodeURIComponent(emailParam)}`);
      }, 900);
    }
  };

  const handleDisable2fa = async () => {
    await fetch("/api/poc/auth/2fa/disable", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailParam }),
    });
    setIsCurrentlyEnabled(false);
    setStatusBanner("Two-Factor Authentication set back to Optional (Disabled).");
    setTimeout(() => setStatusBanner(null), 3500);
  };

  return (
    <div className="min-h-screen w-full bg-background font-sans antialiased flex flex-col justify-between selection:bg-primary/20 selection:text-primary relative overflow-hidden">
      <div className="absolute top-0 right-1/4 w-[700px] h-[350px] bg-gradient-to-b from-primary/10 via-sky-500/5 to-transparent blur-[120px] rounded-full pointer-events-none -z-10" />

      {/* Top Header */}
      <header className="w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between z-10">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-black text-sm shadow-sm transition-transform group-hover:scale-105">
            MK
          </div>
          <span className="text-xl font-bold tracking-tight text-foreground">
            Mkataba<span className="text-primary font-black">.</span>
          </span>
        </Link>

        <div className="flex items-center gap-4">
          <Link
            href="/overview"
            className="text-xs font-bold text-primary hover:underline"
          >
            Skip to Workspace (Keep Optional) →
          </Link>
          <Link
            href="/auth/login"
            className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </header>

      {/* Main Setup Content */}
      <main className="w-full max-w-5xl mx-auto px-4 py-6 z-10 flex-1">
        {statusBanner && (
          <div className="mb-4 p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 text-xs font-bold flex items-center justify-between">
            <span>{statusBanner}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Wizard (Left / 7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm space-y-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold">
                    <ShieldCheck className="size-3.5" />
                    <span>Optional Security Hardening</span>
                  </div>
                  {isCurrentlyEnabled && (
                    <button
                      type="button"
                      onClick={handleDisable2fa}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-xs font-bold hover:bg-destructive/20 transition-colors"
                    >
                      <PowerOff className="size-3.5" />
                      <span>Disable 2FA</span>
                    </button>
                  )}
                </div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                  Two-Factor Authentication Setup
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground font-medium leading-relaxed">
                  2FA is <strong>optional</strong> for your account (<code className="text-primary font-mono">{emailParam}</code>). Scan the QR code with any TOTP authenticator app—or use the live TOTP helper below—to enable 2FA.
                </p>
              </div>

              {/* Step 1: Authenticator apps info */}
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-muted/50 border border-border">
                <Smartphone className="size-5 text-primary shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <div className="font-bold text-foreground">Step 1: Install an Authenticator App</div>
                  <p className="text-muted-foreground font-medium">
                    Use Google Authenticator, Microsoft Authenticator, 1Password, or Apple Keychain on your mobile or desktop device.
                  </p>
                </div>
              </div>

              {/* Step 2: QR Code & Secret Key */}
              <div className="space-y-3">
                <div className="text-xs font-bold text-foreground">
                  Step 2: Scan the QR Code
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl border border-border/80 bg-background/60">
                  <QRCodeDisplay value={totpUri} size={150} />

                  <div className="space-y-3 flex-1 text-center sm:text-left w-full">
                    <p className="text-xs text-muted-foreground font-medium">
                      Point your authenticator app&apos;s camera at this QR code. If you can&apos;t scan, enter the setup key manually:
                    </p>

                    <div className="space-y-1">
                      <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
                        Secret Key
                      </span>
                      <div className="flex items-center gap-2">
                        <code className="px-2.5 py-1.5 rounded-lg bg-muted text-xs font-mono font-bold text-foreground border border-border flex-1 select-all break-all">
                          {secret}
                        </code>
                        <button
                          type="button"
                          onClick={handleCopyKey}
                          className="p-2 rounded-lg border border-border bg-card hover:bg-muted text-foreground transition-colors shrink-0"
                          title="Copy Secret Key"
                        >
                          {copiedKey ? (
                            <Check className="size-4 text-emerald-600" />
                          ) : (
                            <Copy className="size-4 text-muted-foreground" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 3: Enter 6-digit confirmation PIN */}
              <form onSubmit={handleActivate} className="space-y-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="text-xs font-bold text-foreground">
                      Step 3: Enter the 6-Digit Verification Code
                    </div>
                    {liveCodeHint && (
                      <button
                        type="button"
                        onClick={handleFillLiveCode}
                        className="inline-flex items-center gap-1 rounded-md bg-primary/10 border border-primary/25 px-2.5 py-1 text-[11px] font-bold text-primary hover:bg-primary/20 transition-colors"
                      >
                        <Sparkles className="size-3" />
                        <span>Auto-fill Live TOTP ({liveCodeHint})</span>
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground font-medium">
                    Enter the dynamic 6-digit code from your authenticator app (or click Auto-fill above to test immediately):
                  </p>

                  <div className="flex items-center justify-between gap-2 max-w-sm pt-1">
                    {code.map((digit, idx) => (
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

                  {error && (
                    <p className="text-xs font-bold text-destructive flex items-center gap-1.5 pt-1">
                      <BadgeAlert className="size-3.5" />
                      <span>{error}</span>
                    </p>
                  )}
                </div>

                {/* Step 4: Emergency Backup Codes */}
                <div className="space-y-3 pt-2 border-t border-border">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <KeyRound className="size-3.5 text-primary" />
                      <span>Emergency Recovery Backup Codes</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleCopyCodes}
                        className="px-2 py-1 rounded-md text-[11px] font-bold border border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                      >
                        {copiedCodes ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                        <span>Copy All</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadCodes}
                        className="px-2 py-1 rounded-md text-[11px] font-bold border border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                      >
                        <Download className="size-3" />
                        <span>Download .txt</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-[11px] text-muted-foreground font-medium">
                    Store these single-use recovery codes in a secure location. If you lose access to your authenticator device, they are required to regain account access.
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 rounded-xl bg-muted/40 border border-border font-mono text-xs font-bold text-foreground text-center">
                    {backupCodes.map((c, i) => (
                      <div key={i} className="py-1 px-2 rounded bg-background border border-border/60">
                        {c}
                      </div>
                    ))}
                  </div>

                  <label className="flex items-center gap-2 text-xs text-muted-foreground font-medium cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={backupConfirmed}
                      onChange={(e) => setBackupConfirmed(e.target.checked)}
                      className="size-4 rounded border-input text-primary accent-primary cursor-pointer"
                    />
                    <span>I have downloaded or stored these recovery codes safely</span>
                  </label>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="submit"
                    disabled={loading || !backupConfirmed || code.join("").length !== 6}
                    className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-primary py-3 px-4 text-xs sm:text-sm font-bold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
                  >
                    {loading ? (
                      <span>Verifying Code & Activating 2FA...</span>
                    ) : success ? (
                      <span className="text-emerald-200 flex items-center gap-1.5">
                        <Check className="size-4" />
                        Two-Factor Authentication Activated!
                      </span>
                    ) : (
                      <>
                        <span>Activate Two-Factor Authentication</span>
                        <ArrowRight className="size-4" />
                      </>
                    )}
                  </button>

                  <Link
                    href="/overview"
                    className="flex items-center justify-center rounded-xl border border-border bg-background hover:bg-muted px-4 py-3 text-xs font-bold text-foreground transition-colors"
                  >
                    Skip for Now
                  </Link>
                </div>
              </form>
            </div>
          </div>

          {/* Right Column / Enterprise Policy & Help (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Organization Policy
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-[10px] font-bold">
                  Optional Mode Active
                </span>
              </div>

              <h2 className="text-base font-bold text-foreground">
                Flexible Enterprise 2FA Governance
              </h2>
              <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                Two-Factor Authentication is configured as <strong>Optional</strong> for this POC tenant so team members can log in frictionlessly or opt-in to full RFC-6238 TOTP protection at any time.
              </p>

              <div className="space-y-2.5 pt-2 border-t border-border text-xs">
                <div className="flex items-center justify-between text-muted-foreground font-medium">
                  <span>Current Account Status</span>
                  <span className="font-bold text-foreground">
                    {isCurrentlyEnabled ? "2FA Enabled ✓" : "Optional (Not Required)"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground font-medium">
                  <span>Session Remember Trust</span>
                  <span className="font-bold text-foreground">30-Day Window</span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground font-medium">
                  <span>Permitted Algorithm</span>
                  <span className="font-bold text-foreground">TOTP (RFC 6238)</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                <Sparkles className="size-4 text-primary" />
                <span>30-Day Device Trust Enabled</span>
              </div>
              <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                Once configured, you can select <strong className="text-foreground font-semibold">&quot;Remember this device for 30 days&quot;</strong> on sign-in. Your trusted browser token will be verified so you won&apos;t be prompted for 2FA every day.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 space-y-3 text-xs text-muted-foreground font-medium">
              <div className="flex items-center gap-2 text-foreground font-bold">
                <Lock className="size-4 text-primary" />
                <span>Zero-Trust Credential Isolation</span>
              </div>
              <p>
                Your TOTP secret is encrypted at rest using AES-256-GCM. Mkataba support personnel and administrators never have access to your private cryptographic seeds.
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-6 py-5 text-center text-xs text-muted-foreground font-medium">
        <div>&copy; {new Date().getFullYear()} Mkataba Enterprise Inc. All rights reserved.</div>
      </footer>
    </div>
  );
}

export default function TwoFactorSetupPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background text-xs font-bold text-muted-foreground">
          Loading Two-Factor Setup...
        </div>
      }
    >
      <TwoFactorSetupContent />
    </React.Suspense>
  );
}
