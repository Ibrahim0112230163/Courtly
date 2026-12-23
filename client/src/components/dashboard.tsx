"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  Check,
  CircleDollarSign,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Map,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { api, courtImage, dateLabel, money } from "@/lib/api";
import type { Booking, Court, Payment, Role, Stats, User } from "@/lib/types";
import { useAuth, useLiveStatus } from "./providers";
import { Empty, ErrorBox, Loading, Status } from "./ui";
import { CourtEditor } from "./court-editor";
import { BookingList } from "./booking-list";
import { Notifications, type NotificationPage } from "./notifications";
import { DownloadButton } from "./download-button";

export function Dashboard({ role }: { role: Role }) {
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  useEffect(() => {
    if (auth.loading || auth.error) return;
    if (!auth.user)
      router.replace(
        `/login?next=${encodeURIComponent(`${pathname}${params.toString() ? "?" + params : ""}`)}`,
      );
    else if (auth.user.role !== role)
      router.replace(`/dashboard/${auth.user.role}`);
  }, [auth.loading, auth.error, auth.user, role, router, pathname, params]);
  if (auth.error)
    return (
      <div className="container page-space">
        <ErrorBox error={auth.error} retry={() => auth.refresh()} />
      </div>
    );
  if (auth.loading || !auth.user || auth.user.role !== role) return <Loading />;
  return <DashboardContent role={role} user={auth.user} />;
}
function DashboardContent({ role, user }: { role: Role; user: User }) {
  const auth = useAuth();
  const liveStatus = useLiveStatus();
  const router = useRouter();
  const params = useSearchParams();
  const client = useQueryClient();
  const view = params.get("view") || "overview";
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState<Court | null | undefined>(undefined);
  const [filter, setFilter] = useState("all");
  const [userSearch, setUserSearch] = useState("");
  const notifications = useQuery({
    queryKey: ["notifications", 1],
    queryFn: () => api<NotificationPage>("/notifications?page=1"),
  });
  const stats = useQuery({
    queryKey: ["stats", role],
    queryFn: () => api<Stats>("/dashboard/stats"),
  });
  const bookings = useQuery({
    queryKey: ["bookings", role],
    queryFn: () => api<{ bookings: Booking[] }>("/bookings"),
    refetchInterval: 30000,
  });
  const courts = useQuery({
    queryKey: ["my-courts"],
    queryFn: () => api<{ courts: Court[] }>("/courts/mine"),
    enabled: role === "owner",
  });
  const users = useQuery({
    queryKey: ["users"],
    queryFn: () => api<{ users: User[] }>("/dashboard/users"),
    enabled: role === "admin" && view === "users",
  });
  const payments = useQuery({
    queryKey: ["payments"],
    queryFn: () => api<{ payments: Payment[] }>("/dashboard/payments"),
    enabled: role === "admin" && view === "payments",
  });
  const sessionId = params.get("session_id");
  useEffect(() => {
    if (!sessionId || role !== "player") return;
    let active = true;
    api("/bookings/verify-payment", {
      method: "POST",
      body: JSON.stringify({ session_id: sessionId }),
    })
      .then(() => {
        if (active) {
          setNotice(
            "Payment verified. Your host will review your booking next.",
          );
          void client.invalidateQueries();
        }
      })
      .catch((e) => {
        if (active) setError(e);
      });
    return () => {
      active = false;
    };
  }, [sessionId, role, client]);
  async function action(path: string, method: string, body: object = {}) {
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      const result = await api<{ url?: string }>(path, {
        method,
        body: JSON.stringify(body),
      });
      if (result?.url) {
        window.location.assign(result.url);
        return;
      }
      await client.invalidateQueries();
      setNotice("All set. Your changes have been saved.");
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  const menus = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard size={18} /> },
    {
      id: "notifications",
      label: `Notifications${notifications.data?.unread ? ` (${notifications.data.unread})` : ""}`,
      icon: <Bell size={18} />,
    },
    {
      id: "bookings",
      label: role === "player" ? "My bookings" : "Bookings",
      icon: <CalendarDays size={18} />,
    },
    ...(role === "owner"
      ? [{ id: "courts", label: "My courts", icon: <Map size={18} /> }]
      : []),
    ...(role === "admin"
      ? [
          { id: "users", label: "People & roles", icon: <Users size={18} /> },
          { id: "payments", label: "Payments", icon: <CreditCard size={18} /> },
        ]
      : []),
  ];
  const metrics =
    role === "player"
      ? [
          {
            label: "Games booked",
            value: stats.data?.total_bookings,
            icon: <CalendarDays />,
          },
          {
            label: "Ready to play",
            value: stats.data?.upcoming,
            icon: <Map />,
          },
          {
            label: "Games completed",
            value: stats.data?.completed,
            icon: <Check />,
          },
          {
            label: "Total paid",
            value: money(stats.data?.total_paid || 0),
            icon: <CreditCard />,
          },
        ]
      : role === "owner"
        ? [
            {
              label: "Your courts",
              value: stats.data?.total_courts,
              icon: <Map />,
            },
            {
              label: "Total bookings",
              value: stats.data?.total_bookings,
              icon: <CalendarDays />,
            },
            {
              label: "Awaiting payment",
              value: stats.data?.pending,
              icon: <CreditCard />,
            },
            {
              label: "Net paid revenue",
              value: money(stats.data?.total_paid || 0),
              icon: <CircleDollarSign />,
            },
          ]
        : [
            {
              label: "Community members",
              value: stats.data?.total_users,
              icon: <Users />,
            },
            {
              label: "Active courts",
              value: stats.data?.total_courts,
              icon: <Map />,
            },
            {
              label: "Total bookings",
              value: stats.data?.total_bookings,
              icon: <CalendarDays />,
            },
            {
              label: "Net payments",
              value: money(stats.data?.total_paid || 0),
              icon: <CircleDollarSign />,
            },
          ];
  const filteredBookings =
    bookings.data?.bookings.filter(
      (b) => filter === "all" || b.status === filter,
    ) || [];
  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <div className="workspace-label">
          <span className="live-dot" />
          {role} clubhouse
        </div>
        <nav aria-label="Dashboard navigation">
          {menus.map((m) => (
            <Link
              className={
                view === m.id ? "dashboard-nav active" : "dashboard-nav"
              }
              key={m.id}
              href={`/dashboard/${role}${m.id !== "overview" ? `?view=${m.id}` : ""}`}
            >
              {m.icon}
              {m.label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Link className="dashboard-nav" href="/courts">
            <ArrowUpRight size={18} />
            Explore courts
          </Link>
          <button
            className="dashboard-nav"
            disabled={busy}
            onClick={async () => {
              try {
                await auth.logout();
                router.push("/");
              } catch (e) {
                setError(e);
              }
            }}
          >
            <LogOut size={18} />
            Log out
          </button>
          <div className="user-profile">
            <span>{user.name.charAt(0)}</span>
            <div>
              <strong>{user.name}</strong>
              <small>{role} account</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="dashboard-main">
        <div className="dashboard-heading">
          <div>
            <div className="eyebrow">YOUR LITTLE CORNER OF COURTLY</div>
            <h1>
              {view === "overview"
                ? `Hey, ${user.name.split(" ")[0]}.`
                : menus.find((m) => m.id === view)?.label || "Your dashboard"}
              <span className="wave">{view === "overview" ? " ↗" : ""}</span>
            </h1>
            <p>
              {role === "player"
                ? "A little less planning. A little more court time."
                : role === "owner"
                  ? "Good spaces, happy players. Let’s keep the games going."
                  : "A clear view of the community, courts, and every game in between."}
            </p>
          </div>
          {role === "owner" ? (
            <button
              className="button button-dark small"
              onClick={() => setEditor(null)}
            >
              <Plus size={17} /> Add a court
            </button>
          ) : (
            <Link className="button button-dark small" href="/courts">
              Find a court <ArrowUpRight size={17} />
            </Link>
          )}
        </div>
        <p
          className="live-status"
          role="status"
          aria-label="Live update connection"
        >
          <span className="live-dot" />
          {liveStatus}
        </p>
        {error ? <ErrorBox error={error} /> : null}
        {notice && (
          <div className="success-box" role="status">
            <Check size={18} />
            {notice}
          </div>
        )}
        {params.has("reserved") && (
          <div className="notice">
            Your reservation is saved for 35 minutes. Online payment is not
            configured yet; this booking is pending, not confirmed.
          </div>
        )}
        {params.get("checkout") === "retry" && (
          <div className="notice">
            Your reservation was saved, but checkout could not start. Use Pay
            below to retry.
          </div>
        )}
        {params.get("checkout") === "cancelled" && (
          <div className="notice">
            You left checkout before finishing. Pay below to continue, or cancel
            your reservation.
          </div>
        )}
        {view === "notifications" && <Notifications role={role} />}
        {view === "overview" && (
          <>
            {stats.isLoading ? (
              <Loading />
            ) : stats.error ? (
              <ErrorBox error={stats.error} retry={() => stats.refetch()} />
            ) : (
              <div className="metrics">
                {metrics.map((m) => (
                  <div className="metric" key={m.label}>
                    <span className="metric-icon">{m.icon}</span>
                    <span>{m.label}</span>
                    <strong>{m.value ?? 0}</strong>
                    <small>From your Courtly records</small>
                  </div>
                ))}
              </div>
            )}
            <div className="dashboard-feature">
              <div>
                <div className="eyebrow">
                  {role === "player"
                    ? "YOUR NEXT GOOD HOUR"
                    : "KEEP YOUR COMMUNITY PLAYING"}
                </div>
                <h2>
                  {role === "player"
                    ? "Make room for a little more play."
                    : "Every good game starts with a great host."}
                </h2>
                <p>
                  {role === "player"
                    ? "Find a court, bring your people, and make it a regular thing."
                    : "A quick approval today could become someone’s favorite weekly ritual."}
                </p>
              </div>
              <span aria-hidden="true">✳</span>
            </div>
          </>
        )}
        {(view === "overview" || view === "bookings") && (
          <section className="dashboard-section">
            <div className="panel-heading">
              <div>
                <h2>
                  {view === "overview"
                    ? "The latest on your court"
                    : "Every game, in one place"}
                </h2>
                <p>All game times are in Dhaka (GMT+6).</p>
              </div>
              <select
                aria-label="Filter booking status"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                {[
                  "all",
                  "pending",
                  "paid",
                  "approved",
                  "completed",
                  "cancelled",
                ].map((s) => (
                  <option key={s} value={s}>
                    {s === "all"
                      ? "All statuses"
                      : s.charAt(0).toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            {bookings.isLoading ? (
              <Loading />
            ) : bookings.error ? (
              <ErrorBox
                error={bookings.error}
                retry={() => bookings.refetch()}
              />
            ) : (
              <BookingList
                bookings={
                  view === "overview"
                    ? filteredBookings.slice(0, 5)
                    : filteredBookings
                }
                role={role}
                action={action}
                busy={busy}
                refresh={() => void client.invalidateQueries()}
              />
            )}{" "}
            {view === "overview" &&
              (bookings.data?.bookings.length || 0) > 5 && (
                <Link
                  className="text-link panel-link"
                  href={`/dashboard/${role}?view=bookings`}
                >
                  View all bookings <ArrowUpRight size={16} />
                </Link>
              )}
          </section>
        )}
        {view === "courts" && role === "owner" && (
          <section className="dashboard-section">
            <div className="panel-heading">
              <div>
                <h2>Your spaces for great games</h2>
                <p>
                  Prices are in USD per hour. Existing bookings keep their
                  original price.
                </p>
              </div>
            </div>
            {courts.isLoading ? (
              <Loading />
            ) : courts.error ? (
              <ErrorBox error={courts.error} retry={() => courts.refetch()} />
            ) : !courts.data?.courts.length ? (
              <Empty
                title="Your first court starts here"
                description="Add a space and give local players a new place to call their own."
              >
                <button
                  className="button button-dark"
                  onClick={() => setEditor(null)}
                >
                  Add your first court
                </button>
              </Empty>
            ) : (
              <div className="owner-courts">
                {courts.data.courts.map((c) => (
                  <div className="owner-court" key={c.id}>
                    <img src={courtImage(c.image)} alt={c.name} />
                    <div>
                      <span className="eyebrow">
                        {c.sport} · {c.area}
                      </span>
                      <h3>{c.name}</h3>
                      <strong>
                        {money(c.price)} <small>/ hour</small>
                      </strong>
                    </div>
                    <div className="table-actions">
                      <Link className="table-action" href={`/courts/${c.id}`}>
                        View <ArrowUpRight size={14} />
                      </Link>
                      <button
                        className="table-action"
                        onClick={() => setEditor(c)}
                      >
                        <Pencil size={14} /> Edit
                      </button>
                      <button
                        className="table-action danger"
                        disabled={busy}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Delete ${c.name}? Courts with active bookings cannot be deleted.`,
                            )
                          )
                            void action(`/courts/${c.id}`, "DELETE");
                        }}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
        {view === "users" && role === "admin" && (
          <section className="dashboard-section">
            <div className="panel-heading">
              <div>
                <h2>The people behind the games</h2>
                <p>
                  Role changes revoke existing sessions. Owners must resolve
                  active courts and bookings first.
                </p>
              </div>
              <input
                aria-label="Search users"
                placeholder="Search name or email"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
              />
            </div>
            {users.isLoading ? (
              <Loading />
            ) : users.error ? (
              <ErrorBox error={users.error} retry={() => users.refetch()} />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Joined</th>
                      <th>Role</th>
                      <th>Access</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.data?.users
                      .filter((u) =>
                        `${u.name} ${u.email}`
                          .toLowerCase()
                          .includes(userSearch.toLowerCase()),
                      )
                      .map((u) => (
                        <tr key={u.id}>
                          <td>
                            <strong>
                              {u.name}
                              {u.id === user.id ? " (you)" : ""}
                            </strong>
                            <small>{u.email}</small>
                          </td>
                          <td>{dateLabel(u.created_at)}</td>
                          <td>
                            <select
                              aria-label={`Role for ${u.name}`}
                              value={u.role}
                              disabled={busy || u.id === user.id}
                              onChange={(e) => {
                                if (
                                  window.confirm(
                                    `Change ${u.name}'s role to ${e.target.value}?`,
                                  )
                                )
                                  void action(
                                    `/dashboard/users/${u.id}`,
                                    "PATCH",
                                    { role: e.target.value },
                                  );
                              }}
                            >
                              {["player", "owner", "admin"].map((r) => (
                                <option key={r}>{r}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <Status value={u.blocked ? "blocked" : "active"} />
                          </td>
                          <td>
                            <button
                              className={`table-action ${u.blocked ? "" : "danger"}`}
                              disabled={busy || u.id === user.id}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `${u.blocked ? "Unblock" : "Block"} ${u.name}?`,
                                  )
                                )
                                  void action(
                                    `/dashboard/users/${u.id}`,
                                    "PATCH",
                                    { blocked: !u.blocked },
                                  );
                              }}
                            >
                              {u.blocked ? "Unblock" : "Block"}
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
        {view === "payments" && role === "admin" && (
          <section className="dashboard-section">
            <div className="panel-heading">
              <div>
                <h2>Every payment, accounted for</h2>
                <p>Only server-verified Stripe sandbox payments appear here.</p>
              </div>
              <ShieldCheck size={24} />
            </div>
            {payments.isLoading ? (
              <Loading />
            ) : payments.error ? (
              <ErrorBox
                error={payments.error}
                retry={() => payments.refetch()}
              />
            ) : !payments.data?.payments.length ? (
              <Empty
                title="No payments just yet"
                description="Verified payments and refunds will appear here after players complete checkout."
              />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Player</th>
                      <th>Court</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Date</th>
                      <th>Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.data.payments.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <strong>{p.player_name}</strong>
                          <small>{p.email}</small>
                        </td>
                        <td>
                          <strong>{p.court_name}</strong>
                          <small title={p.stripe_session_id}>
                            {p.stripe_session_id.slice(0, 22)}…
                          </small>
                        </td>
                        <td>{money(p.amount)}</td>
                        <td>
                          <Status value={p.status} />
                        </td>
                        <td>{dateLabel(p.created_at)}</td>
                        <td>
                          <DownloadButton
                            bookingId={p.booking_id}
                            kind="receipt"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
        <p className="dashboard-footnote">
          <ShieldCheck size={14} /> A little structure behind every good game.
          Secure access, verified payments.
        </p>
      </div>
      {editor !== undefined && (
        <CourtEditor
          court={editor}
          close={() => setEditor(undefined)}
          saved={() => {
            setEditor(undefined);
            setNotice("Your court is ready for its next game.");
            void client.invalidateQueries();
          }}
        />
      )}
    </div>
  );
}
