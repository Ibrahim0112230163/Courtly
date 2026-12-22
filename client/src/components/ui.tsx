"use client";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  MapPin,
  RotateCw,
} from "lucide-react";
import Link from "next/link";
import { courtImage, money } from "@/lib/api";
import type { Court } from "@/lib/types";

export function ErrorBox({
  error,
  retry,
}: {
  error: unknown;
  retry?: () => void;
}) {
  return (
    <div className="error-box" role="alert">
      <AlertCircle size={19} />
      <span>{error instanceof Error ? error.message : String(error)}</span>
      {retry && (
        <button className="text-button" onClick={retry}>
          <RotateCw size={15} /> Try again
        </button>
      )}
    </div>
  );
}
export function Empty({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <CalendarDays size={28} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {children}
    </div>
  );
}
export function Loading({ cards = false }: { cards?: boolean }) {
  return cards ? (
    <div className="court-grid" aria-label="Loading courts" aria-busy="true">
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <div className="skeleton-card" key={n}>
          <div className="skeleton-photo" />
          <div className="skeleton-line" />
          <div className="skeleton-line short" />
        </div>
      ))}
    </div>
  ) : (
    <div className="loading" role="status">
      <span className="spinner" /> Getting things ready…
    </div>
  );
}
export function CourtCard({ court }: { court: Court }) {
  return (
    <Link className="court-card" href={`/courts/${court.id}`}>
      <div className="court-photo">
        <img
          src={courtImage(court.image)}
          alt={`${court.sport} venue: ${court.name}`}
          loading="lazy"
        />
        <span className="photo-pill">{court.sport}</span>
        <span className="card-arrow">
          <ArrowUpRight size={20} />
        </span>
      </div>
      <div className="court-card-body">
        <div className="location">
          <MapPin size={13} />
          {court.area}, Dhaka<span>{court.indoor ? "Indoor" : "Outdoor"}</span>
        </div>
        <h3>{court.name}</h3>
        <div className="card-bottom">
          <span>{court.amenities.slice(0, 2).join(" · ")}</span>
          <strong>
            {money(court.price)}
            <small> / hr</small>
          </strong>
        </div>
      </div>
    </Link>
  );
}
export function Status({ value }: { value: string }) {
  return <span className={`status status-${value}`}>{value}</span>;
}
