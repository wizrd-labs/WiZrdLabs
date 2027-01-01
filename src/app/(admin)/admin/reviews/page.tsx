import Link from "next/link";
import {
  AdminFilterForm,
  AdminMetric,
  AdminPageIntro,
  AdminPagination,
  AdminPanel,
  AdminStatus,
  formatAdminDate,
} from "@/components/admin/admin-ui";
import {
  getAdminReviewCounts,
  getAdminReviews,
  parseAdminPage,
} from "@/lib/admin/data-access";
import {
  getSingleQueryValue,
  type RouteSearchParams,
} from "@/lib/route-query";

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: RouteSearchParams;
}) {
  const query = await searchParams;
  const page = parseAdminPage(getSingleQueryValue(query.page));
  const status = getSingleQueryValue(query.status) ?? "";
  const [counts, result] = await Promise.all([
    getAdminReviewCounts(),
    getAdminReviews(page, status || null),
  ]);

  return (
    <div className="admin-page">
      <AdminPageIntro
        eyebrow="TRUST / CUSTOMER FEEDBACK"
        title="Customer reviews"
        description="Review submissions are read-only here. Moderation remains restricted to an authorized Supabase administrator."
        action={
          <AdminFilterForm
            action="/admin/reviews"
            label="Filter reviews by moderation status"
            name="status"
            value={status}
            options={[
              { value: "", label: "All statuses" },
              { value: "pending", label: "Pending" },
              { value: "approved", label: "Approved" },
              { value: "rejected", label: "Rejected" },
            ]}
          />
        }
      />
      <section aria-label="Review status totals" className="admin-metrics admin-metrics--compact">
        <AdminMetric label="Pending" value={counts.pending} detail="Awaiting review" />
        <AdminMetric label="Approved" value={counts.approved} detail="Publicly visible" />
        <AdminMetric label="Rejected" value={counts.rejected} detail="Not public" />
      </section>
      {result.rows.length === 0 ? (
        <AdminPanel title="Review queue">
          <p className="admin-inline-empty">No customer reviews have been submitted.</p>
        </AdminPanel>
      ) : (
        <div className="admin-review-list">
          {result.rows.map((review) => (
            <article
              className="admin-panel admin-review-card"
              id={`review-${review.id}`}
              key={review.id}
            >
              <div className="admin-review-card__header">
                <div>
                  <p className="admin-eyebrow">{review.projectLabel}</p>
                  <h3>{review.authorName}</h3>
                  <p className="admin-table__secondary">
                    {review.customerEmail || "Email unavailable"} · {formatAdminDate(review.createdAt)}
                  </p>
                </div>
                <AdminStatus value={review.status} />
              </div>
              <p className="admin-review-card__body">{review.body}</p>
              {review.links.length > 0 && (
                <ul className="admin-review-links">
                  {review.links.map((url) => (
                    <li key={url}>
                      <a href={url} rel="noreferrer" target="_blank">{url}</a>
                    </li>
                  ))}
                </ul>
              )}
              {review.photoUrls.length > 0 && (
                <div className="admin-photo-grid" aria-label="Private review photo previews">
                  {review.photoUrls.map((url, index) => (
                    <a
                      aria-label={`Open private review photo ${index + 1}`}
                      className="admin-review-photo"
                      href={url}
                      key={url}
                      rel="noreferrer"
                      style={{ backgroundImage: `url("${url}")` }}
                      target="_blank"
                    >
                      <span>Private photo {index + 1}</span>
                    </a>
                  ))}
                </div>
              )}
              <div className="admin-review-card__footer">
                <span>Project status: <AdminStatus value={review.projectStatus} /></span>
                <Link href={`/admin/projects/${review.projectId}`}>View project ↗</Link>
              </div>
            </article>
          ))}
        </div>
      )}
      <AdminPagination
        baseHref="/admin/reviews"
        page={result.page}
        pageCount={result.pageCount}
        filters={{ status }}
      />
    </div>
  );
}
