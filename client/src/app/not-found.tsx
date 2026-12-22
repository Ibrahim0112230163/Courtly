import Link from "next/link";
export default function NotFound() {
  return (
    <div className="container empty-state page-space">
      <div className="eyebrow">OUT OF BOUNDS · 404</div>
      <h1>This one missed the court.</h1>
      <p>
        We couldn’t find that page. There are still plenty of good games ahead.
      </p>
      <Link className="button button-dark" href="/courts">
        Find your court
      </Link>
    </div>
  );
}
