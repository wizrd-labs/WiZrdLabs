import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import {
  AdminMetric,
  AdminPageIntro,
  AdminPagination,
  AdminPanel,
  formatAdminDate,
} from "@/components/admin/admin-ui";
import {
  AI_USAGE_FIELD_ALLOWLIST,
  getAdminAI,
  parseAdminPage,
} from "@/lib/admin/data-access";
import {
  getSingleQueryValue,
  type RouteSearchParams,
} from "@/lib/route-query";
import AdminLoading from "../loading";

const usageFields = new Set<string>(AI_USAGE_FIELD_ALLOWLIST);

function getSafeUsageFields(record: Record<string, unknown>) {
  return Object.entries(record).filter(
    ([key, value]) =>
      usageFields.has(key) &&
      (typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean"),
  );
}

export default function AdminAIPage({
  searchParams,
}: {
  searchParams: RouteSearchParams;
}) {
  return (
    <div className="admin-page">
      <AdminPageIntro
        eyebrow="INTELLIGENCE / WIZRD AI"
        title="AI operations"
        description="Conversation records, message volume and available usage fields. Transcript content is only retrieved through a separately authorized detail endpoint."
      />
      <Suspense fallback={<AdminLoading />}>
        <AdminAIData searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function AdminAIData({
  searchParams,
}: {
  searchParams: RouteSearchParams;
}) {
  await io();
  const query = await searchParams;
  const result = await getAdminAI(
    parseAdminPage(getSingleQueryValue(query.page)),
  );

  return (
    <>
      <section aria-label="AI metrics" className="admin-metrics admin-metrics--compact">
        <AdminMetric
          label="Conversations"
          value={result.conversations.total.toLocaleString()}
          detail="Saved records"
        />
        <AdminMetric
          label="Messages"
          value={result.messages.toLocaleString()}
          detail="All saved messages"
        />
        <AdminMetric
          label="Usage records"
          value={result.usage.total.toLocaleString()}
          detail="Actual rows in ai_usage"
        />
      </section>
      <div className="admin-dashboard-grid">
        <AdminPanel
          className="admin-dashboard-grid__wide"
          title="Saved conversations"
          detail="Metadata only; open a conversation to request its protected transcript."
        >
          {result.conversations.rows.length === 0 ? (
            <p className="admin-inline-empty">No saved AI conversations.</p>
          ) : (
            <ul className="admin-record-list">
              {result.conversations.rows.map((conversation) => (
                <li key={conversation.id}>
                  <Link href={`/admin/ai/${conversation.id}`}>
                    <span className="admin-record-list__copy">
                      <strong>{conversation.title}</strong>
                      <span className="admin-mono">{conversation.id}</span>
                    </span>
                    <time>{formatAdminDate(conversation.updatedAt)}</time>
                    <span aria-hidden="true">↗</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <AdminPagination
            baseHref="/admin/ai"
            page={result.conversations.page}
            pageCount={result.conversations.pageCount}
          />
        </AdminPanel>
        <AdminPanel
          className="admin-dashboard-grid__full"
          title="Usage telemetry"
          detail="Only recognized, non-sensitive fields present in the live rows are shown. Unknown columns are not exposed."
        >
          {result.usage.rows.length === 0 ? (
            <p className="admin-inline-empty">No AI usage records are available.</p>
          ) : (
            <div className="admin-usage-list">
              {result.usage.rows.map((record, index) => {
                const fields = getSafeUsageFields(record);
                return (
                  <article className="admin-usage-card" key={`usage-${index}`}>
                    {fields.length > 0 ? (
                      <dl>
                        {fields.map(([key, value]) => (
                          <div key={key}>
                            <dt>{key.replaceAll("_", " ")}</dt>
                            <dd>{String(value)}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="admin-inline-empty">
                        This usage row has no recognized display-safe fields.
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
          <AdminPagination
            baseHref="/admin/ai"
            page={result.usage.page}
            pageCount={result.usage.pageCount}
          />
        </AdminPanel>
      </div>
    </>
  );
}
