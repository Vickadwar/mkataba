"use client";

import * as React from "react";
import QRCode from "qrcode";
import { Loader2 } from "lucide-react";

interface QRCodeDisplayProps {
  value: string;
  size?: number;
  className?: string;
  darkColor?: string;
  lightColor?: string;
}

export function QRCodeDisplay({
  value,
  size = 200,
  className = "",
  darkColor = "#0F172A",
  lightColor = "#FFFFFF",
}: QRCodeDisplayProps) {
  const [dataUrl, setDataUrl] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let isMounted = true;
    setLoading(true);

    QRCode.toDataURL(value, {
      width: size * 2, // High DPI / Retina sharpness
      margin: 2,
      color: {
        dark: darkColor,
        light: lightColor,
      },
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (isMounted) {
          setDataUrl(url);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error("QR Code generation error:", err);
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [value, size, darkColor, lightColor]);

  return (
    <div
      className={`relative flex items-center justify-center rounded-xl bg-white p-3 shadow-md border border-slate-200 ${className}`}
      style={{ width: size + 24, height: size + 24 }}
    >
      {loading ? (
        <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
          <Loader2 className="size-6 animate-spin text-primary" />
          <span className="text-[10px] font-semibold">Generating QR...</span>
        </div>
      ) : dataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={dataUrl}
          alt="Authenticator Setup QR Code"
          width={size}
          height={size}
          className="rounded-lg object-contain"
        />
      ) : (
        <div className="text-xs text-red-500 font-medium">Failed to load QR</div>
      )}
    </div>
  );
}
