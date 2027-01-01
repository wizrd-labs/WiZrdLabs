"use client";

import Link from "next/link";

export default function AdminError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="admin-error" role="alert">
      <p className="admin-eyebrow">COMMAND CENTER / DATA ERROR</p>
      <h2>This view could not be loaded.</h2>
      <p>Access remains protected. Retry the request or return to the overview.</p>
      <div className="admin-error__actions">
        <button className="admin-button" onClick={reset} type="button">
          Try again
        </button>
        <Link className="admin-button admin-button--quiet" href="/admin">
          Overview
        </Link>
      </div>
    </section>
  );
}
