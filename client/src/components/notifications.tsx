"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Role } from "@/lib/types";
import { Empty, ErrorBox, Loading } from "./ui";

type Notice = {
  id: string;
  subject: string;
  body: string;
  read_at: string | null;
  created_at: string;
  email_status: string;
};
export type NotificationPage = {
  notifications: Notice[];
  total: number;
  unread: number;
  page: number;
  emailEnabled: boolean;
  emailPreference: boolean;
};
export function Notifications({ role }: { role: Role }) {
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [emailDraft, setEmailDraft] = useState<boolean | null>(null);
  const query = useQuery({
    queryKey: ["notifications", page],
    queryFn: () => api<NotificationPage>(`/notifications?page=${page}`),
  });
  const mutation = useMutation({
    mutationFn: ({ path, body }: { path: string; body: object }) =>
      api(path, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["notifications"] }),
    onSettled: () => setEmailDraft(null),
  });
  if (query.isLoading) return <Loading />;
  if (query.error)
    return <ErrorBox error={query.error} retry={() => query.refetch()} />;
  const data = query.data!;
  return (
    <section className="dashboard-section">
      <div className="panel-heading">
        <div>
          <h2>Stay in the loop</h2>
          <p>Booking updates for you and your host, all in one place.</p>
        </div>
      </div>
      <div className="notification-preferences">
        <label>
          <input
            type="checkbox"
            checked={emailDraft ?? data.emailPreference}
            disabled={mutation.isPending}
            onChange={(e) => {
              setEmailDraft(e.target.checked);
              mutation.mutate({
                path: "/notifications/preferences",
                body: { email: e.target.checked },
              });
            }}
          />{" "}
          Email me booking updates
        </label>
        <p>
          {data.emailEnabled
            ? "Email preferences apply to future updates and unsent messages. In-app updates are always available."
            : "Updates are available here. Email delivery is not enabled yet."}
        </p>
      </div>
      {mutation.error && <ErrorBox error={mutation.error} />}
      {!data.notifications.length ? (
        <Empty
          title="You're all caught up"
          description="Your next reservation, payment or host update will appear here."
        />
      ) : (
        <div className="notification-list">
          {data.notifications.map((notice) => (
            <article
              className={`notification-card ${notice.read_at ? "" : "unread"}`}
              key={notice.id}
            >
              <div className="notification-title">
                <h3>{notice.subject}</h3>
                <time dateTime={notice.created_at}>
                  {new Date(notice.created_at).toLocaleString()}
                </time>
              </div>
              <p>{notice.body}</p>
              <div className="table-actions">
                <Link
                  className="table-action"
                  href={`/dashboard/${role}?view=bookings`}
                >
                  View bookings
                </Link>
                {!notice.read_at && (
                  <button
                    className="table-action"
                    disabled={mutation.isPending}
                    onClick={() =>
                      mutation.mutate({
                        path: `/notifications/${notice.id}/read`,
                        body: {},
                      })
                    }
                  >
                    Mark as read
                  </button>
                )}
                <small>
                  {notice.email_status === "sent"
                    ? "Sent to email provider"
                    : notice.email_status === "failed"
                      ? "Email unavailable; update saved here"
                      : data.emailEnabled && notice.email_status === "queued"
                        ? "Email queued"
                        : "In-app update"}
                </small>
              </div>
            </article>
          ))}
        </div>
      )}
      {data.total > 20 && (
        <div className="notification-pagination">
          <button
            className="button button-outline small"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          <span>
            Page {page} of {Math.ceil(data.total / 20)}
          </span>
          <button
            className="button button-outline small"
            disabled={page * 20 >= data.total}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
