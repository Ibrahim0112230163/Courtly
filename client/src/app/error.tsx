"use client";
export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="container empty-state page-space">
      <h1>A brief timeout.</h1>
      <p>Something went wrong loading this page. Please try again.</p>
      <button className="button button-dark" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
