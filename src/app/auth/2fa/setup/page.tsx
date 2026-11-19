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

  // One-time backup codes returned strictly AFTER successful TOTP activation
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
      const res = await fetch("/api/v1/auth/2fa/status");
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
    const content = `MKATABA CLM - 2FA EMERGENCY RECOVERY CODES\nAccount: ${email}\nGenerated: ${new Date().toISOString()}\n\nEach code can only be used ONCE:\n${generatedBackupCodes.map((c, i) => `${i + 1}. ${c}`).join("\n")}\n\nStore these codes in a secure password manager.`;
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
      setStatusBanner("Two-Factor Authentication is now active! Save your emergency recovery codes below.");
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
    setStatusBanner("Two-Factor Authentication has been disabled for your account.");
    fetchStatus();
  };

  return (
    <div className="min-h-screen w-full bg-background font-sans antialiased flex flex-col justify-between relative overflow-hidden">
      <div className="absolute top-0 right-1/4 w-[700px] h-[350px] bg-gradient-to-b from-primary/10 via-sky-500/5 to-transparent blur-[120px] rounded-full pointer-events-none -z-10" />

      <header className="w-full max-w-5xl mx-auto px-6 py-6 flex items-center justify-between z-10">
        <Link href="/overview" className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-black text-sm shadow-sm">
            MK
          </div>
          <span className="text-xl font-bold tracking-tight text-foreground">
            Mkataba<span className="text-primary font-black">.</span>
          </span>
        </Link>

        {!enforcedSetup && (
          <Link
            href="/overview"
            className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Workspace</span>
          </Link>
        )}
      </header>

      <main className="w-full max-w-3xl mx-auto px-4 py-6 z-10 flex-1">
        {loadingStatus ? (
          <div className="rounded-2xl border border-border bg-card p-10 text-center text-xs text-muted-foreground">
            Loading Two-Factor Authentication settings...
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold">
                  <ShieldCheck className="size-3.5" />
                  <span>{enforcedSetup ? "Required Security Enrollment" : "Authenticator 2FA (TOTP)"}</span>
                </div>
                <h1 className="text-2xl font-black tracking-tight text-foreground">
                  Two-Factor Authentication Setup
                </h1>
                <p className="text-xs text-muted-foreground">
                  Account: <strong className="text-foreground">{email}</strong>
                </p>
              </div>

              {isCurrentlyEnabled && !generatedBackupCodes && (
                <button
                  type="button"
                  onClick={handleDisable2fa}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-bold hover:bg-destructive/20 transition-colors"
                >
                  <PowerOff className="size-3.5" />
                  <span>Disable 2FA</span>
                </button>
              )}
            </div>

            {statusBanner && (
              <div className="flex items-center gap-2 p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>{statusBanner}</span>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-bold">
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Case 1: Newly Activated — Show One-Time Recovery Backup Codes */}
            {generatedBackupCodes ? (
              <div className="space-y-5">
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                      <KeyRound className="size-4 text-amber-500" />
                      <span>One-Time Emergency Recovery Backup Codes</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyCodes}
                        className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-bold hover:bg-muted"
                      >
                        {copiedCodes ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
                        <span>{copiedCodes ? "Copied" : "Copy All"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadCodes}
                        className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-bold hover:bg-muted"
                      >
                        <Download className="size-3" />
                        <span>Download .txt</span>
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Save these codes in a secure password manager right now. For your security, they are stored hashed and will <strong>never be shown again</strong>.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    {generatedBackupCodes.map((c) => (
                      <div
                        key={c}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-center font-mono text-xs font-bold text-foreground"
                      >
                        {c}
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    router.push("/overview");
                    router.refresh();
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90"
                >
                  <span>I Have Saved My Codes — Continue to Workspace</span>
                  <ArrowRight className="size-4" />
                </button>
              </div>
            ) : isCurrentlyEnabled ? (
              /* Case 2: Already Enabled */
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="size-5" />
                  <span>Two-Factor Authentication is Active</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Your account is protected with RFC 6238 TOTP authenticator codes. You have{" "}
                  <strong className="text-foreground">{backupCodesRemaining}</strong> unused emergency recovery backup code(s) remaining.
                </p>
                <Link
                  href="/overview"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90"
                >
                  <span>Return to Workspace</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            ) : (
              /* Case 3: Fresh Enrollment Wizard */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                <div className="space-y-4 rounded-xl border border-border bg-muted/20 p-5">
                  <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                    <Smartphone className="size-4 text-primary" />
                    <span>Step 1: Scan QR Code in Authenticator App</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Open Google Authenticator, Microsoft Authenticator, Authy, or 1Password and scan this QR code:
                  </p>
                  {totpUri && (
                    <div className="flex justify-center p-3 rounded-xl bg-white border border-border">
                      <QRCodeDisplay value={totpUri} size={180} />
                    </div>
                  )}
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Or enter setup key manually
                    </div>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 rounded-lg border border-border bg-background px-3 py-1.5 font-mono text-xs font-bold text-foreground break-all">
                        {secret}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyKey}
                        className="rounded-lg border border-border bg-background p-2 hover:bg-muted"
                        title="Copy Secret Key"
                      >
                        {copiedKey ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleActivate} className="space-y-5 rounded-xl border border-border bg-background p-5">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-foreground">
                      Step 2: Enter 6-Digit Verification Code
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Enter the live 6-digit code displayed in your authenticator app to confirm enrollment.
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
                        className="size-11 text-center text-lg font-bold rounded-xl border border-input bg-card text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 font-mono"
                      />
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50"
                  >
                    <span>{submitting ? "Verifying Code..." : "Verify & Activate 2FA"}</span>
                    <ArrowRight className="size-4" />
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
