"use client";
import { useState } from "react";
import { Download } from "lucide-react";

export function DownloadButton({
  bookingId,
  kind,
}: {
  bookingId: string;
  kind: "receipt" | "calendar";
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <span className="download-control">
      <button
        className="table-action"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            const response = await fetch(`/api/bookings/${bookingId}/${kind}`, {
              credentials: "include",
              cache: "no-store",
            });
            if (!response.ok) {
              const body = await response.json().catch(() => ({}));
              throw new Error(
                body.message || "Download failed. Please try again.",
              );
            }
            const expected =
              kind === "receipt" ? "application/pdf" : "text/calendar";
            if (!response.headers.get("content-type")?.includes(expected))
              throw new Error(
                "Download unavailable. Please sign in and retry.",
              );
            const url = URL.createObjectURL(await response.blob());
            const link = document.createElement("a");
            link.href = url;
            link.download = `courtly-${kind}-${bookingId}.${kind === "receipt" ? "pdf" : "ics"}`;
            document.body.append(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Download failed.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <Download size={14} />
        {busy
          ? "Downloading…"
          : kind === "receipt"
            ? "Receipt PDF"
            : "Add to calendar"}
      </button>
      {error && (
        <small className="download-error" role="alert">
          {error}
        </small>
      )}
    </span>
  );
}
