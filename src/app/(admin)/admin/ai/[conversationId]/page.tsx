import { notFound } from "next/navigation";
import { AdminPageIntro } from "@/components/admin/admin-ui";
import { AIConversationTranscript } from "@/components/admin/ai-conversation-transcript";
import { requireAdmin } from "@/lib/admin/require-admin";
import {
  getSingleQueryValue,
  type RouteSearchParams,
} from "@/lib/route-query";
import { parseAdminPage } from "@/lib/admin/data-access";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminAIConversationPage({
  params,
  searchParams,
}: {
  params: Promise<{ conversationId: string }>;
  searchParams: RouteSearchParams;
}) {
  await requireAdmin();
  const [{ conversationId }, query] = await Promise.all([params, searchParams]);
  if (!uuidPattern.test(conversationId)) notFound();
  const page = parseAdminPage(getSingleQueryValue(query.page));

  return (
    <div className="admin-page">
      <AdminPageIntro
        eyebrow="INTELLIGENCE / PROTECTED TRANSCRIPT"
        title="Conversation detail"
        description="Transcript access is independently owner-authorized and recorded in the append-only admin activity log."
      />
      <AIConversationTranscript conversationId={conversationId} page={page} />
    </div>
  );
}
