"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Clock3,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { api, courtImage, hourLabel, money, tomorrow } from "@/lib/api";
import type { AppConfig, Booking, Court } from "@/lib/types";
import { useAuth } from "./providers";
import { ErrorBox, Loading } from "./ui";

export function CourtDetail({ id }: { id: string }) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const client = useQueryClient();
  const [date, setDate] = useState(tomorrow());
  const [hour, setHour] = useState<number | null>(null);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const court = useQuery({
    queryKey: ["court", id],
    queryFn: () => api<{ court: Court }>(`/courts/${id}`),
  });
  const slots = useQuery({
    queryKey: ["slots", id, date],
    queryFn: () =>
      api<{ booked: number[] }>(`/courts/${id}/availability?date=${date}`),
    enabled: Boolean(date),
    refetchInterval: 30000,
  });
  const config = useQuery({
    queryKey: ["config"],
    queryFn: () => api<AppConfig>("/config"),
  });
  async function reserve() {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/courts/${id}`)}`);
      return;
    }
    if (hour === null) {
      setError(new Error("Choose a time to play."));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { booking } = await api<{ booking: Booking }>("/bookings", {
        method: "POST",
        body: JSON.stringify({ court_id: id, play_date: date, hour, notes }),
      });
      await client.invalidateQueries({ queryKey: ["slots", id] });
      if (!config.data?.paymentsEnabled) {
        router.push("/dashboard/player?reserved=1");
        return;
      }
      try {
        const checkout = await api<{ url: string }>(
          `/bookings/${booking.id}/checkout`,
          { method: "POST", body: "{}" },
        );
        window.location.assign(checkout.url);
      } catch {
        router.push("/dashboard/player?checkout=retry");
      }
    } catch (e) {
      setError(e);
      setBusy(false);
      await slots.refetch();
    }
  }
  if (court.isLoading) return <Loading />;
  if (court.error || !court.data)
    return (
      <div className="container page-space">
        <ErrorBox
          error={court.error || "Court not found."}
          retry={() => court.refetch()}
        />
        <Link className="text-link" href="/courts">
          Back to courts
        </Link>
      </div>
    );
  const c = court.data.court;
  const hours = Array.from(
    { length: c.close_hour - c.open_hour },
    (_, i) => i + c.open_hour,
  );
  return (
    <div className="container detail-page">
      <Link className="back-link" href="/courts">
        <ArrowLeft size={16} /> Back to the courts
      </Link>
      <div className="detail-heading">
        <div>
          <div className="eyebrow">
            {c.sport} · {c.indoor ? "INDOOR" : "OUTDOOR"}
          </div>
          <h1>{c.name}</h1>
          <p className="location">
            <MapPin size={16} />
            {c.address}
          </p>
        </div>
        <span className="detail-owner">
          Hosted by <strong>{c.owner_name}</strong>
        </span>
      </div>
      <div className="detail-image">
        <img src={courtImage(c.image)} alt={c.name} />
        <span className="detail-photo-note">
          A place to play. A reason to get together.
        </span>
      </div>
      <div className="detail-layout">
        <div className="court-information">
          <div className="eyebrow">MAKE YOURSELF AT HOME</div>
          <h2>A good space for a great game.</h2>
          <p>{c.description}</p>
          <h3>The little things, covered.</h3>
          <div className="amenities">
            {c.amenities.map((a) => (
              <span key={a}>
                <Check size={17} />
                {a}
              </span>
            ))}
          </div>
          <div className="rules-box">
            <Clock3 size={22} />
            <div>
              <h3>Know before you go</h3>
              <p>
                Open {hourLabel(c.open_hour)}–{hourLabel(c.close_hour)} daily.
                All bookings are one hour, in Dhaka time (GMT+6). Book at least
                one hour ahead, up to 90 days in advance.
              </p>
              <p>
                Paid bookings can be cancelled for a full refund at least 24
                hours before play. Your court owner approves your booking after
                payment.
              </p>
            </div>
          </div>
        </div>
        <aside className="booking-panel">
          <div className="booking-price">
            <strong>{money(c.price)}</strong>
            <span> / hour</span>
            <span className="mini-tag">Your next good hour</span>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void reserve();
            }}
          >
            <label className="field">
              Pick your day
              <input
                type="date"
                value={date}
                min={new Date(Date.now() + 6 * 3600000)
                  .toISOString()
                  .slice(0, 10)}
                max={new Date(Date.now() + 89 * 86400000)
                  .toISOString()
                  .slice(0, 10)}
                required
                onChange={(e) => {
                  setDate(e.target.value);
                  setHour(null);
                }}
              />
            </label>
            <div className="field-label">
              Pick your time <small>GMT+6 · 1 hour</small>
            </div>
            {slots.isLoading ? (
              <Loading />
            ) : slots.error ? (
              <ErrorBox error={slots.error} retry={() => slots.refetch()} />
            ) : (
              <div className="time-grid">
                {hours.map((h) => {
                  const unavailable =
                    slots.data?.booked.includes(h) ||
                    new Date(
                      `${date}T${String(h).padStart(2, "0")}:00:00+06:00`,
                    ).getTime() <=
                      Date.now() + 3600000;
                  return (
                    <button
                      type="button"
                      className={
                        hour === h ? "time-slot selected" : "time-slot"
                      }
                      aria-pressed={hour === h}
                      disabled={unavailable}
                      key={h}
                      onClick={() => setHour(h)}
                    >
                      {hourLabel(h)}
                    </button>
                  );
                })}
              </div>
            )}
            <label className="field">
              A note for your host <small>(optional)</small>
              <textarea
                maxLength={500}
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Anything they should know?"
              />
            </label>
            <div className="price-line">
              <span>1 hour of good games</span>
              <strong>{money(c.price)}</strong>
            </div>
            <div className="price-line total">
              <span>
                Total <small>USD</small>
              </span>
              <strong>{money(c.price)}</strong>
            </div>
            {error ? <ErrorBox error={error} /> : null}
            {user && user.role !== "player" ? (
              <p className="notice">
                Sign in with a player account to book a court.
              </p>
            ) : (
              <button
                className="button button-dark full"
                disabled={busy || authLoading || slots.isError || hour === null}
              >
                {busy
                  ? "Saving your spot…"
                  : user
                    ? config.data?.paymentsEnabled
                      ? "Reserve & pay"
                      : "Reserve this court"
                    : "Sign in to book"}
                <ArrowUpRight size={18} />
              </button>
            )}
            <p className="booking-help">
              <ShieldCheck size={15} />
              {config.data?.paymentsEnabled
                ? "Secure Stripe sandbox checkout"
                : "Online payment is awaiting setup"}
            </p>
            <p className="fine-print">
              Reservations are held for 35 minutes. Payment and owner approval
              are required to confirm your game.
            </p>
          </form>
        </aside>
      </div>
    </div>
  );
}
