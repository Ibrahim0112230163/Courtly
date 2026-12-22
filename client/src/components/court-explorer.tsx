"use client";
import { useSearchParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/api";
import type { Court } from "@/lib/types";
import { CourtCard, Empty, ErrorBox, Loading } from "./ui";

export function CourtExplorer() {
  const params = useSearchParams();
  const router = useRouter();
  const [search, setSearch] = useState(params.get("search") || "");
  const queryString = params.toString();
  const result = useQuery({
    queryKey: ["courts", queryString],
    queryFn: () =>
      api<{
        courts: Court[];
        total: number;
        pages: number;
        page: number;
        areas: string[];
      }>(`/courts?${queryString}`),
  });
  const change = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    router.push(`/courts?${next}`, { scroll: false });
  };
  return (
    <div className="container explore-page">
      <div className="eyebrow">A SPACE FOR EVERY GAME</div>
      <div className="explore-heading">
        <h1>
          Find your <span>playing field.</span>
        </h1>
        <p>
          Local courts. Open possibilities.
          <br />
          Your next game starts right here.
        </p>
      </div>
      <form
        className="explore-search"
        onSubmit={(e) => {
          e.preventDefault();
          change("search", search);
        }}
      >
        <Search size={21} />
        <input
          aria-label="Search courts"
          placeholder="Search a court, sport, or neighborhood…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button className="button button-dark small">Search</button>
      </form>
      <div className="explore-layout">
        <aside className="filters">
          <h3>
            <SlidersHorizontal size={17} /> Make it your game
          </h3>
          <fieldset>
            <legend>Sport</legend>
            {["", "Tennis", "Badminton", "Football", "Basketball", "Padel"].map(
              (s) => (
                <label className="radio-label" key={s}>
                  <input
                    type="radio"
                    name="sport"
                    checked={(params.get("sport") || "") === s}
                    onChange={() => change("sport", s)}
                  />
                  {s || "All sports"}
                </label>
              ),
            )}
          </fieldset>
          <label className="field">
            Neighborhood
            <select
              value={params.get("area") || ""}
              onChange={(e) => change("area", e.target.value)}
            >
              <option value="">All neighborhoods</option>
              {result.data?.areas.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Court type
            <select
              value={params.get("indoor") || ""}
              onChange={(e) => change("indoor", e.target.value)}
            >
              <option value="">Indoor & outdoor</option>
              <option value="true">Indoor</option>
              <option value="false">Outdoor</option>
            </select>
          </label>
          {queryString && (
            <button
              className="text-button"
              onClick={() => {
                setSearch("");
                router.push("/courts");
              }}
            >
              <X size={15} /> Reset filters
            </button>
          )}
          <div className="filter-note">
            <span>✳</span>
            <strong>Make time for play.</strong>
            <p>Your calendar could use a little more court time.</p>
          </div>
        </aside>
        <div className="results">
          <div className="results-bar">
            <span>
              <strong>{result.data?.total ?? "…"}</strong> courts to make your
              own
            </span>
            <label>
              Sort by{" "}
              <select
                aria-label="Sort courts"
                value={params.get("sort") || "newest"}
                onChange={(e) => change("sort", e.target.value)}
              >
                <option value="newest">Recently added</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
                <option value="name">Name: A–Z</option>
              </select>
            </label>
          </div>
          {result.isLoading ? (
            <Loading cards />
          ) : result.error ? (
            <ErrorBox error={result.error} retry={() => result.refetch()} />
          ) : !result.data?.courts.length ? (
            <Empty
              title="No courts in this corner yet"
              description="Try another sport or neighborhood, or clear your filters."
            >
              <button
                className="button button-dark"
                onClick={() => {
                  setSearch("");
                  router.push("/courts");
                }}
              >
                Clear filters
              </button>
            </Empty>
          ) : (
            <>
              <div className="court-grid">
                {result.data.courts.map((c) => (
                  <CourtCard key={c.id} court={c} />
                ))}
              </div>
              <div className="pagination">
                <button
                  className="button button-outline small"
                  disabled={result.data.page <= 1}
                  onClick={() => change("page", String(result.data!.page - 1))}
                >
                  <ArrowLeft size={16} /> Previous
                </button>
                <span>
                  Page {result.data.page} of {result.data.pages}
                </span>
                <button
                  className="button button-outline small"
                  disabled={result.data.page >= result.data.pages}
                  onClick={() => change("page", String(result.data!.page + 1))}
                >
                  Next <ArrowRight size={16} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
