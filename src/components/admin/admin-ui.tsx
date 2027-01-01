import Link from "next/link";
import type { ReactNode } from "react";

export function AdminPageIntro({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <section className="admin-page-intro">
      <div>
        <p className="admin-eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
        <p className="admin-page-intro__description">{description}</p>
      </div>
      {action}
    </section>
  );
}

export function AdminMetric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string | number;
  detail: string;
}) {
  return (
    <article className="admin-metric">
      <p className="admin-metric__label">{label}</p>
      <p className="admin-metric__value">{value}</p>
      <p className="admin-metric__detail">{detail}</p>
    </article>
  );
}

export function AdminPanel({
  children,
  title,
  detail,
  className = "",
}: {
  children: ReactNode;
  title: string;
  detail?: string;
  className?: string;
}) {
  return (
    <section className={`admin-panel ${className}`.trim()}>
      <div className="admin-panel__heading">
        <div>
          <h3>{title}</h3>
          {detail && <p>{detail}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export function AdminStatus({ value }: { value: string }) {
  const tone =
    value === "approved" || value === "completed" || value === "active"
      ? "positive"
      : value === "rejected" || value === "cancelled" || value === "abandoned"
        ? "negative"
        : value === "pending" || value === "submitted" || value === "under_review"
          ? "attention"
          : "neutral";
  return (
    <span className={`admin-status admin-status--${tone}`}>
      {value.replaceAll("_", " ")}
    </span>
  );
}

export function AdminEmpty({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <div className="admin-empty">
      <span className="admin-empty__mark" aria-hidden="true">◌</span>
      <h3>{title}</h3>
      <p>{message}</p>
    </div>
  );
}

export function AdminPagination({
  page,
  pageCount,
  baseHref,
  search = "",
  filters = {},
}: {
  page: number;
  pageCount: number;
  baseHref: string;
  search?: string;
  filters?: Record<string, string>;
}) {
  if (pageCount <= 1) {
    return null;
  }
  const href = (nextPage: number) => {
    const query = new URLSearchParams({ page: String(nextPage) });
    if (search) query.set("search", search);
    for (const [key, value] of Object.entries(filters)) {
      if (value) query.set(key, value);
    }
    return `${baseHref}?${query.toString()}`;
  };
  return (
    <nav aria-label="Pagination" className="admin-pagination">
      <Link
        aria-disabled={page <= 1}
        className="admin-button admin-button--quiet"
        href={href(Math.max(1, page - 1))}
        tabIndex={page <= 1 ? -1 : undefined}
      >
        Previous
      </Link>
      <span>Page {page} of {pageCount}</span>
      <Link
        aria-disabled={page >= pageCount}
        className="admin-button admin-button--quiet"
        href={href(Math.min(pageCount, page + 1))}
        tabIndex={page >= pageCount ? -1 : undefined}
      >
        Next
      </Link>
    </nav>
  );
}

export function AdminFilterForm({
  action,
  name,
  value,
  label,
  options,
}: {
  action: string;
  name: string;
  value: string;
  label: string;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <form action={action} className="admin-filter-form" method="get">
      <label className="sr-only" htmlFor={`admin-filter-${name}`}>{label}</label>
      <select
        id={`admin-filter-${name}`}
        name={name}
        defaultValue={value}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </form>
  );
}

export function AdminSearchForm({
  action,
  value,
  label = "Search",
  placeholder = "Search records",
}: {
  action: string;
  value: string;
  label?: string;
  placeholder?: string;
}) {
  return (
    <form action={action} className="admin-search" method="get">
      <label className="sr-only" htmlFor="admin-search-input">{label}</label>
      <input
        autoComplete="off"
        id="admin-search-input"
        name="search"
        placeholder={placeholder}
        type="search"
        defaultValue={value}
      />
      <button className="admin-button admin-button--quiet" type="submit">
        Filter
      </button>
    </form>
  );
}

export function formatAdminDate(value: string | null): string {
  if (!value) return "Not recorded";
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp)
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(timestamp);
}
