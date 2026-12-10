import Link from "next/link";

type RouteNoticeProps = {
  eyebrow: string;
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
};

export function RouteNotice({
  eyebrow,
  title,
  description,
  actionHref = "/",
  actionLabel = "Return to services",
}: RouteNoticeProps) {
  return (
    <section className="route-notice" aria-labelledby="route-notice-title">
      <p className="screen-eyebrow">{eyebrow}</p>
      <h1 id="route-notice-title">{title}</h1>
      <p>{description}</p>
      <Link className="portal-button portal-button--primary" href={actionHref}>
        {actionLabel}
        <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
