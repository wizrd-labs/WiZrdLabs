import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AdminPageIntro,
  AdminPanel,
  AdminStatus,
  formatAdminDate,
} from "@/components/admin/admin-ui";
import { getAdminProject } from "@/lib/admin/data-access";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  if (!uuidPattern.test(projectId)) notFound();
  const result = await getAdminProject(projectId);
  if (!result) notFound();
  const { project, history } = result;

  return (
    <div className="admin-page">
      <AdminPageIntro
        eyebrow="DELIVERY / PROJECT RECORD"
        title={project.serviceName}
        description={project.offerName}
        action={
          <Link className="admin-button admin-button--quiet" href="/admin/projects">
            All projects
          </Link>
        }
      />
      <div className="admin-detail-grid">
        <AdminPanel title="Project and customer">
          <dl className="admin-detail-list">
            <div><dt>Customer</dt><dd>{project.customerName || "Unnamed customer"}</dd></div>
            <div><dt>Email</dt><dd>{project.customerEmail || "Email unavailable"}</dd></div>
            <div><dt>Project ID</dt><dd className="admin-mono">{project.id}</dd></div>
            <div><dt>Created</dt><dd>{formatAdminDate(project.createdAt)}</dd></div>
            <div><dt>Submitted</dt><dd>{formatAdminDate(project.submittedAt)}</dd></div>
            <div>
              <dt>Status</dt>
              <dd>
                {project.isLegacyConsultation ? (
                  <span className="admin-legacy-label">LEGACY CONSULTATION</span>
                ) : (
                  <AdminStatus value={project.status} />
                )}
              </dd>
            </div>
          </dl>
        </AdminPanel>
        <AdminPanel
          title="Status history"
          detail="Recorded project status events; no status changes are available here."
        >
          {history.length === 0 ? (
            <p className="admin-inline-empty">No status history is available.</p>
          ) : (
            <ol className="admin-history">
              {history.map((event) => (
                <li key={`${event.project_id}-${event.changed_at}`}>
                  <span className="admin-history__marker" aria-hidden="true" />
                  <span className="admin-history__copy">
                    <strong>
                      {event.from_status
                        ? `${event.from_status.replaceAll("_", " ")} → `
                        : ""}
                      {event.to_status.replaceAll("_", " ")}
                    </strong>
                    <span>{event.actor_type} · {formatAdminDate(event.changed_at)}</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </AdminPanel>
      </div>
    </div>
  );
}
