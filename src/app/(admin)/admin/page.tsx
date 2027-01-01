import Link from "next/link";
import {
  AdminEmpty,
  AdminMetric,
  AdminPageIntro,
  AdminPanel,
  AdminStatus,
  formatAdminDate,
} from "@/components/admin/admin-ui";
import { getAdminOverview } from "@/lib/admin/data-access";

export default async function AdminOverviewPage() {
  const overview = await getAdminOverview();
  const pendingReviews = overview.reviewsByStatus.pending;
  const totalProjects = Object.values(overview.projectsByStatus).reduce(
    (total, count) => total + count,
    0,
  );

  return (
    <div className="admin-page">
      <AdminPageIntro
        eyebrow="OPERATIONS / LIVE SNAPSHOT"
        title="A clear view of the work in motion."
        description="Read-only operational signals from customer accounts, saved consultations, submitted projects, reviews and WiZrd AI."
      />

      <section aria-label="Operational metrics" className="admin-metrics">
        <AdminMetric
          label="Customer accounts"
          value={overview.customers.toLocaleString()}
          detail="Registered Auth users"
        />
        <AdminMetric
          label="Active consultations"
          value={overview.activeConsultations.toLocaleString()}
          detail="Saved drafts, separate from projects"
        />
        <AdminMetric
          label="Pending reviews"
          value={pendingReviews.toLocaleString()}
          detail="Waiting for manual moderation"
        />
        <AdminMetric
          label="AI conversations"
          value={overview.aiConversations.toLocaleString()}
          detail={`${overview.aiMessages.toLocaleString()} messages · ${overview.aiUsageRecords.toLocaleString()} usage records`}
        />
      </section>

      <div className="admin-dashboard-grid">
        <AdminPanel
          className="admin-dashboard-grid__wide"
          title="Project pipeline"
          detail={`${totalProjects.toLocaleString()} project records · legacy consultations are identified separately`}
        >
          <div className="admin-status-list">
            {Object.entries(overview.projectsByStatus).map(([status, count]) => (
              <div className="admin-status-list__row" key={status}>
                <AdminStatus value={status} />
                <span>{count.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </AdminPanel>
        <AdminPanel title="Review moderation" detail="No moderation actions in this phase">
          <div className="admin-status-list">
            {Object.entries(overview.reviewsByStatus).map(([status, count]) => (
              <div className="admin-status-list__row" key={status}>
                <AdminStatus value={status} />
                <span>{count.toLocaleString()}</span>
              </div>
            ))}
          </div>
          <Link className="admin-text-link" href="/admin/reviews">
            Open reviews <span aria-hidden="true">↗</span>
          </Link>
        </AdminPanel>
        <AdminPanel
          className="admin-dashboard-grid__full"
          title="Recent operational records"
          detail="Saved consultations, project records and customer reviews"
        >
          {overview.recent.length === 0 ? (
            <AdminEmpty
              title="No operational records yet"
              message="Newly saved consultations, projects and reviews will appear here."
            />
          ) : (
            <ul className="admin-recent-list">
              {overview.recent.map((record) => (
                <li key={`${record.href}-${record.id}`}>
                  <Link href={record.href}>
                    <span className="admin-recent-list__marker" aria-hidden="true" />
                    <span className="admin-recent-list__copy">
                      <strong>{record.label}</strong>
                      <span>{record.detail}</span>
                    </span>
                    <time dateTime={record.createdAt}>
                      {formatAdminDate(record.createdAt)}
                    </time>
                    <span aria-hidden="true" className="admin-recent-list__arrow">↗</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </AdminPanel>
      </div>
    </div>
  );
}
