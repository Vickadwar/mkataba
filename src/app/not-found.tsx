import Link from "next/link";
import { ArrowLeft, FileText, Home, Compass } from "lucide-react";
import { MkatabaLogo } from "@/components/ui/mkataba-logo";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#F6F7FB] text-foreground flex flex-col justify-between p-6">
      {/* Minimal Header */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between py-2">
        <Link href="/">
          <MkatabaLogo size="md" />
        </Link>
        <Link
          href="/auth/login"
          className="inline-flex items-center h-8 rounded-lg border border-border bg-card px-3 text-[12px] font-medium text-foreground hover:bg-muted transition-colors"
        >
          Sign In
        </Link>
      </header>

      {/* Center Minimalist Card */}
      <main className="flex-1 flex items-center justify-center py-12">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.08)] text-center space-y-5">
          <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Compass className="size-6" />
          </div>

          <div className="space-y-1.5">
            <div className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-mono font-semibold text-primary">
              ERROR 404
            </div>
            <h1 className="text-[20px] font-semibold tracking-tight text-foreground">
              Page not found
            </h1>
            <p className="text-[12.5px] text-muted-foreground leading-relaxed">
              The agreement, workspace route, or resource you requested does not exist or may have been moved.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
            <Link
              href="/overview"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-9 rounded-lg bg-primary px-4 text-[12.5px] font-medium text-primary-foreground hover:bg-primary/90 transition-colors shadow-2xs"
            >
              <ArrowLeft className="size-3.5" />
              <span>Back to Overview</span>
            </Link>
            <Link
              href="/contracts"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-9 rounded-lg border border-border bg-card px-4 text-[12.5px] font-medium text-foreground hover:bg-muted transition-colors"
            >
              <FileText className="size-3.5 text-primary" />
              <span>Contracts</span>
            </Link>
          </div>

          <div className="pt-3 border-t border-border">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-primary transition-colors"
            >
              <Home className="size-3.5" />
              <span>Return to Home</span>
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-5xl w-full mx-auto text-center text-[11px] text-muted-foreground py-2">
        &copy; {new Date().getFullYear()} Mkataba Enterprise Contract Lifecycle Management
      </footer>
    </div>
  );
}
