"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/api";
import type { Court } from "@/lib/types";
import { CourtCard, ErrorBox, Loading, Empty } from "@/components/ui";

const sports = [
  { name: "Tennis", symbol: "◉", label: "Find your sweet spot" },
  { name: "Badminton", symbol: "✺", label: "A little friendly rivalry" },
  { name: "Football", symbol: "⬡", label: "Bring the whole squad" },
  { name: "Basketball", symbol: "⊕", label: "Make every shot count" },
  { name: "Padel", symbol: "⠿", label: "Your new favorite game" },
];
export default function Home() {
  const router = useRouter();
  const [sport, setSport] = useState("");
  const [area, setArea] = useState("");
  const courts = useQuery({
    queryKey: ["featured"],
    queryFn: () =>
      api<{ courts: Court[]; total: number; areas: string[] }>(
        "/courts?limit=3&sort=name",
      ),
  });
  return (
    <>
      <section className="hero container">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="live-dot" /> YOUR CITY. YOUR COURT. YOUR GAME.
          </div>
          <h1>
            A good day
            <br />
            starts with
            <br />
            <span>a great game.</span>
            <svg
              className="hero-swoosh"
              viewBox="0 0 360 22"
              aria-hidden="true"
            >
              <path d="M4 15Q180-8 354 12M55 20Q190 3 290 16" />
            </svg>
          </h1>
          <p>
            Your next match is closer than you think. Discover local courts,
            book your spot, and make time to play.
          </p>
          <div className="hero-detail">
            <span className="stacked-balls">
              <i>↗</i>
              <i>◉</i>
              <i>✳</i>
            </span>
            <span>
              For the regulars. The rookies.
              <br />
              <strong>And the “one more game” people.</strong>
            </span>
          </div>
        </div>
        <div className="hero-visual">
          <img
            src="/images/tennis.jpg"
            alt="A player serving on a sunlit clay tennis court"
            fetchPriority="high"
          />
          <div className="hero-image-shade" />
          <span className="hero-photo-label">
            <span className="live-dot" /> MORE PLAY. LESS EVERYDAY.
          </span>
          <div className="hero-caption">
            <span>
              Find your
              <br />
              <em>happy place.</em>
            </span>
            <Link href="/courts" aria-label="Explore courts">
              <ArrowUpRight size={34} />
            </Link>
          </div>
          <div className="floating-note">
            <span className="note-icon">✳</span>
            <div>
              A little time outside.
              <br />
              <strong>A whole lot of good.</strong>
            </div>
          </div>
        </div>
      </section>
      <div className="container search-container">
        <form
          className="hero-search"
          onSubmit={(e) => {
            e.preventDefault();
            router.push(
              `/courts?sport=${encodeURIComponent(sport)}&area=${encodeURIComponent(area)}`,
            );
          }}
        >
          <div className="search-intro">
            Let’s get you
            <br />
            <strong>out there.</strong>
          </div>
          <label>
            <span>YOUR GAME</span>
            <select value={sport} onChange={(e) => setSport(e.target.value)}>
              <option value="">All sports</option>
              {sports.map((s) => (
                <option key={s.name}>{s.name}</option>
              ))}
            </select>
          </label>
          <label>
            <span>YOUR NEIGHBORHOOD</span>
            <select value={area} onChange={(e) => setArea(e.target.value)}>
              <option value="">Anywhere in Dhaka</option>
              {courts.data?.areas.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <button className="button button-lime" type="submit">
            <Search size={19} /> Find a court <ArrowRight size={19} />
          </button>
        </form>
      </div>
      <section className="container sports-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">SAME LOVE. DIFFERENT GAMES.</div>
            <h2>What’s your game?</h2>
          </div>
          <p>Pick your sport. We’ll find your spot.</p>
        </div>
        <div className="sport-grid">
          {sports.map((s) => (
            <Link
              href={`/courts?sport=${s.name}`}
              className="sport-card"
              key={s.name}
            >
              <span className="sport-symbol">{s.symbol}</span>
              <h3>{s.name}</h3>
              <span>{s.label}</span>
              <ArrowUpRight size={18} />
            </Link>
          ))}
        </div>
      </section>
      <section className="featured-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="live-dot" /> GOOD SPACES. GREAT GAMES.
              </div>
              <h2>Your next favorite court.</h2>
            </div>
            <Link className="text-link" href="/courts">
              Explore all courts <ArrowUpRight size={18} />
            </Link>
          </div>
          {courts.isLoading ? (
            <Loading cards />
          ) : courts.error ? (
            <ErrorBox error={courts.error} retry={() => courts.refetch()} />
          ) : !courts.data?.courts.length ? (
            <Empty
              title="The courts are warming up"
              description="Check back soon for places to play."
            />
          ) : (
            <div className="court-grid">
              {courts.data.courts.map((c) => (
                <CourtCard key={c.id} court={c} />
              ))}
            </div>
          )}
          <div className="small-print">
            <ShieldCheck size={16} /> Clear hourly prices. Secure checkout. More
            time for the good stuff.
          </div>
        </div>
      </section>
      <section className="container how-section" id="how-it-works">
        <div className="how-intro">
          <div className="eyebrow">LESS ORGANIZING. MORE PLAYING.</div>
          <h2>
            From “we should play”
            <br />
            to <span>“see you there.”</span>
          </h2>
          <p>
            No endless calls. No group chat chaos.
            <br />
            Just three steps between you and your game.
          </p>
          <Link className="button button-dark" href="/courts">
            Let’s play <ArrowUpRight size={18} />
          </Link>
        </div>
        <div className="steps">
          {[
            {
              n: "01",
              title: "Find your kind of court",
              text: "Explore spaces by sport and neighborhood. Somewhere nearby is waiting for you.",
              icon: <MapPin size={22} />,
            },
            {
              n: "02",
              title: "Make it a date",
              text: "Choose an open hour, reserve your spot, and pay securely. Your court owner confirms.",
              icon: <ShieldCheck size={22} />,
            },
            {
              n: "03",
              title: "Show up. Switch off. Play.",
              text: "Grab your gear, bring your people, and let the good games begin.",
              icon: <Sparkles size={22} />,
            },
          ].map((s) => (
            <div className="step" key={s.n}>
              <span className="step-number">{s.n}</span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
              <span className="step-icon">{s.icon}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="container">
        <div className="owner-banner">
          <div>
            <div className="eyebrow">YOUR SPACE. THEIR NEXT GREAT GAME.</div>
            <h2>
              Got a court?
              <br />
              Let’s fill it with good games.
            </h2>
            <div className="owner-benefits">
              <span>
                <Check size={15} /> Manage your schedule
              </span>
              <span>
                <Check size={15} /> Reach local players
              </span>
            </div>
          </div>
          <Link className="button button-lime" href="/host">
            Partner with Courtly <ArrowUpRight size={18} />
          </Link>
          <span className="banner-court" aria-hidden="true" />
        </div>
      </section>
    </>
  );
}
