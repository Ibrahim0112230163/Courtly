"use client";
import Link from "next/link";
import { useState } from "react";
import { CreditCard, Pencil, Trash2, X } from "lucide-react";
import {
  api,
  courtImage,
  dateLabel,
  hourLabel,
  money,
  tomorrow,
} from "@/lib/api";
import type { Booking, Role } from "@/lib/types";
import { Empty, ErrorBox, Status } from "./ui";
import { DownloadButton } from "./download-button";

type Action = (path: string, method: string, body?: object) => Promise<void>;
export function BookingList({
  bookings,
  role,
  action,
  busy,
  refresh,
}: {
  bookings: Booking[];
  role: Role;
  action: Action;
  busy: boolean;
  refresh: () => void;
}) {
  const [editing, setEditing] = useState<Booking | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);
  if (!bookings.length)
    return (
      <Empty
        title={
          role === "player"
            ? "Your next game is waiting"
            : "A little quiet on the court"
        }
        description={
          role === "player"
            ? "Find a court you love and make a little time to play."
            : "New bookings will show up here when players reserve a court."
        }
      >
        {role === "player" && (
          <Link className="button button-dark" href="/courts">
            Find your court
          </Link>
        )}
      </Empty>
    );
  return (
    <>
      <div className="table-wrap">
        <table className="booking-table">
          <thead>
            <tr>
              <th>Court {role !== "player" ? "& player" : ""}</th>
              <th>Game time</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Next move</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b.id}>
                <td>
                  <div className="table-court">
                    <img src={courtImage(b.image)} alt="" />
                    <div>
                      <strong>{b.court_name}</strong>
                      <small>
                        {role === "player"
                          ? `${b.sport} · ${b.area}`
                          : b.player_name}
                      </small>
                    </div>
                  </div>
                </td>
                <td>
                  <strong>{dateLabel(b.play_date)}</strong>
                  <small>
                    {hourLabel(b.hour)} – {hourLabel(b.hour + 1)}
                  </small>
                </td>
                <td>
                  <strong>{money(b.amount)}</strong>
                  <small className={`payment-${b.payment_status}`}>
                    {b.payment_status}
                  </small>
                </td>
                <td>
                  <Status value={b.status} />
                </td>
                <td>
                  <div className="table-actions">
                    {b.payment_status !== "unpaid" && (
                      <DownloadButton bookingId={b.id} kind="receipt" />
                    )}
                    {["approved", "completed"].includes(b.status) && (
                      <DownloadButton bookingId={b.id} kind="calendar" />
                    )}
                    {role === "player" && b.status === "pending" && (
                      <>
                        <button
                          title="Pay for booking"
                          className="table-action primary"
                          disabled={busy}
                          onClick={() =>
                            void action(`/bookings/${b.id}/checkout`, "POST")
                          }
                        >
                          <CreditCard size={14} /> Pay
                        </button>
                        {!b.stripe_session_id && !b.checkout_expires_at && (
                          <button
                            title="Reschedule booking"
                            className="table-action"
                            disabled={busy}
                            onClick={() => {
                              setEditing(b);
                              setError(null);
                            }}
                          >
                            <Pencil size={14} /> Edit
                          </button>
                        )}
                      </>
                    )}
                    {role === "owner" && b.status === "paid" && (
                      <button
                        className="table-action primary"
                        disabled={busy}
                        onClick={() =>
                          void action(`/bookings/${b.id}/status`, "PATCH", {
                            status: "approved",
                          })
                        }
                      >
                        Approve
                      </button>
                    )}
                    {role === "owner" && b.status === "approved" && (
                      <button
                        className="table-action primary"
                        disabled={busy}
                        onClick={() =>
                          void action(`/bookings/${b.id}/status`, "PATCH", {
                            status: "completed",
                          })
                        }
                      >
                        Complete
                      </button>
                    )}
                    {["pending", "paid", "approved"].includes(b.status) && (
                      <button
                        className="table-action danger"
                        disabled={busy}
                        onClick={() => {
                          if (
                            window.confirm(
                              b.payment_status === "paid"
                                ? "Cancel this booking and request a full refund?"
                                : "Cancel this reservation?",
                            )
                          )
                            void action(`/bookings/${b.id}/status`, "PATCH", {
                              status: "cancelled",
                            });
                        }}
                      >
                        Cancel
                      </button>
                    )}
                    {role === "player" && b.status === "cancelled" && (
                      <button
                        className="table-action danger"
                        disabled={busy}
                        onClick={() => {
                          if (
                            window.confirm(
                              "Remove this cancelled booking from your history?",
                            )
                          )
                            void action(`/bookings/${b.id}`, "DELETE");
                        }}
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    )}
                    {b.status === "completed" && (
                      <span className="fine-print">Good game ✓</span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && (
        <div className="modal-overlay">
          <section
            className="modal compact"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reschedule-title"
          >
            <div className="modal-heading">
              <h2 id="reschedule-title">A change of plans?</h2>
              <button
                className="icon-button"
                aria-label="Close reschedule"
                onClick={() => setEditing(null)}
              >
                <X />
              </button>
            </div>
            <p>
              Reschedule your unpaid booking at {editing.court_name}. Your
              original price and reservation expiry stay the same.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSaving(true);
                setError(null);
                const form = new FormData(e.currentTarget);
                try {
                  await api(`/bookings/${editing.id}`, {
                    method: "PUT",
                    body: JSON.stringify({
                      play_date: form.get("play_date"),
                      hour: Number(form.get("hour")),
                      notes: form.get("notes"),
                    }),
                  });
                  setEditing(null);
                  refresh();
                } catch (err) {
                  setError(err);
                } finally {
                  setSaving(false);
                }
              }}
            >
              <label className="field">
                Date
                <input
                  name="play_date"
                  type="date"
                  defaultValue={editing.play_date.slice(0, 10)}
                  min={tomorrow()}
                  max={new Date(Date.now() + 89 * 86400000)
                    .toISOString()
                    .slice(0, 10)}
                  required
                />
              </label>
              <label className="field">
                Start time (Dhaka)
                <select name="hour" defaultValue={editing.hour}>
                  {Array.from({ length: 23 }, (_, h) => (
                    <option value={h} key={h}>
                      {hourLabel(h)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                Note
                <textarea
                  name="notes"
                  maxLength={500}
                  defaultValue={editing.notes}
                />
              </label>
              {error ? <ErrorBox error={error} /> : null}
              <button className="button button-dark full" disabled={saving}>
                {saving ? "Checking availability…" : "Save new time"}
              </button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
