import Link from "next/link";
import {
  ArrowUpRight,
  CalendarCheck,
  ChartNoAxesCombined,
  Users,
} from "lucide-react";
export const metadata = { title: "For court owners" };
export default function HostPage() {
  return (
    <div className="container host-page">
      <div className="eyebrow">GOOD COURTS DESERVE GOOD COMPANY</div>
      <h1>
        Your space.
        <br />
        <span>Their next great game.</span>
      </h1>
      <p>
        Bring your court to Courtly. Set your hourly price, manage reservations,
        and see your business grow—all in one place.
      </p>
      <Link className="button button-dark" href="/register">
        Create an account <ArrowUpRight size={18} />
      </Link>
      <div className="host-steps">
        {[
          {
            icon: <Users />,
            title: "Get set up",
            text: "Create a player account. Ask your Courtly administrator to grant the Owner role after reviewing your venue.",
          },
          {
            icon: <CalendarCheck />,
            title: "Make it yours",
            text: "Add your court, photos, amenities, opening hours, and price. You control every listing you own.",
          },
          {
            icon: <ChartNoAxesCombined />,
            title: "Keep the games coming",
            text: "Approve paid bookings, manage your schedule, and track completed games and revenue from your dashboard.",
          },
        ].map((s) => (
          <div key={s.title}>
            {s.icon}
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </div>
        ))}
      </div>
      <div className="notice">
        Trying the local demo? Use the Owner demo account on the login page to
        explore court management.
      </div>
    </div>
  );
}
